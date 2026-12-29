# Security and privacy

Path Prohori handles live locations, phone numbers and recordings of people in danger. This page describes how they are protected.

## Sign-in

- Passwords have at least 8 characters and are stored as bcrypt hashes.
- A sign-in token lasts 30 days and is checked against the account on every request.
- Changing the password signs out every other phone and stops alerts on them. A person can also do only that.
- The PIN and voice phrase change only with the account password, so someone holding an open phone cannot replace them.
- After five wrong passwords in these forms, or five wrong PINs, there is a wait that grows from 30 seconds to 15 minutes.
- The server does not start without `JWT_SECRET` and has no spare value in the code.

## Who can see what

| Information | Commuter | Their guardians | Operators and admins | Anyone with the live link |
|---|:-:|:-:|:-:|:-:|
| Live location during a ride | Yes | Yes | Yes | Yes, until the link ends |
| Vehicle, number plate and ride notes | Yes | Yes | Yes | Yes |
| Name and phone number | Yes | Yes | Yes | Yes |
| Alarms | Own | Yes | Yes | Only that there is one |
| Photos and sound of an alarm | No | Yes | Yes | No |
| Ride history | Yes | No | No | No |

Choosing somebody as a guardian does not let you see anything about them. A guardian who leaves or is removed no longer sees that commuter's alarms.

**Treat a live link like a key.** Send it only to people whom you trust.

## Protection on the server

- Request limits protect sign-in, sign-up, search, uploads, the assistant and alarm routes. The [API reference](api.md#request-limits) lists them.
- Browsers may call the server only from the sites in `CLIENT_URL`.
- Search finds a person only by the full email or phone number and never shows the number.
- Uploaded pictures are checked, made smaller and saved again, which removes the location that phones write into photos. People can attach and delete only their own pictures.
- Alarm recordings are stored locked at Cloudinary. Each link is made for one viewer and ends after one hour.
- Error messages say nothing about the inside of the server.
- The app is published with a content security policy and cannot be shown inside another site. The published build writes nothing to the browser's console.

## Outside services

| Service | Gets |
|---|---|
| MongoDB Atlas | All stored data |
| Cloudinary | Pictures and alarm recordings |
| Twilio | Guardian phone numbers and the words of SMS and calls: name, place, vehicle and live link |
| Resend | Email addresses and the words of alarm emails |
| Push services of the browsers | Encrypted push messages |
| Groq | The question, recent messages of that chat, the person's name and role, the current ride and nearby reports |
| OpenStreetMap | The map area being looked at |
| Nominatim, Photon, BigDataCloud | Searched words and chosen points |
| OSRM | Start and end of a ride |
| Browser's speech service | In some browsers, sound from the microphone while the voice alarm listens |

The [data model](data-model.md#how-long-data-is-kept) shows how long data is kept.

## Rules for contributors

- Never commit a key, password or connection string. Keep them in `server/.env` or in the settings of the host.
- Never put operator or admin logins into the code, the sample data or the documentation.
- Send events and messages about a person only through `alertAudience.js`.
- Clean every ride that goes back to its owner with `toOwnerTrip()`.
- Add a test when you add a route: who may use it, and who may not.

## Report a problem

Please do not open a public issue for a security problem. Write to one of the [team members](../README.md#team) privately, and do not test on the accounts or alarms of real people.
