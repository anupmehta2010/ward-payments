export type Person = { name: string; handle: string; initials: string; colour: string };
export type Transaction = {
  id: string;
  person: Person;
  paise: number;
  direction: 'sent' | 'received';
  status: 'Completed' | 'Pending' | 'Failed';
  category: 'Transfer' | 'Food & drink' | 'Shopping' | 'Bill payment';
  date: string;
  note?: string;
};

export const DEMO_ID = 'anup@ward-demo';
export const DEMO_NAME = 'Anup Mehta';
export const STORAGE_KEY = 'ward-payments-v1';
export const START_BALANCE = 2485000;
export const people: Person[] = [
  { name: 'Aarav Mehta', handle: 'aarav@ward-demo', initials: 'AM', colour: 'lavender' },
  { name: 'Diya Shah', handle: 'diya@ward-demo', initials: 'DS', colour: 'peach' },
  { name: 'Kabir Rao', handle: 'kabir@ward-demo', initials: 'KR', colour: 'sky' },
  { name: 'Isha Patel', handle: 'isha@ward-demo', initials: 'IP', colour: 'mint' },
];
export const cafe: Person = { name: 'Greenhouse Café', handle: 'greenhouse@ward-demo', initials: 'GC', colour: 'mint' };
const grocer: Person = { name: 'Fresh Basket', handle: 'freshbasket@ward-demo', initials: 'FB', colour: 'peach' };
export type Merchant = { person: Person; paise: number; category: Transaction['category']; item: string };
export const merchants: Merchant[] = [
  { person: cafe, paise: 18500, category: 'Food & drink', item: 'Iced coffee and a sandwich' },
  { person: grocer, paise: 64000, category: 'Shopping', item: 'Fruit, bread and groceries' },
];
export const merchantCode = (merchant: Merchant) => `WARD-DEMO:${merchant.person.handle}`;
export const billers = [
  { name: 'City Electricity', handle: 'electricity@ward-demo', initials: 'CE', colour: 'sand', type: 'Electricity', amount: 147500 },
  { name: 'Metro Mobile', handle: 'mobile@ward-demo', initials: 'MM', colour: 'lavender', type: 'Mobile recharge', amount: 29900 },
  { name: 'Home Fibre', handle: 'broadband@ward-demo', initials: 'HF', colour: 'sky', type: 'Broadband', amount: 89900 },
];

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
export const money = (paise: number) => currency.format(paise / 100);

export function amountInPaise(value: string) {
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(value.trim())) return 0;
  return Math.round(Number(value) * 100);
}

const indiaOffset = 330 * 60 * 1000;
export const paymentDay = (date = new Date()) => new Date(date.getTime() + indiaOffset).toISOString().slice(0, 10);

function shiftedDay(day: string, offset: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
}

export function seedTransactions(today: string): Transaction[] {
  const seed: (Omit<Transaction, 'date'> & { daysAgo: number; hour: number; minute: number })[] = [
    { id: 'WARD-DEMO-1085', person: cafe, paise: 48500, direction: 'sent', status: 'Completed', category: 'Food & drink', daysAgo: 0, hour: 10, minute: 24 },
    { id: 'WARD-DEMO-1084', person: people[1], paise: 125000, direction: 'received', status: 'Completed', category: 'Transfer', daysAgo: 0, hour: 9, minute: 12, note: 'Dinner split' },
    { id: 'WARD-DEMO-1083', person: billers[0], paise: 147500, direction: 'sent', status: 'Completed', category: 'Bill payment', daysAgo: 1, hour: 16, minute: 42 },
    { id: 'WARD-DEMO-1082', person: people[0], paise: 90000, direction: 'sent', status: 'Completed', category: 'Transfer', daysAgo: 2, hour: 18, minute: 8 },
    { id: 'WARD-DEMO-1081', person: grocer, paise: 186000, direction: 'sent', status: 'Completed', category: 'Shopping', daysAgo: 3, hour: 13, minute: 38 },
    { id: 'WARD-DEMO-1080', person: billers[1], paise: 29900, direction: 'sent', status: 'Failed', category: 'Bill payment', daysAgo: 4, hour: 12, minute: 10 },
    { id: 'WARD-DEMO-1079', person: people[3], paise: 35000, direction: 'sent', status: 'Pending', category: 'Transfer', daysAgo: 5, hour: 19, minute: 29 },
    { id: 'WARD-DEMO-1078', person: people[2], paise: 240000, direction: 'sent', status: 'Completed', category: 'Transfer', daysAgo: 6, hour: 11, minute: 5 },
  ];
  return seed.map(({ daysAgo, hour, minute, ...item }) => {
    const day = shiftedDay(today, -daysAgo);
    day.setUTCHours(hour, minute);
    return { ...item, date: new Date(day.getTime() - indiaOffset).toISOString() };
  });
}

export function shortDate(value: string, today: string) {
  const date = new Date(value);
  const day = paymentDay(date);
  if (day === today) return 'Today';
  if (day === shiftedDay(today, -1).toISOString().slice(0, 10)) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
}

export function weekSpending(transactions: Transaction[], today: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = shiftedDay(today, index - 6);
    const key = day.toISOString().slice(0, 10);
    return {
      label: day.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }),
      amount: transactions.reduce((total, item) => (
        item.direction === 'sent' && item.status === 'Completed' && paymentDay(new Date(item.date)) === key
          ? total + item.paise : total
      ), 0),
    };
  });
}

export function recentMatch(payments: Transaction[], person: Person, paise: number, now = Date.now()) {
  return payments.find(payment => {
    if (payment.direction !== 'sent' || payment.status === 'Failed' || payment.person.handle !== person.handle || payment.paise !== paise) return false;
    const age = now - Date.parse(payment.date);
    return age >= 0 && age < 10 * 60 * 1000;
  });
}
