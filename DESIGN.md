# PathProhori design rules

Direction: **Bright blue**, chosen on 28 December 2026. Clear blue on a pale blue page, rounded cards of different sizes, and the logo's pinks for people and places. Made for phones.

The reference is `client/prototypes/app/`: the real app with sample data, safe to press. Where the preview and this file disagree, this file wins. When a design decision is corrected, add the rule and the reason to "Decisions" at the end.

## Who it is for

Someone alone in a CNG at night, phone in one hand, stressed, on a weak connection, possibly being watched. Every screen should answer, in this order: am I safe, what can I do, what is near me.

Character: calm, plain and local. It should read like good road signage, not a control room or a dashboard template.

## Principles

1. **Map first, but never map only.** The map shows where you are, your route and dangers. Time left, connection state, the main action and SOS must all work and stay readable before the map loads, or if it never does. Never cover the screen with a map spinner.
2. **One blue card.** The blue card holds what matters now and the one main action. Never two on a screen.
3. **SOS is always in the same place**: bottom right, in the thumb zone. Nothing may cover it.
4. **Say only what is known.** Show how old a location is. Never write "live" for an old or missing position, and never show an invented number.
5. **Quiet at night.** The dark theme is a real theme. No flashing or bright full-screen colour, except the SOS countdown the person started by button.

## Colour

Use tokens by role. No raw hex values in components. The values live in `client/src/styles/tokens.css` and reach Tailwind as `bg-page`, `text-muted`, `bg-primary text-primary-on` and so on.

| Token | Light | Dark | Use |
|---|---|---|---|
| `page` | `#EDF2FC` | `#0A0E1A` | Page, with a soft light at the top right (`page-light`) |
| `surface` | `#FFFFFF` | `#141B2E` | Cards, bar, chips |
| `tint` | `#E2EBFE` | `#242F4C` | Current tab, quiet icon squares |
| `ink` | `#0F1730` | `#EEF2FC` | Main text |
| `muted` | `#4C5878` | `#ACB9D4` | Secondary text |
| `line` | `#D4DDF0` | `#303C5C` | Dividers only |
| `edge` | `#6C7A9E` | `#7C8CB0` | Input borders |
| `primary` | `#1D4ED8` | `#80AEFF` | Main button, links, current tab, route, focus ring |
| `on-primary` | `#FFFFFF` | `#08122C` | Text on `primary` |
| `deep`, `deep-low` | `#1D4ED8`, `#0E34A4` | `#1E40A0`, `#102464` | The blue card (`surface-deep`), with white text |
| `logo-petal` | `#FDE6EC` | `#421C2E` | Guardians card, round button on the blue card |
| `logo-rose` | `#EE547A` | `#F5829E` | The logo's pink. Decoration only, too light for text |
| `logo-wine` | `#822645` | `#FFC4D4` | Destination pin, people, counts, text on `logo-petal` |
| `sos` | `#C4122F` | `#D3203D` | SOS and Call 999, with white text |
| `danger` | `#B3112B` | `#FF8A98` | Failure and danger words |
| `hazard` | `#F2B01E` | `#F2B01E` | Reported dangers |
| `on-hazard` | `#1C1300` | `#1C1300` | Text and icons on `hazard` |

Measured contrast (text needs 4.5, borders 3):

| Pair | Light | Dark |
|---|---|---|
| ink on surface | 17.71 | 15.29 |
| muted on surface | 7.06 | 8.68 |
| muted on page | 6.29 | 9.76 |
| muted on tint | 5.90 | 6.71 |
| muted on petal | 5.95 | 7.41 |
| wine on petal | 7.66 | 9.81 |
| primary on surface | 6.70 | 7.68 |
| primary on tint | 5.60 | 5.94 |
| on-primary on primary | 6.70 | 8.31 |
| white on the blue card | 6.70 | 9.15 |
| white on sos | 6.04 | 5.19 |
| danger on surface | 6.93 | 7.62 |
| on-hazard on hazard | 9.63 | 9.63 |
| edge on surface | 4.27 | 5.09 |

- **Red means danger or SOS.** Never use it for ordinary buttons, links, tabs, badges or decoration.
- **Blue means go.** It is the everyday action colour.
- **The logo's pinks mean people and places**: guardians, where a ride ends, counts. Never an error, and never next to SOS as a filled button.
- **Amber means a danger someone reported.** It always comes with a word or shape.
- Status is never shown by colour alone. Pair it with an icon and a word.
- **The logo is the owner's mark** (`client/public/brand/mark.webp`), shown with `components/common/Logo.jsx`. Never stretch, recolour or redraw it, and put no box behind it. It is made for light backgrounds: never place it on blue or red.
  - The name beside it is text in the page's own ink, "Path Prohori" with a space. Not the pink name from the brand pictures: the owner saw that it fights with the blue. Sign-in, create account, opening the app and the end of Profile add the Bangla line in the muted colour.
  - The full brand picture with the description is used only as the link preview (`brand/share.jpg`), on white and by itself.
  - Tab icons must be square. Tab titles come from `utils/tabTitle.js`: the page first, then the brand.
- **A photo fills its circle**: `object-cover object-[50%_25%]`. In a map mark also `!h-full !w-full scale-110`, because Leaflet sets `width: auto` on pictures there.
- Follow the device's light or dark setting, until the person uses the dark switch in More. Their choice is saved on the phone (`client/src/utils/theme.js`).

## Type

**Plus Jakarta Sans** for English and numbers, **Anek Bangla** for Bangla, because place names and number plates are in Bangla. The browser picks per letter; never set a font by hand. Fallback: `'Noto Sans Bengali', system-ui, sans-serif`.

| Style | Size / line | Weight | Use |
|---|---|---|---|
| Alert | 34 / 38 | 800 | "SOS sent" |
| Title | 22 / 29 | 700 | Page title, "14 min to ধানমন্ডি ২৭" |
| Lead | 18 / 26 | 600 | Search field, important buttons |
| Body | 16 / 24 | 400 | Text; 600 or 700 for row titles |
| Small | 14 / 20 | 400 | Secondary text |

- 14px is the smallest text. 12px is allowed only for the map credit. Inputs are at least 16px.
- Bangla needs room: never set line height below 1.3 on text that may be Bangla, and never letter-space small Bangla text.
- Sentence case. No all-capitals except "SOS".
- Times and counts use tabular figures.
- Long names wrap to two lines, then truncate with the full text available.

## Space, shape and depth

- Spacing steps: 4, 8, 12, 16, 20, 24, 32, 48. Page and sheet side padding is 20.
- Three radii only: **18** for buttons, inputs and chips, **28** for cards and the bar, **full** for the bar, SOS and round icon buttons.
- Side padding on phones is 16, the gap between cards 12.
- Three shadows, tinted blue: `shadow-raise` for cards, `shadow-float` for the blue card and anything over the map, `shadow-sheet` for the bar.
- Texture: faint street lines (`streets`) on the blue card and on empty map areas. Glass (`glass`) only on small things over the map, because blur is slow on cheap phones.
- No card inside a card. Prefer rows with dividers.
- Touch targets are at least 44px. Main buttons are 52px, urgent ones 60px. SOS is a 72px circle.

## Screen structure

**Phone**

- Header, 56px: logo (32px), name, Ask Prohori (the robot picture chosen by the owner, on a white disc in both themes) and mic state.
- Map card, about a third of the screen, with the status in a glass chip on it. A round button makes the map larger. On the small card a finger scrolls the page, not the map.
- The blue card below it, in reach of the thumb. Then cards two by two.
- Bottom bar: a floating white capsule, 64px high, 12px from the edges, with Home, Ride, Dangers and More as icons only: house, car, danger sign, three lines. Their names are there for screen readers. SOS is its own round button of the same height beside it, never inside it. The current tab has the same icon filled in and blue (`components/layout/TabIcons.jsx`). No glow, no shape behind it, no transition. The page fades out above the bar. Same names on the bar, sidebar and page title.
- More holds Alerts, Voice settings, Profile, About the platform, Ask Prohori, Call someone, Dark mode and Sign out. It opens above the bar and never over SOS.
- Page names and their order live in `client/src/components/layout/navigation.js`.
- Pages without a map (profile, forms) use the same bar, a plain `page` page and one title.

**Tablet and desktop**, from 768px:

- Left: a 96px rail with Home, Ride, Dangers, Alerts and More, label under icon. It is the phone bar turned on its side.
- Middle: status lines when there is something to say, then the page. The map is the main surface.
- Right: a 132px column with the mic, Ask Prohori and Call someone, and SOS in the bottom corner, the same place as on the phone. On map pages (redesigned from step 5 on) the cards move into a wider panel here, above SOS.
- Operators and admins have Home, Alerts, Dangers, Ride and More, and no SOS.
- No page header or footer. The page title is the page's own `h1`.

**Operators and admins** have no SOS button. The bar gives them their own tools.

## Home

One screen, one situation at a time. The most urgent wins: SOS on, marked unsafe, signal lost, ride running, then no ride. Which one is decided in `client/src/components/home/homeStatus.js`.

- The top chip (the panel heading from 768px) answers "am I safe right now?". The cards answer "what can I do?", then "what is near me?".
- No ride: "Where are you going?", up to two earlier places, guardians, dangers within 800 m. An earlier place only fills in the ride form. Nothing starts by itself.
- On the map the person is their own profile photo, or the first letter of their name when there is no photo. It is grey while the signal is lost.
- Every guardian has a line of their own with a photo or letter and a round call button. Without a saved number there is no button, and the line says so.
- Operators: open alerts first, on the map and in the list.
- If something is unknown, say so ("Location is off", "Could not load dangers"). Never use a default place, and never show "No dangers" when the list did not load.

### Ride

Built from the same parts as Home (`HomeView`, `HomePanel`), in `client/src/pages/LogJourney.jsx` and `client/src/components/journey/`.

- Before a ride: from and to on the blue card, then vehicle, minutes, and one closed "Plate and photo" card that says it is optional. "Start ride" stays in view above the bar.
- "From" is where the person is now, read again when the ride starts. Never fill in a made-up place.
- The road is drawn only when the map service returns one. Otherwise there is no line.
- Place search covers the page area, not the bar, so SOS stays in reach. A typed name without a point on the map is allowed, and says that the route cannot be checked.
- During a ride: the map card says the most pressing thing (signal lost, location off, low battery, late, or that the ride is on). Under it the blue card with the time and "I've arrived".
- The arrival alarm is off until the person turns it on. It is a switch, and says what happens when the time is up.
- "Are you OK?" is a blue card with one question, one button, the time left, and who is told without an answer. It sits above every other dialog and leaves SOS free. It speaks the time at 60, 30 and 10 seconds.
- The arrived screen is the same for every PIN the server accepts.

### Dangers

A road that starts where the person is, with each danger beside it, nearest first. In `client/src/pages/LiveDangerFeed.jsx` and `client/src/components/incidents/`.

- It needs no map, so it opens at once on a weak connection. The map opens only when asked for.
- **How bad:** shape, colour and word together. Red octagon "Serious", amber diamond "Take care", white circle with a dark ring "Minor". The same signs are on this page's map.
- The road has a mark at 1, 5 and 20 km. Without a location there are no distances and no marks: the newest come first, and the page says so.
- "Is it still there?" with Yes and No. The answer shows at once and is taken back, with a message, if it was not saved.
- "Confirmed by many people" means ten or more confirmations. Nobody on a team checks reports, so never say that.
- **Reporting:** what, then send. The kind fills in the title and how bad it is. The place is where the person was when they opened the form. Photo, note and time are optional and closed. The form covers the page area only, so SOS stays in reach.
- "Report a danger" is always in view, and only there.

**One report and its comments** (`IncidentDiscussion.jsx`): the blue card holds the sign, title, place and distance. "3 comments" in the list opens the page at the comments.

- One box to write, always at the bottom above the bar. It writes comments, replies and changes, and says which. Each keeps its own draft.
- "Reported this" marks the person who sent the report. Roles are "Guardian", "Operator" and "Admin", never "Verified": nobody checks them.
- A comment that was not sent stays in the box with the reason beside it.

### Alerts

Where people are, first. In `client/src/pages/Notifications.jsx` and `client/src/components/alerts/`.

- Active alerts: faces on the map with a red (alarm) or amber (warning) ring, and one card below for the person chosen on the map or in the row of names. Alarms come first, then the newest. All active alerts of one person share a card.
- The large button comes before the details, so it is in view on the smallest phone. It is Call, or "See where they are" without a number. For someone who may be forced it is Call 999, and nothing on the card calls their phone.
- A new alarm adds a face and a name. It never swaps the card that is being read.
- Everything else is under Earlier, by day, in quiet rows without warning colours. "New" marks what was not opened yet.
- Ending an alert asks first. Ending an alarm says that it ends for everyone; a warning ends on this person's list only.
- "No alerts yet" and "No active alerts" say what the list knows. Never say that everyone is safe. A list that did not load says so.

### Guardian requests

Nobody is a guardian before saying yes. In `components/alerts/GuardianAnswers.jsx`, `components/setup/GuardianForms.jsx`, `GuardianRequest.jsx` and `pages/GuardianLink.jsx`.

- Asking: the person found is shown as a blue profile card with "Send request". A number without an account gets a link, which the commuter sends. We never message a stranger ourselves.
- Being asked: the question rises from the bottom once, only on a quiet Home. Never during a ride, an alarm, an SOS countdown or a safety check. After "Decide later" it waits in Alerts, and More shows the number.
- Waiting people are pale with the word "Waiting" and count towards the three. Always say that they do not get the alarm yet. "Said no" and "Stopped" stay until they are put away.
- A guardian can stop at any time, in Alerts or with the same link. The commuter is told.
- The link page is Bangla first, shows only the end of the phone number, and opens without the rest of the app.

### Profile and Voice settings

What an alarm needs from this person. In `client/src/pages/ProfileSettings.jsx`, `VoiceSettings.jsx` and `client/src/components/setup/`.

- Profile: a large photo on the blue card, the guardians' faces on the petal card, then one tile each for the phrase, PIN, microphone and location. Voice settings: one large round button that practises, or that does the next missing thing first.
- A tile that is missing something has an amber edge and says "To do". A finished one has a blue tick. `utils/safetySetup.js` decides both.
- Both pages open the same forms. A form is in the address (`?open=pin`), so the phone's back button closes it. It covers the page area only, so SOS stays in reach.
- A form sends only what was changed. After a failure everything typed stays, with the reason beside the button.
- The phrase is never on the page. The old one shows only after a tap in its own form. New phrases need two English words, because listening cannot hear Bangla.
- The PIN form is the only place that speaks of a second PIN, behind "If someone makes you type it".
- Practice says "Only a test. Nobody is alerted." first, uses no red, and says that real voice SOS is paused meanwhile.

## Map

- OpenStreetMap tiles, toned down so our pins stand out.
  - Light: `saturate(.55) hue-rotate(-8deg) brightness(1.05)`
  - Dark: `invert(1) hue-rotate(180deg) saturate(.3) brightness(.82) contrast(.92)`
- Apply the filter to the tile layer only, never to pins or the route.
- You: blue dot with a white ring. Route: 6px `primary` line with an 11px `surface` outline. Destination: the wine pin from the logo (`utils/mapPins.js`). Reported danger: amber diamond with "!".
- Different severities need different shapes or labels, not only colours.
- Keep the person's position clear of the sheet and the top chip.
- "© OpenStreetMap" stays visible, at the bottom of the map.
- **Weak or no connection:** show `tint` in place of missing tiles and say "Map not loaded" with a retry. Everything in the sheet and bar keeps working.

## Components

- **Buttons:** filled `primary` (one per view), filled `sos` (SOS and Call 999 only), `tint` for secondary, plain text for the least important. A loading button keeps its width and says what it is doing (`loadingText`).
- **Rows:** icon, title, one line of detail, chevron if it opens something. At least 64px high.
- **Danger line:** amber square icon, what and how far, then age and number of confirmations.
- **Inputs:** label above, always visible. Error below, in words, with what to do.
- **Sheets and dialogs:** focus moves in and returns, Escape closes, except where closing would hide an active SOS.
- **Messages:** toasts for small results, inline text for errors. Never `alert()` or `confirm()`.
- **Empty states** say whether nothing exists or a filter is hiding it.
- **Icons:** lucide, 22px (28px in the phone bar), always with a label or accessible name. No emoji.

## SOS screens

- **SOS and Panic are two things.** SOS, in the bar on every page, means "I feel unsafe": after 5 seconds guardians and operators get a warning in the app, and the button becomes "I'm safe". It sends no SMS, call or push. Panic, next to "I've arrived" while a ride is on, means "something bad is happening": after 10 seconds the full alarm goes out by SMS, call and email, and only a PIN turns it off. The voice phrase does the same as Panic. Without a ride there is no Panic button (owner's decision, 29 Dec 2026).
- A second tap on SOS cancels it, but not within the first second, so a double tap does no harm. A warning that could not be sent says so and points to 999.
- **SOS countdown:** 5 seconds, shown in the button itself. **Panic countdown:** 10 seconds on a full red screen: a huge number, a dark layer rising from below, "Send now" and an 88px white Cancel at the bottom. Taps in the first 0.6 seconds do not count.
- After Panic is sent: a red header says what happened ("Alarm sent", "Alarm partly sent", "No guardian was reached"), with one tile each for SMS, call and email. White with a count means sent, an outline means not sent. Only what the server confirmed is shown. A failure is shown as a failure.
- Call 999 comes next, beside "Try again" or "Call <guardian>" when something went wrong. Then the PIN, high enough to stay above the phone's keyboard. It sends itself at the fourth digit, and every check takes at least 1.2 seconds, so the time gives nothing away.
- **Guardian alert:** full screen. Red header with photo, name and "needs help" (the name may be cut short, the rest never), then the map, place and time, vehicle and plate, photos and sound, Call, Open map, Call 999. An old place is never called live. If the person may be forced, there is no Call button. Making it smaller leaves a red line at the top of the page.
- If nothing could be confirmed, say so and offer "Try again" and Call 999.
- **PIN:** a normal 4-digit field. After any accepted PIN the screen behaves identically: same words, colour, timing and movement. Never mention a second, fake, silent or duress PIN outside its own settings screen, and never show the secret phrase by default.
- **Voice SOS is quiet:** no sound and no full-screen alarm. A white bar at the top gives 10 seconds: a ring with the number, "Updating map" and Undo. After sending it stays as "Map updated", or "Map not updated" when nobody could be reached. A tap opens the PIN; "Open full screen" there, or Panic, shows the red screen. Home keeps looking like a normal ride. No word on it, in it or after it speaks of an alarm, and it never causes a camera or microphone question.
- **Messages to guardians** (SMS, email, push): Bangla first, then English. What happened, what to do, the place, the time in Dhaka, the live link. No emoji, no capitals. If the person may be forced, the message says not to call them. Words: `server/src/services/alarmWords.js`.

## Motion

- 120 to 240ms (entrances up to 320ms), `cubic-bezier(.23, 1, .32, 1)`. Move only transform and opacity.
- Movement explains where something came from, such as a sheet rising. Cards arrive one after another once; a route draws itself once. The only endless movement is the soft ring around your position during a ride. No marquee. No mark sliding between tabs.
- With reduced motion on, changes are instant.

## Words

- Short, plain sentences for someone under stress. "Location sent 10 sec ago", not "Telemetry heartbeat".
- Buttons name the result: "I've arrived", "Turn off", "Call 999".
- Name people: "Ma and Rafi will see your ride", not "Guardians synced".
- Same word for the same thing everywhere: ride, guardian, danger report, alert, SOS.

## Assistant

Over the whole phone: four large tiles first, then one question with one large answer; earlier answers fold away below. The writing field takes the place of the tabs and SOS stays where the bar has it. The red "In danger now?" card is decided on the phone (`dangerWords.js`) and never waits for the server. Failures use our own words, never the server's.

## Speed

- The first words must never wait for another company's server. Fonts load beside the page, and the phone's own letters stand in until they come.
- A new page file that opens first must be named in `earlyFiles` in `client/vite.config.js`.
- Measured 29 Dec 2026 on a simulated slow phone (1.6 Mbit/s, CPU 6 times slower), Sign in: main content after 3.0 s, before 3.8 s. With a font server that does not answer for 8 s: first words after 2.9 s, before 10.5 s.
- Times of an hour or more are written "4 h 49 min" (`formatMinutes`).

## Public tracking page

For someone without an account, in a hurry (`pages/PublicLiveTracking.jsx`, `components/tracking/`, `hooks/usePublicRide.js`).

- One card answers first: the face, one sentence, how fresh it is, whom to call. Blue = on the way, amber = unsafe, no news or almost empty battery, red = alarm. Words for every state are in `rideWords.js`.
- In an alarm 999 comes before the person, and the page says a call may be heard. A duress alarm looks exactly like any other.
- Never blame the traveller's phone when this phone has no connection. Never say "arrived" unless the ride was ended normally.
- It opens without the rest of the app (`main.jsx` picks `TrackingApp` or `FullApp`), and the map loads after the answer.

## About the platform

One page for everyone, with or without an account (`pages/About.jsx`, words in `components/about/aboutContent.js`). In More, and at the foot of Sign in.

- It says only what the app really does. When a feature changes, change it there too.
- It never mentions a second PIN or the phrase. No numbers of users, no awards, no private email or phone.
- Team pictures are in `client/public/team/`. Without a picture the first letter stands in.

## Decisions

| Date | Decision | Reason |
|---|---|---|
| 29 Dec 2026 | Guardian requests: the question rises from the bottom once, then waits in Alerts | The owner chose sample C |
| 29 Dec 2026 | Guardians from before stay without a new yes. Someone without an account answers behind a link | Chosen by the owner |
| 29 Dec 2026 | About page: team with public GitHub pictures, contact only by GitHub and LinkedIn, and the true story of a course project | Chosen by the owner |
| 28 Dec 2026 | Map direction, over "Plain words" and "Street sign" | Chosen by the owner |
| 28 Dec 2026 | Normal PIN field, not the large on-screen keypad | The Map direction was chosen as shown, without the keypad |
| 28 Dec 2026 | Voice SOS is silent, with a small bar | A loud alarm tells the person next to you |
| 29 Dec 2026 | The quiet bar says "Updating map", not "Alarm" | The owner chose sample B: someone looking at the screen must not understand it |
| 29 Dec 2026 | Alarm messages in Bangla first, then English | Chosen by the owner |
| 28 Dec 2026 | The green look is rejected | The owner found it too plain and does not like green |
| 28 Dec 2026 | Bright blue, over "Night glass" and "Jamdani plum", with the logo's colours as accents | Chosen by the owner |
| 28 Dec 2026 | Floating capsule bar with SOS beside it, and a smaller logo in the header (32px, was 40) | The owner did not like the old bar |
| 28 Dec 2026 | The logo has no box behind it | Asked by the owner |
| 28 Dec 2026 | Phone first and phone only. Desktop just has to open and work | The app is used on phones |
| 28 Dec 2026 | No mark or filled shape behind the current tab, and no transition between tabs. Only the icon is coloured | The owner does not like a mark that seems to travel from tab to tab |
| 29 Dec 2026 | Bar with icons only, the current one filled in. No glow, no names | The owner disliked the glow and found the names unnecessary. Filled against outline is what most phone apps use |
| 29 Dec 2026 | SOS means unsafe, Panic is its own button during a ride | The owner wants a mild and a serious step. The redesign had lost the Panic button |
| 29 Dec 2026 | Ride in the same shape as Home: map, blue card, tiles | The owner chose sample A |
| 29 Dec 2026 | Panic: full red screen, PIN on the phone's own keyboard | The owner chose sample A |
| 29 Dec 2026 | Dangers as a road, nearest first, with the map only when asked for | The owner chose sample B |
| 29 Dec 2026 | Alerts: people on the map, one card for the person chosen | The owner chose sample C |
| 29 Dec 2026 | Profile and Voice settings: large photo or microphone, faces, tiles | The owner chose sample B |
| 29 Dec 2026 | Public tracking: the face and one sentence first, then the map | The owner chose sample B |
| 29 Dec 2026 | New logo mark everywhere, the name in ink beside it, square tab icon | The owner sent the pictures, saw the old icon squashed in the tab, and found the pink name out of place next to the blue |
| 29 Dec 2026 | The logo is brighter, with rounded corners and a soft shadow. The accent colours stay | The owner sent a new picture. It replaces the flat one in every size |
| 29 Dec 2026 | Photos in circles fill the whole circle, face first | The owner's photo showed a blue strip on the map |
