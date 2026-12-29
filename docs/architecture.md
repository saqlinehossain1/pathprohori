# Architecture

Path Prohori has two programs in one repository: a React app in `client/` and a Node.js server in `server/`. They talk over HTTP and a live Socket.IO connection.

```mermaid
flowchart LR
  subgraph Phones
    C[Commuter app]
    G[Guardian or operator app]
    L[Live link in any browser]
  end
  S[Node.js server<br/>Express and Socket.IO]
  DB[(MongoDB)]
  C -->|HTTP and live events| S
  G -->|HTTP and live events| S
  L -->|HTTP and live events| S
  S --> DB
  S --> CL[Cloudinary<br/>photos and sound]
  S --> TW[Twilio<br/>SMS and calls]
  S --> RE[Resend<br/>email]
  S --> WP[Web Push]
  S --> GQ[Groq<br/>assistant]
  S --> MAP[Place search and OSRM<br/>addresses and roads]
```

The app also loads map pictures from OpenStreetMap, and asks place search and OSRM services directly.

## Main decisions

- **The server decides.** Checks for a lost signal, a wrong route or a long stop run on the server, so a phone that is off or broken still leads to a warning.
- **One list of listeners.** Everything about a person goes through `alertAudience.js`: the guardians they chose, plus operators and admins.
- **An alarm goes out even when parts fail.** Each message is sent on its own. A failed database write, email or address lookup does not stop the others.
- **Say what is known.** A position is marked as live, last known or missing. Messages count as sent only when the provider accepted them.
- **One server process.** Live rooms, request limits and small caches are in memory. See [known limits](development.md#known-limits).

## Repository

```text
pathprohori/
├── client/
│   ├── public/            Icons, brand pictures, service worker for push
│   ├── prototypes/        Screens with sample data, safe to press
│   └── src/
│       ├── main.jsx       Chooses FullApp, or TrackingApp for shared links
│       ├── App.jsx        Routes and page frame
│       ├── api/           One file for each group of server routes
│       ├── components/    Grouped by area: home, journey, alerts, setup, voice ...
│       ├── context/       Shared state, listed below
│       ├── hooks/         Behaviour used by pages and components
│       ├── pages/         One file for each page
│       ├── services/      Live connection, place search, evidence, offline queue, PDF
│       ├── styles/        Design tokens
│       └── utils/         Small helpers without React
├── server/
│   ├── src/
│   │   ├── server.js      Start, routes and live connections
│   │   ├── config/        Database, settings, allowed sites, Cloudinary, sample data
│   │   ├── controllers/   What each route does
│   │   ├── middleware/    Sign-in check, request limits, errors
│   │   ├── models/        MongoDB collections
│   │   ├── routes/        Addresses and their checks
│   │   ├── services/      Alarms, monitors, messages, guardians
│   │   └── *.js           Maintenance scripts, run by hand
│   ├── test/              Automated tests
│   └── qa_*.mjs           Older scripts that need a running server
├── docs/                  This documentation
├── DESIGN.md              Design rules
├── FEATURES.md            Feature rules
└── netlify.toml           Hosting of the app
```

## App

### Pages

| Path | Page | Sign-in |
|---|---|---|
| `/` | Home with map | Yes |
| `/log-journey` | Start and follow a ride | Yes |
| `/live-danger-feed` | Dangers | Yes |
| `/incident/:id` | One danger with comments | Yes |
| `/notifications` | Alerts | Yes |
| `/voice-settings` | Voice alarm | Yes |
| `/profile` | Profile, guardians, PIN | Yes |
| `/about` | About the platform | No |
| `/login`, `/register` | Sign in and sign up | No |
| `/track/:token` | Live page of one ride | No, the link is the key |
| `/guardian/:token` | Answer a guardian request | No, the link is the key |

`/track` and `/guardian` load a much smaller app, so a link in an alarm opens faster on a weak connection.

### Shared state

| Context | Holds |
|---|---|
| `AuthContext` | The signed-in person and the sign-in token |
| `SocketContext` | The live connection, the running ride and the newest alarm |
| `RideTrackingContext` | Sends locations on every page and answers safety checks |
| `VoiceContext` | Listening, the countdown, sending the alarm and the PIN |
| `NotificationContext` | Alerts and the number of unread ones |
| `GuardianContext` | Guardian requests |
| `FeedbackContext` | Short messages on the screen |

## Server

A request passes the headers, the allowed-site check, the sign-in check (`protect`), a request limit where there is one, and then the controller.

| Service | Job |
|---|---|
| `alertAudience` | Who may hear about a person, and live events to them |
| `sosService` | Finds the best position, raises an alarm without a ride, counts sent messages |
| `emergencyBroadcaster` | Sends alarms that nobody pressed |
| `emergencyEscalationService` | Puts a ride into the alarm state |
| `alarmEndService`, `alarmPinService`, `duressViewService` | End an alarm, check PINs, decide what the owner's phone shows |
| `alarmWords` | The words of all alarm messages |
| `heartbeatService`, `routeMonitorService`, `geofenceService` | Lost signal, route and stops, zones and dangers |
| `liveLinkService` | Opens, extends and closes live links |
| `evidenceService`, `pictureService` | Alarm recordings, ordinary pictures |
| `guardianRequestService`, `personSearch` | Requests, links and finding a person |
| `twilioService`, `emailService`, `pushService` | The message providers |
| `signInService`, `tryLimit` | Tokens, and waiting times after wrong secrets |
| `privacyCron` | Deletes old data |

### Background jobs

| Job | How often |
|---|---|
| Lost signal check | 15 seconds |
| Route, stop and unanswered check | 15 seconds |
| Delete expired danger reports and their pictures | 5 minutes, and at start |
| Delete old rides, locations, alerts and closed alarms | 15 minutes, and at start |

## A ride from start to end

```mermaid
sequenceDiagram
  participant P as Commuter's phone
  participant S as Server
  participant G as Guardian
  P->>S: POST /api/trips
  S-->>P: Ride with live link
  S->>S: Look up the road
  loop Every 30 seconds, or 15 in danger
    P->>S: POST heartbeat with location
    S-->>G: LOCATION_UPDATED
  end
  S->>S: Far from the road for 30 seconds
  S-->>P: SAFETY_CHECK_REQUIRED
  alt Answered within 2 minutes
    P->>S: POST safety-check/respond
  else No answer
    S-->>G: SMS, call, email, push and app alarm
  end
  P->>S: PUT complete
  S-->>G: TRIP_STATUS_UPDATED
```

Without internet the phone keeps its points in IndexedDB. They are sent in order, up to 500 at a time, and removed from the phone only after the server has answered.
