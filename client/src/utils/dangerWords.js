// Someone writing this may be in danger now. It is checked on the phone, so help is on the screen before any answer.
// One false alarm costs a glance. A missed one could cost much more, so the list is wide.
// Words for a kind of danger alone ("harassment", "robbery") are left out: people ask about those calmly.
const ENGLISH = new RegExp(
  [
    'unsafe', 'not safe', "(?:don'?t|do not|didn'?t) feel safe", 'scared', 'afraid', 'terrified', 'frightened', 'in danger', 'panic\\w*', 'emergency', 'sos', '999',
    'help me', 'need help', 'save me', 'follow(?:s|ed|ing) (?:me|us|her|him)', '(?:being|getting) followed', 'followed by', 'someone (?:is )?following', 'stalk\\w*',
    'attack(?:ed|ing|s) ?(?:me|us|her|him)?', 'assaulted', 'robbed', 'robbing', 'mugged', 'snatched', 'kidnap\\w*', 'raped?',
    'harass(?:ed|ing)', 'molest\\w*', 'grop(?:ed|ing)', 'touch(?:ed|ing|es) me', 'grabb(?:ed|ing) (?:me|my)', 'threaten\\w*', 'chas(?:ed|ing)',
    'knife', 'gun', 'trapped', 'locked in', "(?:won'?t|will not|refuses to) stop", '(?:won.?t|will not) let me', 'kill\\w*', 'suicide', 'want to die', 'hurt(?:ing)? me', "i'?m hurt", 'bleeding',
    // Bangla in English letters
    'bhoy', 'voy', 'bipod\\w*', 'bachao', 'bachan', 'pichu', 'pisu', 'piche piche', 'follow kor\\w*', 'chinta[iy]\\w*', 'atke\\w*', 'mere fel\\w*', 'mar(?:che|tese|chhe)', 'nirapod na',
  ].map((word) => `\\b${word}\\b`).join('|'),
  'i'
);
// Bangla has no word edges that \b understands. Some letters can be typed in two ways, so both sides are brought to one form.
const BANGLA = new RegExp(
  'ভয়|বিপদ|বাঁচা|বাচাও|সাহায্য কর|পিছু|পিছে পিছে|পেছন পেছন|অনুসরণ কর|ফলো কর|অনিরাপদ|নিরাপদ না|নিরাপদ নই|নিরাপদ মনে হচ্ছে না|ছিনতাই হ|ছিনতাই কর|আক্রমণ|মারছে|মারধর|মেরে ফেল|আটকে|জোর কর|হুমকি|ছুরি|গায়ে হাত|উত্ত্যক্ত কর|হয়রানি কর|অপহরণ|ধর্ষণ|আত্মহত্যা|রক্ত পড়'.normalize('NFC')
);

export const soundsLikeDanger = (text) => {
  const plain = String(text || '').normalize('NFC').replace(/[’‘]/g, "'");
  return ENGLISH.test(plain) || BANGLA.test(plain);
};

export default soundsLikeDanger;
