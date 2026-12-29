<div align="center">
  <img src="client/public/logo.png" alt="Path Prohori logo" width="120" />
  <h1>Path Prohori</h1>
  <p><strong>A safety companion for daily rides in Bangladesh</strong></p>
  <p>
    <a href="https://pathprohori.netlify.app">Open the app</a> ·
    <a href="docs/user-guide.md">User guide</a> ·
    <a href="docs/architecture.md">Architecture</a> ·
    <a href="docs/api.md">API reference</a>
  </p>
</div>

Path Prohori watches over people who travel by CNG, rickshaw, bus or car. A commuter logs a ride, and the guardians they chose can follow it on a live map. If the ride leaves its route, stops for long or loses its signal, the platform reacts by itself. In an emergency it sends the alarm by SMS, phone call, email, push notification and inside the app.

It is a web app made for phones, with a Node.js server and a MongoDB database. It began as a course project for CSE471 (System Analysis and Design) at BRAC University, Group 4, Summer 2026.

> Path Prohori is not an emergency service and does not contact the police by itself. In immediate danger, call **999**.

## What it does

| When | What the platform offers |
|---|---|
| Before a ride | A map and list of dangers reported nearby, danger reports with photos, and vehicle details saved before getting in |
| During a ride | A live map for guardians, an "Are you OK?" check, and warnings for a lost signal or an almost empty battery |
| In an emergency | An SOS warning, a full Panic alarm, a voice alarm, and photos and sound recorded for the people who help |
| Any time | A safety assistant, guardian requests, and PDF reports for operators and admins |

[FEATURES.md](FEATURES.md) describes each feature with its exact rules.

## Quick start

You need Node.js 20 or newer, npm, and a MongoDB database. The project is developed on Node.js 24.

```bash
git clone https://github.com/saqlinehossain1/pathprohori.git
cd pathprohori
npm install
npm run install:all
```

Copy `server/.env.example` to `server/.env` and fill in at least `MONGO_URI` and `JWT_SECRET`. The server does not start without them. Then run:

```bash
npm run dev
```

| Part | Address |
|---|---|
| App | http://localhost:5173 |
| Server | http://localhost:5000 |
| Server check | http://localhost:5000/api/health |

Use a database and message accounts made for development. With real Twilio or email settings, an alarm on your own computer reaches real people. [Setup and deployment](docs/deployment.md) explains every setting.

## Trying the app

The sign-in page has two demo buttons, **Commuter** and **Guardian**. These accounts are shared by everyone, so do not store anything private in them and do not send alarms from them. Operator and admin accounts are not public, because they can see every open alarm.

## Documentation

| Document | For | Contents |
|---|---|---|
| [Complete documentation (PDF)](docs/handbook/Path-Prohori-documentation.pdf) | Everyone | The whole platform in one file, with pictures |
| [User guide](docs/user-guide.md) | Commuters, guardians, operators | How to set up and use the app |
| [Features](FEATURES.md) | Everyone | Each feature and its exact rules |
| [Architecture](docs/architecture.md) | Developers | Parts of the system, folders and main flows |
| [Alarms](docs/alarms.md) | Developers, operators | What starts an alarm, who gets it and how it ends |
| [Data model](docs/data-model.md) | Developers | Collections, states and how long data is kept |
| [API reference](docs/api.md) | Developers | All HTTP routes and live events |
| [Security and privacy](docs/security.md) | Developers, reviewers | Sign-in, access rules, limits and data use |
| [Setup and deployment](docs/deployment.md) | Maintainers | Settings, publishing and maintenance scripts |
| [Development](docs/development.md) | Developers | Tests, conventions and known limits |
| [Design rules](DESIGN.md) | Designers, developers | Colours, type, layout and motion |

## Technology

| Part | Built with |
|---|---|
| App | React 18, Vite 5, Tailwind CSS 3, React Router 6, Leaflet with OpenStreetMap, Axios, Socket.IO client, jsPDF |
| Server | Node.js, Express 4, Socket.IO, Mongoose 8, node-cron, JSON Web Tokens, bcrypt |
| Services | MongoDB Atlas, Cloudinary, Twilio, Resend, Web Push, Groq |
| Hosting | Netlify for the app, Render for the server |

## Team

| Name | Student ID | Role |
|---|---|---|
| [Md Saqline Hossain](https://github.com/saqlinehossain1) | 23101243 | Lead Developer |
| [Badrunnaher Pantho](https://github.com/badrunnaher-pantho) | 23101017 | Concept and UI/UX Designer |
| [Mehedi Hasan Shovon](https://github.com/Shovon8054) | 22201850 | Emergency Features Developer |
| [Jamshedul Alam Khan Hridoy](https://github.com/JAMSHED6) | 22201680 | Ride Safety Developer |

## Licence

This project was developed for the CSE471 course at BRAC University. The repository has no open-source licence, so ask the team before you reuse the code.
