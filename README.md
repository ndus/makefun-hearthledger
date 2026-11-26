[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/ndus/makefun-hearthledger/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/ndus/makefun-hearthledger/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# HearthLedger

**A home for your money. Room for what matters.**

HearthLedger is a warm, private household budget site. Follow the Hartley family's everyday finances through six connected pages: a monthly dashboard, a searchable and editable transaction ledger, category budgets, savings goals, recurring bills, and six-month reports. Every financial total is calculated from the household's ledger and settings.

The demo opens in **November 2026**, with today fixed to **November 26, 2026**. It includes 71 transactions across June–November, three accounts, eight spending categories, four savings goals, and eight recurring bills. Income is $6,800 per month. Month arrows carry your selected month between pages. New months start with an empty ledger and default category limits.

## Run locally

Node 22 with direct TypeScript support is sufficient. No installation, dependencies, build process, or external services are required.

```sh
node serve.ts
```

Open **http://localhost:8080**. To choose a different port:

```sh
node serve.ts --port 8090
```

All assets are local. The app makes no external requests and uses system fonts, inline SVG charts, and inline SVG icons. Serve `app/` with any static server; hash routes also work below a subdirectory.

## Explore

- **Dashboard (`#/`)** — monthly income, spending, spendable balance, savings rate and comparisons; category donut; six-month income and spending bars; five budgets nearest their limits; four upcoming bills; six recent transactions.
- **Transactions (`#/transactions`)** — text search, category filter, and a labelled add/edit dialog. Delete a row to remove it. Entries can be assigned any date; switch months to view entries outside the selected month.
- **Budgets (`#/budgets`)** — eight category cards with usage, remaining money, status colours and individual monthly limit editors. Edited limits apply to the selected month only.
- **Goals (`#/goals`)** — track savings, fund a goal, or create a new one. Completion projections use the monthly contribution, rounded up to whole months after November 2026. Zero contributions show an instruction instead of an invalid date.
- **Bills (`#/bills`)** — due dates, autopay information, paid/due-soon/upcoming status and a month calendar. Due soon means within seven days of the fixed demo date. Bills before today are assumed paid; marking another bill paid persists its checklist status.
- **Reports (`#/reports`)** — a rolling six-month financial table, category breakdown, four computed insights, and a rolling six-month summary.

“Left to spend” is income minus spending. Savings rate is that balance divided by income; the interface shows an em dash when there is no income to compare against. Bill checklists and earmarked goal balances are settings, separate from bank transactions: marking a bill paid or funding a goal does not silently duplicate a ledger entry. Record actual cash movements in Transactions.

Changes persist under one localStorage key, `hearthledger.household.v1`. Multiple tabs update together. **Reset demo data** restores the original household after confirmation. If browser storage is blocked or full, the app keeps working in memory and displays a notice. Data is stored only on the current device; this demo does not connect to banks.

## App structure

```text
app/
  index.html            Accessible entry point and local asset links
  style.css             Warm identity, desktop sidebar and mobile tab layout
  util.js               Formatting, calendar helpers, icons and financial selectors
  data.js               Original household, transaction and settings seed
  store.js              One-key persistence, updates, subscriptions and reset
  charts.js             Inline SVG donut, grouped bars and sparklines
  view-dashboard.js     Monthly household overview
  view-transactions.js  Filterable ledger and add/edit/delete behaviour
  view-budgets.js       Monthly spending plans and limit editors
  view-goals.js         Savings goals, funding and projections
  view-bills.js         Recurring checklist and calendar
  view-reports.js       Six-month reports and calculated insights
  main.js               Hash router, app shell, month controls and navigation
```

## Offline audit checks

```sh
node tests/audit.mjs
```

The dependency-free suite uses independent integer-cent calculations to check all six original months and the resulting Dashboard, Budgets, Bills and Reports output. It exercises the actual handlers for transaction search, filters, add/edit/delete (including income and date changes), month navigation, budget editing, goal funding/creation, bill payments, reset and storage events/failures. It also checks empty months, deficits, leap years and packaging path guards. `tests/dom-double.mjs` supplies a small DOM double: these checks do **not** establish real-browser rendering, native validation or accessibility behaviour.

The November seed reconciles to **$6,800.00 income**, **$4,083.50 spending** and **$2,716.50 left after spending**. Shopping is **$25.50 over** its $300 limit; Dining Out is **91.8% used**. These are audit examples; the app computes its figures from the ledger on every render.

The second-pass sandbox could not bind the local preview port (`EPERM`) or launch Chromium. Real HTTP 200 checks and the planned 1280px / 390px screenshot inspection therefore remain to be run in an environment that permits a local browser and server. No screenshots have been generated here. JavaScript syntax, offline integration and packaging checks are runnable without network access.

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The entry program rejects output paths that overlap source directories, copies `app/` and, when present, `screenshots/` into the output directory and builds `dossier.json` using the unmodified competition helper. The default output directory is `/output`. The supplied helper requires images: before capture, the program writes a preview dossier with an explicit missing-screenshots note. With screenshots present, the dossier is the helper's exact output. `shots.json` plans four captures; screenshots are intentionally left for the capture stage and the directory is not created by this build.

MIT licensed. Copyright HearthLedger contributors.
