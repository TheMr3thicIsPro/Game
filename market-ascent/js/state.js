import { RANKS, ASSET_UNLOCK_RANKS, MILESTONES, PRESTIGE_UNLOCK_NET, PRESTIGE_DIVIDEND_BONUS, MAX_PRESTIGE, CHARACTER_TIERS } from './config.js';
import { GameEvents } from './events.js';

const SAVE_KEY = 'market_ascent_v1';

function defaultState() {
  return {
    cash: 500,
    portfolio: {},          // { assetId: { shares, avgBuyPrice, ticksHeld } }
    netWorth: 500,
    netWorthHistory: [{ t: Date.now(), v: 500 }],
    rankNum: 1,
    prestigeCount: 0,
    legacyBonus: 1.0,       // dividend multiplier from prestiges
    totalEarned: 0,
    totalDividends: 0,
    totalTrades: 0,
    sessionStartTime: Date.now(),
    lastTickTime: Date.now(),
    achievements: {},       // { achievementId: timestamp }
    storyBeatsShown: {},    // { netWorthThreshold: true }
    milestonesReached: {},  // { netWorth: true }
    newsHistory: [],        // recent news events for News tab
    priceHistory: {},       // { assetId: [price, ...] } for chart continuity
    gamePhase: 'playing',   // 'playing' | 'game_over'
  };
}

let _state = defaultState();

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      _state = { ...defaultState(), ...saved };
    }
  } catch (e) {
    console.warn('Save corrupted, starting fresh:', e);
    _state = defaultState();
  }
  return _state;
}

export function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(_state));
  } catch (e) {
    console.warn('Failed to save:', e);
  }
}

export function clearState() {
  localStorage.removeItem(SAVE_KEY);
  _state = defaultState();
}

export function getState() { return _state; }

export function getRankData() {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (_state.netWorth >= RANKS[i].minNet) return RANKS[i];
  }
  return RANKS[0];
}

export function getRankProgress() {
  const r = getRankData();
  if (r.nextNet === Infinity) return 1;
  const span = r.nextNet - r.minNet;
  const progress = _state.netWorth - r.minNet;
  return Math.min(1, Math.max(0, progress / span));
}

export function isAssetClassUnlocked(assetClass) {
  const rankData = getRankData();
  return rankData.rank >= ASSET_UNLOCK_RANKS[assetClass];
}

export function getCharacterTier() {
  for (let i = CHARACTER_TIERS.length - 1; i >= 0; i--) {
    if (_state.netWorth >= CHARACTER_TIERS[i].minNet) return CHARACTER_TIERS[i].tier;
  }
  return 'hoodie';
}

export function getPortfolioValue(currentPrices) {
  let total = 0;
  for (const [id, holding] of Object.entries(_state.portfolio)) {
    const price = currentPrices[id] || 0;
    total += holding.shares * price;
  }
  return total;
}

export function updateNetWorth(currentPrices) {
  const portfolioVal = getPortfolioValue(currentPrices);
  const prev = _state.netWorth;
  _state.netWorth = _state.cash + portfolioVal;

  const now = Date.now();
  const lastEntry = _state.netWorthHistory[_state.netWorthHistory.length - 1];
  if (!lastEntry || now - lastEntry.t > 30000) {
    _state.netWorthHistory.push({ t: now, v: _state.netWorth });
    if (_state.netWorthHistory.length > 200) _state.netWorthHistory.shift();
  }

  const prevRankNum = _state.rankNum;
  const newRankData = getRankData();
  if (newRankData.rank > prevRankNum) {
    _state.rankNum = newRankData.rank;
    GameEvents.emit('rank_up', { rank: newRankData });
  }

  checkMilestones(prev, _state.netWorth);
  checkGameOver();
  return _state.netWorth;
}

function checkMilestones(prev, current) {
  for (const m of MILESTONES) {
    if (prev < m && current >= m && !_state.milestonesReached[m]) {
      _state.milestonesReached[m] = true;
      GameEvents.emit('milestone', { netWorth: m });
    }
  }
}

function checkGameOver() {
  if (_state.gamePhase !== 'playing') return;
  if (_state.netWorth < 1 && Object.keys(_state.portfolio).length === 0) {
    _state.gamePhase = 'game_over';
    GameEvents.emit('game_over', {});
  }
}

export function buyAsset(assetId, shares, price) {
  if (shares <= 0) return false;
  const cost = shares * price;
  if (cost > _state.cash) return false;

  _state.cash -= cost;
  if (!_state.portfolio[assetId]) {
    _state.portfolio[assetId] = { shares: 0, avgBuyPrice: 0, ticksHeld: 0 };
  }
  const h = _state.portfolio[assetId];
  const totalCost = h.shares * h.avgBuyPrice + cost;
  h.shares += shares;
  h.avgBuyPrice = totalCost / h.shares;
  _state.totalTrades++;
  GameEvents.emit('trade', { action:'buy', assetId, shares, price, cost });
  return true;
}

export function sellAsset(assetId, shares, price) {
  const h = _state.portfolio[assetId];
  if (!h || shares <= 0 || shares > h.shares) return false;

  const proceeds = shares * price;
  _state.cash += proceeds;
  h.shares -= shares;
  if (h.shares < 0.0001) {
    delete _state.portfolio[assetId];
  }
  _state.totalEarned += proceeds;
  _state.totalTrades++;
  GameEvents.emit('trade', { action:'sell', assetId, shares, price, proceeds });
  return true;
}

export function receiveDividend(amount) {
  _state.cash += amount;
  _state.totalDividends += amount;
}

export function addNewsEvent(event) {
  _state.newsHistory.unshift({ ...event, timestamp: Date.now() });
  if (_state.newsHistory.length > 50) _state.newsHistory.pop();
}

export function unlockAchievement(id) {
  if (_state.achievements[id]) return false;
  _state.achievements[id] = Date.now();
  GameEvents.emit('achievement', { id });
  return true;
}

export function markStoryBeat(netWorth) {
  _state.storyBeatsShown[netWorth] = true;
}

export function shouldShowStoryBeat(netWorth) {
  return !_state.storyBeatsShown[netWorth];
}

export function tickPortfolio() {
  for (const h of Object.values(_state.portfolio)) {
    h.ticksHeld = (h.ticksHeld || 0) + 1;
  }
}

export function canPrestige() {
  return _state.netWorth >= PRESTIGE_UNLOCK_NET && _state.prestigeCount < MAX_PRESTIGE;
}

export function doPrestige() {
  _state.prestigeCount++;
  _state.legacyBonus = 1 + _state.prestigeCount * PRESTIGE_DIVIDEND_BONUS;
  _state.cash = 500;
  _state.portfolio = {};
  _state.netWorth = 500;
  _state.rankNum = 1;
  _state.netWorthHistory = [{ t: Date.now(), v: 500 }];
  _state.totalEarned = 0;
  _state.totalDividends = 0;
  _state.totalTrades = 0;
  _state.milestonesReached = {};
  _state.storyBeatsShown = {};
  _state.gamePhase = 'playing';
  GameEvents.emit('prestige', { count: _state.prestigeCount, bonus: _state.legacyBonus });
}

export function restartGame() {
  const prestige = _state.prestigeCount;
  const bonus = _state.legacyBonus;
  const achievements = _state.achievements;
  _state = defaultState();
  _state.prestigeCount = prestige;
  _state.legacyBonus = bonus;
  _state.achievements = achievements;
}
