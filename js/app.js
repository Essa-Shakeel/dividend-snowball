// UI wiring for Dividend Snowball.
import { $, readForm, money, num, table, kpis, onInput, ready } from './ui.js';
import { barChart } from './chart.js';
import { simulate } from './calc.js';

function render() {
  const f = readForm($('#inputs'));
  const r = simulate(f);
  const off = simulate({ ...f, drip: false });
  const extra = r.totalIncome - off.totalIncome;

  kpis($('#kpis'), [
    { label: 'Target income reached', value: r.targetYear ? `Year ${r.targetYear}` : 'Not reached', tone: r.targetYear ? 'good' : 'warn' },
    { label: 'Monthly income, final year', value: money(r.rows.length ? r.rows[r.rows.length - 1].monthly : 0, 0), tone: 'main' },
    { label: 'Portfolio value at end', value: money(r.finalValue, 0) },
    { label: 'Extra income from DRIP', value: money(f.drip ? extra : 0, 0) },
  ]);

  $('#verdict').textContent = r.targetYear
    ? `Dividends cover ${money(f.targetMonthly, 0)} a month from year ${r.targetYear}. After tax, you receive ${money(r.totalIncome, 0)} over ${num(r.years)} years.`
    : `Dividends stay below ${money(f.targetMonthly, 0)} a month for ${num(r.years)} years. Raise the add-on, the yield or the dividend growth.`;

  barChart($('#chart'), {
    labels: r.rows.map((x) => x.year),
    series: [{ name: 'After-tax income', data: r.rows.map((x) => x.income) }],
    y: (v) => money(v, 0),
  });

  table($('#table'), ['Year', 'Shares', 'Annual income', 'Monthly income', 'Portfolio value'],
    r.rows.map((x) => [x.year, num(x.shares, 1), money(x.income, 0), money(x.monthly, 0), money(x.value, 0)]),
    { num: [0, 1, 2, 3, 4], tall: true });
}

onInput($('#inputs'), render);
render();
ready();
