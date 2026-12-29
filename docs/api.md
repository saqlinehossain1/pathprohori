# API reference

All routes begin with `/api` and use JSON. In development the server is at `http://localhost:5000`.

- [Basics](#basics)
- [Accounts](#accounts)
- [Guardians](#guardians)
- [Rides](#rides)
- [Alarms](#alarms)
- [Alerts](#alerts)
- [Dangers](#dangers)
- [Safety zones](#safety-zones)
- [Places, pictures, assistant and health](#places-pictures-assistant-and-health)
- [Live events](#live-events)

## Basics

### Sign-in

Signing in or up returns a `token`, which works for 30 days. Send it with every request that needs sign-in:

```http
Authorization: Bearer <token>
```

In the tables, **Who** means:

| Who | Meaning |
|---|---|
| Public | No sign-in |
| Signed in | Any account |
| Owner | The person the ride, alarm or report belongs to |
| Watcher | A guardian chosen by that person, an operator or an admin |
| Staff | Operators and admins |

### Errors

An error has a `message` for people. Some also have a `code` for the app, or `retryAfter` in seconds.

```json
{ "message": "Set your alarm PIN first.", "code": "NO_PIN" }
```

| Status | Meaning |
|---|---|
| 400 | Something in the request is missing or wrong |
| 401 | Sign in again (`SIGNED_OUT`) |
| 403 | Not allowed, or the account password is needed (`PASSWORD_NEEDED`, `WRONG_PASSWORD`) |
| 404 | Not found |
| 409 | Not possible now, for example `NO_PIN` or `ALARM_OPEN` |
| 413 | Too large |
| 429 | Too many requests or wrong tries |
| 500, 502, 503 | The server or a service behind it is not working |

Requests can be 1 MB large. Picture and evidence routes accept 15 MB.

### Request limits

| Route | Limit |
|---|---|
| Sign in | 10 in 10 minutes for one address and email, 200 for one address |
| Sign up | 30 an hour for one address |
| Find a person | 20 in 10 minutes |
| Guardian requests | 10 an hour |
| Guardian links | 60 a minute for one address |
| Pictures | 30 in 10 minutes |
| Assistant | 15 a minute |
| Places | 60 a minute |
| Alarm triggers | 60 a minute |

## Accounts

| Method and path | Who | Purpose |
|---|---|---|
| `POST /auth/register` | Public | Make an account: `name`, `email`, `password` (8 or more), `phone`, `role`, `gender`. Only `commuter` and `guardian` are accepted as roles |
| `POST /auth/login` | Public | `email`, `password`. Returns the profile and token |
| `GET /auth/me` | Signed in | Own profile |
| `PUT /auth/profile` | Signed in | Change details, relationship of guardians, phrase and PIN. The phrase and PIN need `currentPassword` |
| `POST /auth/password` | Signed in | `currentPassword`, `newPassword`. Signs out every other phone. Without `newPassword` it only signs them out |
| `GET /auth/search-users?q=` | Signed in | Find one person by full email or phone number |
| `POST /auth/safety-status` | Signed in | SOS button: `safetyStatus` (`SAFE` or `UNSAFE`), optional `latitude`, `longitude`, `address` |
| `GET /auth/push-key` | Signed in | Public key for push |
| `POST /auth/subscribe-push` | Signed in | Add this phone: `subscription` |
| `POST /auth/unsubscribe-push` | Signed in | Remove this phone: `endpoint` |

## Guardians

| Method and path | Who | Purpose |
|---|---|---|
| `GET /guardians` | Signed in | `sent`, `received` and `watching` |
| `POST /guardians/requests` | Signed in | Ask someone. With an account: `userId`. Without one: `name` and `phone`, which returns `linkId` for `/guardian/:token`. Both take `relationship` |
| `POST /guardians/requests/:id/answer` | The person asked | `accept`: `true` or `false` |
| `DELETE /guardians/requests/:id` | Sender | Take a request back, or hide a no |
| `DELETE /guardians/watching/:id` | Guardian | Stop watching over this commuter |
| `GET /guardians/link/:token` | Public | What the link page shows |
| `POST /guardians/link/:token` | Public | Answer through the link: `accept` |

## Rides

| Method and path | Who | Purpose |
|---|---|---|
| `POST /trips` | Signed in | Start a ride: `vehicleType`, `destination`, coordinates and vehicle details. Needs an alarm PIN |
| `GET /trips/active` | Signed in | The running ride |
| `GET /trips/history` | Signed in | Finished rides of the last 48 hours |
| `POST /trips/:id/heartbeat` | Owner | Sign of life: `latitude`, `longitude`, `batteryLevel`, `trackingMode` |
| `POST /trips/:id/coordinates/batch` | Owner | Locations saved without internet: `points[]` with `lat`, `lng`, `timestamp`, `trackingMode` |
| `PATCH /trips/:id/safety-status` | Owner | Mark the ride `SAFE` or `UNSAFE` |
| `POST /trips/:id/safety-check/respond` | Owner | Answer "Are you OK?" |
| `PUT /trips/:id/complete` | Owner | End the ride. With an open alarm it needs `pin` |
| `GET /trips/track/:token` | Public | Live page data. An ended link returns `valid: false` with a `reason` |

## Alarms

> These routes send real messages when the server has real message accounts.

| Method and path | Who | Purpose |
|---|---|---|
| `POST /trips/:id/trigger-panic` | Owner | Full alarm for a ride: `latitude`, `longitude`, `locationAt`, all optional |
| `POST /emergency/trigger` | Signed in | Full alarm without a ride, with the same fields |
| `POST /trips/:id/battery-emergency` | Owner | Battery almost empty. The token may be in the body, because the browser sends this as a beacon |
| `POST /trips/:id/deactivate-alarm` | Owner | End the alarm of a ride: `pin`, and `finishJourney` to end the ride too |
| `PUT /trips/:id/cancel-panic` | Owner | Older name of the route above |
| `PUT /emergency/resolve` | Owner | End alarms with `pin`, also without a ride |
| `GET /emergency` | Signed in | The newest 50 alarms this person may see |
| `PUT /emergency/:id/resolve` | Watcher | Close one alarm or warning |
| `POST /emergency/:id/evidence/photo` | Owner | Add a photo: `image` as a data URL, `sequenceIndex` |
| `POST /emergency/:id/evidence/audio` | Owner | Add sound: `audio` as a data URL, `durationSec` |
| `PUT /emergency/:id/evidence/status` | Owner | State of the recording |
| `GET /emergency/:id/evidence` | Watcher | Links that end after one hour |

The four evidence routes also exist under `/trips/:id/evidence`.

A trigger answers with what was sent:

```json
{
  "emergencyId": "...",
  "locationSource": "LIVE",
  "delivery": { "guardians": 2, "sms": 2, "call": 2, "email": 1, "push": 1, "pending": false }
}
```

`POST /emergency/trigger` puts the id in `emergency.id` instead of `emergencyId`.

## Alerts

| Method and path | Who | Purpose |
|---|---|---|
| `GET /notifications?limit=&before=` | Signed in | Own alerts, newest first. 30 by default, 50 at most |
| `PATCH /notifications/read` | Signed in | Mark several as read: `ids[]` |
| `PATCH /notifications/:id/read` | Receiver | Mark one as read |
| `PATCH /notifications/:id/resolve` | Receiver | Mark one as ended |

## Dangers

| Method and path | Who | Purpose |
|---|---|---|
| `GET /incidents` | Public | All reports that have not expired |
| `GET /incidents/:id` | Public | One report with its comments |
| `POST /incidents` | Signed in | `title`, `description`, `locationName`, `latitude`, `longitude`, `severity`, `imageUrl`, `durationHours` (1 to 168) |
| `PUT /incidents/:id` | Owner or staff | Edit |
| `DELETE /incidents/:id` | Owner or staff | Delete with its picture |
| `POST /incidents/:id/vote` | Signed in | `voteType`: `up` (still there) or `down`. The same vote again removes it |
| `POST /incidents/:id/upvote` | Signed in | Older name of the route above |
| `POST /incidents/:id/comments` | Signed in | Add a comment: `text`, `imageUrl` |
| `PUT` or `DELETE /incidents/:id/comments/:commentId` | Author or staff | Edit or delete a comment |
| `POST /incidents/:id/comments/:commentId/vote` | Signed in | Like or dislike |
| `POST /incidents/:id/comments/:commentId/reply` | Signed in | Reply |
| `PUT` or `DELETE /incidents/:id/comments/:commentId/replies/:replyId` | Author or staff | Edit or delete a reply |
| `GET /incidents/export/high-severity` | Staff | Serious reports as data: `area`, `severity`, `limit` |
| `GET /incidents/:id/pdf` | Staff | One report as a PDF |

## Safety zones

| Method and path | Who | Purpose |
|---|---|---|
| `GET /safety-zones` | Signed in | Zones that are active and verified |
| `POST /safety-zones` | Staff | `name`, `latitude`, `longitude`, `radiusMeters`, `zoneType`, `severity`, `verificationStatus`, `activeFrom`, `expiresAt` |
| `PATCH /safety-zones/:id` | Staff | Change a zone |

A new zone is `PENDING`. It starts to work when its `verificationStatus` is `VERIFIED`. The app has no page for zones yet, so they are managed through these routes.

## Places, pictures, assistant and health

| Method and path | Who | Purpose |
|---|---|---|
| `GET /geocode/search?q=&limit=` | Signed in | Places in Bangladesh |
| `GET /geocode/reverse?lat=&lng=` | Signed in | The address of a point |
| `POST /upload` | Signed in | `image` as a data URL, up to 10 MB. Returns `url` and `public_id` |
| `POST /upload/delete` | Signed in | Delete an own picture: `url` |
| `POST /chat` | Signed in | `message` (up to 1,500 characters), optional `history`, `lat`, `lng`. Returns `reply` and `suggestedActions` |
| `GET /health` | Public | `status: "ONLINE"` when the server runs |

## Live events

The live connection uses Socket.IO at the server's address.

### Sent by the app

| Event | Data | Purpose |
|---|---|---|
| `JOIN_USER_ROOM` | Sign-in token | Receive own events |
| `LEAVE_USER_ROOM` | None | Stop, for example when signing out |
| `JOIN_PUBLIC_TRACKING` | Token of the live link | Follow one ride |

### Sent by the server

| Event | To | Meaning |
|---|---|---|
| `EMERGENCY_ALERT_BROADCAST` | Watchers | Alarm of a ride, with all details |
| `EMERGENCY_ALERT` | Watchers | Alarm, also without a ride |
| `EMERGENCY_DURESS_ESCALATED` | Watchers | A silent PIN was used. Never sent to the commuter |
| `EMERGENCY_RESOLVED` | Watchers, commuter, live page | Alarm or warning ended |
| `EVIDENCE_CAPTURED` | Watchers | New photo or sound |
| `LOCATION_UPDATED`, `LOCATION_BATCH_RECEIVED` | Watchers | New locations |
| `TRACKING_LOCATION_UPDATE` | Live page | New location |
| `TRIP_STATUS_UPDATED` | Watchers, commuter, live page | State of a ride changed |
| `SIGNAL_LOSS_ALERT` | Watchers, commuter, live page | Lost signal |
| `SAFETY_WARNING` | Watchers | Any warning about a ride |
| `COMMUTER_FEELING_UNSAFE`, `COMMUTER_MARKED_SAFE` | Watchers | SOS button |
| `SAFETY_CHECK_REQUIRED`, `SAFETY_CHECK_RESOLVED` | Commuter | "Are you OK?" |
| `HAZARD_PROXIMITY_DETECTED`, `USER_SAFETY_STATUS_CHANGED` | Commuter | Near a verified danger |
| `GUARDIANS_CHANGED` | Both people | Load the guardians again |

Events to a live page contain only the ride's id, state and time, or a location. After a silent PIN, the commuter's phone gets no event about it.
