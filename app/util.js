// Formatting, calendar arithmetic and shared financial selectors.
export const TODAY = '2026-11-26';
export const CURRENT_MONTH = TODAY.slice(0, 7);
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = value => currency.format(Number(value) || 0);
export const round = value => Math.round((value + Number.EPSILON) * 100) / 100;
export const sum = list => round(list.reduce((total, value) => total + Number(value), 0));
export const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const dateOf = date => new Date(`${date}T12:00:00`);
export const monthName = (month, short = false) => dateOf(`${month}-01`).toLocaleDateString('en-US', { month: short ? 'short' : 'long', year: short ? undefined : 'numeric' });
export const dateLabel = date => dateOf(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export function shiftMonth(month, offset) {
  const [year, number] = month.split('-').map(Number);
  const date = new Date(year, number - 1 + offset, 1, 12);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
export const sixMonths = month => Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
export const monthTransactions = (state, month) => state.transactions.filter(t => t.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
export function totals(state, month) {
  const rows = monthTransactions(state, month);
  const income = sum(rows.filter(t => t.type === 'in').map(t => t.amount));
  const spending = sum(rows.filter(t => t.type === 'out').map(t => t.amount));
  const saved = round(income - spending);
  return { income, spending, saved, rate: income ? saved / income * 100 : 0, count: rows.length };
}
export function categoryTotals(state, month) {
  const rows = monthTransactions(state, month);
  return state.categories.map(category => {
    const spent = sum(rows.filter(t => t.type === 'out' && t.category === category.id).map(t => t.amount));
    const limit = state.budgetOverrides[month]?.[category.id] ?? category.budget;
    return { ...category, spent, limit, remaining: round(limit - spent), percent: limit ? spent / limit * 100 : spent ? 100 : 0 };
  });
}
export const usageClass = percent => percent > 100 ? 'danger' : percent >= 85 ? 'warning' : 'healthy';
export const progress = (percent, className = '', color = '') => `<div class="progress ${className}" role="progressbar" aria-valuenow="${Math.round(percent)}" aria-valuemin="0" aria-valuemax="${Math.max(100, Math.ceil(percent))}" aria-label="Budget or goal progress"><span style="width:${Math.min(100, Math.max(0, percent))}%;${color ? `background:${color}` : ''}"></span></div>`;
export function billStatus(state, bill, month) {
  if (state.billPayments[month]?.includes(bill.id)) return 'Paid';
  // Before today, the demo assumes scheduled bills were settled; manual checks persist separately.
  const date = `${month}-${String(Math.min(bill.due, daysInMonth(month))).padStart(2, '0')}`;
  if (date < TODAY) return 'Paid';
  const days = Math.round((dateOf(date) - dateOf(TODAY)) / 86400000);
  return days <= 7 ? 'Due soon' : 'Upcoming';
}
export function daysInMonth(month) {
  const [year, number] = month.split('-').map(Number);
  return new Date(year, number, 0).getDate();
}
export function nextBills(state, month, count = 4) {
  const items = [];
  for (let offset = 0; offset < 3; offset++) {
    const period = shiftMonth(month, offset);
    for (const bill of state.bills) {
      if (billStatus(state, bill, period) !== 'Paid') {
        items.push({ ...bill, date: `${period}-${String(Math.min(bill.due, daysInMonth(period))).padStart(2, '0')}` });
      }
    }
  }
  return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, count);
}
export function projectedMonth(goal, month) {
  if (goal.saved >= goal.target) return 'Goal reached';
  if (!goal.monthly) return 'Set a monthly contribution';
  const months = Math.ceil(round(goal.target - goal.saved) / goal.monthly);
  if (months > 1200) return 'More than 100 years away';
  return monthName(shiftMonth(month, months));
}
export const categoryFor = (state, id) => state.categories.find(c => c.id === id) ?? { name: 'Income', color: '#1e4d3b', icon: 'arrowDown' };
export const uid = () => globalThis.crypto?.randomUUID?.() ?? `entry-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const paths = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  swap: '<path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/>',
  wallet: '<path d="M20 8H5a2 2 0 0 1 0-4h13v4M4 6v13a1 1 0 0 0 1 1h15V8m0 4h-6v4h6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h1m6 0h1m-8 3h1"/>',
  chart: '<path d="M4 3v18h17M8 16v-5m5 5V6m5 10V9"/>',
  basket: '<path d="M3 9h18l-2 11H5L3 9Zm4 0 5-6 5 6m-8 4v3m6-3v3"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z"/>',
  car: '<path d="m5 6-3 8v5h3v-3h14v3h3v-5l-3-8H5ZM3 12h18M6 15h1m10 0h1"/>',
  dining: '<path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18M19 3c-3 2-4 6-3 9h3m0-9v18"/>',
  heart: '<path d="M20.7 5.3a5 5 0 0 0-7.1 0L12 7l-1.6-1.7a5 5 0 0 0-7.1 7.1L12 21l8.7-8.6a5 5 0 0 0 0-7.1Z"/>',
  play: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="m10 8 6 4-6 4V8Z"/>',
  bag: '<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
  plane: '<path d="m21 3-7 18-4-7-7-4 18-7ZM10 14 21 3"/>',
  laptop: '<rect x="5" y="3" width="14" height="13" rx="1"/><path d="M5 16 2 21h20l-3-5"/>',
  wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 4a4 4 0 0 1 6 0m-3 4h.01"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>',
  drop: '<path d="M12 2s-7 8-7 13a7 7 0 0 0 14 0c0-5-7-13-7-13Z"/>',
  arrowDown: '<path d="M12 3v18m-6-6 6 6 6-6"/>',
  arrowUp: '<path d="M12 21V3M6 9l6-6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevronLeft: '<path d="m14 6-6 6 6 6"/>',
  chevronRight: '<path d="m10 6 6 6-6 6"/>',
  arrowRight: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  edit: '<path d="m14 5 5 5M4 20l5-1L21 7l-4-4L5 15l-1 5Z"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  reset: '<path d="M3 10a9 9 0 1 1 1 8M3 4v6h6"/>',
  leaf: '<path d="M20 3C8 2 2 9 6 16c7 4 14-2 14-13ZM5 21 16 9"/>',
  spark: '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z"/>',
};
export const icon = (name, className = '') => `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.wallet}</svg>`;
export const categoryIcon = category => `<span class="category-icon" style="--category-color:${category.color}">${icon(category.icon)}</span>`;
export function toast(message) {
  const element = document.getElementById('toast');
  element.textContent = message;
  element.classList.add('visible');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove('visible'), 3600);
}
