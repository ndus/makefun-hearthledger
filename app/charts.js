import { money, monthName, totals, sixMonths, sum, escape } from './util.js';
export function donut(categories) {
  const total = sum(categories.map(c => c.spent));
  let offset = 0;
  const circumference = 2 * Math.PI * 76;
  const rings = categories.filter(c => c.spent > 0).sort((a, b) => b.spent - a.spent).map(category => {
    const length = total ? category.spent / total * circumference : 0;
    const gap = Math.min(4, length / 4);
    const ring = `<circle cx="112" cy="112" r="76" fill="none" stroke="${category.color}" stroke-width="23" stroke-dasharray="${Math.max(0, length - gap)} ${circumference - Math.max(0, length - gap)}" stroke-dashoffset="${-offset}" transform="rotate(-90 112 112)"><title>${escape(category.name)}: ${money(category.spent)}</title></circle>`;
    offset += length;
    return ring;
  }).join('');
  return `<svg class="donut-chart" viewBox="0 0 224 224" role="img" aria-label="Spending by category. Total ${money(total)}"><circle cx="112" cy="112" r="76" fill="none" stroke="#eeeae2" stroke-width="23"/>${rings}<text x="112" y="104" text-anchor="middle" class="chart-caption">TOTAL SPENT</text><text x="112" y="130" text-anchor="middle" class="donut-value">${money(total)}</text><text x="112" y="151" text-anchor="middle" class="chart-caption-small">this month</text></svg>`;
}
export function cashflow(state, month) {
  const months = sixMonths(month).map(period => ({ month: period, ...totals(state, period) }));
  const max = Math.max(1000, ...months.flatMap(m => [m.income, m.spending]));
  const ceiling = Math.ceil(max / 2000) * 2000;
  const baseline = 177;
  const top = 22;
  const height = baseline - top;
  const ticks = Array.from({ length: 5 }, (_, i) => ceiling / 4 * i);
  const grid = ticks.map(value => {
    const y = baseline - value / ceiling * height;
    return `<line x1="43" y1="${y}" x2="452" y2="${y}" stroke="#eceee9" stroke-dasharray="3 4"/><text x="33" y="${y + 4}" text-anchor="end" class="axis-label">$${value / 1000}k</text>`;
  }).join('');
  const bars = months.map((period, i) => {
    const x = 64 + i * 66;
    const incomeHeight = period.income / ceiling * height;
    const spendingHeight = period.spending / ceiling * height;
    return `<g><title>${monthName(period.month)}: income ${money(period.income)}, spending ${money(period.spending)}</title><rect x="${x}" y="${baseline - incomeHeight}" width="16" height="${incomeHeight}" rx="4" fill="#285e46"/><rect x="${x + 21}" y="${baseline - spendingHeight}" width="16" height="${spendingHeight}" rx="4" fill="#e9b563"/><text x="${x + 18}" y="201" text-anchor="middle" class="axis-label ${period.month === month ? 'axis-active' : ''}">${monthName(period.month, true)}</text></g>`;
  }).join('');
  return `<svg class="cashflow-chart" viewBox="0 0 470 218" role="img" aria-label="Income and spending for the six months ending ${monthName(month)}">${grid}${bars}</svg>`;
}
export function sparkline(values, color = 'currentColor') {
  const max = Math.max(1, ...values.map(Math.abs));
  const min = Math.min(0, ...values);
  const points = values.map((v, i) => `${i * 20},${30 - (v - min) / (max - min || 1) * 25}`).join(' ');
  return `<svg viewBox="0 0 100 36" class="sparkline" aria-hidden="true"><polyline points="${points}" stroke="${color}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
