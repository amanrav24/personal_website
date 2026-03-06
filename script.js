// ===== 3D Floating Cubes Background =====
(function () {
  const canvas = document.getElementById('hero-bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const dpr = window.devicePixelRatio || 1;
  let W, H;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Mouse parallax (smoothed)
  let mouseX = 0.5, mouseY = 0.5;
  let targetMouseX = 0.5, targetMouseY = 0.5;
  canvas.parentElement.addEventListener('mousemove', (e) => {
    const rect = canvas.parentElement.getBoundingClientRect();
    targetMouseX = (e.clientX - rect.left) / rect.width;
    targetMouseY = (e.clientY - rect.top) / rect.height;
  });

  // 3D math helpers
  function rotatePoint3D(x, y, z, cosX, sinX, cosY, sinY, cosZ, sinZ) {
    // Rotate X
    let y1 = y * cosX - z * sinX;
    let z1 = y * sinX + z * cosX;
    // Rotate Y
    let x2 = x * cosY + z1 * sinY;
    let z2 = -x * sinY + z1 * cosY;
    // Rotate Z
    let x3 = x2 * cosZ - y1 * sinZ;
    let y3 = x2 * sinZ + y1 * cosZ;
    return [x3, y3, z2];
  }

  // A cube has 8 vertices and 6 faces
  // Unit cube corners from -1 to 1
  const cubeVerts = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], // back face
    [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1], // front face
  ];
  // 6 faces as vertex index quads + face normal
  const cubeFaces = [
    { verts: [0, 1, 2, 3], normal: [0, 0, -1] },  // back
    { verts: [4, 5, 6, 7], normal: [0, 0, 1] },   // front
    { verts: [0, 1, 5, 4], normal: [0, -1, 0] },  // bottom
    { verts: [2, 3, 7, 6], normal: [0, 1, 0] },   // top
    { verts: [0, 3, 7, 4], normal: [-1, 0, 0] },  // left
    { verts: [1, 2, 6, 5], normal: [1, 0, 0] },   // right
  ];

  const CUBE_COUNT = 18;
  const cubes = [];

  // Light direction (normalized) - top-right-front
  const lightDir = [0.3, -0.5, 0.8];
  const lightLen = Math.sqrt(lightDir[0] ** 2 + lightDir[1] ** 2 + lightDir[2] ** 2);
  lightDir[0] /= lightLen; lightDir[1] /= lightLen; lightDir[2] /= lightLen;

  class FloatingCube {
    constructor() {
      this.reset(true);
    }

    reset(initial) {
      // Much bigger sizes: 80-280px
      this.size = 80 + Math.random() * 200;
      this.x = Math.random() * 1.4 - 0.2;
      this.y = Math.random() * 1.4 - 0.2;
      this.z = Math.random(); // depth 0=far, 1=near

      const depthFactor = 0.3 + this.z * 0.7;
      this.vx = (Math.random() - 0.5) * 0.00015 * depthFactor;
      this.vy = -0.00005 - Math.random() * 0.00015 * depthFactor;
      this.vz = (Math.random() - 0.5) * 0.00005;

      // Slow, graceful rotation
      this.rotX = Math.random() * Math.PI * 2;
      this.rotY = Math.random() * Math.PI * 2;
      this.rotZ = Math.random() * Math.PI * 2;
      this.rotSpeedX = (Math.random() - 0.5) * 0.004 * depthFactor;
      this.rotSpeedY = (Math.random() - 0.5) * 0.005 * depthFactor;
      this.rotSpeedZ = (Math.random() - 0.5) * 0.002 * depthFactor;

      // Color variants
      const blueVariants = [
        { r: 59, g: 130, b: 246 },
        { r: 96, g: 165, b: 250 },
        { r: 37, g: 99, b: 235 },
        { r: 29, g: 78, b: 216 },
        { r: 79, g: 155, b: 255 },
        { r: 56, g: 109, b: 224 },
      ];
      this.color = blueVariants[Math.floor(Math.random() * blueVariants.length)];

      this.life = initial ? 1 : 0;
      this.fadeSpeed = 0.003 + Math.random() * 0.007;
    }

    update() {
      if (this.life < 1) this.life += this.fadeSpeed;

      this.x += this.vx;
      this.y += this.vy;
      this.z += this.vz;

      this.rotX += this.rotSpeedX;
      this.rotY += this.rotSpeedY;
      this.rotZ += this.rotSpeedZ;

      if (this.z > 1 || this.z < 0) this.vz *= -1;
      this.z = Math.max(0, Math.min(1, this.z));

      if (this.y < -0.4 || this.y > 1.4 || this.x < -0.4 || this.x > 1.4) {
        this.reset(false);
        this.y = 1.3 + Math.random() * 0.2;
        this.x = Math.random() * 1.4 - 0.2;
      }
    }

    // Returns screen position for gradient influence
    getScreenPos() {
      const parallaxStrength = 40 * this.z;
      const px = (mouseX - 0.5) * parallaxStrength;
      const py = (mouseY - 0.5) * parallaxStrength;
      return {
        sx: this.x * W + px,
        sy: this.y * H + py,
        intensity: this.z * this.size / 280 * Math.min(this.life, 1),
      };
    }

    draw(ctx, W, H) {
      const life = Math.min(this.life, 1);
      const scale = (0.4 + this.z * 0.6);
      const half = (this.size * scale) / 2;

      const parallaxStrength = 40 * this.z;
      const px = (mouseX - 0.5) * parallaxStrength;
      const py = (mouseY - 0.5) * parallaxStrength;
      const cx = this.x * W + px;
      const cy = this.y * H + py;

      const cosX = Math.cos(this.rotX), sinX = Math.sin(this.rotX);
      const cosY = Math.cos(this.rotY), sinY = Math.sin(this.rotY);
      const cosZ = Math.cos(this.rotZ), sinZ = Math.sin(this.rotZ);

      // Transform all 8 vertices
      const transformed = cubeVerts.map(([vx, vy, vz]) => {
        return rotatePoint3D(vx * half, vy * half, vz * half, cosX, sinX, cosY, sinY, cosZ, sinZ);
      });

      // Project to 2D with perspective
      const perspective = 600;
      const projected = transformed.map(([x, y, z]) => {
        const pScale = perspective / (perspective + z);
        return [x * pScale, y * pScale, z];
      });

      // Collect visible faces with their properties
      const visibleFaces = [];
      for (const face of cubeFaces) {
        // Transform normal
        const [nx, ny, nz] = rotatePoint3D(
          face.normal[0], face.normal[1], face.normal[2],
          cosX, sinX, cosY, sinY, cosZ, sinZ
        );
        // Backface culling: only draw faces pointing toward camera (nz < 0 means toward viewer)
        if (nz >= 0.05) continue;

        // Lighting: dot product with light direction
        const dot = nx * lightDir[0] + ny * lightDir[1] + nz * lightDir[2];
        const lighting = 0.3 + Math.max(0, -dot) * 0.7; // ambient + diffuse

        // Average Z for sorting
        const avgZ = face.verts.reduce((s, i) => s + transformed[i][2], 0) / 4;

        visibleFaces.push({ face, lighting, avgZ, nx, ny, nz });
      }

      // Sort faces back-to-front
      visibleFaces.sort((a, b) => b.avgZ - a.avgZ);

      const { r, g, b } = this.color;
      const baseAlpha = (0.08 + this.z * 0.22) * life;

      ctx.save();
      ctx.translate(cx, cy);

      for (const { face, lighting } of visibleFaces) {
        const verts = face.verts.map(i => projected[i]);

        // Face fill - brighter faces feel closer / more lit
        const faceAlpha = baseAlpha * lighting;
        // Lighter shade for lit faces, darker for shadowed
        const lr = Math.min(255, r + (255 - r) * lighting * 0.3);
        const lg = Math.min(255, g + (255 - g) * lighting * 0.3);
        const lb = Math.min(255, b + (255 - b) * lighting * 0.3);

        ctx.beginPath();
        ctx.moveTo(verts[0][0], verts[0][1]);
        ctx.lineTo(verts[1][0], verts[1][1]);
        ctx.lineTo(verts[2][0], verts[2][1]);
        ctx.lineTo(verts[3][0], verts[3][1]);
        ctx.closePath();

        ctx.fillStyle = `rgba(${lr | 0}, ${lg | 0}, ${lb | 0}, ${faceAlpha})`;
        ctx.fill();

        // Edge highlights
        const edgeAlpha = (0.15 + this.z * 0.4) * life * lighting;
        ctx.strokeStyle = `rgba(${Math.min(255, r + 60) | 0}, ${Math.min(255, g + 60) | 0}, ${Math.min(255, b + 40) | 0}, ${edgeAlpha})`;
        ctx.lineWidth = 1 + this.z * 1.5;
        ctx.stroke();
      }

      // Outer glow for near cubes
      if (this.z > 0.5 && life > 0.5) {
        const glowStrength = ((this.z - 0.5) / 0.5) * life;
        const glowSize = half * 1.2;
        const gradient = ctx.createRadialGradient(0, 0, half * 0.3, 0, 0, glowSize);
        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.06 * glowStrength})`);
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(-glowSize, -glowSize, glowSize * 2, glowSize * 2);
      }

      ctx.restore();
    }
  }

  for (let i = 0; i < CUBE_COUNT; i++) {
    cubes.push(new FloatingCube());
  }

  function drawBackground() {
    // Base gradient
    const baseGrad = ctx.createLinearGradient(0, 0, W * 0.3, H);
    baseGrad.addColorStop(0, '#060b18');
    baseGrad.addColorStop(0.5, '#0a0f1c');
    baseGrad.addColorStop(1, '#080d1a');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    // Dynamic gradient blobs influenced by nearby cubes
    for (const cube of cubes) {
      const { sx, sy, intensity } = cube.getScreenPos();
      if (intensity < 0.05) continue;

      const { r, g, b } = cube.color;
      const radius = cube.size * (0.6 + cube.z * 1.2);
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
      const alpha = 0.04 * intensity;
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
      grad.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, ${alpha * 0.3})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
    }
  }

  function animate() {
    // Smooth mouse
    mouseX += (targetMouseX - mouseX) * 0.05;
    mouseY += (targetMouseY - mouseY) * 0.05;

    drawBackground();

    // Sort cubes by depth (far first)
    cubes.sort((a, b) => a.z - b.z);

    for (const cube of cubes) {
      cube.update();
      cube.draw(ctx, W, H);
    }

    requestAnimationFrame(animate);
  }

  animate();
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
