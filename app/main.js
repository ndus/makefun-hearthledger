import { state, subscribe, reset, isPersistent } from './store.js';
import { CURRENT_MONTH, monthName, shiftMonth, totals, categoryTotals, sum, money, progress, icon, escape, toast } from './util.js';
import * as dashboard from './view-dashboard.js';
import * as transactions from './view-transactions.js';
import * as budgets from './view-budgets.js';
import * as goals from './view-goals.js';
import * as bills from './view-bills.js';
import * as reports from './view-reports.js';

const pages = [
  { path: '/', name: 'Dashboard', icon: 'grid', subtitle: 'A home for your money. Room for what matters.', view: dashboard },
  { path: '/transactions', name: 'Transactions', icon: 'swap', subtitle: 'The everyday moments behind your money.', view: transactions },
  { path: '/budgets', name: 'Budgets', icon: 'wallet', subtitle: 'A thoughtful plan for everyday living.', view: budgets },
  { path: '/goals', name: 'Goals', icon: 'target', subtitle: 'For the things you’re looking forward to.', view: goals },
  { path: '/bills', name: 'Bills', icon: 'calendar', subtitle: 'Keep the essentials comfortably on track.', view: bills },
  { path: '/reports', name: 'Reports', icon: 'chart', subtitle: 'A little perspective on how far you’ve come.', view: reports },
];
const brand = `<span class="brand-symbol">${icon('home')}<i></i></span><span>Hearth<span class="brand-light">Ledger</span><small>A HOME FOR YOUR MONEY</small></span>`;
let selectedMonth = CURRENT_MONTH;
const app = document.getElementById('app');
function render() {
  const route = (location.hash.slice(1).split('?')[0] || '/');
  const page = pages.find(p => p.path === route) ?? pages[0];
  const total = totals(state, selectedMonth);
  const planned = sum(categoryTotals(state, selectedMonth).map(c => c.limit));
  document.title = `${page.name} · HearthLedger`;
  app.innerHTML = `<aside class="sidebar"><a class="brand" href="#/" aria-label="HearthLedger dashboard">${brand}</a><div class="workspace-label">YOUR HOUSEHOLD</div><nav class="main-nav" aria-label="Main navigation">${pages.map(p => `<a href="#${p.path}" class="nav-link ${p.path === page.path ? 'active' : ''}" ${p.path === page.path ? 'aria-current="page"' : ''}>${icon(p.icon)}<span>${p.name}</span>${p.path === page.path ? '<i class="active-dot"></i>' : ''}</a>`).join('')}</nav><div class="sidebar-footer"><div class="sidebar-note"><span class="sidebar-note-icon">${icon('leaf')}</span><strong>Little steps.<br>Lasting peace of mind.</strong><p>Every mindful choice brings your household closer.</p></div><div class="mini-month"><span>${monthName(selectedMonth)} <i></i></span><strong>${money(total.saved)}</strong><small>left after spending</small>${progress(planned ? total.spending / planned * 100 : 0)}<div><small>${planned ? (total.spending / planned * 100).toFixed(0) : 0}% of budget used</small>${icon('wallet')}</div></div><button class="reset-button" id="reset-demo">${icon('reset')} Reset demo data</button><div class="sidebar-signoff">Made for life, together.</div></div></aside>
    <div class="main-shell"><header class="topbar"><a class="brand mobile-brand" href="#/">${brand}</a><div class="breadcrumb">OUR HOME <span>/</span> ${page.name.toUpperCase()}</div><div class="topbar-right"><span class="device-status ${isPersistent() ? '' : 'storage-error'}"><i></i>${isPersistent() ? 'Saved on this device' : 'Changes held in memory'}</span><span class="household-avatar">H</span><div class="household-name"><strong>${escape(state.household)}</strong><small>Growing together since 2020</small></div></div></header>
      <main id="main-content" tabindex="-1"><div class="page-heading"><div><span class="eyebrow">${escape(state.household).toUpperCase()} · YOUR HOUSEHOLD, IN BALANCE</span><h1>${page.name}</h1><p>${page.subtitle}</p></div><div class="heading-actions"><div class="month-picker" aria-label="Selected month"><button id="previous-month" aria-label="Previous month" title="Previous month">${icon('chevronLeft')}</button><span aria-live="polite">${monthName(selectedMonth)}</span><button id="next-month" aria-label="Next month" title="Next month">${icon('chevronRight')}</button></div>${page.path === '/' ? `<a class="button header-add" href="#/transactions?add=1">${icon('plus')} Add transaction</a>` : ''}</div></div>${!isPersistent() ? '<p class="storage-notice" role="alert">Browser storage is unavailable. Your changes work for this visit but may not survive a reload.</p>' : ''}<div id="page-content">${page.view.render(selectedMonth)}</div><footer class="mobile-reset"><button class="reset-button" id="mobile-reset-demo">${icon('reset')} Reset demo data</button><span>Private. Local. Yours.</span></footer></main>
    </div>`;
  app.querySelector('#previous-month').onclick = () => { selectedMonth = shiftMonth(selectedMonth, -1); render(); };
  app.querySelector('#next-month').onclick = () => { selectedMonth = shiftMonth(selectedMonth, 1); render(); };
  const resetDemo = () => {
    if (confirm('Restore the Hartley family demo? This replaces your transactions, budgets, goals and bill checklists on this device.')) {
      selectedMonth = CURRENT_MONTH;
      transactions.clearFilters();
      reset();
      toast('A fresh start. The demo household has been restored.');
    }
  };
  app.querySelector('#reset-demo').onclick = resetDemo;
  app.querySelector('#mobile-reset-demo').onclick = resetDemo;
  page.view.bind(app.querySelector('#page-content'), selectedMonth);
}
subscribe(render);
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  document.getElementById('main-content').focus();
});
window.addEventListener('hashchange', () => { render(); window.scrollTo({ top: 0, behavior: 'instant' }); });
render();
