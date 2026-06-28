import { ASSETS, TICK_INTERVAL, DIVIDEND_INTERVAL, MAX_PRICE_HISTORY, OFFLINE_CAP_MS } from './config.js';
import { GameEvents } from './events.js';
import { getState, updateNetWorth, receiveDividend, tickPortfolio } from './state.js';

const prices = {};
const priceHistory = {}; // { assetId: [price,...] }
const newsModifiers = {}; // { assetId or class: { mult, expiresAt } }

let tickTimer = null;
let dividendTimer = null;
let lastTickTime = Date.now();

export function initMarket(savedPriceHistory) {
  for (const [id, asset] of Object.entries(ASSETS)) {
    prices[id] = asset.basePrice;
    priceHistory[id] = [];
    if (savedPriceHistory && savedPriceHistory[id]) {
      priceHistory[id] = savedPriceHistory[id].slice(-MAX_PRICE_HISTORY);
      const last = priceHistory[id][priceHistory[id].length - 1];
      if (last) prices[id] = last;
    }
    if (!priceHistory[id].length) priceHistory[id].push(prices[id]);
  }

  // Catch up offline dividends (capped)
  const state = getState();
  const elapsed = Math.min(Date.now() - state.lastTickTime, OFFLINE_CAP_MS);
  if (elapsed > DIVIDEND_INTERVAL) {
    const ticks = Math.floor(elapsed / DIVIDEND_INTERVAL);
    catchUpDividends(ticks);
  }
}

function catchUpDividends(ticks) {
  const state = getState();
  let total = 0;
  for (const [id, holding] of Object.entries(state.portfolio)) {
    const asset = ASSETS[id];
    if (!asset || !asset.dividendRate) continue;
    const price = prices[id] || asset.basePrice;
    const div = holding.shares * price * asset.dividendRate * ticks * state.legacyBonus;
    total += div;
  }
  if (total > 0) {
    receiveDividend(total);
    updateNetWorth(prices);
    GameEvents.emit('offline_income', { amount: total, ticks });
  }
}

export function startMarket() {
  tickTimer = setInterval(doTick, TICK_INTERVAL);
  dividendTimer = setInterval(doDividends, DIVIDEND_INTERVAL);
  lastTickTime = Date.now();
}

export function stopMarket() {
  clearInterval(tickTimer);
  clearInterval(dividendTimer);
}

function seededRandom(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function doTick() {
  lastTickTime = Date.now();
  const tickSeed = lastTickTime;
  const changes = {};

  for (const [id, asset] of Object.entries(ASSETS)) {
    const currentPrice = prices[id];
    let mult = 1;

    // Apply class-level modifiers
    const classMod = newsModifiers[asset.class];
    if (classMod && classMod.expiresAt > lastTickTime) {
      mult += classMod.mult;
    }
    // Apply asset-specific modifiers
    const assetMod = newsModifiers[id];
    if (assetMod && assetMod.expiresAt > lastTickTime) {
      mult += assetMod.mult;
    }

    // Generate price movement (hash full id string for unique-per-asset randomness)
    const idHash = id.split('').reduce((h, c, i) => h * 31 + c.charCodeAt(0) * (i + 7), 17);
    const rand = (seededRandom(tickSeed + idHash) - 0.5) * 2;
    const volatilityFactor = rand * asset.volatility;
    const driftFactor = asset.drift * mult;
    const changePercent = driftFactor + volatilityFactor;
    const newPrice = Math.max(asset.minPrice, currentPrice * (1 + changePercent));

    prices[id] = newPrice;
    priceHistory[id].push(newPrice);
    if (priceHistory[id].length > MAX_PRICE_HISTORY) priceHistory[id].shift();
    changes[id] = { price: newPrice, change: changePercent };
  }

  tickPortfolio();
  const state = getState();
  const prevNW = state.netWorth;
  updateNetWorth(prices);
  const delta = state.netWorth - prevNW;

  GameEvents.emit('tick', { prices: { ...prices }, changes, delta });

  // Clean up expired modifiers
  for (const key of Object.keys(newsModifiers)) {
    if (newsModifiers[key].expiresAt <= lastTickTime) delete newsModifiers[key];
  }
}

function doDividends() {
  const state = getState();
  let totalDiv = 0;
  const breakdown = {};

  for (const [id, holding] of Object.entries(state.portfolio)) {
    const asset = ASSETS[id];
    if (!asset || !asset.dividendRate) continue;
    const price = prices[id] || asset.basePrice;
    const div = holding.shares * price * asset.dividendRate * state.legacyBonus;
    totalDiv += div;
    breakdown[id] = div;
  }

  if (totalDiv > 0) {
    receiveDividend(totalDiv);
    updateNetWorth(prices);
    GameEvents.emit('dividend', { total: totalDiv, breakdown });
  }
}

export function applyNewsModifier(key, mult, durationTicks) {
  const expiresAt = Date.now() + durationTicks * TICK_INTERVAL;
  newsModifiers[key] = { mult, expiresAt };
}

export function getCurrentPrice(assetId) {
  return prices[assetId] || ASSETS[assetId]?.basePrice || 0;
}

export function getAllPrices() {
  return { ...prices };
}

export function getPriceHistory(assetId) {
  return [...(priceHistory[assetId] || [])];
}

export function getAllPriceHistory() {
  const result = {};
  for (const id of Object.keys(priceHistory)) {
    result[id] = [...priceHistory[id]];
  }
  return result;
}

export function getPriceChange24h(assetId) {
  const hist = priceHistory[assetId];
  if (!hist || hist.length < 2) return 0;
  const old = hist[Math.max(0, hist.length - 10)];
  const current = prices[assetId];
  return (current - old) / old;
}
