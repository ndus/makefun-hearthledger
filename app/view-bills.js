import { state, update } from './store.js';
import { billStatus, daysInMonth, dateOf, monthName, money, sum, round, CURRENT_MONTH, TODAY, icon, escape, toast } from './util.js';
function calendar(month) {
  const offset = dateOf(`${month}-01`).getDay();
  const blanks = Array.from({ length: offset }, () => '<div class="calendar-blank" aria-hidden="true"></div>').join('');
  const days = Array.from({ length: daysInMonth(month) }, (_, index) => {
    const day = index + 1;
    const bills = state.bills.filter(b => Math.min(b.due, daysInMonth(month)) === day);
    const today = month === CURRENT_MONTH && day === Number(TODAY.slice(-2));
    return `<div class="calendar-day ${bills.length ? 'has-bill' : ''} ${today ? 'today' : ''}" ${today ? 'aria-current="date"' : ''} aria-label="${monthName(month)} ${day}${bills.length ? `: ${bills.map(b => escape(b.name)).join(', ')}` : ''}"><span>${day}</span>${bills.length ? `<i class="bill-dot ${bills.every(b => billStatus(state, b, month) === 'Paid') ? 'paid-dot' : ''}"></i>` : ''}</div>`;
  }).join('');
  return `<div class="calendar-grid">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => `<span class="calendar-weekday" aria-label="${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]}">${d}</span>`).join('')}${blanks}${days}</div>`;
}
export function render(month) {
  const bills = [...state.bills].sort((a, b) => a.due - b.due);
  const total = sum(bills.map(b => b.amount));
  const paid = sum(bills.filter(b => billStatus(state, b, month) === 'Paid').map(b => b.amount));
  const unpaid = bills.filter(b => billStatus(state, b, month) !== 'Paid');
  return `<section class="summary-strip"><div><span>Due this month</span><strong>${money(total)}</strong></div><div><span>Already paid</span><strong class="positive">${money(paid)}</strong></div><div><span>Still to pay</span><strong>${money(round(total - paid))}</strong></div><div><span>Ahead of you</span><strong>${unpaid.length}<small> ${unpaid.length === 1 ? 'bill' : 'bills'} to go</small></strong></div></section>
    <section class="bills-layout"><article class="panel bills-panel"><div class="panel-heading"><div><h2>Household essentials</h2><p>Small reminders. Fewer surprises.</p></div><span class="subtle-pill">${bills.length} recurring bills</span></div><div class="bill-list">${bills.map(b => {
      const status = billStatus(state, b, month);
      return `<div class="bill-row"><span class="category-icon" style="--category-color:${status === 'Paid' ? '#548465' : '#c58a33'}">${icon(b.icon)}</span><div class="bill-description grow"><strong>${escape(b.name)} ${b.autopay ? '<span class="autopay-badge">Autopay</span>' : ''}</strong><small>${escape(b.provider)} · Due ${monthName(month, true)} ${Math.min(b.due, daysInMonth(month))} · ${escape(b.frequency)}</small></div><div class="bill-amount"><strong>${money(b.amount)}</strong><span class="status-badge ${status === 'Paid' ? 'healthy' : status === 'Due soon' ? 'warning' : ''}">${status === 'Paid' ? icon('check') : ''}${status}</span></div>${status !== 'Paid' ? `<button class="button secondary small" data-paid="${b.id}">Mark paid</button>` : '<span class="paid-marker" aria-label="Payment complete">' + icon('check') + '</span>'}</div>`;
    }).join('')}</div></article><aside><article class="panel calendar-panel"><div class="panel-heading"><div><h2>${monthName(month)}</h2><p>Your bill calendar</p></div>${icon('calendar', 'muted')}</div>${calendar(month)}<div class="calendar-key"><span><i class="bill-dot"></i>Bill due</span><span><i class="bill-dot paid-dot"></i>Paid</span><span><i class="today-key"></i>Today</span></div></article><div class="tip-note bill-tip">${icon('shield')}<p><strong>A calmer kind of calendar.</strong> Autopay bills are still worth a quick check. Today is November 26, 2026.</p></div></aside></section><p class="page-footnote">${icon('calendar')} This checklist assumes bills due before today were paid. Marking a bill paid updates the checklist; record its payment in Transactions to change spending.</p>`;
}
export function bind(root, month) {
  root.querySelectorAll('[data-paid]').forEach(button => {
    button.onclick = () => {
      update(s => { s.billPayments[month] ??= []; if (!s.billPayments[month].includes(button.dataset.paid)) s.billPayments[month].push(button.dataset.paid); });
      toast('Bill marked paid. One less thing on your mind.');
    };
  });
}
