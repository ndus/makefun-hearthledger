// Offline financial and event-handler integration checks; no packages or network.
import assert from 'node:assert/strict';
import {writeFileSync, mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {Element, install, click, event} from './dom-double.mjs';
const {doc,data} = install();
const store = await import('../app/store.js');
const util = await import('../app/util.js');
const {seed} = await import('../app/data.js');
const views = Object.fromEntries(await Promise.all(['dashboard','transactions','budgets','goals','bills','reports'].map(async name=>[name,await import(`../app/view-${name}.js`)])));
await import('../app/main.js');
const $ = s => doc.querySelector(s);
const $$ = s => doc.querySelectorAll(s);
let checks = 0;
function test(name, fn) {fn(); checks++; console.log(`PASS ${name}`);}
function route(path) {location.hash = '#'+path; window.emit('hashchange');}
function submit(selector) {const form = $(selector); assert.ok(form, selector); form.onsubmit(event(form));}
function set(form, values) {for (const [name,value] of Object.entries(values)) form.elements[name].value = value;}
function independent(month) {
  const rows = store.state.transactions.filter(t=>t.date.slice(0,7) === month);
  const cents = type=>rows.filter(t=>t.type===type).reduce((n,t)=>n+Math.round(t.amount*100),0);
  return {income:cents('in')/100,spending:cents('out')/100,saved:(cents('in')-cents('out'))/100,count:rows.length};
}
function consistent(month) {
  const expected = independent(month), actual = util.totals(store.state,month);
  for (const key of ['income','spending','saved','count']) assert.equal(actual[key],expected[key]);
  const categories = util.categoryTotals(store.state,month);
  assert.equal(util.sum(categories.map(c=>c.spent)),expected.spending);
  const dashboard = new Element(); dashboard.innerHTML = views.dashboard.render(month);
  const stats = dashboard.querySelectorAll('.stat-value');
  assert.equal(stats[0].textContent,util.money(expected.income));
  assert.equal(stats[1].textContent,util.money(expected.spending));
  assert.equal(stats[2].textContent,util.money(expected.saved));
  assert.equal(dashboard.querySelector('.donut-value').textContent,util.money(expected.spending));
  const budgets = new Element(); budgets.innerHTML = views.budgets.render(month);
  categories.forEach(c=>{
    const card = budgets.querySelector(`[data-budget="${c.id}"]`);
    assert.equal(card.querySelector('.budget-amount').textContent,`${util.money(c.spent)} / ${util.money(c.limit)}`);
  });
  const report = new Element(); report.innerHTML = views.reports.render(month);
  const table = report.querySelector('.report-table');
  const rows = table.querySelector('tbody').querySelectorAll('tr');
  const periods = util.sixMonths(month);
  rows.forEach((row,i)=>{
    const t = independent(periods[i]), cells = row.querySelectorAll('td');
    assert.equal(cells[1].textContent,util.money(t.income));
    assert.equal(cells[2].textContent,util.money(t.spending));
    assert.equal(cells[3].textContent,util.money(t.saved));
    assert.equal(cells[4].textContent,t.income ? `${(t.saved/t.income*100).toFixed(1)}%` : '—');
  });
  const six = periods.map(independent);
  const footer = table.querySelector('tfoot').querySelectorAll('td');
  ['income','spending','saved'].forEach((key,i)=>assert.equal(footer[i+1].textContent,util.money(util.sum(six.map(t=>t[key])))));
  for (const row of dashboard.querySelectorAll('.budget-row')) {
    const label = row.querySelectorAll('strong')[0].textContent;
    const c = categories.find(c=>c.name===label);
    assert.equal(row.querySelectorAll('strong')[1].textContent,util.money(c.spent));
    assert.equal(row.querySelector('small').textContent,` / ${util.money(c.limit)}`);
  }
  const billPage = new Element(); billPage.innerHTML = views.bills.render(month);
  const orderedBills = [...store.state.bills].sort((a,b)=>a.due-b.due);
  billPage.querySelectorAll('.bill-row').forEach((row,i)=>{
    assert.equal(row.querySelector('.bill-amount').querySelector('strong').textContent,util.money(orderedBills[i].amount));
    assert.equal(row.querySelector('.status-badge').textContent,util.billStatus(store.state,orderedBills[i],month));
  });
  const billSummary = billPage.querySelector('.summary-strip').querySelectorAll('strong');
  const paid = util.sum(orderedBills.filter(b=>util.billStatus(store.state,b,month)==='Paid').map(b=>b.amount));
  const scheduled = util.sum(orderedBills.map(b=>b.amount));
  assert.equal(billSummary[0].textContent,util.money(scheduled));
  assert.equal(billSummary[1].textContent,util.money(paid));
  assert.equal(billSummary[2].textContent,util.money(util.round(scheduled-paid)));
  const bills = util.nextBills(store.state,month);
  const upcoming = dashboard.querySelectorAll('.upcoming-row');
  assert.equal(upcoming.length,bills.length);
  upcoming.forEach((row,i)=>assert.equal(row.querySelectorAll('strong').at(-1).textContent,util.money(bills[i].amount)));
  for (const view of Object.values(views)) assert.doesNotMatch(view.render(month),/NaN|Infinity|undefined/);
}
test('all six seed months: independent cent totals, budgets, report rows/footer, dashboard and bills agree',()=>util.sixMonths('2026-11').forEach(consistent));
test('all navigation targets and hash routes render',()=>{
  for (const [path,title] of [['/','Dashboard'],['/transactions','Transactions'],['/budgets','Budgets'],['/goals','Goals'],['/bills','Bills'],['/reports','Reports']]) {
    assert.ok($$('.nav-link').some(a=>a.attrs.href === '#'+path)); route(path); assert.equal($('h1').textContent,title);
  }
});
test('month previous/next and selected-month navigation',()=>{
  route('/'); click($('#previous-month')); assert.equal($('.month-picker').querySelector('span').textContent,'October 2026');
  route('/reports'); assert.match($('#page-content').innerHTML,/October 2026/);
  route('/'); click($('#next-month')); assert.equal($('.month-picker').querySelector('span').textContent,'November 2026');
});
test('search is case-insensitive and category filters combine',()=>{
  route('/transactions'); const search = $('#transaction-search'), filter = $('#category-filter');
  search.value = 'ORCHARD'; search.oninput(); assert.equal($('.transaction-count').textContent,'2 transactions match your filters');
  filter.value = 'dining'; filter.onchange(); assert.match($('#transaction-list').innerHTML,/No transactions match/);
  search.value = ''; search.oninput(); assert.equal($('.transaction-count').textContent,'3 transactions match your filters');
  filter.value = ''; filter.onchange();
});
let id;
test('Add transaction handler updates every financial view',()=>{
  click($('#add-transaction')); assert.equal($('#transaction-dialog').open,true);
  const form = $('#transaction-form'); set(form,{description:'Audit purchase',date:'2026-11-26',amount:'12.34',category:'groceries',account:'Cash',type:'out'});
  submit('#transaction-form'); id = store.state.transactions.at(-1).id;
  assert.equal(independent('2026-11').spending,4095.84); consistent('2026-11');
});
test('Edit handler changes category/amount/date across months; filters survive save',()=>{
  $('#transaction-search').value = 'Audit'; $('#transaction-search').oninput();
  click($(`[data-edit="${id}"]`)); const form = $('#transaction-form');
  assert.equal(form.elements.amount.value,'12.34'); set(form,{amount:'50.55',category:'dining',date:'2026-12-02'}); submit('#transaction-form');
  assert.equal($('#transaction-search').value,'Audit'); assert.equal($('.transaction-count').textContent,'0 transactions match your filters');
  assert.equal(independent('2026-11').spending,4083.5); assert.equal(independent('2026-12').spending,50.55);
  consistent('2026-11'); consistent('2026-12');
});
test('Delete handler updates all views and persistence',()=>{
  click($('#next-month')); click($(`[data-delete="${id}"]`));
  assert.equal(store.state.transactions.some(t=>t.id===id),false); assert.equal(independent('2026-12').spending,0); consistent('2026-12');
  assert.equal(JSON.parse(data.get('hearthledger.household.v1')).transactions.length,seed.transactions.length);
  click($('#previous-month'));
});
test('Cancel after invalid whitespace clears custom validity on reopen; income direction excludes expenses',()=>{
  click($('#add-transaction')); let form = $('#transaction-form'); set(form,{description:'  ',amount:'1'}); submit('#transaction-form');
  assert.ok(form.elements.description.invalid); click($('#cancel-transaction')); click($('#add-transaction')); form = $('#transaction-form'); assert.equal(form.elements.description.invalid,'');
  form.elements.type.value='in'; form.querySelectorAll('[name="type"]')[1].onchange(); assert.equal(form.elements.category.value,'income');
  assert.ok(form.elements.category.options.filter(o=>o.value!=='income').every(o=>o.disabled)); click($('#close-transaction'));
});
test('saving income and editing it into an expense updates both sides of the ledger',()=>{
  click($('#add-transaction')); const form = $('#transaction-form'); form.elements.type.value='in'; form.querySelectorAll('[name="type"]')[1].onchange();
  set(form,{description:'Audit income',date:'2026-11-26',amount:'99.99'}); submit('#transaction-form');
  const incomeId = store.state.transactions.at(-1).id; assert.equal(independent('2026-11').income,6899.99); consistent('2026-11');
  click($(`[data-edit="${incomeId}"]`)); const edit = $('#transaction-form'); edit.elements.type.value='out'; edit.querySelectorAll('[name="type"]')[0].onchange();
  set(edit,{category:'health',amount:'8.88'}); submit('#transaction-form');
  assert.equal(independent('2026-11').income,6800); assert.equal(independent('2026-11').spending,4092.38); consistent('2026-11');
  click($(`[data-delete="${incomeId}"]`)); consistent('2026-11');
});
test('dashboard Add link opens dialog once and strips query',()=>{
  route('/transactions?add=1'); assert.equal($('#transaction-dialog').open,true); assert.equal(location.hash,'#/transactions'); click($('#cancel-transaction'));
});
test('budget editor updates selected month only and recalculates risk styling',()=>{
  route('/budgets'); const form = $('[data-category="shopping"]'); form.elements.limit.value='500.25'; form.onsubmit(event(form));
  assert.equal(util.categoryTotals(store.state,'2026-11').find(c=>c.id==='shopping').limit,500.25);
  assert.equal(util.categoryTotals(store.state,'2026-10').find(c=>c.id==='shopping').limit,300);
  assert.ok($('[data-budget="shopping"]').matches('.healthy')); consistent('2026-11');
});
test('goal funding and New goal form, including zero-contribution projection',()=>{
  route('/goals'); const fund = $('[data-goal="emergency"]'); fund.elements.amount.value='125.50'; fund.onsubmit(event(fund));
  assert.equal(store.state.goals.find(g=>g.id==='emergency').saved,8525.5);
  const before = independent('2026-11'); set($('#new-goal-form'),{name:'Garden <dream>',target:'5000',monthly:'0'}); submit('#new-goal-form');
  const goal = store.state.goals.at(-1); assert.equal(goal.name,'Garden <dream>'); assert.equal(util.projectedMonth(goal,util.CURRENT_MONTH),'Set a monthly contribution');
  assert.match($('#page-content').innerHTML,/Garden &lt;dream&gt;/); assert.deepEqual(independent('2026-11'),before);
});
test('Mark paid updates bill totals, dashboard Coming up, and persists separately from ledger',()=>{
  route('/bills'); const before = independent('2026-11'); click($('[data-paid="gym"]'));
  assert.equal(util.billStatus(store.state,store.state.bills.find(b=>b.id==='gym'),'2026-11'),'Paid');
  assert.equal(util.nextBills(store.state,'2026-11').some(b=>b.id==='gym'&&b.date==='2026-11-27'),false);
  assert.equal($('[data-paid="gym"]'),null); assert.deepEqual(independent('2026-11'),before); consistent('2026-11');
});
test('empty months, overspending months, negative prior balances, and year/leap boundaries',()=>{
  consistent('2027-06'); assert.match(views.dashboard.render('2027-06'),/A fresh month/);
  store.update(s=>s.transactions.push({id:'deficit1',description:'Test expense',date:'2027-01-03',amount:100,type:'out',category:'groceries',account:'Cash'},{id:'deficit2',description:'Test expense',date:'2027-02-03',amount:50,type:'out',category:'groceries',account:'Cash'}));
  consistent('2027-01'); consistent('2027-02');
  const dash = new Element(); dash.innerHTML = views.dashboard.render('2027-02'); assert.match(dash.querySelectorAll('.stat-card')[2].textContent,/50.0%/);
  assert.ok(dash.querySelectorAll('.stat-value')[2].matches('.negative'));
  assert.equal(util.shiftMonth('2026-12',1),'2027-01'); assert.equal(util.daysInMonth('2028-02'),29);
  assert.equal(util.projectedMonth({saved:99,target:100,monthly:0.25},'2026-11'),'March 2027');
});
test('reset confirmation cancel preserves state; confirm restores every seed value and filters',()=>{
  route('/'); const before = JSON.stringify(store.state); globalThis.confirm = ()=>false; click($('#reset-demo')); assert.equal(JSON.stringify(store.state),before);
  globalThis.confirm = ()=>true; click($('#reset-demo')); assert.deepEqual(store.state,seed);
  route('/transactions'); assert.equal($('#transaction-search').value,''); assert.equal($('#category-filter').value,'');
  route('/'); click($('#mobile-reset-demo')); assert.deepEqual(store.state,seed);
});
test('hand-in rejects output paths that would overwrite source files',()=>{
  for (const output of ['app','app/nested','.','..','vendor','screenshots']) {
    const result = spawnSync(process.execPath,['main.ts'],{env:{...process.env,MAKEFUN_OUTPUT_DIR:output},encoding:'utf8'});
    assert.notEqual(result.status,0,output); assert.match(result.stderr,/Choose an output directory separate/);
  }
});
test('storage events reflect other tabs and clear(); corrupt/blocked/full storage stays usable',()=>{
  const copy = structuredClone(seed); copy.transactions.pop(); data.set('hearthledger.household.v1',JSON.stringify(copy)); window.emit('storage',{key:'hearthledger.household.v1'}); assert.deepEqual(store.state,copy);
  data.clear(); window.emit('storage',{key:null}); assert.deepEqual(store.state,seed);
  data.set('hearthledger.household.v1','{broken'); window.emit('storage',{key:'hearthledger.household.v1'}); assert.deepEqual(store.state,seed); assert.equal(store.isPersistent(),true);
  data.set('hearthledger.household.v1',JSON.stringify({...seed,transactions:[null]})); window.emit('storage',{key:'hearthledger.household.v1'}); assert.deepEqual(store.state,seed);
  const get = localStorage.getItem, put = localStorage.setItem; localStorage.getItem=()=>{throw Error('blocked');}; localStorage.setItem=()=>{throw Error('full');};
  window.emit('storage',{key:null}); assert.equal(store.isPersistent(),false); store.update(s=>s.goals[0].saved+=1); assert.equal(store.state.goals[0].saved,8401); assert.match($('#app').innerHTML,/Changes held in memory/);
  localStorage.getItem=get; localStorage.setItem=put; store.reset(); assert.equal(store.isPersistent(),true);
});
if (process.env.AUDIT_HTML_DIR) {
  mkdirSync(process.env.AUDIT_HTML_DIR,{recursive:true});
  for (const [name,view] of Object.entries(views)) writeFileSync(`${process.env.AUDIT_HTML_DIR}/${name}.html`,view.render('2026-11'));
}
console.log(`\n${checks} offline audit groups passed. DOM-double checks do not establish browser layout correctness.`);
// toast() leaves a short timer; clear it so this script exits promptly.
clearTimeout(util.toast.timer);
