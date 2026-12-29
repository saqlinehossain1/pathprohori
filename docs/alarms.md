# Alarms

The most important part of the platform. Read this before you change anything that starts, sends or ends an alarm.

## Rules that never change

1. An alarm must never become harder to send. No missing PIN, location or setting may block it.
2. The app says what really happened. A message counts as sent only when the provider accepted it.
3. Only the people whom a commuter chose, plus operators and admins, hear about that commuter.
4. A second alarm of the same person never leaves an older one open after the right PIN.
5. Both kinds of PIN look the same on the phone. See [Silent PIN](#silent-pin).

## What starts an alarm

| Cause | `alertType` | App | Push | SMS | Call | Email | Live link |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Panic during a ride, by button or voice | `PANIC` | All | All | Guardians | Guardians | All | Yes |
| Voice alarm without a ride | `PANIC` | All | All | Guardians | Guardians | All | No |
| No answer after leaving the route | `ROUTE_DEVIATION` | All | All | All | All | All | Yes |
| No answer after a long stop | `UNEXPECTED_STOP` | All | All | All | All | All | Yes |
| Battery almost empty | `BATTERY_CRITICAL` | All | All | Guardians | No | Guardians | Yes |
| Silent PIN | `SILENT_DURESS` | All | During a ride | No new one | No new one | No new one | If there is a ride |

**All** means guardians, operators and admins. A silent PIN changes an alarm that was already sent. If that alarm never reached the server, the silent PIN sends a full alarm of its own.

These are warnings, not alarms. They need no PIN:

| Warning | App | Push |
|---|:-:|:-:|
| SOS, "I feel unsafe" | All | No |
| Lost signal | All | All, at most once in 15 minutes for each ride |
| Safety zone entered or left | All | No |
| Near a verified danger | All | No |

## From the button to the message

```mermaid
flowchart TD
  A[Panic button or voice phrase] --> B{10 seconds}
  B -->|Cancelled| X[Nothing is sent]
  B -->|Time is up| C[Find a position]
  C --> D{Ride running?}
  D -->|Yes| E[POST /api/trips/:id/trigger-panic]
  D -->|No| F[POST /api/emergency/trigger]
  E --> H[SMS, calls, email, push, app]
  F --> H
  H --> I[Phone shows what was sent]
  I --> J[Photos and sound]
```

- The phone tries three times, and once more when the internet returns.
- The server waits up to 8 seconds to count the accepted messages. The reply has `delivery` with the number of `guardians`, `sms`, `call`, `email` and `push`, and `pending: true` if some were still on their way.
- An alarm without a ride that is sent again within 2 minutes updates the first one.

### Which position is used

| `source` | Meaning |
|---|---|
| `LIVE` | Sent by the phone, at most 2 minutes old |
| `LAST_KNOWN` | The newest position known: from the phone, a location of the last 24 hours, or the start of the ride. Messages show its time |
| `NONE` | No position. The alarm is sent anyway and says so |

## States of a ride

```mermaid
stateDiagram-v2
  [*] --> ACTIVE
  ACTIVE --> SIGNAL_LOST: silent for 2 minutes
  SIGNAL_LOST --> ACTIVE: phone is back
  ACTIVE --> EMERGENCY: alarm
  SIGNAL_LOST --> EMERGENCY: alarm
  EMERGENCY --> ACTIVE: PIN, or closed by a guardian
  EMERGENCY --> DURESS: silent PIN
  DURESS --> ACTIVE: real PIN, or closed by a guardian
  ACTIVE --> COMPLETED: arrived
  SIGNAL_LOST --> COMPLETED: arrived
  EMERGENCY --> COMPLETED: arrived, with PIN
```

A ride that the person ended after a silent PIN goes from `DURESS` to `COMPLETED` when a guardian closes the alarm.

## Ending an alarm

| Who | How | Result |
|---|---|---|
| Commuter | The alarm PIN | Every open alarm and warning of this person ends |
| Guardian, operator or admin | Close it in Alerts | That alarm ends, together with the open warnings of this person |

After five wrong PINs there is a wait of 30 seconds. It doubles with each further wrong PIN, up to 15 minutes. The count belongs to the account, so a second phone or a server restart does not clear it. The alarm stays on meanwhile.

## Silent PIN

Someone may be forced to turn an alarm off. A person can therefore have a second PIN. It looks as if it ends the alarm, but keeps it open and tells the people watching that the person is under threat.

Everyone who changes this code must keep these rules:

- The phone must look identical after both PINs: the same words, colours, timing, sound and movement.
- Both replies have the same form and take the same time, at least 1.2 seconds.
- No page or reply on the commuter's phone may say that a second PIN exists or was used.
- `toOwnerTrip()` must clean every ride that goes back to its owner. It also removes evidence.
- Public live pages show such an alarm like any other one.
- Messages about it must tell people **not** to call the person.

`server/test/pins.test.mjs` and `server/test/access.test.mjs` check these rules.

## Evidence

After a full alarm the phone takes three photos, at most 640 pixels wide, and records five seconds of sound. A voice alarm uses only the permissions that were already given, because a question on the screen would reveal it. Recording never delays the alarm, and an alarm without recordings is still complete.

## Testing safely

Alarms use real services and real people. Use the automated tests or the pages in `client/prototypes/`, which use sample data. Do not press Panic, SOS or say a phrase in an app that is connected to the live database.
