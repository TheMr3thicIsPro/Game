export function flashCard(el, direction) {
  el.classList.remove('flash-up', 'flash-down');
  void el.offsetWidth; // reflow
  el.classList.add(direction === 'up' ? 'flash-up' : 'flash-down');
  setTimeout(() => el.classList.remove('flash-up', 'flash-down'), 600);
}

export function animateNumber(el, from, to, duration = 600, formatter = v => v) {
  const start = performance.now();
  const diff = to - from;
  function step(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    el.textContent = formatter(from + diff * eased);
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

export function stampBadge(el) {
  el.classList.remove('stamp-in');
  void el.offsetWidth;
  el.classList.add('stamp-in');
  setTimeout(() => el.classList.remove('stamp-in'), 600);
}

export function purchaseConfirm(cardEl) {
  cardEl.classList.remove('purchase-pop');
  void cardEl.offsetWidth;
  cardEl.classList.add('purchase-pop');
  setTimeout(() => cardEl.classList.remove('purchase-pop'), 500);
}

export function triggerMilestoneBurst(container) {
  container.innerHTML = '';
  const colors = ['#00D16C', '#D4A017', '#F0F6FC', '#00D16C', '#D4A017'];
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'milestone-particle';
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      top: ${Math.random() * 100}%;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      animation-delay: ${Math.random() * 0.5}s;
      animation-duration: ${0.8 + Math.random() * 0.8}s;
      width: ${4 + Math.random() * 8}px;
      height: ${4 + Math.random() * 8}px;
    `;
    container.appendChild(p);
  }
}

export function triggerPrestigeShatters(cb) {
  const overlay = document.getElementById('prestige-overlay');
  const canvas = document.getElementById('shatter-canvas');
  overlay.classList.remove('hidden');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');

  // Phase 1: white flash
  let alpha = 0;
  function flashIn() {
    alpha = Math.min(1, alpha + 0.08);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (alpha < 1) requestAnimationFrame(flashIn);
    else setTimeout(flashOut, 400);
  }

  // Phase 2: fade to black with gold tint
  function flashOut() {
    let t = 0;
    function step() {
      t = Math.min(1, t + 0.04);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const r = Math.round(255 * (1 - t) + 13 * t);
      const g = Math.round(255 * (1 - t) + 17 * t);
      const b = Math.round(255 * (1 - t) + 23 * t);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (t < 1) requestAnimationFrame(step);
      else {
        setTimeout(() => {
          overlay.classList.add('hidden');
          cb && cb();
        }, 300);
      }
    }
    requestAnimationFrame(step);
  }

  requestAnimationFrame(flashIn);
}

export function slideUpSheet(el) {
  el.classList.remove('hidden', 'slide-down');
  el.classList.add('slide-up');
}

export function slideDownSheet(el) {
  el.classList.remove('slide-up');
  el.classList.add('slide-down');
  setTimeout(() => {
    el.classList.add('hidden');
    el.classList.remove('slide-down');
  }, 300);
}

export function showModal(el) {
  el.classList.remove('hidden');
  el.classList.add('modal-in');
}

export function hideModal(el) {
  el.classList.add('modal-out');
  setTimeout(() => {
    el.classList.add('hidden');
    el.classList.remove('modal-in', 'modal-out');
  }, 250);
}

export function tickerScroll(el, text) {
  el.style.animation = 'none';
  void el.offsetWidth;
  el.textContent = text + '          ';
  el.style.animation = '';
}

export function drawMiniChart(canvas, history, isUp) {
  if (!canvas || !history.length) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  if (history.length < 2) return;

  const min = Math.min(...history) * 0.995;
  const max = Math.max(...history) * 1.005;
  const range = max - min || 1;

  const pts = history.map((v, i) => [
    (i / (history.length - 1)) * W,
    H - ((v - min) / range) * H * 0.85 - H * 0.075,
  ]);

  // Fill gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  const color = isUp ? '#00D16C' : '#E05A5A';
  grad.addColorStop(0, color + '40');
  grad.addColorStop(1, color + '00');
  ctx.beginPath();
  ctx.moveTo(pts[0][0], H);
  pts.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(pts[pts.length - 1][0], H);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawNetWorthChart(canvas, history) {
  if (!canvas || history.length < 2) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.offsetWidth || 320;
  const H = canvas.offsetHeight || 180;
  canvas.width = W;
  canvas.height = H;
  ctx.clearRect(0, 0, W, H);

  const vals = history.map(h => h.v);
  const min = Math.min(...vals) * 0.98;
  const max = Math.max(...vals) * 1.02;
  const range = max - min || 1;

  const pts = history.map((h, i) => [
    (i / (history.length - 1)) * W,
    H - ((h.v - min) / range) * H * 0.85 - H * 0.075,
  ]);

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#00D16C50');
  grad.addColorStop(1, '#00D16C08');
  ctx.beginPath();
  ctx.moveTo(pts[0][0], H);
  pts.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(pts[pts.length - 1][0], H);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.strokeStyle = '#00D16C';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Grid lines
  ctx.strokeStyle = '#8B949E20';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const y = (i / 3) * H * 0.85 + H * 0.075;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
}
