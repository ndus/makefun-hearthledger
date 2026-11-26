import { state } from './store.js';
import { totals, categoryTotals, monthTransactions, categoryFor, money, round, sum, monthName, dateLabel, shiftMonth, sixMonths, progress, usageClass, nextBills, icon, categoryIcon, escape } from './util.js';
import { donut, cashflow, sparkline } from './charts.js';

function comparison(current, previous, inverse = false, points = false, hasPrevious = true) {
  if (!hasPrevious) return '<span class="comparison-note">No activity last month</span>';
  if (!points && !previous && current) return '<span class="comparison-note">New activity this month</span>';
  const difference = points ? current - previous : previous ? (current - previous) / Math.abs(previous) * 100 : 0;
  const good = inverse ? difference <= 0 : difference >= 0;
  return `<span class="comparison ${good ? 'positive' : 'negative'}">${icon(difference >= 0 ? 'arrowUp' : 'arrowDown')}${Math.abs(difference).toFixed(1)}${points ? ' pts' : '%'}</span><span class="comparison-note">vs. last month</span>`;
}
export function render(month) {
  const current = totals(state, month);
  const previous = totals(state, shiftMonth(month, -1));
  const history = sixMonths(month).map(period => totals(state, period));
  const categories = categoryTotals(state, month);
  const budgetTotal = sum(categories.map(c => c.limit));
  const closest = [...categories].sort((a, b) => b.percent - a.percent).slice(0, 5);
  const bills = nextBills(state, month);
  const recent = monthTransactions(state, month).slice(0, 6);
  const stat = (label, value, key, symbol, extra = '') => `<article class="stat-card ${extra}"><div class="stat-label">${label}<span class="stat-icon">${icon(symbol)}</span></div><div class="stat-value ${current[key] < 0 ? 'negative' : ''}">${value}</div><div class="stat-bottom"><div>${key === 'rate' && !current.income ? '<span class="comparison-note">No income recorded</span>' : comparison(current[key], previous[key], key === 'spending', key === 'rate', key === 'rate' ? previous.income > 0 : previous.count > 0)}</div>${sparkline(history.map(t => t[key]))}</div></article>`;
  return `<section class="welcome-note"><span>${icon('leaf')} A little awareness goes a long way.</span><span>Your month, at a glance.</span></section>
    <section class="stats-grid" aria-label="Monthly overview">
      ${stat('Money in', money(current.income), 'income', 'arrowDown', 'featured')}
      ${stat('Money out', money(current.spending), 'spending', 'arrowUp')}
      ${stat('Left to spend', money(current.saved), 'saved', 'wallet')}
      ${stat('Savings rate', current.income ? `${current.rate.toFixed(1)}<span class="value-unit">%</span>` : '—', 'rate', 'leaf')}
    </section>
    <section class="dashboard-charts">
      <article class="panel spending-panel"><div class="panel-heading"><div><h2>Where it all goes</h2><p>Spending by category</p></div><span class="subtle-pill">${monthName(month, true)}</span></div>
        <div class="spending-content">${donut(categories)}<ul class="donut-legend">${[...categories].sort((a, b) => b.spent - a.spent).map(c => `<li><span class="legend-label"><i style="background:${c.color}"></i>${c.name}</span><strong>${money(c.spent)}</strong></li>`).join('')}</ul></div>${!current.count ? '<p class="chart-empty-note">A fresh month. Add a transaction to start your picture.</p>' : !current.spending ? '<p class="chart-empty-note">No spending recorded this month.</p>' : ''}
      </article>
      <article class="panel cashflow-panel"><div class="panel-heading"><div><h2>A steadier rhythm</h2><p>Cash flow over the last 6 months</p></div>${icon('chart', 'muted')}</div><div class="chart-legend"><span><i class="income-dot"></i>Money in</span><span><i class="spending-dot"></i>Money out</span></div>${cashflow(state, month)}<div class="cashflow-summary"><span>${monthName(month, true)} net cash flow</span><strong class="${current.saved < 0 ? 'negative' : 'positive'}">${money(current.saved)}</strong></div></article>
    </section>
    <section class="dashboard-details">
      <article class="panel"><div class="panel-heading"><div><h2>Budgets at a glance</h2><p>${money(Math.abs(round(budgetTotal - current.spending)))} ${current.spending > budgetTotal ? 'over your plan' : 'remaining in your plan'}</p></div><a class="text-link" href="#/budgets">View all ${icon('arrowRight')}</a></div><div class="budget-list">${closest.map(c => `<div class="budget-row ${usageClass(c.percent)}"><div class="row-spread"><span>${categoryIcon(c)}<strong>${c.name}</strong>${c.percent > 100 ? '<span class="small-warning">Over budget</span>' : c.percent >= 85 ? '<span class="small-warning near-limit">Near limit</span>' : ''}</span><span><strong>${money(c.spent)}</strong><small> / ${money(c.limit)}</small></span></div>${progress(c.percent, usageClass(c.percent))}</div>`).join('')}</div></article>
      <article class="panel"><div class="panel-heading"><div><h2>Coming up</h2><p>A little heads-up for your household</p></div><a class="text-link" href="#/bills">All bills ${icon('arrowRight')}</a></div><div class="upcoming-list">${bills.length ? bills.map(b => `<div class="upcoming-row"><span class="date-tile"><small>${dateLabel(b.date).split(' ')[0]}</small><strong>${Number(b.date.slice(-2))}</strong></span><div class="grow"><strong>${escape(b.name)}</strong><small>${escape(b.provider)}${b.autopay ? ' · Autopay' : ''}</small></div><strong>${money(b.amount)}</strong></div>`).join('') : '<div class="empty-state">You’re all caught up. A calm calendar ahead.</div>'}</div></article>
    </section>
    <section class="panel recent-panel"><div class="panel-heading"><div><h2>Recent activity</h2><p>The little things that make up the bigger picture</p></div><a class="text-link" href="#/transactions">All transactions ${icon('arrowRight')}</a></div><div class="activity-list">${recent.length ? recent.map(t => {
      const c = categoryFor(state, t.category);
      return `<div class="activity-row">${categoryIcon(c)}<div class="grow"><strong>${escape(t.description)}</strong><small>${dateLabel(t.date)} · ${escape(t.account)}</small></div><span class="category-chip" style="--category-color:${c.color}">${c.name}</span><strong class="amount ${t.type === 'in' ? 'positive' : ''}">${t.type === 'in' ? '+' : '−'}${money(t.amount)}</strong></div>`;
    }).join('') : '<div class="empty-state">A fresh page for this month. <a href="#/transactions?add=1">Add your first transaction.</a></div>'}</div></section>
    <p class="page-footnote">${icon('shield')} A home for your money. Private by design, saved on this device.</p>`;
}
export function bind() {}
