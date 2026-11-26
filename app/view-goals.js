import { state, update } from './store.js';
import { sum, round, money, progress, projectedMonth, CURRENT_MONTH, icon, escape, uid, toast } from './util.js';
export function render() {
  const saved = sum(state.goals.map(g => g.saved));
  const target = sum(state.goals.map(g => g.target));
  const monthly = sum(state.goals.map(g => g.monthly));
  return `<section class="budget-overview"><div class="budget-overview-copy"><span class="eyebrow">LITTLE BY LITTLE, CLOSER TOGETHER</span><h2>Good things are growing.</h2><p>Give your dreams a name, a plan, and a little room to grow.</p></div><span class="overview-illustration">${icon('leaf')}</span></section>
    <section class="summary-strip"><div><span>Saved toward your goals</span><strong>${money(saved)}</strong></div><div><span>Your combined target</span><strong>${money(target)}</strong></div><div><span>Monthly contributions</span><strong>${money(monthly)}</strong></div><div><span>Dreams in progress</span><strong>${state.goals.filter(g => g.saved < g.target).length}<small> of ${state.goals.length} goals</small></strong></div></section>
    <section class="goals-grid">${state.goals.map(g => {
      const percent = g.target ? g.saved / g.target * 100 : 100;
      const left = Math.max(0, round(g.target - g.saved));
      return `<article class="panel goal-card"><div class="row-spread"><span class="category-icon" style="--category-color:${g.color}">${icon(g.icon)}</span><span class="goal-percent" style="color:${g.color}">${percent.toFixed(0)}<small>%</small></span></div><h2>${escape(g.name)}</h2><p>${escape(g.note)}</p><div class="goal-amount">${money(g.saved)} <span>of ${money(g.target)}</span></div>${progress(percent, '', g.color)}<div class="goal-facts"><div><span>Monthly contribution</span><strong>${money(g.monthly)}</strong></div><div><span>${left ? 'On track for' : 'Milestone'}</span><strong>${projectedMonth(g, CURRENT_MONTH)}</strong></div></div><form class="add-funds-form" data-goal="${escape(g.id)}"><label class="sr-only" for="fund-${escape(g.id)}">Add funds to ${escape(g.name)}</label><span class="input-prefix">$</span><input id="fund-${escape(g.id)}" name="amount" type="number" min="0.01" max="99999999" step="0.01" inputmode="decimal" placeholder="Amount" required><button class="button secondary" type="submit">${icon('plus')} Add funds</button></form></article>`;
    }).join('')}</section>
    <section class="panel new-goal-panel"><div><span class="eyebrow">WHAT’S NEXT FOR YOUR FAMILY?</span><h2>A new dream starts here.</h2><p>A small first step toward something wonderful.</p></div><form id="new-goal-form"><label>Goal name<input name="name" required maxlength="70" placeholder="e.g. A garden of our own"></label><label>Target amount ($)<input name="target" type="number" min="0.01" max="99999999" step="0.01" inputmode="decimal" required placeholder="5,000.00"></label><label>Monthly contribution ($)<input name="monthly" type="number" min="0" max="99999999" step="0.01" inputmode="decimal" required placeholder="200.00"></label><button class="button" type="submit">${icon('plus')} Create goal</button></form></section><p class="page-footnote">${icon('leaf')} Projections start in November 2026. Goal funds are earmarked savings; adding funds does not create a ledger transaction.</p>`;
}
export function bind(root) {
  root.querySelectorAll('.add-funds-form').forEach(form => {
    form.onsubmit = event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const amount = Number(form.elements.amount.value);
      update(s => { const goal = s.goals.find(g => g.id === form.dataset.goal); goal.saved = round(goal.saved + amount); });
      toast(`${money(amount)} added. A little closer to your goal.`);
    };
  });
  const form = root.querySelector('#new-goal-form');
  form.onsubmit = event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const name = form.elements.name.value.trim();
    if (!name) { form.elements.name.setCustomValidity('Please give your goal a name.'); form.reportValidity(); return; }
    update(s => s.goals.push({ id: uid(), name, note: 'Something worth looking forward to.', target: round(Number(form.elements.target.value)), monthly: round(Number(form.elements.monthly.value)), saved: 0, icon: 'target', color: '#548465' }));
    toast('A new goal, a new beginning. Your goal has been created.');
  };
  form.elements.name.oninput = () => form.elements.name.setCustomValidity('');
}
