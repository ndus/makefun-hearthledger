import { state, update } from './store.js';
import { categoryTotals, sum, round, money, monthName, categoryIcon, usageClass, progress, icon, toast } from './util.js';
export function render(month) {
  const categories = categoryTotals(state, month);
  const limit = sum(categories.map(c => c.limit));
  const spent = sum(categories.map(c => c.spent));
  const remaining = round(limit - spent);
  const over = categories.filter(c => c.spent > c.limit);
  const near = categories.filter(c => c.percent >= 85 && c.percent <= 100);
  return `<section class="budget-overview"><div class="budget-overview-copy"><span class="eyebrow">A PLAN WITH ROOM FOR LIFE</span><h2>Make space for what matters.</h2><p>Your spending plan for ${monthName(month)}. Adjust it as life happens.</p></div><span class="overview-illustration">${icon('wallet')}</span></section>
    <section class="summary-strip budget-summary"><div><span>Total monthly budget</span><strong>${money(limit)}</strong></div><div><span>Spent so far</span><strong>${money(spent)}</strong></div><div><span>${remaining < 0 ? 'Over your plan' : 'Still in your plan'}</span><strong class="${remaining >= 0 ? 'positive' : 'negative'}">${money(Math.abs(remaining))}</strong></div><div class="summary-progress"><span>${limit ? (spent / limit * 100).toFixed(1) : '0.0'}% of your budget used</span>${progress(limit ? spent / limit * 100 : 0)}</div></section>
    <div class="section-heading"><h2>Your spending categories <span class="count-badge">${categories.length}</span></h2><span class="muted">${over.length || near.length ? `${over.length} over budget · ${near.length} near limit` : 'Everything is within your plan'}</span></div>
    <section class="budget-grid">${categories.map(c => `<article class="panel budget-card ${usageClass(c.percent)}" data-budget="${c.id}"><div class="row-spread">${categoryIcon(c)}<span class="usage-badge ${usageClass(c.percent)}">${c.percent > 100 ? 'Over budget' : c.percent >= 85 ? 'Near limit' : `${c.percent.toFixed(0)}% used`}</span></div><h3>${c.name}</h3><div class="budget-amount">${money(c.spent)}<span> / ${money(c.limit)}</span></div>${progress(c.percent, usageClass(c.percent))}<p class="remaining ${c.remaining < 0 ? 'negative' : ''}">${c.remaining < 0 ? `${money(Math.abs(c.remaining))} over budget` : `${money(c.remaining)} left to spend`}</p><form class="limit-form" data-category="${c.id}"><label for="limit-${c.id}">${c.percent.toFixed(1)}% used · Monthly limit ($)</label><div><input id="limit-${c.id}" name="limit" aria-label="${c.name} monthly limit" type="number" min="1" max="99999999" step="0.01" inputmode="decimal" value="${c.limit.toFixed(2)}" required><button class="save-button" type="submit">Save</button></div></form></article>`).join('')}</section>
    <div class="tip-note">${icon('spark')}<p><strong>A budget is a guide, not a rulebook.</strong> Your limits are saved for the selected month. Move between months to shape each plan.</p></div>`;
}
export function bind(root, month) {
  root.querySelectorAll('.limit-form').forEach(form => {
    form.onsubmit = event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const limit = round(Number(form.elements.limit.value));
      update(s => { s.budgetOverrides[month] ??= {}; s.budgetOverrides[month][form.dataset.category] = limit; });
      toast(`${state.categories.find(c => c.id === form.dataset.category).name} limit saved for ${monthName(month)}.`);
    };
  });
}
