import { circleIntersectsCapsule, circleIntersectsCircle, clamp } from './collision.js';

/**
 * Retrograde Planetary Arms (Level 2):
 * Mechanical planetary booms rotating around orbital pivots that smoothly
 * transition from prograde motion into telegraphed retrograde reversals and back.
 */
export class PlanetaryArmManager {
  constructor(configs = []) {
    this.arms = configs.map((cfg, idx) => ({
      id: cfg.id || `planet-arm-${idx}`,
      pivotX: cfg.pivotX,
      pivotY: cfg.pivotY,
      length: cfg.length ?? 145,
      planetRadius: cfg.planetRadius ?? 18,
      boomRadius: cfg.boomRadius ?? 8,
      angle: cfg.initialAngle ?? 0, // radians
      progradeSpeed: cfg.progradeSpeed ?? 1.05, // rad/s
      retrogradeSpeed: cfg.retrogradeSpeed ?? -1.35, // rad/s
      progradeDuration: cfg.progradeDuration ?? 4.2,
      retrogradeDuration: cfg.retrogradeDuration ?? 3.0,
      transitionDuration: cfg.transitionDuration ?? 0.9,
      cycleOffset: cfg.cycleOffset ?? 0,
      currentAngularVel: cfg.progradeSpeed ?? 1.05,
      phaseLabel: 'PROGRADE',
      phaseProgress: 0,
      isReversingSoon: false,
      elapsed: cfg.cycleOffset ?? 0,
      wasRetrograde: false,
      trail: [],
    }));
  }

  update(dt, audio) {
    for (let i = 0; i < this.arms.length; i++) {
      const arm = this.arms[i];
      arm.elapsed += dt;

      const tPro = arm.progradeDuration;
      const tTrans1 = tPro + arm.transitionDuration;
      const tRetro = tTrans1 + arm.retrogradeDuration;
      const totalCycle = tRetro + arm.transitionDuration;

      const c = arm.elapsed % totalCycle;
      let targetVel = arm.progradeSpeed;
      arm.isReversingSoon = false;

      if (c < tPro) {
        targetVel = arm.progradeSpeed;
        arm.phaseLabel = 'PROGRADE';
        arm.phaseProgress = c / Math.max(0.01, arm.progradeDuration);
        if (tPro - c <= 0.8) arm.isReversingSoon = true;
      } else if (c < tTrans1) {
        const u = clamp((c - tPro) / arm.transitionDuration, 0, 1);
        const smooth = u * u * (3 - 2 * u);
        targetVel = arm.progradeSpeed + (arm.retrogradeSpeed - arm.progradeSpeed) * smooth;
        arm.phaseLabel = 'REVERSING';
        arm.phaseProgress = u;
        arm.isReversingSoon = true;
      } else if (c < tRetro) {
        targetVel = arm.retrogradeSpeed;
        arm.phaseLabel = 'RETROGRADE';
        arm.phaseProgress = (c - tTrans1) / Math.max(0.01, arm.retrogradeDuration);
        if (tRetro - c <= 0.8) arm.isReversingSoon = true;
      } else {
        const u = clamp((c - tRetro) / arm.transitionDuration, 0, 1);
        const smooth = u * u * (3 - 2 * u);
        targetVel = arm.retrogradeSpeed + (arm.progradeSpeed - arm.retrogradeSpeed) * smooth;
        arm.phaseLabel = 'RESUMING';
        arm.phaseProgress = u;
        arm.isReversingSoon = true;
      }

      const nowRetro = targetVel < 0;
      if (nowRetro !== arm.wasRetrograde) {
        arm.wasRetrograde = nowRetro;
        if (audio) audio.playRetrogradeShift();
      }

      arm.currentAngularVel = targetVel;
      arm.angle += arm.currentAngularVel * dt;

      if (dt > 0) {
        const pos = this.getPlanetPos(arm);
        arm.trail.push(pos);
        if (arm.trail.length > 7) arm.trail.shift();
      }
    }
  }

  getPlanetPos(arm) {
    return {
      x: arm.pivotX + Math.cos(arm.angle) * arm.length,
      y: arm.pivotY + Math.sin(arm.angle) * arm.length,
    };
  }

  checkPlayerCollision(player) {
    for (let i = 0; i < this.arms.length; i++) {
      const arm = this.arms[i];
      const tip = this.getPlanetPos(arm);

      // Start collision segment slightly outward from the central brass hub
      const innerX = arm.pivotX + Math.cos(arm.angle) * 24;
      const innerY = arm.pivotY + Math.sin(arm.angle) * 24;

      if (
        circleIntersectsCapsule(
          player.x,
          player.y,
          player.radius,
          innerX,
          innerY,
          tip.x,
          tip.y,
          arm.boomRadius - 1
        )
      ) {
        return arm;
      }

      if (
        circleIntersectsCircle(
          player.x,
          player.y,
          player.radius,
          tip.x,
          tip.y,
          arm.planetRadius - 2
        )
      ) {
        return arm;
      }
    }
    return null;
  }

  render(ctx, timeSec) {
    ctx.save();
    for (let i = 0; i < this.arms.length; i++) {
      const arm = this.arms[i];
      const tip = this.getPlanetPos(arm);
      const isRetro = arm.currentAngularVel < 0;
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 7);

      // Orbital ring track
      ctx.strokeStyle = isRetro
        ? 'rgba(255, 110, 145, 0.36)'
        : 'rgba(245, 215, 135, 0.24)';
      ctx.lineWidth = arm.isReversingSoon ? 2.6 : 1.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(arm.pivotX, arm.pivotY, arm.length, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Direction arrow chevrons along the orbital ring
      const dirSign = arm.currentAngularVel >= 0 ? 1 : -1;
      for (let k = 0; k < 4; k++) {
        const a = arm.angle + (k * Math.PI) / 2;
        const ax = arm.pivotX + Math.cos(a) * arm.length;
        const ay = arm.pivotY + Math.sin(a) * arm.length;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(a + (dirSign > 0 ? Math.PI / 2 : -Math.PI / 2));
        ctx.strokeStyle = isRetro
          ? `rgba(255, 120, 150, ${0.8 * pulse})`
          : 'rgba(245, 215, 135, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-5, 4);
        ctx.lineTo(0, -4);
        ctx.lineTo(5, 4);
        ctx.stroke();
        ctx.restore();
      }

      // Sweeping planetary boom
      ctx.save();
      ctx.translate(arm.pivotX, arm.pivotY);
      ctx.rotate(arm.angle);

      ctx.fillStyle = isRetro ? '#8f3149' : '#8f6030';
      ctx.strokeStyle = arm.isReversingSoon ? '#ffb347' : isRetro ? '#ff7c9d' : '#f5d787';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(14, -arm.boomRadius, arm.length - 14, arm.boomRadius * 2, arm.boomRadius);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Central brass pedestal hub (safe visual anchor) + phase countdown ring
      ctx.fillStyle = '#3c2b14';
      ctx.strokeStyle = '#c89b3c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(arm.pivotX, arm.pivotY, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const remainingRatio = Math.max(0, 1 - (arm.phaseProgress || 0));
      ctx.strokeStyle = arm.isReversingSoon ? '#ffb347' : isRetro ? '#ff7c9d' : '#6ee7e0';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(
        arm.pivotX,
        arm.pivotY,
        24,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * remainingRatio
      );
      ctx.stroke();

      // Retrograde badge on hub
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isRetro ? '#ff8aa8' : arm.isReversingSoon ? '#ffb347' : '#f5d787';
      ctx.fillText(isRetro ? 'RETRO' : 'PRO', arm.pivotX, arm.pivotY);

      // Orbital wake trail behind planet sphere
      for (let t = 0; t < arm.trail.length; t++) {
        const pt = arm.trail[t];
        const frac = (t + 1) / arm.trail.length;
        ctx.fillStyle = isRetro
          ? `rgba(255, 110, 145, ${frac * 0.22})`
          : `rgba(245, 215, 135, ${frac * 0.2})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, arm.planetRadius * (0.35 + 0.4 * frac), 0, Math.PI * 2);
        ctx.fill();
      }

      // Orbiting celestial planet sphere + ring
      const planetGrad = ctx.createRadialGradient(
        tip.x - 5,
        tip.y - 5,
        2,
        tip.x,
        tip.y,
        arm.planetRadius
      );
      if (isRetro) {
        planetGrad.addColorStop(0, '#ffd4df');
        planetGrad.addColorStop(0.55, '#d14b6e');
        planetGrad.addColorStop(1, '#5a1629');
      } else {
        planetGrad.addColorStop(0, '#ffe8b0');
        planetGrad.addColorStop(0.55, '#c87e3c');
        planetGrad.addColorStop(1, '#5c3114');
      }
      ctx.fillStyle = planetGrad;
      ctx.strokeStyle = arm.isReversingSoon ? '#ffd27a' : '#fff0c0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, arm.planetRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tilted planetary ring
      ctx.save();
      ctx.translate(tip.x, tip.y);
      ctx.rotate(arm.angle * 0.6 + 0.4);
      ctx.strokeStyle = isRetro ? 'rgba(255, 160, 185, 0.7)' : 'rgba(245, 215, 135, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, arm.planetRadius + 8, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
