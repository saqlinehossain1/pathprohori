# Setup and deployment

- [Settings](#settings)
- [Outside accounts](#outside-accounts)
- [Publish the server](#publish-the-server-on-render)
- [Publish the app](#publish-the-app-on-netlify)
- [Check after publishing](#check-after-publishing)
- [Maintenance scripts](#maintenance-scripts)
- [Problems](#problems)

[README.md](../README.md#quick-start) shows how to run the project on your own computer.

## Settings

### Server

Locally these are in `server/.env`. On the host they are environment variables. `server/.env.example` is a template.

| Name | Needed for | Notes |
|---|---|---|
| `MONGO_URI` | **Starting** | MongoDB connection string |
| `JWT_SECRET` | **Starting** | Long random text. Changing it signs everyone out |
| `CLIENT_URL` | Links in messages and allowed sites | Address of the app without a slash at the end. Use **one** address, because the links in SMS and email are built from it |
| `PORT` | | 5000 by default. The host sets it |
| `CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Pictures and recordings | |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` | SMS and calls | Instead of the token: `TWILIO_API_KEY` and `TWILIO_API_SECRET` |
| `TWILIO_WHATSAPP_NUMBER` | Copy of the SMS on WhatsApp | Optional. Not sent without it |
| `RESEND_API_KEY`, `RESEND_FROM` | Alarm emails | The sender needs a domain that Resend has verified |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Push | A new key pair ends every existing subscription |
| `GROQ_API_KEY`, `GROQ_MODEL` | Assistant | Model by default: `openai/gpt-oss-20b` |
| `SEED_DB` | Sample data | `true` adds demo accounts and reports. Never use it on the live database |

If a message service has no settings, its messages are not sent. The other channels still work, and the app does not count them as sent.

Make a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Make a push key pair, in the `server` folder:

```bash
npx web-push generate-vapid-keys
```

### App

Set these before building. They become part of the public app, so never put a secret here.

| Name | Value |
|---|---|
| `VITE_API_URL` | Address of the server, without `/api` |
| `VITE_SOCKET_URL` | Address of the server |

Neither is needed for local development.

## Outside accounts

| Service | What to check |
|---|---|
| MongoDB Atlas | A database user only for this app, and network access for the server |
| Twilio | A number that may send SMS and call in Bangladesh, with geographic permissions switched on. Trial accounts reach only verified numbers |
| Resend | A verified domain |
| Cloudinary | Enough space for pictures and recordings |
| Groq | A key with a spending limit |

## Publish the server on Render

1. Make a **Web Service** from the repository.
2. Root directory: `server`. Build command: `npm install`. Start command: `npm start`.
3. Add the settings above.
4. Health check path: `/api/health`.
5. Run exactly **one** instance. Live rooms and limits are in memory.

Use a plan that does not sleep. While the server sleeps, no ride is watched and an alarm has to wait for it to start.

## Publish the app on Netlify

`netlify.toml` has the build command, folder, redirects and security headers. Connect the repository, choose the `main` branch, and set the two `VITE_` values.

When a change touches both parts, publish the **server first** and then the app. Phones may still have the old app open, so the server must keep working with it.

## Check after publishing

These checks send no alarm:

1. `/api/health` answers with `ONLINE`.
2. Sign in with a test account and open Home, Dangers, Alerts and Profile.
3. Reload a page such as `/profile`. It must not show "not found".
4. The strip "No live connection" does not appear.
5. The server log shows no `[Settings]` message.

Test a real SMS, call and email only with test guardians who know about it.

## Maintenance scripts

Run these in the `server` folder. They use the database in `MONGO_URI`, so check which one it is first.

| Command | What it does |
|---|---|
| `node src/resetPassword.js person@example.com` | Gives one account a new random password and shows it once |
| `node src/movePins.js` | Counts accounts whose PIN is still in the old form. Changes nothing |
| `node src/movePins.js --save` | Moves those PINs into the protected form. Run it once after publishing |
| `node src/clearEmergencies.js` | **Closes every open alarm.** Only for test databases |
| `node src/clearIncidents.js` | **Deletes every danger report.** Only for test databases |

To make someone an operator or admin, let them sign up, then change `role` of their account in the database. There is no page for this, on purpose.

## Problems

| Sign | Likely reason |
|---|---|
| `[Settings] Missing: ...` and the server stops | `MONGO_URI` or `JWT_SECRET` is not set |
| `[MongoDB Error]` and the server stops | Wrong connection string, or the address is not allowed in Atlas |
| `EADDRINUSE` | Another program uses port 5000 |
| Browser shows a CORS error | `CLIENT_URL` does not match the address of the app |
| Alarm links open the wrong page | `CLIENT_URL` is wrong, has several addresses or ends with a slash |
| `[SMS] Not sent` | Twilio settings, permissions or credit |
| Everyone is signed out | `JWT_SECRET` changed |
| 502 from Render | The service is starting, has crashed or has no successful deploy. Look at its log |
