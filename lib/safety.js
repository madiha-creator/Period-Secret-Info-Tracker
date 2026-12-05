const URGENT = /suicid|kill myself|want to die|self.?harm|marna chaht|khudkushi|faint|behosh|every hour|unbearable|bohat zyada (dard|khoon|bleeding)/i;
const CONTACT = /(\+?\d[\d\s-]{7,}\d)|(https?:\/\/|www\.)|([\w.]+@[\w.]+)|(^|\s)@\w{3,}|whats\s?app|insta(gram)?\b|snap\s?chat/i;
export const isUrgent = (t) => URGENT.test(t);
export const hasContactInfo = (t) => CONTACT.test(t);
export const URGENT_REPLY = 'This sounds serious. Please tell an adult you trust right now, and go to the nearest hospital or doctor. In Pakistan you can call Rescue 1122 or Edhi 115. If you are thinking of hurting yourself, do not stay alone.';
