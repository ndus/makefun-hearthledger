import { state, update } from './store.js';
import { monthTransactions, totals, money, dateLabel, categoryFor, categoryIcon, icon, escape, CURRENT_MONTH, TODAY, uid, toast } from './util.js';

const filters = new Map();
export const clearFilters = () => filters.clear();

function rows(month, search = '', category = '') {
  return monthTransactions(state, month).filter(t => (!category || t.category === category) && `${t.description} ${categoryFor(state, t.category).name} ${t.account} ${t.date} ${t.amount}`.toLowerCase().includes(search.toLowerCase()));
}
function list(month, search = '', category = '') {
  const transactions = rows(month, search, category);
  return `<div class="transaction-count">${transactions.length} transaction${transactions.length === 1 ? '' : 's'}${search || category ? ' match your filters' : ' in your ledger'}</div><div class="table-scroll" tabindex="0" aria-label="Household transactions; scroll horizontally for more columns"><table class="transaction-table"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Account</th><th class="numeric">Amount</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${transactions.map(t => {
    const c = categoryFor(state, t.category);
    return `<tr><td class="date-cell">${dateLabel(t.date)}</td><td><div class="transaction-description">${categoryIcon(c)}<strong>${escape(t.description)}</strong></div></td><td><span class="category-chip" style="--category-color:${c.color}">${c.name}</span></td><td class="account-cell">${escape(t.account)}</td><td class="numeric amount ${t.type === 'in' ? 'positive' : ''}">${t.type === 'in' ? '+' : '−'}${money(t.amount)}</td><td class="row-actions"><button class="icon-button" data-edit="${escape(t.id)}" aria-label="Edit ${escape(t.description)}" title="Edit transaction">${icon('edit')}</button><button class="icon-button delete-button" data-delete="${escape(t.id)}" aria-label="Delete ${escape(t.description)}" title="Delete transaction">${icon('trash')}</button></td></tr>`;
  }).join('')}</tbody></table>${transactions.length ? '' : `<div class="empty-state">${search || category ? 'No transactions match. Try a different search or category.' : 'Your ledger is ready. Add a transaction to get started.'}</div>`}</div>`;
}
export function render(month) {
  const total = totals(state, month);
  const { search = '', category = '' } = filters.get(month) ?? {};
  return `<section class="summary-strip"><div><span>Transactions</span><strong>${total.count}<small> this month</small></strong></div><div><span>Total money in</span><strong class="positive">+${money(total.income)}</strong></div><div><span>Total money out</span><strong>${money(total.spending)}</strong></div><div><span>Net cash flow</span><strong>${money(total.saved)}</strong></div></section>
    <section class="panel ledger-panel"><div class="panel-heading"><div><h2>Your household ledger</h2><p>Every little thing, all in one place.</p></div><button class="button" id="add-transaction">${icon('plus')} Add transaction</button></div><div class="filter-bar"><label class="search-field"><span class="sr-only">Search transactions</span>${icon('search')}<input type="search" id="transaction-search" placeholder="Search your transactions…" autocomplete="off"></label><label class="category-filter"><span class="sr-only">Filter by category</span><select id="category-filter"><option value="">All categories</option><option value="income">Income</option>${state.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select></label></div><div id="transaction-list">${list(month, search, category)}</div></section>
    <p class="page-footnote">${icon('shield')} Your ledger stays in this browser. All amounts are in USD.</p>
    <dialog id="transaction-dialog" aria-labelledby="transaction-title" aria-describedby="transaction-hint"><form id="transaction-form"><div class="dialog-heading"><div><span class="eyebrow">YOUR HOUSEHOLD LEDGER</span><h2 id="transaction-title">Add a transaction</h2></div><button class="icon-button" type="button" id="close-transaction" aria-label="Close transaction form">${icon('close')}</button></div><input type="hidden" name="id"><fieldset class="direction-toggle"><legend>Transaction direction</legend><label><input type="radio" name="type" value="out" checked><span>${icon('arrowUp')} Money out</span></label><label><input type="radio" name="type" value="in"><span>${icon('arrowDown')} Money in</span></label></fieldset><label>Description<input name="description" required maxlength="120" placeholder="e.g. Saturday farmers market"></label><div class="form-grid"><label>Date<input type="date" name="date" required value="${month === CURRENT_MONTH ? TODAY : month + '-01'}"></label><label>Amount ($)<input name="amount" type="number" min="0.01" max="99999999" step="0.01" inputmode="decimal" required placeholder="0.00"></label><label>Category<select name="category">${state.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}<option value="income">Income</option></select></label><label>Account<select name="account">${state.accounts.map(a => `<option value="${escape(a)}">${escape(a)}</option>`).join('')}</select></label></div><p class="form-hint" id="transaction-hint">Changes update your dashboard, budgets and reports automatically.</p><div class="dialog-actions"><button type="button" class="button secondary" id="cancel-transaction">Cancel</button><button type="submit" class="button">${icon('check')} Save transaction</button></div></form></dialog>`;
}
export function bind(root, month) {
  const dialog = root.querySelector('#transaction-dialog');
  const form = root.querySelector('#transaction-form');
  const category = form.elements.category;
  function direction() {
    const income = form.elements.type.value === 'in';
    [...category.options].forEach(option => { option.hidden = option.disabled = income ? option.value !== 'income' : option.value === 'income'; });
    if (income) category.value = 'income';
    else if (category.value === 'income') category.value = state.categories[0].id;
  }
  function open(transaction) {
    form.reset();
    form.elements.description.setCustomValidity('');
    root.querySelector('#transaction-title').textContent = transaction ? 'Edit transaction' : 'Add a transaction';
    form.elements.id.value = transaction?.id ?? '';
    if (transaction) for (const key of ['date', 'description', 'category', 'type', 'amount', 'account']) form.elements[key].value = transaction[key];
    direction();
    dialog.showModal();
  }
  root.querySelector('#add-transaction').onclick = () => open();
  root.querySelector('#close-transaction').onclick = root.querySelector('#cancel-transaction').onclick = () => dialog.close();
  form.querySelectorAll('[name="type"]').forEach(input => { input.onchange = direction; });
  const search = root.querySelector('#transaction-search');
  const filter = root.querySelector('#category-filter');
  const selected = filters.get(month);
  search.value = selected?.search ?? '';
  filter.value = selected?.category ?? '';
  const refresh = () => {
    filters.set(month, { search: search.value, category: filter.value });
    root.querySelector('#transaction-list').innerHTML = list(month, search.value, filter.value);
  };
  search.oninput = refresh;
  filter.onchange = refresh;
  root.querySelector('#transaction-list').onclick = event => {
    const edit = event.target.closest('[data-edit]');
    const remove = event.target.closest('[data-delete]');
    if (edit) open(state.transactions.find(t => t.id === edit.dataset.edit));
    if (remove) {
      update(s => { s.transactions = s.transactions.filter(t => t.id !== remove.dataset.delete); });
      toast('Transaction deleted. Your totals are up to date.');
    }
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const fields = new FormData(form);
    const description = fields.get('description').trim();
    if (!description) { form.elements.description.setCustomValidity('Please enter a description.'); form.reportValidity(); return; }
    const id = fields.get('id');
    const transaction = { id: id || uid(), date: fields.get('date'), description, category: fields.get('category'), type: fields.get('type'), amount: Number(Number(fields.get('amount')).toFixed(2)), account: fields.get('account') };
    dialog.close();
    update(s => {
      const index = s.transactions.findIndex(t => t.id === id);
      if (index >= 0) s.transactions[index] = transaction;
      else s.transactions.push(transaction);
    });
    toast(`${id ? 'Transaction updated' : 'Transaction added'}${transaction.date.slice(0, 7) !== month ? ` in ${transaction.date.slice(0, 7)}` : ''}. Your totals are up to date.`);
  };
  form.elements.description.oninput = () => form.elements.description.setCustomValidity('');
  if (new URLSearchParams(location.hash.split('?')[1]).has('add')) {
    history.replaceState(null, '', '#/transactions');
    open();
  }
}
