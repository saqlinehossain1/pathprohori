// Runs the real server code with made-up people. No database, no message and no outside request.
import fs from 'node:fs';
import net from 'node:net';

// An empty value stays empty when dotenv reads server/.env, so no real key gets in.
for (const file of ['../.env.example', '../.env']) {
  const path = new URL(file, import.meta.url);
  if (!fs.existsSync(path)) continue;
  for (const [, name] of fs.readFileSync(path, 'utf8').matchAll(/^\s*([A-Z][A-Z0-9_]*)\s*=/gm)) process.env[name] = '';
}
Object.assign(process.env, { CLOUD_NAME: 'test', CLOUDINARY_API_KEY: 'test-key', CLOUDINARY_API_SECRET: 'test-secret', JWT_SECRET: 'test' });
net.Socket.prototype.connect = () => {
  throw new Error('A test tried to use the network.');
};
globalThis.fetch = async () => {
  throw new Error('A test tried to use the network.');
};
for (const level of ['log', 'warn', 'error']) if (!process.env.SHOW_LOGS) console[level] = () => {};

const { default: mongoose } = await import('mongoose');
const { Trip } = await import('../src/models/Trip.js');
const { User } = await import('../src/models/User.js');
const { Emergency } = await import('../src/models/Emergency.js');
const { LocationLog } = await import('../src/models/LocationLog.js');
const { Incident } = await import('../src/models/Incident.js');
const { GuardianRequest } = await import('../src/models/GuardianRequest.js');
const { SafetyZone } = await import('../src/models/SafetyZone.js');
const { default: Notification } = await import('../src/models/Notification.js');
const { default: cloudinary } = await import('../src/config/cloudinary.js');
const { setIO } = await import('../src/socket.js');
mongoose.set('bufferCommands', false);

const MODELS = [Trip, User, Emergency, LocationLog, Notification, Incident, SafetyZone, GuardianRequest];
const store = new Map(MODELS.map((Model) => [Model, []]));

const valuesAt = (doc, path) =>
  path.split('.').reduce((found, key) => (/^\d+$/.test(key) ? found.slice(+key, +key + 1) : found.flatMap((value) => value?.[key] ?? [])), [doc]);
const same = (value, wanted) => (wanted instanceof RegExp ? wanted.test(value) : String(value) === String(wanted));
const isNear = ([place], [[lng, lat], radians]) => {
  const [x, y] = place.coordinates;
  return Math.hypot((x - lng) * Math.cos((lat * Math.PI) / 180), y - lat) * (Math.PI / 180) <= radians;
};
const testField = (values, rule) => {
  if (rule === null) return !values.length || values.includes(null);
  if ( typeof rule !== 'object' || rule instanceof RegExp || rule instanceof Date || rule._bsontype)
    return values.some((value) => same(value, rule));
  return Object.entries(rule).every(([operator, wanted]) => {
    if (operator === '$in' && wanted.includes(null) && !values.length) return true;
    if (operator === '$in') return wanted.some((one) => values.some((value) => same(value, one)));
    if (operator === '$ne') return !values.some((value) => same(value, wanted));
    if (operator === '$nin') return !wanted.some((one) => values.some((value) => same(value, one)));
    if (operator === '$gt') return values.some((value) => value > wanted);
    if (operator === '$lte') return values.some((value) => value <= wanted);
    if (operator === '$geoWithin') return isNear(values, wanted.$centerSphere);
    if (operator === '$exists') return values.length > 0 === wanted;
    if (operator === '$gte') return values.some((value) => value >= wanted);
    if (operator === '$lt') return values.some((value) => value < wanted);
    throw new Error(`The test database does not know ${operator}.`);
  });
};
const matches = (doc, filter = {}) =>
  Object.entries(filter).every(([path, rule]) =>
    path === '$or' ? rule.some((one) => matches(doc, one)) : path === '$and' ? rule.every((one) => matches(doc, one)) : testField(valuesAt(doc.toObject(), path), rule)
  );

// Only what the code reads: a query can be awaited, and a populated user is the user itself.
const query = (result, populate = (value) => value) => {
  const chain = { then: (done, fail) => Promise.resolve(result).then(done, fail), catch: () => chain };
  for (const step of ['select', 'sort', 'limit', 'lean']) chain[step] = () => chain;
  chain.populate = (path) => query(populate(result, path), populate);
  return chain;
};
const withGuardians = (person) =>
  Object.create(person, {
    guardians: { value: person.toObject().guardians.map((one) => ({ ...one, user: store.get(User).find(({ _id }) => same(_id, one.user)) })) },
  });
const withUser = (result, path) => {
  if (path === 'guardians.user' && result instanceof User) return withGuardians(result);
  if (path !== 'user' || !result) return result;
  const fill = (doc) => ({ ...doc._doc, user: store.get(User).find(({ _id }) => same(_id, doc.user)) });
  return Array.isArray(result) ? result.map(fill) : fill(result);
};

const update = (doc, { $set = {}, $unset = {}, $pull = {}, $push = {}, $inc, ...plain }) => {
  doc.set({ ...plain, ...$set, ...Object.fromEntries(Object.keys($unset).map((key) => [key, undefined])) });
  for (const [path, rule] of Object.entries($pull)) {
    doc.set(path, doc.toObject()[path].filter((item) => !Object.entries(rule).every(([key, wanted]) => same(item[key], wanted))));
  }
  for (const [path, value] of Object.entries($push)) doc.set(path, [...doc.toObject()[path], ...(value.$each || [value])].slice(value.$slice));
};

for (const Model of MODELS) {
  const find = (filter) => store.get(Model).filter((doc) => matches(doc, filter));
  Model.find = (filter) => query(find(filter), withUser);
  Model.findOne = (filter) => query(find(filter).at(-1) || null, withUser);
  Model.findById = (id) => query(find({ _id: id })[0] || null, withUser);
  Model.exists = (filter) => query(find(filter)[0] || null);
  Model.create = async (values) => add(Model, values);
  Model.insertMany = async (list) => list.map((values) => add(Model, values));
  Model.updateMany = async (filter, change) => find(filter).forEach((doc) => update(doc, change));
  Model.updateOne = async (filter, change) => {
    const [doc] = find(filter);
    if (doc) update(doc, change);
    return { matchedCount: doc ? 1 : 0 };
  };
  Model.distinct = async (path, filter) => find(filter).flatMap((doc) => valuesAt(doc.toObject(), path));
  Model.deleteMany = async (filter) => {
    const gone = find(filter);
    store.set(Model, store.get(Model).filter((doc) => !gone.includes(doc)));
    return { deletedCount: gone.length };
  };
  Model.prototype.save = async function save() {
    await this.validate();
    if (!store.get(Model).includes(this)) store.get(Model).push(this);
    return this;
  };
}

export const add = (Model, values) => {
  const doc = new Model({ createdAt: new Date(), ...values });
  store.get(Model).push(doc);
  return doc;
};
export const reset = () => {
  store.forEach((docs) => docs.splice(0));
  events.length = uploads.length = 0;
};

export const events = [];
const io = { in: () => ({ socketsLeave() {} }), to: (rooms) => ({ emit: (name, payload) => [rooms].flat().forEach((room) => events.push({ room, name, payload })) }) };
setIO(io);

export const uploads = [];
cloudinary.uploader.upload = async (data, options) => {
  uploads.push(options);
  return { public_id: `${options.folder}/abc`, format: 'jpg', bytes: 10, secure_url: 'https://res.cloudinary.com/test/image/upload/v1/abc.jpg' };
};

export const call = async (handler, user, { params = {}, body = {} } = {}) => {
  const reply = { code: 200 };
  const res = {
    status(code) {
      reply.code = code;
      return res;
    },
    json(value) {
      reply.body = JSON.parse(JSON.stringify(value));
      return res;
    },
  };
  await handler({ user, params, body, query: {}, app: { get: () => io } }, res, (error) => {
    throw error;
  });
  return reply;
};

export { io, Trip, User, Emergency, LocationLog, Notification, Incident, SafetyZone, GuardianRequest };
