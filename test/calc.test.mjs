import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../js/calc.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);
const base = { initial: 10000, monthly: 0, yield: 4, divGrowth: 0, priceGrowth: 0, tax: 0, years: 2, drip: false };

// 10000 at 4% with no growth: 400 a year, every year, when dividends are paid out
test('zero growth, constant 4% yield, DRIP off: 400 a year, every year', () => {
  const r = simulate({ ...base, years: 5 });
  assert.deepEqual(r.rows.map((x) => Math.round(x.income * 100) / 100), [400, 400, 400, 400, 400]);
});

// DRIP on: year 1 buys 400 more shares (10400). Year 2 pays 10400 x 0.04 = 416
test('DRIP on: year 2 income is 416 because year 1 dividends bought shares', () => {
  const r = simulate({ ...base, drip: true });
  near(r.rows[0].income, 400);
  near(r.rows[1].income, 416);
  near(r.rows[1].shares, 10816); // 10400 + 416 reinvested at the end of year 2
});

test('DRIP on earns at least as much income as DRIP off, every year', () => {
  const o = { initial: 10000, monthly: 100, yield: 3.5, divGrowth: 5, priceGrowth: 4, tax: 15, years: 20 };
  const on = simulate({ ...o, drip: true }), off = simulate({ ...o, drip: false });
  on.rows.forEach((x, i) => assert.ok(x.income >= off.rows[i].income - 1e-9, `year ${i + 1}`));
  assert.ok(on.totalIncome > off.totalIncome);
});

// Tax 25% on 400: net 300
test('25% dividend tax turns 400 gross into 300 net', () => {
  const r = simulate({ ...base, years: 1, tax: 25 });
  near(r.rows[0].income, 300);
});

// Income grows 4% a year on DRIP: 400 x 1.04^5 = 486.66 in year 6, while year 5 is 467.94.
// Target 40 a month = 480 a year, so the first year at or above it is year 6.
test('DRIP on reaches a 40 a month target in year 6', () => {
  const r = simulate({ ...base, drip: true, years: 10, targetMonthly: 40 });
  assert.equal(r.targetYear, 6);
  near(r.rows[4].income, 467.94);
  near(r.rows[5].income, 486.66);
});

test('DRIP off never reaches a target above its flat 400 a year', () => {
  const r = simulate({ ...base, years: 10, targetMonthly: 40 });
  assert.equal(r.targetYear, null);
});

test('zero years and zero yield give no NaN', () => {
  const none = simulate({ ...base, years: 0 });
  near(none.finalValue, 10000);
  const flat = simulate({ ...base, yield: 0, years: 3, targetMonthly: 10 });
  assert.equal(flat.targetYear, null);
  assert.ok(flat.rows.every((x) => Number.isFinite(x.income) && x.income === 0));
});
