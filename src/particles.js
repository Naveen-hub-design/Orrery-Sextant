/**
 * Lightweight delta-time particle system for atmospheric dust, alignment sparks,
 * vessel wakes, and tile/collision debris.
 */
export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.maxParticles = 260;
    this.ambientStars = [];
    this.ambientMotes = [];
    this._initAmbientStars();
    this._initAmbientMotes();
  }

  _initAmbientStars() {
    for (let i = 0; i < 85; i++) {
      this.ambientStars.push({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        r: 0.6 + Math.random() * 1.6,
        alpha: 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.6,
      });
    }
  }

  _initAmbientMotes() {
    for (let i = 0; i < 24; i++) {
      this.ambientMotes.push({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 10,
        r: 1.2 + Math.random() * 1.6,
        alpha: 0.14 + Math.random() * 0.22,
      });
    }
  }

  clearDynamic() {
    this.particles.length = 0;
    this.rings.length = 0;
  }

  emitRing(x, y, color = '#f5d787', maxRadius = 64, life = 0.48, lineWidth = 2.6) {
    this.rings.push({
      x,
      y,
      color,
      maxRadius,
      life,
      maxLife: life,
      lineWidth,
    });
  }

  emitBurst(x, y, color, count = 16, speedMin = 40, speedMax = 150, life = 0.65, size = 3.2) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: size * (0.7 + Math.random() * 0.6),
        color,
        drag: 0.94,
      });
    }
  }

  emitWake(x, y, vx, vy, color = '#6ee7e0') {
    if (this.particles.length >= this.maxParticles) return;
    this.particles.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      vx: -vx * 0.18 + (Math.random() - 0.5) * 18,
      vy: -vy * 0.18 + (Math.random() - 0.5) * 18,
      life: 0.42,
      maxLife: 0.42,
      size: 2.4,
      color,
      drag: 0.92,
    });
  }

  update(dt) {
    for (let i = 0; i < this.ambientStars.length; i++) {
      this.ambientStars[i].phase += dt * this.ambientStars[i].speed;
    }

    for (let i = 0; i < this.ambientMotes.length; i++) {
      const m = this.ambientMotes[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -10) m.y = 730;
      if (m.x < -10) m.x = 1290;
      if (m.x > 1290) m.x = -10;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) {
        const last = this.rings.pop();
        if (i < this.rings.length) this.rings[i] = last;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        const last = this.particles.pop();
        if (i < this.particles.length) this.particles[i] = last;
        continue;
      }
      const damp = Math.pow(p.drag, dt * 60);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  renderStars(ctx) {
    ctx.save();
    for (let i = 0; i < this.ambientStars.length; i++) {
      const s = this.ambientStars[i];
      const twinkle = 0.55 + 0.45 * Math.sin(s.phase);
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.fillStyle = i % 5 === 0 ? '#f5d787' : '#d6e7ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderParticles(ctx) {
    ctx.save();
    for (let i = 0; i < this.ambientMotes.length; i++) {
      const m = this.ambientMotes[i];
      ctx.globalAlpha = m.alpha;
      ctx.fillStyle = '#f5d787';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      const t = 1 - Math.max(0, ring.life / ring.maxLife);
      const radius = 8 + ring.maxRadius * (1 - Math.pow(1 - t, 2));
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.lineWidth * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const t = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = t;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * t), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
