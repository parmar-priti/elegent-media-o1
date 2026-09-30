/**
 * THE ELEGANT MEDIA - Hero 3D Abstract Digital Visual
 * Pure Canvas 3D vector projection with floating geometric forms,
 * logo accent glow (#d71f49), subtle grid, depth particles, and mouse parallax.
 */

(function () {
  'use strict';

  const canvas = document.getElementById('heroCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let width, height, dpr;
  let animationFrameId;
  let isVisible = true;

  // Mouse interaction state
  const mouse = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
  };

  // 3D Geometry definitions
  // 1. Center Floating Icosahedron/Polyhedron
  const phi = (1 + Math.sqrt(5)) / 2;
  const rawVertices = [
    [-1,  phi, 0], [ 1,  phi, 0], [-1, -phi, 0], [ 1, -phi, 0],
    [ 0, -1,  phi], [ 0,  1,  phi], [ 0, -1, -phi], [ 0,  1, -phi],
    [ phi, 0, -1], [ phi, 0,  1], [-phi, 0, -1], [-phi, 0,  1]
  ];

  // Normalize vertices
  const vertices = rawVertices.map(v => {
    const len = Math.sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2]);
    return [v[0] / len * 110, v[1] / len * 110, v[2] / len * 110];
  });

  const edges = [
    [0, 11], [0, 5], [0, 1], [0, 7], [0, 10],
    [1, 5], [1, 9], [1, 8], [1, 7],
    [2, 11], [2, 4], [2, 3], [2, 6], [2, 10],
    [3, 9], [3, 4], [3, 8], [3, 6],
    [4, 5], [4, 9], [4, 11],
    [5, 9],
    [6, 7], [6, 8], [6, 10],
    [7, 8],
    [8, 9],
    [10, 11]
  ];

  // Floating ambient rings / geometric orbits
  const rings = [
    { radius: 155, tiltX: 0.8, tiltY: 0.3, speed: 0.008, dash: [4, 8], color: 'rgba(235, 18, 62, 0.45)', width: 1.5 },
    { radius: 195, tiltX: -0.5, tiltY: 0.7, speed: -0.006, dash: [10, 12], color: 'rgba(17, 24, 39, 0.2)', width: 1 },
    { radius: 235, tiltX: 0.3, tiltY: -0.9, speed: 0.004, dash: [2, 6], color: 'rgba(235, 18, 62, 0.25)', width: 1 }
  ];

  // Depth particles
  const particleCount = 45;
  const particles = [];
  for (let i = 0; i < particleCount; i++) {
    particles.push({
      x: (Math.random() - 0.5) * 600,
      y: (Math.random() - 0.5) * 500,
      z: (Math.random() - 0.5) * 400,
      size: Math.random() * 2 + 1,
      speedZ: Math.random() * 0.4 + 0.2,
      opacity: Math.random() * 0.5 + 0.2,
      isAccent: Math.random() > 0.45
    });
  }

  // Rotation angles
  let rotX = 0.2;
  let rotY = 0.4;
  let rotZ = 0;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    ctx.scale(dpr, dpr);
  }

  window.addEventListener('resize', resize);
  resize();

  // Mouse move parallax tracking
  window.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    mouse.targetX = (e.clientX - cx) / (rect.width / 2);
    mouse.targetY = (e.clientY - cy) / (rect.height / 2);
  });

  // Touch parallax for mobile
  window.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) {
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      mouse.targetX = (e.touches[0].clientX - cx) / (rect.width / 2);
      mouse.targetY = (e.touches[0].clientY - cy) / (rect.height / 2);
    }
  }, { passive: true });

  // 3D Matrix Math Helper
  function project(x, y, z, fov = 420) {
    const factor = fov / (fov + z);
    return {
      x: x * factor + width / 2,
      y: y * factor + height / 2,
      scale: factor
    };
  }

  function rotateX(y, z, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return [y * cos - z * sin, y * sin + z * cos];
  }

  function rotateY(x, z, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return [x * cos + z * sin, -x * sin + z * cos];
  }

  function rotateZ(x, y, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return [x * cos - y * sin, x * sin + y * cos];
  }

  // Animation Loop
  let time = 0;
  function render() {
    if (!isVisible) {
      animationFrameId = requestAnimationFrame(render);
      return;
    }

    time += 0.012;

    // Smooth mouse inertia
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;

    ctx.clearRect(0, 0, width, height);

    // 1. Ambient Background Soft Glow (Logo Accent)
    const glowGrad = ctx.createRadialGradient(
      width / 2 + mouse.x * 30, height / 2 + mouse.y * 30, 20,
      width / 2, height / 2, Math.min(width, height) * 0.6
    );
    glowGrad.addColorStop(0, 'rgba(235, 18, 62, 0.12)');
    glowGrad.addColorStop(0.5, 'rgba(235, 18, 62, 0.03)');
    glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Subtle Coordinate Grid Lines in background
    ctx.strokeStyle = 'rgba(229, 231, 235, 0.45)';
    ctx.lineWidth = 1;
    const gridSpacing = 48;
    const gridOffsetX = (time * 8) % gridSpacing;
    const gridOffsetY = (time * 6) % gridSpacing;

    ctx.save();
    ctx.beginPath();
    for (let x = -gridSpacing + gridOffsetX; x < width + gridSpacing; x += gridSpacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = -gridSpacing + gridOffsetY; y < height + gridSpacing; y += gridSpacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();

    // 3. Render Depth Particles
    particles.forEach(p => {
      p.z -= p.speedZ;
      if (p.z < -200) p.z = 200;

      let px = p.x;
      let py = p.y;
      let pz = p.z;

      // Subtle parallax on particles
      px += mouse.x * 25;
      py += mouse.y * 25;

      const proj = project(px, py, pz);
      if (proj.x >= 0 && proj.x <= width && proj.y >= 0 && proj.y <= height) {
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, Math.max(0.5, p.size * proj.scale), 0, Math.PI * 2);
        ctx.fillStyle = p.isAccent 
          ? `rgba(235, 18, 62, ${p.opacity * proj.scale})` 
          : `rgba(17, 24, 39, ${p.opacity * 0.4 * proj.scale})`;
        ctx.fill();
      }
    });

    // 4. Update Rotation Angles with gentle continuous drift + mouse parallax
    rotX = 0.25 + mouse.y * 0.35 + Math.sin(time * 0.4) * 0.12;
    rotY = time * 0.35 + mouse.x * 0.45;
    rotZ = Math.cos(time * 0.25) * 0.08;

    // 5. Transform 3D Vertices
    const projectedVertices = vertices.map(v => {
      let x = v[0];
      let y = v[1];
      let z = v[2];

      // Rotate Y
      [x, z] = rotateY(x, z, rotY);
      // Rotate X
      [y, z] = rotateX(y, z, rotX);
      // Rotate Z
      [x, y] = rotateZ(x, y, rotZ);

      // Mouse Parallax Offset
      x += mouse.x * 40;
      y += mouse.y * 40;

      return {
        ...project(x, y, z),
        rawZ: z
      };
    });

    // 6. Draw Ambient Orbital Rings
    rings.forEach((ring, idx) => {
      ctx.save();
      ctx.translate(width / 2 + mouse.x * 20, height / 2 + mouse.y * 20);
      ctx.rotate(time * ring.speed + idx * 0.8);
      ctx.scale(1, ring.tiltX);
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.setLineDash(ring.dash);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.width;
      ctx.stroke();
      ctx.restore();
    });

    // 7. Draw Polyhedron Edges
    ctx.lineWidth = 1.25;
    edges.forEach(([i, j]) => {
      const v1 = projectedVertices[i];
      const v2 = projectedVertices[j];
      const avgZ = (v1.rawZ + v2.rawZ) / 2;
      const alpha = Math.max(0.12, Math.min(0.85, (avgZ + 120) / 240));

      ctx.beginPath();
      ctx.moveTo(v1.x, v1.y);
      ctx.lineTo(v2.x, v2.y);

      // Create gradient along edge using brand color
      const edgeGrad = ctx.createLinearGradient(v1.x, v1.y, v2.x, v2.y);
      edgeGrad.addColorStop(0, `rgba(235, 18, 62, ${alpha * 0.9})`);
      edgeGrad.addColorStop(0.5, `rgba(225, 29, 72, ${alpha * 0.4})`);
      edgeGrad.addColorStop(1, `rgba(17, 24, 39, ${alpha * 0.3})`);

      ctx.strokeStyle = edgeGrad;
      ctx.stroke();
    });

    // 8. Draw Node Vertices with glowing dots
    projectedVertices.forEach(v => {
      const alpha = Math.max(0.2, Math.min(1, (v.rawZ + 120) / 240));
      const radius = 3.5 * v.scale;

      // Glow halo
      ctx.beginPath();
      ctx.arc(v.x, v.y, radius * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(235, 18, 62, ${alpha * 0.25})`;
      ctx.fill();

      // Core point
      ctx.beginPath();
      ctx.arc(v.x, v.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(235, 18, 62, ${alpha})`;
      ctx.fill();

      // Center white glint
      ctx.beginPath();
      ctx.arc(v.x - radius * 0.3, v.y - radius * 0.3, radius * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
      ctx.fill();
    });

    animationFrameId = requestAnimationFrame(render);
  }

  // IntersectionObserver to pause loop when not on screen
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      isVisible = entry.isIntersecting;
    });
  }, { threshold: 0.05 });

  observer.observe(canvas);

  // Start rendering
  render();
})();
