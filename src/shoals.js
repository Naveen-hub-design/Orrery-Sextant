import { circleIntersectsCircle } from './collision.js';

/**
 * Moving Shoals: jagged mechanical reef hazards patrolling predictable routes.
 */
export class ShoalManager {
  constructor(configs = []) {
    this.shoals = configs.map((cfg, idx) => ({
      id: cfg.id || `shoal-${idx}`,
      type: cfg.type || 'linear', // 'linear' | 'ellipse'
      x1: cfg.x1 ?? cfg.cx ?? 400,
      y1: cfg.y1 ?? cfg.cy ?? 300,
      x2: cfg.x2 ?? cfg.cx ?? 500,
      y2: cfg.y2 ?? cfg.cy ?? 300,
      cx: cfg.cx ?? 400,
      cy: cfg.cy ?? 300,
      rx: cfg.rx ?? 80,
      ry: cfg.ry ?? 50,
      speed: cfg.speed ?? 1.2,
      phase: cfg.phase ?? 0,
      radius: cfg.radius ?? 22,
      x: 0,
      y: 0,
      spin: 0,
      trail: [],
    }));
    this.update(0);
  }

  update(dt) {
    for (let i = 0; i < this.shoals.length; i++) {
      const s = this.shoals[i];
      s.phase += dt * s.speed;
      s.spin += dt * 1.8;

      if (s.type === 'ellipse') {
        s.x = s.cx + Math.cos(s.phase) * s.rx;
        s.y = s.cy + Math.sin(s.phase) * s.ry;
      } else {
        // Smooth sinusoidal patrol between (x1,y1) and (x2,y2)
        const t = 0.5 - 0.5 * Math.cos(s.phase);
        s.x = s.x1 + (s.x2 - s.x1) * t;
        s.y = s.y1 + (s.y2 - s.y1) * t;
      }

      if (dt > 0) {
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 6) s.trail.shift();
      }
    }
  }

  checkPlayerCollision(player) {
    for (let i = 0; i < this.shoals.length; i++) {
      const s = this.shoals[i];
      // Fair hitbox slightly tighter than visual spikes
      if (circleIntersectsCircle(player.x, player.y, player.radius, s.x, s.y, s.radius - 2)) {
        return s;
      }
    }
    return null;
  }

  render(ctx, timeSec) {
    ctx.save();
    // Draw patrol rail tracks first
    for (let i = 0; i < this.shoals.length; i++) {
      const s = this.shoals[i];
      ctx.strokeStyle = 'rgba(255, 92, 87, 0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      if (s.type === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(s.cx, s.cy, s.rx, s.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255, 92, 87, 0.45)';
        ctx.beginPath();
        ctx.arc(s.x1, s.y1, 3.5, 0, Math.PI * 2);
        ctx.arc(s.x2, s.y2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.setLineDash([]);
    }

    // Draw jagged moving shoal hazards
    for (let i = 0; i < this.shoals.length; i++) {
      const s = this.shoals[i];
      const pulse = 0.7 + 0.3 * Math.sin(timeSec * 6 + i);

      // Motion trail wake
      for (let t = 0; t < s.trail.length; t++) {
        const pt = s.trail[t];
        const alpha = ((t + 1) / s.trail.length) * 0.16;
        ctx.fillStyle = `rgba(255, 92, 87, ${alpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, s.radius * (0.45 + 0.35 * ((t + 1) / s.trail.length)), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(s.x, s.y);

      // Danger aura
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, s.radius + 14);
      grad.addColorStop(0, `rgba(255, 82, 82, ${0.42 * pulse})`);
      grad.addColorStop(1, 'rgba(255, 82, 82, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius + 14, 0, Math.PI * 2);
      ctx.fill();

      // Rotating spiked reef star
      ctx.save();
      ctx.rotate(s.spin);
      const spikes = 9;
      ctx.fillStyle = '#5f252b';
      ctx.strokeStyle = '#ff6b66';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < spikes * 2; k++) {
        const a = (k * Math.PI) / spikes;
        const r = k % 2 === 0 ? s.radius + 3 : s.radius * 0.62;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Counter-rotating inner brass gear ring
      ctx.save();
      ctx.rotate(-s.spin * 1.6);
      ctx.strokeStyle = 'rgba(245, 215, 135, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Inner copper rivet core
      ctx.fillStyle = '#b8683c';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9a8d';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }
}
