import { NEWS_EVENTS, NEWS_INTERVAL, ASSETS } from './config.js';
import { GameEvents } from './events.js';
import { applyNewsModifier } from './market.js';
import { addNewsEvent, isAssetClassUnlocked } from './state.js';

let newsTimer = null;
let lastEventId = null;
const recentEvents = [];

export function startNews() {
  // Fire first event after a short delay
  setTimeout(fireRandomEvent, 30000);
  newsTimer = setInterval(fireRandomEvent, NEWS_INTERVAL);
}

export function stopNews() {
  clearInterval(newsTimer);
}

function fireRandomEvent() {
  // Filter to events relevant to unlocked asset classes
  const eligible = NEWS_EVENTS.filter(e => {
    if (e.id === lastEventId) return false;
    // Check if impact affects any unlocked class
    for (const key of Object.keys(e.impact)) {
      if (ASSETS[key]) {
        if (isAssetClassUnlocked(ASSETS[key].class)) return true;
      } else {
        // It's a class-level key
        if (isAssetClassUnlocked(key)) return true;
        // Global impacts (stocks always unlocked)
        if (!['crypto','real_estate','startups','commodities'].includes(key)) return true;
      }
    }
    return false;
  });

  if (!eligible.length) return;

  // Weight toward events not recently seen
  const idx = Math.floor(Math.random() * eligible.length);
  const event = eligible[idx];
  lastEventId = event.id;

  applyNewsImpact(event);
  addNewsEvent(event);
  GameEvents.emit('news', { event });
}

function applyNewsImpact(event) {
  for (const [key, mult] of Object.entries(event.impact)) {
    applyNewsModifier(key, mult, event.duration);
  }
}

export function buildTickerText(newsHistory) {
  if (!newsHistory.length) return 'Markets open — watching for opportunities...';
  return newsHistory
    .slice(0, 5)
    .map(e => {
      const icon = e.severity === 'positive' ? '▲' : e.severity === 'negative' ? '▼' : '◆';
      return `${icon} ${e.headline}`;
    })
    .join('    ·    ');
}
