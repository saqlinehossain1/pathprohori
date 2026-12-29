import { AlertTriangle, BatteryLow, Camera, CarFront, FileText, Map, MessageCircle, Mic, Radio, Route, ShieldAlert, Siren } from 'lucide-react';

// The words of the About page. Only what the app really does: check it here when a feature changes.
export const PROJECT_URL = 'https://github.com/saqlinehossain1/pathprohori';

export const FEATURES = [
  {
    title: 'Before you go',
    items: [
      { icon: AlertTriangle, title: 'Dangers near you', detail: 'See what others reported around you, nearest first.' },
      { icon: Camera, title: 'Report a danger', detail: 'Add a photo and a note. Others say if it is still there, and can comment.' },
      { icon: CarFront, title: 'Ride details', detail: 'Save the vehicle, number plate and a photo before you get in.' },
    ],
  },
  {
    title: 'On the way',
    items: [
      { icon: Map, title: 'Live ride', detail: 'Your guardians follow you on a map, without calling to ask where you are.' },
      { icon: Route, title: '"Are you OK?"', detail: 'The app asks when you leave the route or stop for long. No answer, and your guardians are told.' },
      { icon: BatteryLow, title: 'Lost signal, low battery', detail: 'Your guardians hear when your phone goes silent. On most Android phones, also when the battery is almost empty.' },
    ],
  },
  {
    title: 'When you need help',
    items: [
      { icon: ShieldAlert, title: 'SOS', detail: 'Says "I feel unsafe" to your guardians in the app, from any page.' },
      { icon: Siren, title: 'Panic', detail: 'During a ride, sends the full alarm by SMS, call and email, with a live link.' },
      { icon: Mic, title: 'Voice alarm', detail: 'Say your own phrase and help is called, without a sound, when you cannot reach the phone.' },
      { icon: Radio, title: 'Photos and sound', detail: 'The phone can record during an alarm, so the people who help can see what happened.' },
    ],
  },
  {
    title: 'Any time',
    items: [
      { icon: MessageCircle, title: 'Ask Prohori', detail: 'Ask the assistant a safety question and read the answer in the app.' },
      { icon: FileText, title: 'Report for police', detail: 'Operators and admins can save danger reports as a PDF.' },
    ],
  },
];

export const STEPS = [
  { title: 'Make your account', detail: 'Add your phone number and choose the PIN that turns an alarm off.' },
  { title: 'Choose your guardians', detail: 'Up to three people you trust. They get a request and say yes first.' },
  { title: 'Start your ride', detail: 'Say where you are going and what you are riding in.' },
  { title: 'They follow, the app watches', detail: 'If something looks wrong, the app asks you first and then tells them.' },
  { title: "Tap \"I've arrived\"", detail: 'The live view ends, and everyone knows you are there.' },
];

export const REASONS = [
  { title: 'Help does not depend on a button', detail: 'If you cannot answer "Are you OK?", the alarm goes out by itself.' },
  { title: 'Guardians need no account', detail: 'The link in an alarm message opens the live map in any browser.' },
  { title: 'It tells you what was really sent', detail: 'After an alarm you see which messages went out and which did not.' },
  { title: 'Rides are not kept', detail: 'A ride and the route you took are deleted after 48 hours. Only a ride with an open alarm stays longer.' },
  { title: 'It expects a weak connection', detail: 'Without internet the phone keeps your locations and sends them later.' },
];

// Which services get what: check it here when a map, search or message service changes.
export const DATA_USE = [
  { title: 'Your live location', detail: 'Goes to the Path Prohori server. Your guardians see it during a ride, and the response team sees it in an alarm.' },
  { title: 'The map', detail: 'OpenStreetMap sends the map pictures, so it can tell which area you look at.' },
  { title: 'Searching a place', detail: 'What you type, and the point you pick, go to Photon, Nominatim or BigDataCloud. They answer with the address.' },
  { title: 'The road to follow', detail: 'OSRM gets the start and the end of the ride and works out the road.' },
  { title: 'Alarm messages', detail: 'Twilio and an email service deliver them, with your name and location. Photos are kept with Cloudinary.' },
];

export const VALUES = [
  { title: 'Safety first', detail: 'Sending an alarm must always stay easy.' },
  { title: 'Honesty', detail: 'If something failed or is not known, the app says so.' },
  { title: 'Privacy', detail: 'Alarm photos and sound open only for the people who help.' },
  { title: 'Clear words', detail: 'Short sentences that still make sense under stress.' },
];

// Roles and texts follow what the owner said and the project's own commit history.
export const TEAM = [
  {
    name: 'Md Saqline Hossain',
    role: 'Lead Developer',
    photo: '/team/saqline.webp',
    about: "Saqline designed the main functions of Path Prohori and wrote much of the code that brings the team's work together.",
    github: 'https://github.com/saqlinehossain1',
    linkedin: 'https://www.linkedin.com/in/saqline-hossain-7635a5380/',
  },
  {
    name: 'Badrunnaher Pantho',
    role: 'Concept and UI/UX Designer',
    about: 'Pantho came up with ideas behind the platform and looked after how it looks and feels. The voice alarm and the comments are also Pantho\'s work.',
    github: 'https://github.com/badrunnaher-pantho',
    linkedin: 'https://www.linkedin.com/in/badrunnaher-pantho-2246b0377/',
  },
  {
    name: 'Mehedi Hasan Shovon',
    role: 'Emergency Features Developer',
    photo: '/team/mehedi.webp',
    about: 'Mehedi built the first Panic button and the messages that reach guardians, then the votes on danger reports and the PDF for police.',
    github: 'https://github.com/Shovon8054',
  },
  {
    name: 'Jamshedul Alam Khan Hridoy',
    role: 'Ride Safety Developer',
    photo: '/team/jamshedul.webp',
    about: 'Jamshedul worked on what watches over a ride: the ride log, the safety check, the battery alarm and locations saved without internet.',
    github: 'https://github.com/JAMSHED6',
    linkedin: 'https://www.linkedin.com/in/jamshedul-alam-khan-327228277/',
  },
];
