// ===== Interactive 3D Icosahedron =====
(function () {
  const canvas = document.getElementById('geo-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // High-DPI support
  const dpr = window.devicePixelRatio || 1;
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const W = () => canvas.getBoundingClientRect().width;
  const H = () => canvas.getBoundingClientRect().height;

  // Icosahedron vertices
  const phi = (1 + Math.sqrt(5)) / 2;
  const rawVerts = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ];

  // Normalize to unit sphere
  const len = Math.sqrt(1 + phi * phi);
  const vertices = rawVerts.map(v => [v[0] / len, v[1] / len, v[2] / len]);

  // Edges
  const edges = [];
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      const dx = vertices[i][0] - vertices[j][0];
      const dy = vertices[i][1] - vertices[j][1];
      const dz = vertices[i][2] - vertices[j][2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < 1.2) edges.push([i, j]);
    }
  }

  // Faces (20 triangles)
  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
  ];

  let rotX = 0.4;
  let rotY = 0.3;
  let autoRotX = 0.003;
  let autoRotY = 0.005;
  let isDragging = false;
  let lastMouse = { x: 0, y: 0 };

  canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    lastMouse = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastMouse.x;
    const dy = e.clientY - lastMouse.y;
    rotY += dx * 0.008;
    rotX += dy * 0.008;
    lastMouse = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener('mouseup', () => { isDragging = false; });
  canvas.addEventListener('mouseleave', () => { isDragging = false; });

  // Touch support
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    isDragging = true;
    lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const dx = e.touches[0].clientX - lastMouse.x;
    const dy = e.touches[0].clientY - lastMouse.y;
    rotY += dx * 0.008;
    rotX += dy * 0.008;
    lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: false });

  canvas.addEventListener('touchend', () => { isDragging = false; });

  function rotatePoint(p) {
    let [x, y, z] = p;
    // Rotate around X
    let cosA = Math.cos(rotX), sinA = Math.sin(rotX);
    let y1 = y * cosA - z * sinA;
    let z1 = y * sinA + z * cosA;
    // Rotate around Y
    let cosB = Math.cos(rotY), sinB = Math.sin(rotY);
    let x2 = x * cosB + z1 * sinB;
    let z2 = -x * sinB + z1 * cosB;
    return [x2, y1, z2];
  }

  function project(p) {
    const w = W();
    const h = H();
    const scale = Math.min(w, h) * 0.35;
    const perspective = 3;
    const factor = perspective / (perspective + p[2]);
    return [
      w / 2 + p[0] * scale * factor,
      h / 2 + p[1] * scale * factor,
      p[2]
    ];
  }

  function draw() {
    const w = W();
    const h = H();
    ctx.clearRect(0, 0, w, h);

    if (!isDragging) {
      rotX += autoRotX;
      rotY += autoRotY;
    }

    const transformed = vertices.map(v => rotatePoint(v));
    const projected = transformed.map(v => project(v));

    // Sort faces by average Z depth (painter's algorithm)
    const sortedFaces = faces.map((face, i) => {
      const avgZ = (transformed[face[0]][2] + transformed[face[1]][2] + transformed[face[2]][2]) / 3;
      return { face, avgZ, i };
    }).sort((a, b) => a.avgZ - b.avgZ);

    // Draw filled faces
    for (const { face, avgZ } of sortedFaces) {
      const p0 = projected[face[0]];
      const p1 = projected[face[1]];
      const p2 = projected[face[2]];

      // Depth-based opacity
      const depthNorm = (avgZ + 1) / 2; // 0 (far) to 1 (near)
      const alpha = 0.03 + depthNorm * 0.06;

      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.closePath();
      ctx.fillStyle = `rgba(59, 130, 246, ${alpha})`;
      ctx.fill();
    }

    // Draw edges
    for (const [i, j] of edges) {
      const p1 = projected[i];
      const p2 = projected[j];
      const avgZ = (transformed[i][2] + transformed[j][2]) / 2;
      const depthNorm = (avgZ + 1) / 2;
      const alpha = 0.15 + depthNorm * 0.5;

      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.strokeStyle = `rgba(96, 165, 250, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Draw vertices
    for (let i = 0; i < projected.length; i++) {
      const p = projected[i];
      const depthNorm = (transformed[i][2] + 1) / 2;
      const alpha = 0.3 + depthNorm * 0.7;
      const radius = 1.5 + depthNorm * 2;

      ctx.beginPath();
      ctx.arc(p[0], p[1], radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(96, 165, 250, ${alpha})`;
      ctx.fill();

      // Glow on nearest vertices
      if (depthNorm > 0.7) {
        ctx.beginPath();
        ctx.arc(p[0], p[1], radius + 4, 0, Math.PI * 2);
        const glow = ctx.createRadialGradient(p[0], p[1], radius, p[0], p[1], radius + 6);
        glow.addColorStop(0, `rgba(59, 130, 246, ${(depthNorm - 0.7) * 0.8})`);
        glow.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.fillStyle = glow;
        ctx.fill();
      }
    }

    requestAnimationFrame(draw);
  }

  draw();
})();

// ===== Seamless infinite tech scroll with drag =====
(function () {
  const track = document.querySelector('.scroll-track');
  const content = document.querySelector('.scroll-content');
  if (!track || !content) return;

  // Duplicate items enough times for seamless wrap
  const originalHTML = content.innerHTML;
  content.innerHTML = originalHTML + originalHTML + originalHTML;

  let offset = 0;
  let speed = 0.5; // px per frame
  let dragging = false;
  let dragStartX = 0;
  let dragOffset = 0;
  let velocity = 0;
  let lastDragX = 0;


  // Measure one copy width (1/3 of total since we tripled)
  function getSetWidth() {
    return content.scrollWidth / 3;
  }

  function wrapOffset() {
    const setW = getSetWidth();
    // Keep offset in the middle copy so we can scroll both directions
    if (offset <= -setW * 2) offset += setW;
    if (offset >= 0) offset -= setW;
  }

  function animate() {
    if (!dragging) {
      // Apply auto-scroll + any residual drag velocity
      velocity *= 0.95; // friction
      offset -= speed + velocity;
      if (Math.abs(velocity) < 0.05) velocity = 0;
    }

    wrapOffset();
    content.style.transform = `translateX(${offset}px)`;
    requestAnimationFrame(animate);
  }

  // Start scrolled into the middle copy
  offset = -getSetWidth();
  animate();

  // Mouse drag
  track.addEventListener('mousedown', (e) => {
    dragging = true;
    dragStartX = e.clientX;
    dragOffset = offset;
    lastDragX = e.clientX;
    velocity = 0;
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastDragX;
    velocity = -dx * 0.3;
    lastDragX = e.clientX;
    offset = dragOffset + (e.clientX - dragStartX);
  });

  window.addEventListener('mouseup', () => {
    if (dragging) dragging = false;
  });

  // Touch drag
  track.addEventListener('touchstart', (e) => {
    dragging = true;
    dragStartX = e.touches[0].clientX;
    dragOffset = offset;
    lastDragX = e.touches[0].clientX;
    velocity = 0;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!dragging) return;
    const dx = e.touches[0].clientX - lastDragX;
    velocity = -dx * 0.3;
    lastDragX = e.touches[0].clientX;
    offset = dragOffset + (e.touches[0].clientX - dragStartX);
  }, { passive: true });

  window.addEventListener('touchend', () => {
    if (dragging) dragging = false;
  });
})();

// ===== Navbar scroll behavior =====
const navbar = document.getElementById('navbar');
let lastScroll = 0;

window.addEventListener('scroll', () => {
  const currentScroll = window.scrollY;

  if (currentScroll > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }

  if (currentScroll > lastScroll && currentScroll > 200) {
    navbar.classList.add('hidden');
  } else {
    navbar.classList.remove('hidden');
  }

  lastScroll = currentScroll;
});

// ===== Mobile nav toggle =====
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

navToggle.addEventListener('click', () => {
  navLinks.classList.toggle('active');
  navToggle.classList.toggle('active');
});

// Close mobile nav on link click
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('active');
    navToggle.classList.remove('active');
  });
});

// ===== Scroll reveal animations =====
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, observerOptions);

// Apply fade-in to sections and cards
document.querySelectorAll(
  '.timeline-item, .project-card, .skill-category, .education-card, .about-text, .contact-content'
).forEach(el => {
  el.classList.add('fade-in');
  observer.observe(el);
});

// Stagger project cards
document.querySelectorAll('.project-card').forEach((card, i) => {
  card.style.transitionDelay = `${i * 0.1}s`;
});

// Stagger skill categories
document.querySelectorAll('.skill-category').forEach((cat, i) => {
  cat.style.transitionDelay = `${i * 0.1}s`;
});
