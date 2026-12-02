// Dividend income projection with optional DRIP. Yearly steps. No DOM: unit-tested in Node.
const MAX_YEARS = 100;
const num = (x) => Number(x) || 0;

/**
 * Units: the share price starts at 1, so the starting amount is also the share count.
 * Each year t (1-based):
 *   1. monthly contributions for the year buy shares at the start-of-year price;
 *   2. dividend per share = yield x (1 + dividend growth)^(t - 1), paid on all shares held;
 *   3. net income = gross dividends x (1 - tax rate);
 *   4. with DRIP on, net income buys shares at the year-end price, otherwise it is paid out as cash.
 */
export function simulate(o) {
  const years = Math.min(MAX_YEARS, Math.max(0, Math.round(num(o.years))));
  const y = num(o.yield) / 100;
  const gd = num(o.divGrowth) / 100;
  const gp = num(o.priceGrowth) / 100;
  const tax = Math.min(1, Math.max(0, num(o.tax) / 100));
  const contrib = Math.max(0, num(o.monthly)) * 12;
  const drip = !!o.drip;
  const targetMonthly = Math.max(0, num(o.targetMonthly));

  let shares = Math.max(0, num(o.initial));
  const rows = [];
  let targetYear = null;
  for (let t = 1; t <= years; t++) {
    const price = (1 + gp) ** (t - 1);
    shares += contrib / price;
    const net = shares * y * (1 + gd) ** (t - 1) * (1 - tax);
    const endPrice = price * (1 + gp);
    if (drip) shares += net / endPrice;
    rows.push({ year: t, income: net, monthly: net / 12, shares, value: shares * endPrice });
    if (targetYear === null && targetMonthly > 0 && net / 12 >= targetMonthly) targetYear = t;
  }
  return {
    rows,
    years,
    totalIncome: rows.reduce((s, r) => s + r.income, 0),
    finalValue: rows.length ? rows[rows.length - 1].value : Math.max(0, num(o.initial)),
    targetYear,
  };
}
