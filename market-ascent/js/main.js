import { loadState, saveState, getState, markStoryBeat } from './state.js';
import { initMarket, startMarket, stopMarket, getAllPriceHistory } from './market.js';
import { startNews, stopNews } from './news.js';
import { initUI, renderAll } from './ui.js';
import { GameEvents } from './events.js';
import { SAVE_INTERVAL, STORY_BEATS } from './config.js';

let saveTimer = null;
let running = false;

function start() {
  const state = loadState();
  initMarket(state.priceHistory || {});
  initUI();
  startMarket();
  startNews();

  saveTimer = setInterval(() => {
    const s = getState();
    s.priceHistory = getAllPriceHistory();
    s.lastTickTime = Date.now();
    saveState();
  }, SAVE_INTERVAL);

  // Show Day 1 story on first ever run
  const s = getState();
  if (!s.storyBeatsShown[500]) {
    markStoryBeat(500);
    const beat = STORY_BEATS[500];
    if (beat) setTimeout(() => GameEvents.emit('story_beat', { beat }), 1200);
  }

  running = true;
}

function pause() {
  if (!running) return;
  stopMarket();
  stopNews();
  clearInterval(saveTimer);
  const s = getState();
  s.priceHistory = getAllPriceHistory();
  s.lastTickTime = Date.now();
  saveState();
  running = false;
}

function resume() {
  if (running) return;
  startMarket();
  startNews();
  saveTimer = setInterval(() => {
    const s = getState();
    s.priceHistory = getAllPriceHistory();
    s.lastTickTime = Date.now();
    saveState();
  }, SAVE_INTERVAL);
  running = true;
  renderAll();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else resume();
});

window.addEventListener('beforeunload', () => {
  const s = getState();
  s.priceHistory = getAllPriceHistory();
  s.lastTickTime = Date.now();
  saveState();
});

// Block scroll-to-dismiss gesture on trade sheet overlay
document.addEventListener('touchmove', (e) => {
  const sheet = document.getElementById('trade-sheet');
  if (!sheet.classList.contains('hidden') && !e.target.closest('.sheet-content')) {
    e.preventDefault();
  }
}, { passive: false });

start();
