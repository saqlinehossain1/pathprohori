# Features

What Path Prohori does and the exact rules behind it. The numbers come from the code. When a rule changes there, change it here too.

## Accounts and roles

| Role | How to get it | Can do |
|---|---|---|
| Commuter | Sign up | Log rides, send alarms, report dangers, choose guardians |
| Guardian | Sign up | Everything a commuter can. Commuters and guardians can both watch over someone |
| Operator | Given by the team | See and close every alarm, manage every danger report, export PDF reports, manage safety zones |
| Admin | Given by the team | The same access as an operator |

Nobody can choose the operator or admin role when signing up. Operators and admins see no SOS or Panic button.

## Guardians

- A commuter can have up to **three** guardians. Requests that are still waiting count too.
- A person is found only by their full email address or full phone number.
- Someone becomes a guardian only after saying yes. Until then they get no alarms.
- Someone without an account gets a personal link. The commuter sends the link, and the person answers in any browser. They then receive SMS and calls.
- After a no, the same person with an account can be asked again after 24 hours.
- A guardian can stop at any time. The commuter is told, so that nobody counts on them.

## Dangers

- Anyone signed in can report a danger with a place, a level, a note and a photo.
- A report stays for the time its author chose: 24 hours by default, 7 days at most.
- Others can say whether it is still there, comment and reply.
- With **10** confirmations a report becomes verified.
- The list shows the nearest dangers first and can be narrowed to 5 km.
- Authors can edit and delete their own reports and comments. Operators and admins can do this for all of them.

## Rides

- A ride holds the vehicle, number plate, colour, photo, driver notes, start and destination.
- Starting a ride needs an alarm PIN, because the PIN is what ends an alarm later. An SOS never needs one.
- Starting a new ride closes an older one that was left open. A ride with an open alarm must be ended with the PIN first.
- While the app is running, the phone sends its location every **30 seconds**, or every **15 seconds** when the person is marked unsafe or an alarm is on.
- Without internet the phone stores the locations and sends them when it is connected again.
- Each ride has a live link that opens without an account. It ends on arrival, or after **4 hours** without a sign from the phone. It stays open while an alarm is on.
- Ending a ride without an alarm needs no PIN.
- The **Arrival alarm** starts the Panic countdown when its time is up. It runs only while the ride page is open.

## Automatic checks during a ride

The server looks at running rides every 15 seconds.

| Check | Rule | What happens |
|---|---|---|
| Left the route | More than 150 m from the planned road for 30 seconds | "Are you OK?" on the phone |
| Unexpected stop | Within 20 m for 5 minutes | "Are you OK?" on the phone |
| No answer | 2 minutes without an answer | Full alarm to guardians, operators and admins |
| Lost signal | Nothing from the phone for 2 minutes | A warning in the app and by push. No SMS or call |
| Battery almost empty | 5% or less, in browsers that share the battery level | Alarm in the app, by push, SMS and email. No call |
| Near a verified danger | Within 100 m of a verified danger with a high level | The person is marked unsafe, and a warning appears in the app |
| Safety zone | Entering or leaving a verified zone | A warning in the app. Entering marks the ride unsafe |

A lost signal rings phones at most once every 15 minutes for the same ride. A new warning about the same safety zone waits 15 minutes as well.

## SOS, Panic and the voice alarm

These are three different actions.

| Action | Where | Countdown | What it sends |
|---|---|---|---|
| **SOS** | Every main page | 5 seconds | "I feel unsafe", inside the app only |
| **Panic** | During a ride | 10 seconds | The full alarm by SMS, call, email, push and in the app |
| **Voice alarm** | While the app is open and listening | 10 seconds, without sound | The same full alarm, also without a ride |

- Every countdown can be cancelled.
- A failed message is tried again. The Panic screen shows which messages really went out.
- The voice alarm is off until the person chooses a phrase of their own. The phrase can be tested without sending anything.
- A full alarm ends with the PIN, or when a guardian, operator or admin closes it.

[Alarms](docs/alarms.md) describes this in detail.

## Photos and sound

During a full alarm the phone takes up to three small photos and records about five seconds of sound, if the person allowed the camera and microphone. The files are stored locked. Only guardians, operators and admins can open them, through links that end after one hour. The phone that recorded them never shows them.

## Alerts

- Alerts appear live in the open app and stay in the Alerts page.
- Push notifications work on up to ten phones or browsers for each person.
- SMS, email and push are written in Bangla first and then English. Calls are in English.

## Ask Prohori

The assistant answers safety questions in English, Bangla or Banglish. It knows the current ride and nearby reports. It is told never to promise that a place is safe and to point to 999 in immediate danger. It cannot send an alarm.

## Reports for the police

Operators and admins can save danger reports as a PDF, for one area, a period of time and a level. The team hands the PDF over. The platform sends nothing to the police.
