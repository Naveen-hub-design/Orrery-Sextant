import {
  degToRad,
  distSq,
  normalizeDeg,
  radToDeg,
  shortestAngleDiffDeg,
} from './collision.js';
import { SEXTANT_TOLERANCE_DEG } from './constants.js';

/**
 * Interconnected Epicycle-Arm Sextant Network.
 * Supports independent hubs and chained epicycle arms (parentId),
 * mouse click/drag rotation, keyboard adjustment, tolerance detection,
 * and activating safe sea lanes upon alignment.
 */
export class SextantNetwork {
  constructor(armConfigs = []) {
    this.arms = armConfigs.map((cfg, index) => ({
      id: cfg.id,
      name: cfg.name || `Arm ${index + 1}`,
      parentId: cfg.parentId || null,
      baseX: cfg.pivotX || 0,
      baseY: cfg.pivotY || 0,
      pivotX: cfg.pivotX || 0,
      pivotY: cfg.pivotY || 0,
      length: cfg.length || 110,
      angle: normalizeDeg(cfg.initialAngle ?? 0),
      targetAngle: normalizeDeg(cfg.targetAngle ?? 0),
      tolerance: cfg.tolerance ?? SEXTANT_TOLERANCE_DEG,
      laneId: cfg.laneId || null,
      gearRatio: cfg.gearRatio || 1.25,
      locked: false,
      inZone: false,
      dwellTimer: 0,
      subGearAngle: 0,
      lastTickBucket: Math.floor((cfg.initialAngle ?? 0) / 6),
    }));

    this.selectedArmId = this.arms.length > 0 ? this.arms[0].id : null;
    this.hoveredArmId = null;
    this.draggingArmId = null;
    this.failedAttempts = 0;
    this.totalAttempts = 0;
    this._updateWorldPivots();
  }

  getSelectedArm() {
    return this.arms.find((a) => a.id === this.selectedArmId) || this.arms[0] || null;
  }

  selectNextArm() {
    if (this.arms.length === 0) return null;
    const idx = this.arms.findIndex((a) => a.id === this.selectedArmId);
    const nextIdx = (idx + 1) % this.arms.length;
    this.selectedArmId = this.arms[nextIdx].id;
    return this.arms[nextIdx];
  }

  selectArmByIndex(idx) {
    if (idx >= 0 && idx < this.arms.length) {
      this.selectedArmId = this.arms[idx].id;
      return this.arms[idx];
    }
    return null;
  }

  _updateWorldPivots() {
    const byId = new Map(this.arms.map((a) => [a.id, a]));
    for (let i = 0; i < this.arms.length; i++) {
      const arm = this.arms[i];
      if (arm.parentId && byId.has(arm.parentId)) {
        const parent = byId.get(arm.parentId);
        const rad = degToRad(parent.angle);
        arm.pivotX = parent.pivotX + Math.cos(rad) * parent.length;
        arm.pivotY = parent.pivotY + Math.sin(rad) * parent.length;
      } else {
        arm.pivotX = arm.baseX;
        arm.pivotY = arm.baseY;
      }
    }
  }

  getArmTip(arm) {
    const rad = degToRad(arm.angle);
    return {
      x: arm.pivotX + Math.cos(rad) * arm.length,
      y: arm.pivotY + Math.sin(rad) * arm.length,
    };
  }

  isArmAligned(arm) {
    return Math.abs(shortestAngleDiffDeg(arm.angle, arm.targetAngle)) <= arm.tolerance;
  }

  allAligned() {
    return this.arms.length > 0 && this.arms.every((a) => a.locked || this.isArmAligned(a));
  }

  _hitTestArm(mx, my) {
    let bestArm = null;
    let bestDist = Infinity;

    for (let i = 0; i < this.arms.length; i++) {
      const arm = this.arms[i];
      const tip = this.getArmTip(arm);

      // Check handle tip first, then pivot hub, then midpoint along arm
      const dTip = Math.sqrt(distSq(mx, my, tip.x, tip.y));
      const dPivot = Math.sqrt(distSq(mx, my, arm.pivotX, arm.pivotY));
      const midX = (arm.pivotX + tip.x) * 0.5;
      const midY = (arm.pivotY + tip.y) * 0.5;
      const dMid = Math.sqrt(distSq(mx, my, midX, midY));

      const minD = Math.min(dTip, dPivot, dMid);
      if (minD <= 34 && minD < bestDist) {
        bestDist = minD;
        bestArm = arm;
      }
    }
    return bestArm;
  }

  _applyAngleChange(arm, newAngleDeg, audio) {
    const normalized = normalizeDeg(newAngleDeg);
    arm.angle = normalized;
    arm.subGearAngle = normalized * arm.gearRatio;

    const bucket = Math.floor(normalized / 6);
    if (bucket !== arm.lastTickBucket) {
      arm.lastTickBucket = bucket;
      const diff = Math.abs(shortestAngleDiffDeg(arm.angle, arm.targetAngle));
      const proximity = Math.max(0, 1 - diff / 45);
      audio.playGearTick(0.85 + proximity * 0.45);
    }

    this._updateWorldPivots();
  }

  update(dt, input, calibrationLocked, callbacks) {
    const { audio, particles, onArmLocked, onMisalignedConfirm } = callbacks;
    this._updateWorldPivots();

    const hovered = this._hitTestArm(input.mouseX, input.mouseY);
    this.hoveredArmId = hovered ? hovered.id : null;

    // Mouse click to select or begin dragging an arm
    if (input.mouseJustPressed) {
      const hit = this._hitTestArm(input.pressX ?? input.mouseX, input.pressY ?? input.mouseY);
      if (hit) {
        this.selectedArmId = hit.id;
        this.draggingArmId = hit.id;
        audio.playSelectArm();
      }
    }

    if (input.mouseJustReleased) {
      if (this.draggingArmId) {
        const dragged = this.arms.find((a) => a.id === this.draggingArmId);
        if (dragged && !dragged.locked && this.isArmAligned(dragged)) {
          this._lockArm(dragged, audio, particles, onArmLocked);
        }
        this.draggingArmId = null;
      }
    }

    // Active mouse dragging rotates the grabbed arm directly toward cursor
    if (input.mouseDown && this.draggingArmId) {
      const arm = this.arms.find((a) => a.id === this.draggingArmId);
      if (arm && !arm.locked) {
        const targetDeg = radToDeg(
          Math.atan2(input.mouseY - arm.pivotY, input.mouseX - arm.pivotX)
        );
        this._applyAngleChange(arm, targetDeg, audio);
      }
    }

    // Number keys 1..4 or Tab select arms quickly
    if (input.consumeJustPressed('Tab')) {
      this.selectNextArm();
      audio.playSelectArm();
    }
    if (input.consumeJustPressed('Digit1')) {
      if (this.selectArmByIndex(0)) audio.playSelectArm();
    }
    if (input.consumeJustPressed('Digit2')) {
      if (this.selectArmByIndex(1)) audio.playSelectArm();
    }
    if (input.consumeJustPressed('Digit3')) {
      if (this.selectArmByIndex(2)) audio.playSelectArm();
    }
    if (input.consumeJustPressed('Digit4')) {
      if (this.selectArmByIndex(3)) audio.playSelectArm();
    }

    // Keyboard rotation: Q/E always rotate selected arm; A/D or Left/Right rotate when calibrationLocked
    const selected = this.getSelectedArm();
    if (selected && !selected.locked) {
      let rotDir = 0;
      if (input.isDown('KeyQ')) rotDir -= 1;
      if (input.isDown('KeyE')) rotDir += 1;
      if (calibrationLocked) {
        if (input.isDown('KeyA') || input.isDown('ArrowLeft')) rotDir -= 1;
        if (input.isDown('KeyD') || input.isDown('ArrowRight')) rotDir += 1;
      }

      if (rotDir !== 0) {
        const rotSpeedDeg = 92; // smooth precision speed
        this._applyAngleChange(selected, selected.angle + rotDir * rotSpeedDeg * dt, audio);
      }
    }

    // Space confirms alignment if in tolerance (or toggles calibration lock handled in Game)
    // Auto-lock dwell if held within tolerance cleanly for 0.35s without dragging
    for (let i = 0; i < this.arms.length; i++) {
      const arm = this.arms[i];
      if (arm.locked) continue;

      const wasInZone = arm.inZone;
      const alignedNow = this.isArmAligned(arm);
      arm.inZone = alignedNow;

      if (!wasInZone && alignedNow && audio.playZoneEnter) {
        audio.playZoneEnter();
      }

      if (alignedNow && this.draggingArmId !== arm.id) {
        arm.dwellTimer += dt;
        if (arm.dwellTimer >= 0.35) {
          this._lockArm(arm, audio, particles, onArmLocked);
        }
      } else {
        arm.dwellTimer = 0;
      }
    }

    // Explicit confirm callback helper exposed via confirmSelected(callbacks)
    this._lastCallbacks = { audio, particles, onArmLocked, onMisalignedConfirm };
  }

  confirmSelected() {
    const selected = this.getSelectedArm();
    if (!selected || !this._lastCallbacks) return false;
    const { audio, particles, onArmLocked, onMisalignedConfirm } = this._lastCallbacks;
    if (selected.locked) return true;

    this.totalAttempts += 1;
    if (this.isArmAligned(selected)) {
      this._lockArm(selected, audio, particles, onArmLocked);
      return true;
    } else {
      this.failedAttempts += 1;
      if (audio.playMisalignedBuzz) audio.playMisalignedBuzz();
      else audio.playGearTick(0.55);
      if (onMisalignedConfirm) onMisalignedConfirm(selected);
      return false;
    }
  }

  _lockArm(arm, audio, particles, onArmLocked) {
    if (arm.locked) return;
    arm.angle = arm.targetAngle;
    arm.locked = true;
    arm.inZone = true;
    this.totalAttempts += 1;
    this._updateWorldPivots();

    const tip = this.getArmTip(arm);
    audio.playAlignmentSuccess();
    particles.emitBurst(tip.x, tip.y, '#f5d787', 24, 50, 170, 0.75, 3.6);
    particles.emitBurst(arm.pivotX, arm.pivotY, '#58e69a', 14, 30, 110, 0.6, 2.8);
    if (particles.emitRing) {
      particles.emitRing(arm.pivotX, arm.pivotY, '#58e69a', 76, 0.52, 2.8);
      particles.emitRing(tip.x, tip.y, '#f5d787', 46, 0.42, 2.2);
    }

    if (onArmLocked) {
      onArmLocked(arm);
    }
  }

  render(ctx, timeSec) {
    this._updateWorldPivots();

    for (let i = 0; i < this.arms.length; i++) {
      const arm = this.arms[i];
      const isSelected = arm.id === this.selectedArmId;
      const diff = Math.abs(shortestAngleDiffDeg(arm.angle, arm.targetAngle));
      const inZone = arm.locked || diff <= arm.tolerance;
      const nearZone = diff <= 26;

      const dialRadius = Math.min(72, arm.length * 0.64);
      const targetRad = degToRad(arm.targetAngle);
      const currentRad = degToRad(arm.angle);
      const tip = this.getArmTip(arm);

      ctx.save();

      // Sighting ray from tip toward target constellation beacon
      const rayLen = arm.length + 115;
      const rayEndX = arm.pivotX + Math.cos(currentRad) * rayLen;
      const rayEndY = arm.pivotY + Math.sin(currentRad) * rayLen;

      ctx.strokeStyle = arm.locked
        ? 'rgba(88, 230, 154, 0.6)'
        : inZone
        ? 'rgba(245, 215, 135, 0.72)'
        : nearZone
        ? 'rgba(255, 179, 71, 0.45)'
        : 'rgba(110, 231, 224, 0.25)';
      ctx.lineWidth = arm.locked ? 2.5 : 1.6;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(rayEndX, rayEndY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Brass graduated degree ring around pivot
      ctx.strokeStyle = isSelected
        ? 'rgba(245, 215, 135, 0.68)'
        : 'rgba(200, 155, 60, 0.34)';
      ctx.lineWidth = isSelected ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.arc(arm.pivotX, arm.pivotY, dialRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Engraved degree ticks
      for (let deg = 0; deg < 360; deg += 15) {
        const r = degToRad(deg);
        const inner = deg % 45 === 0 ? dialRadius - 9 : dialRadius - 5;
        ctx.strokeStyle =
          deg % 45 === 0 ? 'rgba(245, 215, 135, 0.5)' : 'rgba(200, 155, 60, 0.24)';
        ctx.lineWidth = deg % 45 === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(arm.pivotX + Math.cos(r) * inner, arm.pivotY + Math.sin(r) * inner);
        ctx.lineTo(
          arm.pivotX + Math.cos(r) * dialRadius,
          arm.pivotY + Math.sin(r) * dialRadius
        );
        ctx.stroke();
      }

      // Target alignment tolerance wedge + celestial beacon
      const tolRad = degToRad(arm.tolerance);
      ctx.fillStyle = arm.locked
        ? 'rgba(88, 230, 154, 0.26)'
        : 'rgba(245, 215, 135, 0.16)';
      ctx.beginPath();
      ctx.moveTo(arm.pivotX, arm.pivotY);
      ctx.arc(arm.pivotX, arm.pivotY, dialRadius + 10, targetRad - tolRad, targetRad + tolRad);
      ctx.closePath();
      ctx.fill();

      const beaconDist = arm.length + 22;
      const bx = arm.pivotX + Math.cos(targetRad) * beaconDist;
      const by = arm.pivotY + Math.sin(targetRad) * beaconDist;
      const pulse = 0.75 + 0.25 * Math.sin(timeSec * 4.5);

      ctx.strokeStyle = arm.locked ? '#58e69a' : `rgba(245, 215, 135, ${0.7 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.stroke();

      // Beacon diamond
      ctx.fillStyle = arm.locked ? '#58e69a' : '#f5d787';
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();

      // Mechanical gear wheel at pivot
      this._drawBrassGear(ctx, arm.pivotX, arm.pivotY, 20, 10, degToRad(arm.angle * 1.5));

      // Epicycle arm beam (double-railed brass strut)
      ctx.save();
      ctx.translate(arm.pivotX, arm.pivotY);
      ctx.rotate(currentRad);

      ctx.fillStyle = arm.locked ? '#4b7e62' : isSelected ? '#d4a342' : '#9c7227';
      ctx.strokeStyle = arm.locked ? '#9effc9' : '#fff0c0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(0, -7, arm.length, 14, 6);
      ctx.fill();
      ctx.stroke();

      // Inner Vernier slot
      ctx.fillStyle = '#091224';
      ctx.fillRect(18, -2.2, Math.max(20, arm.length - 36), 4.4);
      ctx.restore();

      // Rotating epicycle sub-gear at tip
      this._drawBrassGear(ctx, tip.x, tip.y, 13, 8, degToRad(arm.subGearAngle));

      // Glowing prism lens at arm handle tip
      ctx.fillStyle = arm.locked
        ? '#58e69a'
        : inZone
        ? '#f5d787'
        : isSelected
        ? '#6ee7e0'
        : '#b8683c';
      ctx.strokeStyle = '#fff5d6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, isSelected ? 10 : 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Selection & hover halos on arm handle
      if ((isSelected || arm.id === this.hoveredArmId) && !arm.locked) {
        ctx.strokeStyle = isSelected ? '#6ee7e0' : 'rgba(245, 215, 135, 0.75)';
        ctx.lineWidth = isSelected ? 1.8 : 1.3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 16 + Math.sin(timeSec * 5) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Dwell-lock progress arc around pivot when arm is held inside tolerance
      if (!arm.locked && arm.dwellTimer > 0) {
        const lockProgress = Math.min(1, arm.dwellTimer / 0.35);
        ctx.strokeStyle = '#58e69a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(
          arm.pivotX,
          arm.pivotY,
          dialRadius + 6,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * lockProgress
        );
        ctx.stroke();
      } else if (!arm.locked && nearZone) {
        // Proximity glow arc when approaching target angle
        const closeness = Math.max(0, 1 - diff / 26);
        ctx.strokeStyle = `rgba(255, 179, 71, ${0.25 + closeness * 0.5})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(arm.pivotX, arm.pivotY, dialRadius + 5, currentRad - 0.28, currentRad + 0.28);
        ctx.stroke();
      }

      // Live angle badge near pivot
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = arm.locked ? '#58e69a' : inZone ? '#f5d787' : '#d6e4f7';
      const label = `${arm.id.toUpperCase()} ${Math.round(arm.angle)}°→${Math.round(arm.targetAngle)}°`;
      ctx.fillText(label, arm.pivotX, arm.pivotY + dialRadius + 16);

      ctx.restore();
    }
  }

  _drawBrassGear(ctx, x, y, radius, teeth, rotRad) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotRad);

    ctx.fillStyle = '#b8832c';
    ctx.strokeStyle = '#f5d787';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const outer = radius + 3.5;
    const inner = radius - 1.5;
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const r = i % 2 === 0 ? outer : inner;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0c162b';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
