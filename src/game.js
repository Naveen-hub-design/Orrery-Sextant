import { GAME_STATES, LOGICAL_WIDTH, LOGICAL_HEIGHT } from './constants.js';
import { InputManager } from './input.js';
import { AudioEngine } from './audio.js';
import { ParticleSystem } from './particles.js';
import { Player } from './player.js';
import { LevelManager } from './levelManager.js';
import { HudRenderer } from './hud.js';
import { UIManager } from './ui.js';
import { ProgressionManager } from './progression.js';

/**
 * Central Game Coordinator managing states, updates, scoring, camera shake,
 * and Canvas 2D steampunk celestial rendering.
 */
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.state = GAME_STATES.MENU;
    this.timeSec = 0;

    this.input = new InputManager(canvas);
    this.audio = new AudioEngine();
    this.particles = new ParticleSystem();
    this.player = new Player();
    this.levelManager = new LevelManager();
    this.progression = new ProgressionManager(this.levelManager.levelCount);
    this.hud = new HudRenderer();

    this.screenShakeEnabled = true;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;

    this.calibrationLocked = false;
    this.elapsedTime = 0;
    this.score = 0;
    this.failureCount = 0;
    this.toastText = '';
    this.toastTimer = 0;
    this._backdropCanvas = this._buildBackdropCache();

    this.ui = new UIManager(this.audio, {
      onPlayCampaign: () => this.startLevel(this.progression.highestUnlockedLevel),
      onStartLevel: (idx) => this.startLevel(idx),
      onOpenState: (st) => this.setState(st),
      onResume: () => this.setState(GAME_STATES.PLAYING),
      onRestart: () => this.restartCurrentLevel(),
      onNextLevel: () => {
        const nextIdx = this.levelManager.currentLevelIndex + 1;
        if (this.progression.isLevelUnlocked(nextIdx)) {
          this.startLevel(nextIdx);
        }
      },
      onMainMenu: () => this.setState(GAME_STATES.MENU),
      onToggleScreenShake: () => {
        this.screenShakeEnabled = !this.screenShakeEnabled;
        return this.screenShakeEnabled;
      },
      onResetProgress: () => {
        this.progression.resetProgress();
        this.ui.updateProgression(this.progression);
        if (this.state !== GAME_STATES.MENU && this.state !== GAME_STATES.SETTINGS) {
          this.setState(GAME_STATES.MENU);
        }
      },
    });

    this.setState(GAME_STATES.MENU);
  }

  setState(newState, payload = {}) {
    this.state = newState;
    this.input.clearAll();
    this.ui.updateProgression(this.progression);
    this.ui.showState(newState, payload);
  }

  startLevel(levelIndex) {
    const idx = Number(levelIndex);
    if (!this.progression.isLevelUnlocked(idx)) {
      this.ui.showLockedNotice('Complete the previous level to unlock this level.');
      return false;
    }

    this.audio.unlock();
    this.particles.clearDynamic();
    this.levelManager.loadLevel(idx, this.player);
    this.calibrationLocked = false;
    this.elapsedTime = 0;
    this.score = 500;
    this.toastText = `${this.levelManager.level.code}: ${this.levelManager.level.name}`;
    this.toastTimer = 2.6;
    this.shakeTimer = 0;
    this.setState(GAME_STATES.PLAYING);
    return true;
  }

  restartCurrentLevel() {
    this.startLevel(this.levelManager.currentLevelIndex);
  }

  triggerShake(intensity = 8, duration = 0.28) {
    if (!this.screenShakeEnabled) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  showToast(text, duration = 2.2) {
    this.toastText = text;
    this.toastTimer = duration;
  }

  _failLevel(reason) {
    if (this.state !== GAME_STATES.PLAYING) return;
    this.player.alive = false;
    this.failureCount += 1;
    this.score = Math.max(0, this.score - 150);
    this.audio.playCollision();
    this.triggerShake(12, 0.38);
    this.particles.emitBurst(this.player.x, this.player.y, '#ff5252', 28, 50, 190, 0.85, 4);
    this.particles.emitBurst(this.player.x, this.player.y, '#f5d787', 16, 30, 130, 0.65, 3);
    if (this.particles.emitRing) {
      this.particles.emitRing(this.player.x, this.player.y, '#ff5252', 68, 0.45, 3);
    }

    this.setState(GAME_STATES.GAME_OVER, {
      reason,
      time: this.elapsedTime,
      score: this.score,
    });
  }

  _completeLevel() {
    if (this.state !== GAME_STATES.PLAYING) return;
    if (!this.levelManager.sextant.allAligned() || !this.levelManager.checkGoalReached(this.player)) {
      return;
    }

    const idx = this.levelManager.currentLevelIndex;
    const isLast = idx >= this.levelManager.levelCount - 1;
    const lvl = this.levelManager.level;
    if (isLast && this.audio.playVictoryFanfare) {
      this.audio.playVictoryFanfare();
    } else {
      this.audio.playLevelComplete();
    }
    this.particles.emitBurst(this.player.x, this.player.y, '#58e69a', 36, 60, 220, 1.0, 4);
    this.particles.emitBurst(lvl.goal.x, lvl.goal.y, '#f5d787', 28, 40, 180, 0.9, 3.5);
    if (this.particles.emitRing) {
      this.particles.emitRing(lvl.goal.x, lvl.goal.y, '#58e69a', 96, 0.65, 3.2);
    }

    const timeBonus = Math.max(0, Math.round((lvl.parTime - this.elapsedTime) * 18));
    const escapes = this.levelManager.tiles.escapesAvoided;
    const escapeBonus = escapes * 100;
    const totalAttempts = Math.max(
      this.levelManager.sextant.arms.length,
      this.levelManager.sextant.totalAttempts
    );
    const failedAttempts = this.levelManager.sextant.failedAttempts;
    const accuracy = Math.max(
      35,
      Math.min(100, ((totalAttempts - failedAttempts) / totalAttempts) * 100)
    );

    const finalScore = Math.round(this.score + timeBonus + escapeBonus + accuracy * 3);
    this.progression.recordLevelCompletion(idx, this.elapsedTime, finalScore);

    this.setState(isLast ? GAME_STATES.VICTORY : GAME_STATES.LEVEL_COMPLETE, {
      levelName: lvl.name,
      nextLevelCode: !isLast ? `CHART ${['I', 'II', 'III', 'IV', 'V'][idx + 1]}` : null,
      time: this.elapsedTime,
      accuracy,
      escapes,
      score: finalScore,
    });
  }

  update(dt) {
    this.timeSec += dt;
    this.particles.update(dt);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeIntensity = 0;
    }

    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
    }

    // Global shortcut handling during active/paused states
    if (this.state === GAME_STATES.PLAYING) {
      if (this.input.consumeJustPressed('Escape')) {
        this.setState(GAME_STATES.PAUSED);
        this.input.endFrame();
        return;
      }
      if (this.input.consumeJustPressed('KeyR')) {
        this.restartCurrentLevel();
        this.input.endFrame();
        return;
      }
    } else if (this.state === GAME_STATES.PAUSED) {
      if (this.input.consumeJustPressed('Escape')) {
        this.setState(GAME_STATES.PLAYING);
        this.input.endFrame();
        return;
      }
      if (this.input.consumeJustPressed('KeyR')) {
        this.restartCurrentLevel();
        this.input.endFrame();
        return;
      }
    } else if (this.state === GAME_STATES.GAME_OVER) {
      if (this.input.consumeJustPressed('KeyR')) {
        this.restartCurrentLevel();
        this.input.endFrame();
        return;
      }
    }

    if (this.state !== GAME_STATES.PLAYING) {
      this.input.endFrame();
      return;
    }

    // Unlock audio on first gameplay interaction
    if (this.input.mouseJustPressed || this.input.keysJustPressed.size > 0) {
      this.audio.unlock();
    }

    // Check HUD button clicks before world interactions
    if (this.input.mouseJustPressed) {
      const clickedHud = this.hud.handleClick(
        this.input.pressX ?? this.input.mouseX,
        this.input.pressY ?? this.input.mouseY,
        {
        onPause: () => this.setState(GAME_STATES.PAUSED),
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.ui.syncAudioUI(muted);
        },
      });
      if (clickedHud) {
        this.input.endFrame();
        return;
      }
    }

    this.elapsedTime += dt;
    // Gentle time pressure score drain after par starts
    this.score = Math.max(0, this.score - dt * 2.5);

    const sextant = this.levelManager.sextant;

    // Space toggles Calibration Lock OR confirms aligned arm
    if (this.input.consumeJustPressed('Space')) {
      const selected = sextant.getSelectedArm();
      if (selected && !selected.locked && sextant.isArmAligned(selected)) {
        sextant.confirmSelected();
        this.calibrationLocked = false;
      } else {
        this.calibrationLocked = !this.calibrationLocked;
        if (this.audio.playCalibrationToggle) {
          this.audio.playCalibrationToggle(this.calibrationLocked);
        } else {
          this.audio.playSelectArm();
        }
        if (this.calibrationLocked) {
          this.showToast('CALIBRATION LOCK: A/D or Arrows rotate arm · Space to exit', 1.8);
        }
      }
    }

    // Pressing W or S cleanly releases Calibration Lock back into vessel steering
    if (
      this.calibrationLocked &&
      (this.input.isDown('KeyW') ||
        this.input.isDown('KeyS') ||
        this.input.isDown('ArrowUp') ||
        this.input.isDown('ArrowDown'))
    ) {
      this.calibrationLocked = false;
    }

    sextant.update(dt, this.input, this.calibrationLocked, {
      audio: this.audio,
      particles: this.particles,
      onArmLocked: (arm) => {
        this.calibrationLocked = false;
        this.score += 250;
        if (arm.laneId && this.levelManager.activateLane(arm.laneId)) {
          this.audio.playLaneActivated();
          this.showToast(`${arm.name.toUpperCase()} ALIGNED — SAFE SEA LANE CHARTED! +250`, 2.5);
        } else {
          this.showToast(`${arm.name.toUpperCase()} LOCKED! +250`, 2.0);
        }
      },
      onMisalignedConfirm: (arm) => {
        this.score = Math.max(0, this.score - 25);
        this.showToast(`${arm.name.toUpperCase()} MISALIGNED — Match ${Math.round(arm.targetAngle)}°`, 1.5);
      },
    });

    this.player.update(
      dt,
      this.input,
      this.calibrationLocked,
      {
        getSolidBlockers: () => this.levelManager.getActiveBlockers(),
        isPositionNavigable: (x, y) => this.levelManager.isPositionNavigable(x, y),
      },
      this.particles
    );

    this.levelManager.shoals.update(dt);
    this.levelManager.planetaryArms.update(dt, this.audio);

    this.levelManager.tiles.update(
      dt,
      this.player,
      (x, y) => this.levelManager.hasSolidDeckOrLane(x, y),
      {
        audio: this.audio,
        particles: this.particles,
        onTileCollapsed: () => this.triggerShake(5, 0.16),
        onTileEscaped: () => {
          this.score += 150;
          this.showToast('COLLAPSE AVOIDED! +150', 1.6);
        },
        onPlayerFell: () => {
          this._failLevel('Fell through a collapsed 2-second unstable floor tile.');
        },
      }
    );

    if (this.state !== GAME_STATES.PLAYING) {
      this.input.endFrame();
      return;
    }

    // Moving shoals collision
    const hitShoal = this.levelManager.shoals.checkPlayerCollision(this.player);
    if (hitShoal) {
      this._failLevel('Struck a patrolling mechanical reef shoal.');
      this.input.endFrame();
      return;
    }

    // Retrograde planetary arms collision (Level 2)
    const hitArm = this.levelManager.planetaryArms.checkPlayerCollision(this.player);
    if (hitArm) {
      this._failLevel('Collided with a sweeping retrograde planetary arm.');
      this.input.endFrame();
      return;
    }

    // Destination Gate victory check (requires all sextant arms aligned)
    if (this.levelManager.sextant.allAligned() && this.levelManager.checkGoalReached(this.player)) {
      this._completeLevel();
      this.input.endFrame();
      return;
    }

    this.input.endFrame();
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    // Screen shake offset
    if (this.shakeTimer > 0 && this.shakeIntensity > 0) {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.35);
      const sx = (Math.random() - 0.5) * mag * 2;
      const sy = (Math.random() - 0.5) * mag * 2;
      ctx.translate(sx, sy);
    }

    this._renderBackdrop(ctx);
    this.particles.renderStars(ctx);

    if (
      this.state === GAME_STATES.PLAYING ||
      this.state === GAME_STATES.PAUSED ||
      this.state === GAME_STATES.LEVEL_COMPLETE ||
      this.state === GAME_STATES.GAME_OVER ||
      this.state === GAME_STATES.VICTORY
    ) {
      this.levelManager.renderEnvironment(ctx, this.timeSec);
      this.levelManager.tiles.render(ctx);
      this.levelManager.shoals.render(ctx, this.timeSec);
      this.levelManager.planetaryArms.render(ctx, this.timeSec);
      this.levelManager.sextant.render(ctx, this.timeSec);
      this.particles.renderParticles(ctx);
      if (this.player.alive) {
        this.player.render(ctx, this.calibrationLocked);
      }

      this.hud.render(ctx, {
        level: this.levelManager.level,
        sextant: this.levelManager.sextant,
        tiles: this.levelManager.tiles,
        player: this.player,
        progress: this.levelManager.getProgressRatio(this.player),
        elapsedTime: this.elapsedTime,
        score: this.score,
        calibrationLocked: this.calibrationLocked,
        muted: this.audio.muted,
        toastText: this.toastText,
        toastTimer: this.toastTimer,
        mouseX: this.input.mouseX,
        mouseY: this.input.mouseY,
      });
    } else {
      // Animated ambient orrery backdrop for Menu / Level Select / Manual / Settings
      this._renderMenuOrrery(ctx);
      this.particles.renderParticles(ctx);
    }

    ctx.restore();
  }

  _buildBackdropCache() {
    if (typeof document === 'undefined') return null;
    const offscreen = document.createElement('canvas');
    offscreen.width = LOGICAL_WIDTH;
    offscreen.height = LOGICAL_HEIGHT;
    const octx = offscreen.getContext('2d');
    if (!octx) return null;
    this._drawBackdropTo(octx);
    return offscreen;
  }

  _drawBackdropTo(ctx) {
    const bg = ctx.createRadialGradient(640, 360, 40, 640, 360, 780);
    bg.addColorStop(0, '#0f2040');
    bg.addColorStop(0.6, '#081226');
    bg.addColorStop(1, '#040812');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle brass celestial coordinate grid & astrolabe rings
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.08)';
    ctx.lineWidth = 1;

    for (let x = 80; x < LOGICAL_WIDTH; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
      ctx.stroke();
    }
    for (let y = 80; y < LOGICAL_HEIGHT; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
      ctx.stroke();
    }

    // Concentric celestial rings
    const cx = LOGICAL_WIDTH * 0.5;
    const cy = LOGICAL_HEIGHT * 0.52;
    [180, 290, 420, 560].forEach((r, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(200, 155, 60, 0.12)' : 'rgba(110, 231, 224, 0.07)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  _renderBackdrop(ctx) {
    if (this._backdropCanvas) {
      ctx.drawImage(this._backdropCanvas, 0, 0);
    } else {
      this._drawBackdropTo(ctx);
    }
  }

  _renderMenuOrrery(ctx) {
    const cx = LOGICAL_WIDTH * 0.5;
    const cy = LOGICAL_HEIGHT * 0.5;

    ctx.save();
    ctx.translate(cx, cy);

    // Rotating outer brass rings
    [290, 215, 140].forEach((radius, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      ctx.save();
      ctx.rotate(this.timeSec * 0.14 * dir * (idx + 1) * 0.5);
      ctx.strokeStyle =
        idx === 1 ? 'rgba(110, 231, 224, 0.24)' : 'rgba(200, 155, 60, 0.32)';
      ctx.lineWidth = idx === 0 ? 3 : 2;
      ctx.setLineDash(idx === 1 ? [10, 8] : [22, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Degree tick marks on outermost ring
      if (idx === 0) {
        ctx.strokeStyle = 'rgba(245, 215, 135, 0.22)';
        ctx.lineWidth = 1.2;
        for (let d = 0; d < 24; d++) {
          const a = (d * Math.PI) / 12;
          const rIn = d % 2 === 0 ? radius - 10 : radius - 6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
          ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
          ctx.stroke();
        }
      }

      // Orbiting brass planetoid
      const px = radius;
      const py = 0;
      ctx.fillStyle = idx === 1 ? '#6ee7e0' : '#f5d787';
      ctx.beginPath();
      ctx.arc(px, py, 6 + (2 - idx) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Subtle rotating constellation spokes
    ctx.save();
    ctx.rotate(-this.timeSec * 0.05);
    ctx.strokeStyle = 'rgba(110, 231, 224, 0.08)';
    ctx.lineWidth = 1;
    for (let s = 0; s < 6; s++) {
      const a = (s * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 140, Math.sin(a) * 140);
      ctx.lineTo(Math.cos(a + 0.52) * 290, Math.sin(a + 0.52) * 290);
      ctx.stroke();
    }
    ctx.restore();

    // Sweeping sextant epicycle silhouette
    const a1 = this.timeSec * 0.35;
    const p1x = Math.cos(a1) * 140;
    const p1y = Math.sin(a1) * 140;
    const a2 = -this.timeSec * 0.72;
    const p2x = p1x + Math.cos(a2) * 85;
    const p2y = p1y + Math.sin(a2) * 85;

    ctx.strokeStyle = 'rgba(245, 215, 135, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.stroke();

    ctx.fillStyle = '#c89b3c';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.arc(p1x, p1y, 8, 0, Math.PI * 2);
    ctx.arc(p2x, p2y, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
