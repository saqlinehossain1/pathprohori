# Data model

The database is MongoDB, used through Mongoose. The files in `server/src/models/` are the source for every field. This page explains how they fit together.

```mermaid
erDiagram
  USER ||--o{ TRIP : takes
  USER ||--o{ EMERGENCY : raises
  USER ||--o{ INCIDENT : reports
  USER ||--o{ GUARDIAN_REQUEST : sends
  USER ||--o{ NOTIFICATION : receives
  USER }o--o{ USER : "is guardian of"
  TRIP ||--o{ LOCATION_LOG : has
  TRIP ||--o{ EMERGENCY : "may have"
  USER ||--o{ SAFETY_ZONE : creates
```

## Collections

### User

| Field | Meaning |
|---|---|
| `name`, `email`, `phone`, `gender`, `avatarUrl` | Profile. `email` is unique |
| `role` | `commuter`, `guardian`, `operator` or `admin` |
| `password`, `normalPin`, `fakePin` | Stored as bcrypt hashes. PINs are never sent to a phone |
| `safetyPin`, `duressPin` | Old PIN fields, read only until `movePins.js` has moved them |
| `pinTries`, `passwordTries` and their `BlockedUntil` fields | Wrong tries and waiting times |
| `emergencyPhrase` | The voice phrase. Empty means that the voice alarm is off |
| `guardians[]` | Up to three people who said yes. `user` is missing for someone without an account |
| `pushSubscriptions[]` | Up to ten phones or browsers. `pushSubscription` is the older single field |
| `safetyStatus`, `safetyStatusChangedAt`, `safetyStatusLocation` | `SAFE` or `UNSAFE`, set by the SOS button |
| `signInsFrom` | Sign-ins made before this moment no longer work |

### Trip

| Field | Meaning |
|---|---|
| `user`, `vehicleType`, `numberPlate`, `vehicleColor`, `photoUrl`, `driverDescription`, `journeyNotes` | Who travels, and in what |
| `startingLocation`, `startCoords`, `destination`, `destinationCoords`, `plannedRoute` | From, to and the planned road |
| `status` | `ACTIVE`, `SIGNAL_LOST`, `EMERGENCY`, `DURESS` or `COMPLETED` |
| `duressView` | What the owner's phone shows while the status is `DURESS` |
| `emergencySource` | `PANIC`, `BATTERY_CRITICAL`, `ROUTE_DEVIATION` or `UNEXPECTED_STOP` |
| `lastHeartbeatAt` | The last sign from the phone |
| `safetyCheck`, `safetyCheckHistory` | The open "Are you OK?" question, and earlier ones |
| `trackingToken`, `trackingActive`, `trackingExpiresAt` | The live link |
| `zoneStates`, `hazardStates` | Which zones and dangers the phone is in, so that a warning is not repeated |
| `evidence` | Photos and sound |

### LocationLog

One point of a ride: `trip`, `user`, `location` (GeoJSON), `batteryLevel`, `trackingMode` and `recordedAt`. `recordedAt` is when the phone was there. `createdAt` is later for points that were saved without internet.

### Emergency

One alarm: `user`, `trip`, `location` with its `source`, `alertType`, `severity`, `status` (`ACTIVE` or `RESOLVED`), `triggeredAt`, `resolvedAt`, `trackingToken` and `evidence`.

### Incident

One danger report: `title`, `description`, `locationName`, `location`, `severity`, `reportedBy`, `imageUrl`, `upvotes`, `downvotes`, `isVerified`, `expiresAt` and `comments[]` with `replies[]`. Levels are `High Alert`, `High Severity`, `Med Severity` and `Low Severity`.

### Notification

One warning for one receiver: `recipientId`, `senderId`, `tripId`, `notificationType`, `title`, `message`, `location`, `isRead`, `resolvedAt` and `expiresAt`.

### GuardianRequest

`from`, `to`, `relationship` and `status` (`waiting`, `accepted`, `refused` or `stopped`). For someone without an account it has `name` and `phone`, and its id is the secret part of the link.

### SafetyZone

An area with `name`, `center`, `radiusMeters` (25 to 50,000), `zoneType`, `severity`, `verificationStatus`, `activeFrom`, `expiresAt` and `enabled`. Only verified, enabled zones are used.

> Coordinates in GeoJSON fields are written as `[longitude, latitude]`. Other fields use `lat` and `lng`, or `latitude` and `longitude`.

## How long data is kept

| Data | Deleted |
|---|---|
| Rides and their locations | 48 hours after the start. A ride with an open alarm stays until the alarm is closed |
| Danger reports and their pictures | At the time chosen by the author, at most 7 days after the report |
| Warnings | 7 days after they were made, or 48 hours after they ended |
| Closed alarms with photos and sound | 7 days after closing |
| Open alarms | Not until they are closed |
| Accounts and guardian requests | Not automatically |

`privacyCron.js` deletes them together with files at Cloudinary. MongoDB also has time indexes on `expiresAt` for rides, locations, alarms, reports and warnings.
