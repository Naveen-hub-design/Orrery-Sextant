import { clamp, pointInRect, resolveCircleRect } from './collision.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from './constants.js';

/**
 * Player-controlled brass clockwork navigator vessel.
 */
export class Player {
  constructor(x = 120, y = 360) {
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 15;
    this.speed = 235;
    this.angle = 0;
    this.propellerPhase = 0;
    this.wakeTimer = 0;
    this.alive = true;
    this.onTileId = null;
    this.precisionMode = false;
  }

  reset(x, y) {
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.propellerPhase = 0;
    this.wakeTimer = 0;
    this.alive = true;
    this.onTileId = null;
    this.precisionMode = false;
  }

  update(dt, input, calibrationLocked, worldQuery, particles) {
    if (!this.alive) return;

    const speedRatio = Math.min(1, Math.hypot(this.vx, this.vy) / this.speed);
    this.propellerPhase += dt * (8 + speedRatio * 14);

    let moveX = 0;
    let moveY = 0;
    this.precisionMode = Boolean(input.isPrecisionHeld && input.isPrecisionHeld());

    if (!calibrationLocked) {
      if (input.getMoveAxes) {
        const axes = input.getMoveAxes();
        moveX = axes.x;
        moveY = axes.y;
      } else {
        if (input.isDown('KeyW') || input.isDown('ArrowUp')) moveY -= 1;
        if (input.isDown('KeyS') || input.isDown('ArrowDown')) moveY += 1;
        if (input.isDown('KeyA') || input.isDown('ArrowLeft')) moveX -= 1;
        if (input.isDown('KeyD') || input.isDown('ArrowRight')) moveX += 1;
        const len = Math.hypot(moveX, moveY);
        if (len > 0) {
          moveX /= len;
          moveY /= len;
        }
      }
    }

    const activeSpeed = this.precisionMode ? this.speed * 0.55 : this.speed;
    const targetVx = moveX * activeSpeed;
    const targetVy = moveY * activeSpeed;
    const hasInput = Math.hypot(moveX, moveY) > 0;
    const accel = hasInput ? 16 : 13;
    const blend = 1 - Math.exp(-accel * dt);

    this.vx += (targetVx - this.vx) * blend;
    this.vy += (targetVy - this.vy) * blend;

    if (Math.hypot(this.vx, this.vy) < 2 && !hasInput) {
      this.vx = 0;
      this.vy = 0;
    }

    // Sub-step movement for smooth wall/barrier sliding
    const steps = 2;
    const stepDt = dt / steps;
    for (let s = 0; s < steps; s++) {
      const prevX = this.x;
      const prevY = this.y;

      this.x += this.vx * stepDt;
      this.y += this.vy * stepDt;

      // Keep inside playable arena bounds (excluding top/bottom HUD margins)
      this.x = clamp(this.x, 28, LOGICAL_WIDTH - 28);
      this.y = clamp(this.y, 74, LOGICAL_HEIGHT - 56);

      // Resolve solid obstacle/barrier blocks (e.g., locked reef barriers & brass walls)
      const blockers = worldQuery.getSolidBlockers();
      for (let i = 0; i < blockers.length; i++) {
        const res = resolveCircleRect(this.x, this.y, this.radius, blockers[i]);
        if (res.collided) {
          this.x = res.x;
          this.y = res.y;
        }
      }

      // Keep player on navigable floor (decks, active sea lanes, or intact/warning tiles)
      // Note: If standing on a tile that collapses beneath them, tiles.js triggers fall failure.
      if (!worldQuery.isPositionNavigable(this.x, this.y)) {
        // Try sliding along X only or Y only
        if (worldQuery.isPositionNavigable(this.x, prevY)) {
          this.y = prevY;
        } else if (worldQuery.isPositionNavigable(prevX, this.y)) {
          this.x = prevX;
        } else {
          this.x = prevX;
          this.y = prevY;
        }
      }
    }

    const speedNow = Math.hypot(this.vx, this.vy);
    if (speedNow > 12) {
      const targetAngle = Math.atan2(this.vy, this.vx);
      let diff = targetAngle - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 14);

      this.wakeTimer += dt;
      if (this.wakeTimer >= 0.045) {
        this.wakeTimer = 0;
        const tailX = this.x - Math.cos(this.angle) * (this.radius + 2);
        const tailY = this.y - Math.sin(this.angle) * (this.radius + 2);
        particles.emitWake(tailX, tailY, this.vx, this.vy, '#6ee7e0');
      }
    }
  }

  isInsideRect(rect) {
    return pointInRect(this.x, this.y, rect);
  }

  render(ctx, calibrationLocked) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Calibration lock or precision-steer aura
    if (calibrationLocked) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 215, 135, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (this.precisionMode) {
      ctx.save();
      ctx.strokeStyle = 'rgba(110, 231, 224, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Soft vessel glow
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, this.radius + 12);
    glow.addColorStop(0, 'rgba(110, 231, 224, 0.35)');
    glow.addColorStop(1, 'rgba(110, 231, 224, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.angle);

    // Brass hull body (sleek astrolabe skiff)
    ctx.fillStyle = '#c89b3c';
    ctx.strokeStyle = '#fff0c0';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(this.radius + 4, 0);
    ctx.lineTo(-4, -this.radius + 2);
    ctx.lineTo(-this.radius + 2, -6);
    ctx.lineTo(-this.radius + 2, 6);
    ctx.lineTo(-4, this.radius - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Copper side fins
    ctx.fillStyle = '#b8683c';
    ctx.beginPath();
    ctx.moveTo(2, -this.radius + 3);
    ctx.lineTo(-9, -this.radius - 2);
    ctx.lineTo(-10, -6);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(2, this.radius - 3);
    ctx.lineTo(-9, this.radius + 2);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();

    // Spinning stern clockwork propeller
    const propOffset = Math.sin(this.propellerPhase) * 6;
    ctx.strokeStyle = '#f5d787';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-this.radius - 2, -propOffset);
    ctx.lineTo(-this.radius - 2, propOffset);
    ctx.stroke();

    // Glowing cyan navigation core
    ctx.fillStyle = '#6ee7e0';
    ctx.beginPath();
    ctx.arc(1, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(2.2, -1, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
