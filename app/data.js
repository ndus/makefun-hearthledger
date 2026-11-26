// One household, six months of history. All amounts are dollars.
export const categories = [
  { id: 'groceries', name: 'Groceries', color: '#548465', icon: 'basket', budget: 800 },
  { id: 'housing', name: 'Housing', color: '#1e4d3b', icon: 'home', budget: 2400 },
  { id: 'utilities', name: 'Utilities', color: '#a7b6a0', icon: 'bolt', budget: 350 },
  { id: 'transport', name: 'Transport', color: '#7d98a4', icon: 'car', budget: 400 },
  { id: 'dining', name: 'Dining Out', color: '#e8a33d', icon: 'dining', budget: 340 },
  { id: 'health', name: 'Health', color: '#b8929b', icon: 'heart', budget: 200 },
  { id: 'entertainment', name: 'Entertainment', color: '#9686aa', icon: 'play', budget: 180 },
  { id: 'shopping', name: 'Shopping', color: '#cd8064', icon: 'bag', budget: 300 },
];
const transactions = [];
let sequence = 0;
function entry(date, description, category, amount, type = 'out', account = 'Checking') {
  transactions.push({ id: `seed-${++sequence}`, date, description, category, amount, type, account });
}
// Earlier months combine everyday purchases into statement-sized entries.
const history = [
  ['06', 598.32, 267.40, 224.00, 238.50, 85.00, 96.00, 189.90],
  ['07', 624.80, 292.60, 310.00, 286.75, 140.00, 152.00, 245.50],
  ['08', 571.25, 280.10, 208.50, 214.20, 60.00, 89.00, 124.00],
  ['09', 643.70, 258.35, 284.00, 268.40, 125.00, 130.00, 279.90],
  ['10', 652.40, 271.00, 265.50, 284.60, 75.00, 108.00, 258.00],
];
for (const [month, ...amounts] of history) {
  const prefix = `2026-${month}`;
  entry(`${prefix}-01`, 'Morgan · studio paycheck', 'income', 3600, 'in');
  entry(`${prefix}-15`, 'Alex · school paycheck', 'income', 3200, 'in');
  entry(`${prefix}-01`, 'Willow Lane · rent', 'housing', 2100);
  const names = ['Market & pantry essentials', 'Household utilities', 'Fuel & transit passes', 'Cafés & family dinners', 'Pharmacy & checkups', 'Cinema & subscriptions', 'Clothes & home essentials'];
  const ids = ['groceries', 'utilities', 'transport', 'dining', 'health', 'entertainment', 'shopping'];
  amounts.forEach((amount, i) => entry(`${prefix}-${String(17 + i).padStart(2, '0')}`, names[i], ids[i], amount));
}
const november = [
  ['01', 'Morgan · studio paycheck', 'income', 3600, 'in'],
  ['01', 'Willow Lane · rent', 'housing', 2100],
  ['02', 'Green Basket Market', 'groceries', 156.35],
  ['03', 'City transit · monthly pass', 'transport', 120],
  ['04', 'Sunday Table · family dinner', 'dining', 98.50],
  ['06', 'FiberNest · home internet', 'utilities', 65],
  ['07', 'Cornerstone Pharmacy', 'health', 45],
  ['08', 'Orchard & Oak Grocers', 'groceries', 142.80],
  ['09', 'Little Lantern · movie night', 'entertainment', 48],
  ['10', 'Oak & Thread · winter coats', 'shopping', 189.90],
  ['12', 'BrightGrid · electricity', 'utilities', 172.40],
  ['13', 'The Daily Grind · lunch', 'dining', 64.25],
  ['15', 'Alex · school paycheck', 'income', 3200, 'in'],
  ['15', 'Green Basket Market', 'groceries', 168.45],
  ['16', 'Pump & Go · fuel', 'transport', 116.20],
  ['18', 'Clearwater · water service', 'utilities', 46.60],
  ['19', 'Family dental copay', 'health', 50],
  ['20', 'Maple House · birthday dinner', 'dining', 149.25],
  ['21', 'Nest Supply · home essentials', 'shopping', 135.60],
  ['22', 'Weekend museum & pottery', 'entertainment', 64],
  ['24', 'Orchard & Oak Grocers', 'groceries', 151.20],
];
november.forEach(([day, description, category, amount, type]) => entry(`2026-11-${day}`, description, category, amount, type));

export const seed = {
  household: 'The Hartley Family',
  accounts: ['Checking', 'Savings', 'Cash'],
  categories,
  transactions,
  // Each month gets independent limits when edited. Defaults apply to all months.
  budgetOverrides: {},
  goals: [
    { id: 'emergency', name: 'Emergency Fund', note: 'A little cushion. A lot of peace.', saved: 8400, target: 12000, monthly: 400, icon: 'shield', color: '#1e4d3b' },
    { id: 'kyoto', name: 'Kyoto Family Trip', note: 'New memories, a world away.', saved: 2850, target: 6000, monthly: 350, icon: 'plane', color: '#c58a33' },
    { id: 'laptop', name: 'New Laptop', note: 'Ready for the next big idea.', saved: 1100, target: 1800, monthly: 175, icon: 'laptop', color: '#7d98a4' },
    { id: 'house', name: 'House Deposit', note: 'Our very own front door.', saved: 18500, target: 45000, monthly: 650, icon: 'home', color: '#9686aa' },
  ],
  bills: [
    { id: 'rent', name: 'Rent', provider: 'Willow Lane', due: 1, amount: 2100, frequency: 'Monthly', autopay: true, icon: 'home' },
    { id: 'internet', name: 'Internet', provider: 'FiberNest', due: 6, amount: 65, frequency: 'Monthly', autopay: true, icon: 'wifi' },
    { id: 'electricity', name: 'Electricity', provider: 'BrightGrid', due: 12, amount: 172.40, frequency: 'Monthly', autopay: true, icon: 'bolt' },
    { id: 'water', name: 'Water', provider: 'Clearwater', due: 18, amount: 46.60, frequency: 'Monthly', autopay: false, icon: 'drop' },
    { id: 'phone', name: 'Phone Plan', provider: 'Kindred Mobile', due: 21, amount: 58, frequency: 'Monthly', autopay: true, icon: 'phone' },
    { id: 'streaming', name: 'Streaming', provider: 'Evening Screen', due: 23, amount: 18, frequency: 'Monthly', autopay: true, icon: 'play' },
    { id: 'gym', name: 'Gym', provider: 'Good Form', due: 27, amount: 45, frequency: 'Monthly', autopay: false, icon: 'heart' },
    { id: 'insurance', name: 'Home Insurance', provider: 'Shelter & Co.', due: 29, amount: 38, frequency: 'Monthly', autopay: true, icon: 'shield' },
  ],
  // A bill checklist is separate from the ledger: marking paid never creates a duplicate transaction.
  billPayments: {},
};
