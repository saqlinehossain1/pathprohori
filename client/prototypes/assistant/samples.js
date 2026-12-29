// Sample data for the assistant samples. No real people and no real answers.
export const VERSIONS = { a: 'A: Chat', b: 'B: Pick first', c: 'C: Over the map' };
export const STATES = {
  new: 'Just opened', answer: 'Normal question', danger: 'Someone sounds in danger', wait: 'Waiting for an answer', slow: 'Danger, no answer yet',
  failed: 'No connection', long: 'Long talk in Bangla', report: 'Police report (operator, admin)', none: 'Police report, nothing found',
};
const me = (text) => ({ me: true, text });
const ask = me('Is there a safer way from Farmgate to Dhanmondi at night?');
export const TALKS = {
  new: [],
  answer: [ask, { text: 'Take Mirpur Road. It is wide, lit and busy until late. Two dangers were reported on Green Road today, so avoid that one.', actions: ['dangers', 'ride'] }],
  danger: [me('A man is following me since the bus stop'), { text: 'Go into the nearest open shop or a crowd now, and stay there. Do not go home yet.', danger: true, actions: ['dangers'] }],
  wait: [ask, { wait: true }],
  slow: [me('A man is following me since the bus stop'), { wait: true, danger: true }],
  failed: [ask, { failed: true }],
  long: [
    me('রাতে সিএনজিতে উঠলে কী কী খেয়াল রাখব?'), { text: 'ওঠার আগে নম্বর প্লেট মিলিয়ে নিন, আর অ্যাপে যাত্রা শুরু করুন। আপনার গার্ডিয়ানরা তখন ম্যাপে আপনাকে দেখতে পাবেন।', actions: ['ride'] },
    me('চালক অন্য রাস্তায় গেলে কী করব? আমি তো সব রাস্তা চিনি না, আর রাতে ফোনে চার্জও কম থাকে।'),
    { text: '১. শান্তভাবে জিজ্ঞেস করুন কেন অন্য রাস্তা।\n২. উত্তর ঠিক মনে না হলে ভিড়ের জায়গায় থামাতে বলুন।\n৩. ভয় লাগলে SOS চাপুন, আর বিপদ হলে 999-এ কল করুন।', actions: ['dangers'] },
  ],
};
export const ASKS = [
  { id: 'route', text: 'A safer way to go' }, { id: 'near', text: 'Dangers near me' }, { id: 'night', text: 'Tips for a CNG at night' }, { id: 'calm', text: 'I feel anxious' },
];
