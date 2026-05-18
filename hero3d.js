// Dot Grid Background — ported from ReactBits (https://reactbits.dev/backgrounds/dot-grid)
// Vanilla canvas implementation, fixed full-viewport background with
// pointer proximity highlight and a click shockwave (spring physics, no deps).

const container = document.getElementById('bg-canvas');
if (container) {
  // ── Config ──
  const dotSize = 4;
  const gap = 34;
  const baseColor = { r: 54, g: 46, b: 82 };      // dim, near-bg
  const activeColor = { r: 181, g: 122, b: 255 }; // --color-primary
  const proximity = 130;
  const shockRadius = 240;
  const shockStrength = 6;
  const spring = 0.12;
  const friction = 0.82;
  const maxFps = 60;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: true });
  container.appendChild(canvas);

  let dots = [];
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pointer = { x: -9999, y: -9999 };

  function buildGrid() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cell = dotSize + gap;
    const cols = Math.floor((w + gap) / cell);
    const rows = Math.floor((h + gap) / cell);
    const startX = (w - (cols - 1) * cell) / 2;
    const startY = (h - (rows - 1) * cell) / 2;

    dots = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = startX + c * cell;
        const by = startY + r * cell;
        dots.push({ bx, by, x: bx, y: by, vx: 0, vy: 0 });
      }
    }
  }

  function draw() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    const proxSq = proximity * proximity;

    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];

      // Spring back to base position
      d.vx += (d.bx - d.x) * spring;
      d.vy += (d.by - d.y) * spring;
      d.vx *= friction;
      d.vy *= friction;
      d.x += d.vx;
      d.y += d.vy;

      // Pointer proximity colouring
      const dx = d.x - pointer.x;
      const dy = d.y - pointer.y;
      const distSq = dx * dx + dy * dy;

      let t = 0;
      if (distSq < proxSq) t = 1 - Math.sqrt(distSq) / proximity;

      const cr = Math.round(baseColor.r + (activeColor.r - baseColor.r) * t);
      const cg = Math.round(baseColor.g + (activeColor.g - baseColor.g) * t);
      const cb = Math.round(baseColor.b + (activeColor.b - baseColor.b) * t);
      const radius = (dotSize / 2) * (1 + t * 0.9);

      ctx.beginPath();
      ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
      if (t > 0.15) {
        ctx.shadowColor = `rgba(${activeColor.r}, ${activeColor.g}, ${activeColor.b}, ${t})`;
        ctx.shadowBlur = 8 * t;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  // ── Animation loop (fps-capped) ──
  let lastFrame = performance.now();
  const frameInterval = 1000 / maxFps;

  function animate(now) {
    requestAnimationFrame(animate);
    if (now - lastFrame < frameInterval) return;
    lastFrame = now;
    draw();
  }
  requestAnimationFrame(animate);

  // ── Pointer tracking ──
  window.addEventListener('mousemove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  }, { passive: true });

  window.addEventListener('mouseout', () => {
    pointer.x = -9999;
    pointer.y = -9999;
  }, { passive: true });

  // ── Click shockwave ──
  window.addEventListener('click', (e) => {
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      const dx = d.x - e.clientX;
      const dy = d.y - e.clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < shockRadius && dist > 0) {
        const force = (1 - dist / shockRadius) * shockStrength;
        d.vx += (dx / dist) * force;
        d.vy += (dy / dist) * force;
      }
    }
  }, { passive: true });

  // ── Resize ──
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildGrid, 150);
  }, { passive: true });

  buildGrid();
}
