import { ASSETS, ASSET_CLASS_META, ACHIEVEMENTS, STORY_BEATS, RANKS, PRESTIGE_UNLOCK_NET, ASSET_UNLOCK_RANKS } from './config.js';
import { getState, getRankData, getRankProgress, isAssetClassUnlocked, canPrestige, getPortfolioValue, shouldShowStoryBeat, markStoryBeat, buyAsset, sellAsset, unlockAchievement, doPrestige, restartGame, updateNetWorth } from './state.js';
import { getCurrentPrice, getAllPrices, getPriceHistory, getPriceChange24h } from './market.js';
import { flashCard, animateNumber, stampBadge, purchaseConfirm, triggerMilestoneBurst, triggerPrestigeShatters, slideUpSheet, slideDownSheet, showModal, hideModal, tickerScroll, drawMiniChart, drawNetWorthChart } from './animations.js';
import { buildTickerText } from './news.js';
import { GameEvents } from './events.js';

let activeTab = 'market';
let activeAssetClass = 'stocks';
let tradeMode = null; // 'buy' | 'sell'
let tradeAssetId = null;
let tradePercent = 0.25;
let prevNetWorth = getState().netWorth;
let netWorthAnimating = false;
let lastPrices = {};

export function initUI() {
  setupTabs();
  setupTradeSheet();
  setupModalCloses();
  setupPrestigeButton();
  renderAll();
  bindGameEvents();
}

function setupTabs() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('.class-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const cls = btn.dataset.class;
      if (!isAssetClassUnlocked(cls)) {
        showLockedToast(cls);
        return;
      }
      activeAssetClass = cls;
      document.querySelectorAll('.class-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderMarketList();
    });
  });
}

function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.tab-content').forEach(s => s.classList.remove('active'));
  document.getElementById(`tab-${tab}`).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  // Class tabs only relevant on market tab
  document.getElementById('class-tab-bar').style.display = tab === 'market' ? 'flex' : 'none';
  if (tab === 'stats') renderStats();
  if (tab === 'portfolio') renderPortfolio();
  if (tab === 'news') renderNews();
  if (tab === 'market') renderMarketList();
}

function setupTradeSheet() {
  const sheet = document.getElementById('trade-sheet');
  const overlay = sheet.querySelector('.sheet-overlay');
  overlay.addEventListener('click', closeTradeSheet);
  sheet.querySelector('.sheet-close').addEventListener('click', closeTradeSheet);

  const slider = document.getElementById('trade-slider');
  slider.addEventListener('input', () => {
    tradePercent = parseFloat(slider.value) / 100;
    updateTradeSheet();
  });

  document.querySelectorAll('.quick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      tradePercent = parseFloat(btn.dataset.pct);
      slider.value = tradePercent * 100;
      updateTradeSheet();
    });
  });

  document.getElementById('confirm-trade').addEventListener('click', executeTrade);
}

function setupModalCloses() {
  document.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal');
      if (modal) hideModal(modal);
    });
  });

  document.getElementById('restart-btn').addEventListener('click', () => {
    hideModal(document.getElementById('gameover-modal'));
    restartGame();
    GameEvents.emit('restarted', {});
    renderAll();
  });
}

function setupPrestigeButton() {
  const btn = document.getElementById('prestige-btn');
  btn.addEventListener('click', () => showPrestigeModal());

  document.getElementById('prestige-confirm').addEventListener('click', () => {
    hideModal(document.getElementById('prestige-modal'));
    triggerPrestigeShatters(() => {
      doPrestige();
      renderAll();
    });
  });

  document.getElementById('prestige-cancel').addEventListener('click', () => {
    hideModal(document.getElementById('prestige-modal'));
  });
}

function bindGameEvents() {
  GameEvents.on('tick', ({ prices, changes, delta }) => {
    lastPrices = prices;
    updateHeader();
    flashPriceCards(changes);
    if (activeTab === 'portfolio') renderPortfolio();
    if (activeTab === 'market') updateMarketPrices(prices, changes);
    updateTicker();
  });

  GameEvents.on('dividend', ({ total }) => {
    updateHeader();
    showDividendToast(total);
  });

  GameEvents.on('news', ({ event }) => {
    showNewsPopup(event);
    updateTicker();
    if (activeTab === 'news') renderNews();
  });

  GameEvents.on('rank_up', ({ rank }) => {
    updateRankDisplay(rank);
    updateClassTabs();
    showRankUpModal(rank);
  });

  GameEvents.on('milestone', ({ netWorth }) => {
    showMilestoneModal(netWorth);
    const beat = STORY_BEATS[netWorth];
    if (beat && shouldShowStoryBeat(netWorth)) {
      markStoryBeat(netWorth);
      setTimeout(() => showStoryModal(beat), 2000);
    }
  });

  GameEvents.on('achievement', ({ id }) => {
    showAchievementToast(id);
  });

  GameEvents.on('game_over', () => {
    showGameOverModal();
  });

  GameEvents.on('prestige', () => {
    prevNetWorth = 500;
    renderAll();
  });

  GameEvents.on('story_beat', ({ beat }) => {
    showStoryModal(beat);
  });

  GameEvents.on('offline_income', ({ amount }) => {
    if (amount > 0.01) showOfflineToast(amount);
  });
}

// ── Render functions ──────────────────────────────────────────────────────────

export function renderAll() {
  prevNetWorth = getState().netWorth;
  updateHeader();
  renderClassTabs();
  renderMarketList();
  renderPortfolio();
  updateTicker();
  updatePrestigeBtn();
}

function updateHeader() {
  const state = getState();
  const nw = state.netWorth;
  const rankData = getRankData();
  const progress = getRankProgress();

  const nwEl = document.getElementById('networth-value');
  if (!netWorthAnimating && Math.abs(nw - prevNetWorth) > 0.01) {
    netWorthAnimating = true;
    animateNumber(nwEl, prevNetWorth, nw, 400, v => formatCurrency(v));
    setTimeout(() => { netWorthAnimating = false; }, 450);
  } else if (!netWorthAnimating) {
    nwEl.textContent = formatCurrency(nw);
  }

  const change = nw - prevNetWorth;
  if (Math.abs(change) > 0.001) {
    const changeEl = document.getElementById('networth-change');
    changeEl.textContent = (change >= 0 ? '+' : '') + formatCurrency(change);
    changeEl.className = change >= 0 ? 'change-up' : 'change-down';
    prevNetWorth = nw;
  }

  document.getElementById('cash-display').textContent = 'Cash: ' + formatCurrency(state.cash);

  const badge = document.getElementById('rank-badge');
  badge.textContent = rankData.name.toUpperCase();
  badge.className = `rank-badge tier-${rankData.tier}`;

  const fill = document.getElementById('rank-progress-fill');
  fill.style.width = (progress * 100).toFixed(1) + '%';

  updateCharacterPortrait();
  updateCityscape();
}

function renderClassTabs() {
  document.querySelectorAll('.class-tab').forEach(btn => {
    const cls = btn.dataset.class;
    const unlocked = isAssetClassUnlocked(cls);
    const meta = ASSET_CLASS_META[cls];
    btn.classList.toggle('locked', !unlocked);
    btn.classList.toggle('active', cls === activeAssetClass);
    if (unlocked) {
      btn.textContent = meta.label;
      btn.title = '';
    } else {
      const neededRank = ASSET_UNLOCK_RANKS[cls];
      const rankInfo = RANKS.find(r => r.rank === neededRank);
      btn.textContent = meta.label + ' 🔒';
      btn.title = `Reach ${rankInfo ? rankInfo.name : 'rank ' + neededRank} to unlock`;
    }
  });
}

function updateClassTabs() { renderClassTabs(); }

function renderMarketList() {
  const container = document.getElementById('market-list');
  const assetsInClass = Object.values(ASSETS).filter(a => a.class === activeAssetClass);
  const state = getState();

  container.innerHTML = assetsInClass.map(asset => {
    const price = getCurrentPrice(asset.id);
    const change = getPriceChange24h(asset.id);
    const owned = state.portfolio[asset.id];
    const hist = getPriceHistory(asset.id);
    const isUp = change >= 0;
    return marketCardHTML(asset, price, change, isUp, owned, hist);
  }).join('');

  // Attach canvas charts and events
  assetsInClass.forEach(asset => {
    const hist = getPriceHistory(asset.id);
    const change = getPriceChange24h(asset.id);
    const canvas = document.getElementById(`chart-${asset.id}`);
    if (canvas) drawMiniChart(canvas, hist, change >= 0);

    const buyBtn = document.getElementById(`buy-${asset.id}`);
    if (buyBtn) buyBtn.addEventListener('click', () => openTradeSheet('buy', asset.id));

    const sellBtn = document.getElementById(`sell-${asset.id}`);
    if (sellBtn) sellBtn.addEventListener('click', () => openTradeSheet('sell', asset.id));
  });
}

function marketCardHTML(asset, price, change, isUp, owned, hist) {
  const pct = (change * 100).toFixed(2);
  const state = getState();
  const holdings = state.portfolio[asset.id];
  const holdingsVal = holdings ? formatCurrency(holdings.shares * price) : null;
  const sharesDisplay = holdings ? formatShares(holdings.shares, price) : null;

  return `
  <div class="asset-card ${isUp ? 'up' : 'down'}" id="card-${asset.id}" data-id="${asset.id}">
    <div class="card-left">
      <div class="asset-icon">${getAssetIcon(asset)}</div>
      <div class="asset-info">
        <div class="asset-name">${asset.name}</div>
        <div class="asset-ticker">${asset.ticker}</div>
        ${holdings ? `<div class="holding-label">Holding: ${sharesDisplay} = ${holdingsVal}</div>` : ''}
      </div>
    </div>
    <div class="card-right">
      <div class="asset-price">${formatPrice(price)}</div>
      <div class="price-change ${isUp ? 'green' : 'red'}">${isUp ? '▲' : '▼'} ${Math.abs(pct)}%</div>
      <canvas id="chart-${asset.id}" class="mini-chart" width="80" height="36"></canvas>
      <div class="card-actions">
        <button class="buy-btn" id="buy-${asset.id}">Buy</button>
        ${holdings ? `<button class="sell-btn" id="sell-${asset.id}">Sell</button>` : ''}
      </div>
    </div>
  </div>`;
}

function updateMarketPrices(prices, changes) {
  for (const [id, { price, change }] of Object.entries(changes)) {
    const card = document.getElementById(`card-${id}`);
    if (!card) continue;

    const priceEl = card.querySelector('.asset-price');
    const changeEl = card.querySelector('.price-change');
    const canvas = card.querySelector('.mini-chart');

    if (priceEl) priceEl.textContent = formatPrice(price);
    const isUp = change >= 0;
    const pct24 = getPriceChange24h(id);
    if (changeEl) {
      changeEl.textContent = `${pct24 >= 0 ? '▲' : '▼'} ${Math.abs(pct24 * 100).toFixed(2)}%`;
      changeEl.className = `price-change ${pct24 >= 0 ? 'green' : 'red'}`;
    }
    if (canvas) drawMiniChart(canvas, getPriceHistory(id), isUp);
    if (card) flashCard(card, change >= 0 ? 'up' : 'down');
  }
}

function flashPriceCards(changes) {
  // Already handled in updateMarketPrices for market tab
  // Flash portfolio cards if on portfolio tab
  if (activeTab !== 'portfolio') return;
  for (const [id, { change }] of Object.entries(changes)) {
    const card = document.getElementById(`portfolio-card-${id}`);
    if (card) flashCard(card, change >= 0 ? 'up' : 'down');
  }
}

function renderPortfolio() {
  const state = getState();
  const container = document.getElementById('portfolio-list');
  const empty = document.getElementById('empty-portfolio');
  const holdings = Object.entries(state.portfolio);

  document.getElementById('portfolio-total').textContent = formatCurrency(state.netWorth);

  if (!holdings.length) {
    container.innerHTML = '';
    empty.style.display = 'flex';
    return;
  }
  empty.style.display = 'none';

  const prices = getAllPrices();
  let totalDivPerMin = 0;

  container.innerHTML = holdings.map(([id, h]) => {
    const asset = ASSETS[id];
    if (!asset) return '';
    const price = prices[id] || asset.basePrice;
    const value = h.shares * price;
    const cost = h.shares * h.avgBuyPrice;
    const pnl = value - cost;
    const pnlPct = cost > 0 ? (pnl / cost * 100) : 0;
    const change = getPriceChange24h(id);
    const hist = getPriceHistory(id);
    const divPerMin = asset.dividendRate ? (value * asset.dividendRate * 2) : 0; // 2 dividend ticks per minute (30s interval)
    totalDivPerMin += divPerMin;

    return `
    <div class="asset-card portfolio-card ${pnl >= 0 ? 'up' : 'down'}" id="portfolio-card-${id}">
      <div class="card-left">
        <div class="asset-icon">${getAssetIcon(asset)}</div>
        <div class="asset-info">
          <div class="asset-name">${asset.name}</div>
          <div class="asset-ticker">${formatShares(h.shares, price)} shares</div>
          <div class="holding-label">Avg: ${formatPrice(h.avgBuyPrice)}</div>
        </div>
      </div>
      <div class="card-right">
        <div class="asset-price">${formatCurrency(value)}</div>
        <div class="price-change ${pnl >= 0 ? 'green' : 'red'}">
          ${pnl >= 0 ? '+' : ''}${formatCurrency(pnl)} (${pnl >= 0 ? '+' : ''}${pnlPct.toFixed(1)}%)
        </div>
        <canvas id="portfolio-chart-${id}" class="mini-chart" width="80" height="36"></canvas>
        <div class="card-actions">
          <button class="buy-btn" onclick="window.__openTrade('buy','${id}')">Buy</button>
          <button class="sell-btn" onclick="window.__openTrade('sell','${id}')">Sell</button>
        </div>
      </div>
    </div>`;
  }).join('');

  document.getElementById('portfolio-income').textContent =
    formatCurrency(totalDivPerMin) + '/min';

  // Draw charts
  for (const [id] of holdings) {
    const canvas = document.getElementById(`portfolio-chart-${id}`);
    if (canvas) {
      const hist = getPriceHistory(id);
      const change = getPriceChange24h(id);
      drawMiniChart(canvas, hist, change >= 0);
    }
  }

  window.__openTrade = (mode, id) => openTradeSheet(mode, id);
}

function renderNews() {
  const state = getState();
  const container = document.getElementById('news-list');
  if (!state.newsHistory.length) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">📰</div><div class="empty-text">No news yet. Markets are quiet.</div></div>';
    return;
  }

  container.innerHTML = state.newsHistory.map(event => {
    const ago = timeAgo(event.timestamp);
    const icon = event.severity === 'positive' ? '▲' : event.severity === 'negative' ? '▼' : '◆';
    return `
    <div class="news-card severity-${event.severity}">
      <div class="news-icon">${icon}</div>
      <div class="news-body">
        <div class="news-headline">${event.headline}</div>
        <div class="news-detail">${event.detail || ''}</div>
        <div class="news-time">${ago}</div>
      </div>
    </div>`;
  }).join('');
}

function renderStats() {
  const state = getState();

  // Net worth chart
  const chartCanvas = document.getElementById('networth-chart');
  if (chartCanvas && state.netWorthHistory.length > 1) {
    drawNetWorthChart(chartCanvas, state.netWorthHistory);
  }

  // Achievements
  const achContainer = document.getElementById('achievements-list');
  achContainer.innerHTML = Object.entries(ACHIEVEMENTS).map(([id, ach]) => {
    const unlocked = !!state.achievements[id];
    const hidden = ach.secret && !unlocked;
    return `
    <div class="achievement-card ${unlocked ? 'unlocked' : 'locked'}">
      <div class="ach-icon">${hidden ? '?' : ach.icon}</div>
      <div class="ach-info">
        <div class="ach-name">${hidden ? '???' : ach.name}</div>
        <div class="ach-desc">${hidden ? 'Secret achievement' : ach.desc}</div>
      </div>
      ${unlocked ? '<div class="ach-check">✓</div>' : ''}
    </div>`;
  }).join('');

  // Game stats
  const rankData = getRankData();
  document.getElementById('game-stats').innerHTML = `
    <div class="stat-row"><span>Net Worth</span><span>${formatCurrency(state.netWorth)}</span></div>
    <div class="stat-row"><span>Cash</span><span>${formatCurrency(state.cash)}</span></div>
    <div class="stat-row"><span>Rank</span><span>${rankData.name}</span></div>
    <div class="stat-row"><span>Total Trades</span><span>${state.totalTrades}</span></div>
    <div class="stat-row"><span>Total Dividends</span><span>${formatCurrency(state.totalDividends)}</span></div>
    <div class="stat-row"><span>Prestige Count</span><span>${state.prestigeCount}x</span></div>
    <div class="stat-row"><span>Legacy Bonus</span><span>${((state.legacyBonus - 1) * 100).toFixed(0)}% dividends</span></div>
  `;

  updatePrestigeBtn();
}

function updatePrestigeBtn() {
  const btn = document.getElementById('prestige-btn');
  if (canPrestige()) {
    btn.style.display = 'block';
  } else {
    btn.style.display = 'none';
  }
}

function updateTicker() {
  const state = getState();
  const text = buildTickerText(state.newsHistory);
  const el = document.getElementById('ticker-content');
  if (el) tickerScroll(el, text + '     ·     ' + text);
}

function updateCharacterPortrait() {
  const state = getState();
  const nw = state.netWorth;
  const portrait = document.getElementById('character-portrait');
  let tier = 'hoodie';
  if (nw >= 10000000) tier = 'suit';
  else if (nw >= 100000) tier = 'business';
  portrait.className = `character ${tier}`;
  portrait.innerHTML = getCharacterSVG(tier);
}

function updateCityscape() {
  const state = getState();
  const nw = state.netWorth;
  const city = document.getElementById('cityscape');
  let stage = 'street';
  if (nw >= 10000000) stage = 'penthouse';
  else if (nw >= 100000) stage = 'midrise';
  city.className = `cityscape stage-${stage}`;
}

// ── Trade Sheet ───────────────────────────────────────────────────────────────

function openTradeSheet(mode, assetId) {
  tradeMode = mode;
  tradeAssetId = assetId;
  tradePercent = 0.25;

  const slider = document.getElementById('trade-slider');
  slider.value = 25;

  const asset = ASSETS[assetId];
  const price = getCurrentPrice(assetId);
  const state = getState();

  document.getElementById('sheet-title').textContent = mode === 'buy' ? 'Buy Asset' : 'Sell Asset';
  document.getElementById('sheet-asset-name').textContent = `${getAssetIcon(asset)} ${asset.name} (${asset.ticker})`;
  document.getElementById('sheet-asset-price').textContent = `Price: ${formatPrice(price)}`;

  const confirmBtn = document.getElementById('confirm-trade');
  confirmBtn.textContent = mode === 'buy' ? 'Confirm Buy' : 'Confirm Sell';
  confirmBtn.className = `cta-button ${mode === 'buy' ? 'buy-color' : 'sell-color'}`;

  if (mode === 'sell') {
    const h = state.portfolio[assetId];
    if (!h || h.shares < 0.0001) {
      showToast('No shares to sell', 'error');
      return;
    }
  }

  updateTradeSheet();
  slideUpSheet(document.getElementById('trade-sheet'));
}

function closeTradeSheet() {
  slideDownSheet(document.getElementById('trade-sheet'));
}

function updateTradeSheet() {
  const state = getState();
  const price = getCurrentPrice(tradeAssetId);
  const asset = ASSETS[tradeAssetId];

  let amount, shares, label;

  if (tradeMode === 'buy') {
    amount = state.cash * tradePercent;
    shares = amount / price;
    label = `Buying ${formatShares(shares, price)} shares`;
  } else {
    const h = state.portfolio[tradeAssetId];
    shares = (h ? h.shares : 0) * tradePercent;
    amount = shares * price;
    const h2 = state.portfolio[tradeAssetId];
    const pnl = h2 ? (price - h2.avgBuyPrice) * shares : 0;
    label = `Selling ${formatShares(shares, price)} shares · P&L: ${pnl >= 0 ? '+' : ''}${formatCurrency(pnl)}`;
  }

  document.getElementById('trade-amount').textContent = formatCurrency(amount);
  document.getElementById('trade-shares-label').textContent = label;

  const availEl = document.getElementById('trade-available');
  if (tradeMode === 'buy') {
    availEl.textContent = `Available: ${formatCurrency(state.cash)}`;
  } else {
    const h = state.portfolio[tradeAssetId];
    const ownedVal = h ? h.shares * price : 0;
    availEl.textContent = `Owned value: ${formatCurrency(ownedVal)}`;
  }
}

function executeTrade() {
  const state = getState();
  const price = getCurrentPrice(tradeAssetId);

  let shares;
  if (tradeMode === 'buy') {
    const amount = state.cash * tradePercent;
    shares = amount / price;
    if (tradePercent < 0.001) { showToast('Move slider to select an amount', 'error'); return; }
    if (amount < 0.01 || state.cash < 0.01) { showToast('Insufficient cash', 'error'); return; }
    if (shares < 0.0001) { showToast('Amount too small', 'error'); return; }
    if (!buyAsset(tradeAssetId, shares, price)) { showToast('Insufficient cash', 'error'); return; }
    updateNetWorth(getAllPrices());
    checkAchievements('buy');
    const card = document.getElementById(`card-${tradeAssetId}`);
    if (card) purchaseConfirm(card);
    showToast(`Bought ${formatShares(shares, price)} ${tradeAssetId}`, 'success');
  } else {
    const h = state.portfolio[tradeAssetId];
    if (!h) return;
    shares = h.shares * tradePercent;
    if (shares < 0.0001) { showToast('Select an amount to sell', 'error'); return; }
    if (!sellAsset(tradeAssetId, shares, price)) { showToast('Sale failed', 'error'); return; }
    updateNetWorth(getAllPrices());
    showToast(`Sold ${formatShares(shares, price)} ${tradeAssetId}`, 'success');
  }

  closeTradeSheet();
  renderPortfolio();
  renderMarketList();
  updateHeader();
}

// ── Modals ────────────────────────────────────────────────────────────────────

function showMilestoneModal(netWorth) {
  const modal = document.getElementById('milestone-modal');
  const particles = document.getElementById('milestone-particles');
  triggerMilestoneBurst(particles);
  document.getElementById('milestone-title').textContent = '💰 MILESTONE REACHED';
  document.getElementById('milestone-value').textContent = formatCurrency(netWorth);
  showModal(modal);
  stampBadge(document.getElementById('rank-badge'));
}

function showStoryModal(beat) {
  const modal = document.getElementById('story-modal');
  document.getElementById('story-title').textContent = beat.title;
  document.getElementById('story-text').textContent = beat.text;
  showModal(modal);
}

function showRankUpModal(rank) {
  const modal = document.getElementById('rankup-modal');
  document.getElementById('rankup-tier').textContent = rank.name;
  document.getElementById('rankup-tier').className = `rankup-tier tier-${rank.tier}`;
  const unlocks = Object.entries(ASSET_UNLOCK_RANKS)
    .filter(([cls, r]) => r === rank.rank)
    .map(([cls]) => ASSET_CLASS_META[cls]?.label)
    .filter(Boolean);
  document.getElementById('rankup-unlocks').textContent =
    unlocks.length ? `🔓 Unlocked: ${unlocks.join(', ')}` : '';
  showModal(modal);
  stampBadge(document.getElementById('rank-badge'));
  updateClassTabs();
}

function showGameOverModal() {
  const state = getState();
  const modal = document.getElementById('gameover-modal');
  document.getElementById('gameover-stats').innerHTML = `
    <div class="stat-row"><span>Trades made</span><span>${state.totalTrades}</span></div>
    <div class="stat-row"><span>Dividends earned</span><span>${formatCurrency(state.totalDividends)}</span></div>
    <div class="stat-row"><span>Peak rank</span><span>${getRankData().name}</span></div>
  `;
  showModal(modal);
}

function showPrestigeModal() {
  const state = getState();
  const modal = document.getElementById('prestige-modal');
  const newBonus = ((state.prestigeCount + 1) * 25);
  document.getElementById('prestige-info').innerHTML = `
    <p>Reset to <strong>$500</strong> and earn a permanent <strong>+25% dividend bonus</strong>.</p>
    <p>New bonus: <strong class="gold">${newBonus}%</strong> more passive income, forever.</p>
    <p>Your achievements and prestige count are preserved.</p>
  `;
  showModal(modal);
}

function showNewsPopup(event) {
  const popup = document.getElementById('news-popup');
  const icon = event.severity === 'positive' ? '📈' : event.severity === 'negative' ? '📉' : '📊';
  popup.querySelector('.popup-icon').textContent = icon;
  popup.querySelector('.popup-headline').textContent = event.headline;
  popup.querySelector('.popup-detail').textContent = event.detail || '';
  popup.className = `news-popup severity-${event.severity} show`;
  setTimeout(() => popup.classList.remove('show'), 5000);
}

// ── Toasts ────────────────────────────────────────────────────────────────────

function showToast(text, type = 'info') {
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.textContent = text;
  document.getElementById('toast-container').appendChild(t);
  requestAnimationFrame(() => t.classList.add('toast-show'));
  setTimeout(() => {
    t.classList.remove('toast-show');
    setTimeout(() => t.remove(), 300);
  }, 2500);
}

function showDividendToast(amount) {
  if (amount < 0.01) return;
  showToast(`+${formatCurrency(amount)} dividends`, 'dividend');
}

function showOfflineToast(amount) {
  showToast(`Welcome back! +${formatCurrency(amount)} earned while away`, 'info');
}

function showAchievementToast(id) {
  const ach = ACHIEVEMENTS[id];
  if (!ach) return;
  showToast(`${ach.icon} Achievement: ${ach.name}`, 'achievement');
}

function showLockedToast(cls) {
  const neededRank = ASSET_UNLOCK_RANKS[cls];
  const rankInfo = RANKS.find(r => r.rank === neededRank);
  showToast(`Reach ${rankInfo?.name || 'rank ' + neededRank} to unlock ${ASSET_CLASS_META[cls]?.label}`, 'error');
}

// ── Achievements check ────────────────────────────────────────────────────────

function checkAchievements(action) {
  const state = getState();
  const portfolio = state.portfolio;
  const holdings = Object.keys(portfolio);

  if (action === 'buy' && !state.achievements['first_buy']) {
    unlockAchievement('first_buy');
  }
  if (holdings.length >= 4) unlockAchievement('diversify');
  if (holdings.some(id => ASSETS[id]?.class === 'crypto')) unlockAchievement('crypto_bro');
  if (holdings.some(id => {
    const h = portfolio[id];
    return h && h.shares * (getCurrentPrice(id) || 0) >= 1000000;
  })) unlockAchievement('whale');
  const reProps = holdings.filter(id => ASSETS[id]?.class === 'real_estate');
  if (reProps.length >= 3) unlockAchievement('landlord');
  if (state.netWorth >= 1000000) unlockAchievement('millionaire');

  // HODL check
  for (const [id, h] of Object.entries(portfolio)) {
    if ((h.ticksHeld || 0) >= 20) { unlockAchievement('hodl'); break; }
  }
}

// ── SVG Characters ────────────────────────────────────────────────────────────

function getCharacterSVG(tier) {
  if (tier === 'suit') return `
  <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="bg3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1a2744"/><stop offset="100%" stop-color="#0D1117"/></linearGradient></defs>
    <rect width="80" height="80" fill="url(#bg3)"/>
    <!-- City lights background -->
    <rect x="0" y="40" width="12" height="40" fill="#1e293b"/>
    <rect x="14" y="32" width="10" height="48" fill="#162032"/>
    <rect x="55" y="36" width="12" height="44" fill="#1e293b"/>
    <rect x="69" y="28" width="11" height="52" fill="#162032"/>
    <rect x="3" y="44" width="2" height="2" fill="#D4A01760"/>
    <rect x="7" y="44" width="2" height="2" fill="#D4A01760"/>
    <rect x="18" y="38" width="2" height="2" fill="#D4A01760"/>
    <rect x="58" y="42" width="2" height="2" fill="#00D16C60"/>
    <rect x="62" y="42" width="2" height="2" fill="#00D16C60"/>
    <rect x="72" y="34" width="2" height="2" fill="#D4A01760"/>
    <!-- Head -->
    <ellipse cx="40" cy="30" rx="15" ry="16" fill="#D4956A"/>
    <!-- Hair - slick back -->
    <ellipse cx="40" cy="17" rx="15" ry="8" fill="#1a0f0a"/>
    <path d="M25,22 Q40,10 55,22" fill="#1a0f0a"/>
    <!-- Jaw/neck -->
    <rect x="34" y="44" width="12" height="8" fill="#D4956A"/>
    <!-- Suit jacket -->
    <path d="M20,80 L20,55 Q30,50 40,52 Q50,50 60,55 L60,80 Z" fill="#1a1a2e"/>
    <!-- White shirt -->
    <path d="M36,52 L40,58 L44,52" fill="#F0F6FC"/>
    <!-- Tie -->
    <path d="M39,52 L38,64 L40,68 L42,64 L41,52 Z" fill="#D4A017"/>
    <!-- Eyes -->
    <ellipse cx="35" cy="28" rx="2.5" ry="2.5" fill="#1a1a2e"/>
    <ellipse cx="45" cy="28" rx="2.5" ry="2.5" fill="#1a1a2e"/>
    <circle cx="35.8" cy="27.2" r="0.8" fill="white"/>
    <circle cx="45.8" cy="27.2" r="0.8" fill="white"/>
    <!-- Confident smirk -->
    <path d="M35,36 Q40,40 46,36" stroke="#8B4513" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <!-- Prestige halo glow -->
    <circle cx="40" cy="30" r="17" fill="none" stroke="#D4A01730" stroke-width="3"/>
  </svg>`;

  if (tier === 'business') return `
  <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="bg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#162032"/><stop offset="100%" stop-color="#0D1117"/></linearGradient></defs>
    <rect width="80" height="80" fill="url(#bg2)"/>
    <!-- Office window -->
    <rect x="5" y="5" width="70" height="40" rx="2" fill="#0a1628" opacity="0.6"/>
    <rect x="8" y="8" width="30" height="34" fill="#0d1f3c" opacity="0.8"/>
    <rect x="42" y="8" width="30" height="34" fill="#0d1f3c" opacity="0.8"/>
    <rect x="10" y="20" width="8" height="6" fill="#1e4080" opacity="0.9"/>
    <rect x="20" y="15" width="8" height="6" fill="#1e4080" opacity="0.9"/>
    <rect x="44" y="18" width="8" height="6" fill="#00D16C30"/>
    <rect x="55" y="22" width="8" height="6" fill="#1e4080" opacity="0.9"/>
    <!-- Head -->
    <ellipse cx="40" cy="54" rx="14" ry="15" fill="#C68642"/>
    <!-- Hair - neat -->
    <ellipse cx="40" cy="42" rx="14" ry="7" fill="#2d1b4b"/>
    <path d="M26,48 Q40,38 54,48" fill="#2d1b4b"/>
    <!-- Neck -->
    <rect x="34" y="67" width="12" height="7" fill="#C68642"/>
    <!-- Business casual top -->
    <path d="M18,80 L18,72 Q28,67 40,69 Q52,67 62,72 L62,80 Z" fill="#1e3a5f"/>
    <!-- Collar -->
    <path d="M35,69 L40,74 L45,69" fill="white" opacity="0.9"/>
    <!-- Eyes -->
    <ellipse cx="35" cy="52" rx="2.2" ry="2.2" fill="#1a1a2e"/>
    <ellipse cx="45" cy="52" rx="2.2" ry="2.2" fill="#1a1a2e"/>
    <circle cx="35.6" cy="51.4" r="0.7" fill="white"/>
    <circle cx="45.6" cy="51.4" r="0.7" fill="white"/>
    <!-- Confident smile -->
    <path d="M35,60 Q40,64 45,60" stroke="#8B5E3C" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  </svg>`;

  // hoodie (default)
  return `
  <svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#111827"/><stop offset="100%" stop-color="#0D1117"/></linearGradient></defs>
    <rect width="80" height="80" fill="url(#bg1)"/>
    <!-- Small bedroom window -->
    <rect x="48" y="6" width="26" height="20" rx="2" fill="#0d1f3c"/>
    <rect x="50" y="8" width="10" height="16" fill="#162032"/>
    <rect x="62" y="8" width="10" height="16" fill="#162032"/>
    <rect x="52" y="12" width="6" height="4" fill="#00D16C30"/>
    <!-- Simple skyline in window -->
    <rect x="50" y="20" width="5" height="4" fill="#0d1117"/>
    <rect x="57" y="17" width="4" height="7" fill="#0d1117"/>
    <rect x="63" y="19" width="6" height="5" fill="#0d1117"/>
    <!-- Head -->
    <ellipse cx="36" cy="40" rx="14" ry="15" fill="#FDBCB4"/>
    <!-- Messy hair -->
    <path d="M22,36 Q24,26 36,25 Q48,26 50,36 Q48,28 36,27 Q24,28 22,36 Z" fill="#3d2314"/>
    <path d="M22,36 Q20,30 24,27" stroke="#3d2314" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M50,36 Q51,30 48,28" stroke="#3d2314" stroke-width="3" fill="none" stroke-linecap="round"/>
    <!-- Earbuds hint -->
    <circle cx="22" cy="40" r="2" fill="#1a1a2e"/>
    <circle cx="50" cy="40" r="2" fill="#1a1a2e"/>
    <!-- Neck -->
    <rect x="30" y="53" width="12" height="7" fill="#FDBCB4"/>
    <!-- Hoodie -->
    <path d="M14,80 L14,68 Q22,60 36,62 Q50,60 58,68 L58,80 Z" fill="#2d2d3d"/>
    <!-- Hoodie pocket outline -->
    <rect x="28" y="70" width="16" height="8" rx="2" fill="#252535"/>
    <!-- Eyes -->
    <ellipse cx="31" cy="37" rx="2.5" ry="2.5" fill="#1a1a2e"/>
    <ellipse cx="41" cy="37" rx="2.5" ry="2.5" fill="#1a1a2e"/>
    <circle cx="31.7" cy="36.3" r="0.8" fill="white"/>
    <circle cx="41.7" cy="36.3" r="0.8" fill="white"/>
    <!-- Eager smile -->
    <path d="M30,46 Q36,51 42,46" stroke="#C49A8A" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// ── Utility formatters ────────────────────────────────────────────────────────

export function formatCurrency(v) {
  const abs = Math.abs(v);
  let str;
  if (abs >= 1e9) str = '$' + (v / 1e9).toFixed(2) + 'B';
  else if (abs >= 1e6) str = '$' + (v / 1e6).toFixed(2) + 'M';
  else if (abs >= 1e3) str = '$' + (v / 1e3).toFixed(1) + 'K';
  else str = '$' + v.toFixed(2);
  if (v < 0) str = '-' + str.slice(1);
  return str;
}

export function formatPrice(v) {
  if (v >= 1000) return '$' + v.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (v >= 1) return '$' + v.toFixed(2);
  if (v >= 0.01) return '$' + v.toFixed(4);
  return '$' + v.toFixed(6);
}

function formatShares(shares, price) {
  if (price >= 1000) return shares.toFixed(4);
  if (price >= 1) return shares.toFixed(3);
  return shares.toFixed(2);
}

function getAssetIcon(asset) {
  const icons = {
    APEX:'📈', BSC:'🏛️', GWE:'⚡', NMH:'💊', RTI:'🚀', IBI:'🏗️',
    BTC:'₿', ETH:'Ξ', LUNA:'🌙', QBT:'⚛️',
    CONDO:'🏢', PLAZA:'🏪', BEACH:'🏖️',
    NEURAL:'🧠', GTECH:'🌱', QHEALTH:'🔬',
    GOLD:'🥇', OIL:'🛢️', WHEAT:'🌾',
  };
  return icons[asset.id] || '📊';
}

function timeAgo(ts) {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
  return Math.floor(diff / 3600000) + 'h ago';
}
