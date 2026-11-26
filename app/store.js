import { seed } from './data.js';
const KEY = 'hearthledger.household.v1';
const fresh = () => structuredClone(seed);
let persistenceAvailable = true;
const amount = value => Number.isFinite(value) && value >= 0;
const record = value => value && typeof value === 'object' && !Array.isArray(value);
function valid(stored) {
  if (!record(stored) || typeof stored.household !== 'string') return false;
  if (!Array.isArray(stored.accounts) || !stored.accounts.length || !stored.accounts.every(a => typeof a === 'string')) return false;
  if (!Array.isArray(stored.categories) || !stored.categories.length || !stored.categories.every(c => c && typeof c.id === 'string' && typeof c.name === 'string' && typeof c.color === 'string' && amount(c.budget) && c.budget > 0)) return false;
  if (!Array.isArray(stored.transactions) || !stored.transactions.every(t => t && typeof t.id === 'string' && typeof t.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date) && typeof t.description === 'string' && typeof t.account === 'string' && amount(t.amount) && (t.type === 'in' ? t.category === 'income' : t.type === 'out' && stored.categories.some(c => c.id === t.category)))) return false;
  if (!Array.isArray(stored.goals) || !stored.goals.every(g => g && typeof g.id === 'string' && typeof g.name === 'string' && amount(g.saved) && amount(g.target) && g.target > 0 && amount(g.monthly))) return false;
  if (!Array.isArray(stored.bills) || !stored.bills.every(b => b && typeof b.id === 'string' && typeof b.name === 'string' && amount(b.amount) && Number.isInteger(b.due) && b.due >= 1 && b.due <= 31)) return false;
  return record(stored.budgetOverrides) && Object.values(stored.budgetOverrides).every(limits => record(limits) && Object.values(limits).every(limit => amount(limit) && limit >= 1))
    && record(stored.billPayments) && Object.values(stored.billPayments).every(ids => Array.isArray(ids) && ids.every(id => typeof id === 'string'));
}
function load() {
  let raw;
  try {
    raw = localStorage.getItem(KEY);
  } catch { persistenceAvailable = false; }
  try {
    const stored = JSON.parse(raw ?? 'null');
    if (valid(stored)) return stored;
  } catch { /* An interrupted or incompatible save should not prevent opening the demo. */ }
  return fresh();
}
export let state = load();
const listeners = new Set();
export const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
export const isPersistent = () => persistenceAvailable;
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); persistenceAvailable = true; }
  catch { persistenceAvailable = false; }
  listeners.forEach(listener => listener(state));
}
export function update(change) { change(state); save(); }
export function reset() { state = fresh(); save(); }
// Also reflect changes made in another open tab.
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key === KEY || event.key === null) { state = load(); listeners.forEach(listener => listener(state)); }
});
