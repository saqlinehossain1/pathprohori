# Development

[README.md](../README.md#quick-start) has the first steps, and [Architecture](architecture.md) shows where things are.

## Commands

| Command | Folder | Does |
|---|---|---|
| `npm run dev` | Root | Starts the server and the app |
| `npm run dev:server`, `npm run dev:client` | Root | Starts one of them |
| `node --test` | `server` | Runs all automated tests |
| `npm run build` | `client` | Builds the app into `client/dist` |
| `npm run preview` | `client` | Shows the built app |

## Tests

The server tests use the test runner of Node.js. `server/test/fakes.mjs` replaces the database and every message service, so the tests need no settings and send nothing.

| File | Checks |
|---|---|
| `access.test.mjs` | Who may see, change and close rides, alarms and recordings |
| `accounts.test.mjs` | Sign-up, sign-in, search, pictures and limits |
| `alarms.test.mjs` | Safety checks, lost signal, battery, push and message words |
| `guardians.test.mjs` | Requests, links, answers and the limit of three |
| `pins.test.mjs` | PIN rules, waiting times and equal replies |
| `rides.test.mjs` | Dangers, old rides, live links and data that must be kept |

There are no automated tests for the app. Its screens are checked by hand in `client/prototypes/`, which show the real components with sample data. Start the app and open, for example, http://localhost:5173/prototypes/app/index.html.

The `server/qa_*.mjs` scripts are older. They need a running server and **write to the database** it uses, and some of them set off alarms. Never run them against the live database.

## Conventions

- Read [DESIGN.md](../DESIGN.md) before you change a screen. Use the design tokens, not colour values.
- Read [Alarms](alarms.md) before you change anything about alarms.
- Write the words of alarm messages only in `server/src/services/alarmWords.js`, in Bangla first and then English.
- Update a changing ride with a filter on its `status`, so that an alarm arriving at the same moment is not overwritten.
- Comments explain why something is done.
- Ask before you add a library.
- When a rule changes, change [FEATURES.md](../FEATURES.md) and the document about it in the same commit.

Commit messages follow the form `feat(client): ...`, `fix(server): ...` or `docs: ...`.

Before you push, run `node --test` in `server` and `npm run build` in `client`.

## Known limits

| Limit | Effect |
|---|---|
| It is a web app | Phones stop it in the background or when locked. Locations then stop, and guardians get a lost signal warning |
| Voice alarm | Works only while the app is open, in browsers with speech recognition, and with English letters |
| Battery alarm | Works only in browsers that share the battery level |
| Push | Support differs between browsers, mainly on iPhones |
| One server instance | Live rooms, limits and caches are not shared between instances |
| Free map services | Place search and road lookup can be slow or refuse requests. A ride without a known road has no route check |
| Forgotten password | No reset by email yet. The team uses a script |
| Safety zones | No page in the app yet |
| Operator and admin | Both roles have the same access today |

Parts that need real devices and accounts have not been fully tested yet: SMS, calls, email and push to real phones, and a whole ride with two people. Do this before anyone depends on the platform.
