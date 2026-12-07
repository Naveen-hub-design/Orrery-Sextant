import { circleIntersectsCircle, isPointInAnyRect, pointInRect } from './collision.js';
import { SextantNetwork } from './sextant.js';
import { ShoalManager } from './shoals.js';
import { UnstableTileManager } from './tiles.js';
import { PlanetaryArmManager } from './planetaryArms.js';
import { createLevel1 } from './levels/level1.js';
import { createLevel2 } from './levels/level2.js';
import { createLevel3 } from './levels/level3.js';
import { createLevel4 } from './levels/level4.js';
import { createLevel5 } from './levels/level5.js';

const LEVEL_FACTORIES = [
  createLevel1,
  createLevel2,
  createLevel3,
  createLevel4,
  createLevel5,
];

/**
 * Loads, resets, queries, and renders level geometry, safe sea lanes,
 * barriers, destination gate, and mechanical subsystems.
 */
export class LevelManager {
  constructor() {
    this.currentLevelIndex = 0;
    this.level = null;
    this.sextant = null;
    this.shoals = null;
    this.tiles = null;
    this.planetaryArms = null;
    this.lanesActivatedCount = 0;
  }

  get levelCount() {
    return LEVEL_FACTORIES.length;
  }

  loadLevel(index, player) {
    const safeIndex = Math.max(0, Math.min(LEVEL_FACTORIES.length - 1, index));
    this.currentLevelIndex = safeIndex;
    this.level = LEVEL_FACTORIES[safeIndex]();

    this.sextant = new SextantNetwork(this.level.sextantArms);
    this.shoals = new ShoalManager(this.level.shoals);
    this.tiles = new UnstableTileManager(this.level.unstableTiles);
    this.planetaryArms = new PlanetaryArmManager(this.level.planetaryArms);
    this.lanesActivatedCount = 0;

    player.reset(this.level.playerStart.x, this.level.playerStart.y);
    return this.level;
  }

  activateLane(laneId) {
    if (!this.level) return false;
    const lane = this.level.seaLanes.find((l) => l.id === laneId);
    if (lane && !lane.active) {
      lane.active = true;
      this.lanesActivatedCount += 1;
      return true;
    }
    return false;
  }

  getActiveBlockers() {
    if (!this.level) return [];
    const activeLanes = new Set(
      this.level.seaLanes.filter((l) => l.active).map((l) => l.id)
    );
    return this.level.barriers.filter((b) => !activeLanes.has(b.laneId));
  }

  hasSolidDeckOrLane(px, py) {
    if (!this.level) return false;
    if (isPointInAnyRect(px, py, this.level.solidDecks)) return true;
    for (let i = 0; i < this.level.seaLanes.length; i++) {
      const lane = this.level.seaLanes[i];
      if (lane.active && pointInRect(px, py, lane)) return true;
    }
    return false;
  }

  isPositionNavigable(px, py) {
    if (this.hasSolidDeckOrLane(px, py)) return true;
    if (this.tiles && this.tiles.isPositionOnIntactTile(px, py)) return true;
    return false;
  }

  checkGoalReached(player) {
    if (!this.level) return false;
    const g = this.level.goal;
    return circleIntersectsCircle(player.x, player.y, player.radius, g.x, g.y, g.radius - 4);
  }

  getProgressRatio(player) {
    if (!this.level) return 0;
    const startX = this.level.playerStart.x;
    const goalX = this.level.goal.x;
    const span = Math.max(1, goalX - startX);
    const posRatio = Math.max(0, Math.min(1, (player.x - startX) / span));
    const alignRatio =
      this.sextant.arms.filter((a) => a.locked).length /
      Math.max(1, this.sextant.arms.length);
    return Math.min(1, posRatio * 0.65 + alignRatio * 0.35);
  }

  renderEnvironment(ctx, timeSec) {
    if (!this.level) return;

    ctx.save();

    // Inactive Sea Lane ghost footprints (showing uncharted astral path)
    for (let i = 0; i < this.level.seaLanes.length; i++) {
      const lane = this.level.seaLanes[i];
      if (lane.active) {
        // Radiant golden charted safe sea lane
        const grad = ctx.createLinearGradient(lane.x, lane.y, lane.x + lane.w, lane.y + lane.h);
        grad.addColorStop(0, 'rgba(62, 134, 128, 0.72)');
        grad.addColorStop(0.5, 'rgba(92, 185, 165, 0.78)');
        grad.addColorStop(1, 'rgba(62, 134, 128, 0.72)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(lane.x, lane.y, lane.w, lane.h, 6);
        ctx.fill();

        ctx.strokeStyle = '#58e69a';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Flowing celestial guide chevrons along active lane
        const horizontal = lane.w >= lane.h;
        ctx.strokeStyle = 'rgba(245, 215, 135, 0.6)';
        ctx.lineWidth = 2;
        const count = 3;
        for (let c = 0; c < count; c++) {
          const phase = ((timeSec * 0.9 + c / count) % 1);
          if (horizontal) {
            const cx = lane.x + 18 + phase * (lane.w - 36);
            const cy = lane.y + lane.h * 0.5;
            ctx.beginPath();
            ctx.moveTo(cx - 6, cy - 8);
            ctx.lineTo(cx + 4, cy);
            ctx.lineTo(cx - 6, cy + 8);
            ctx.stroke();
          } else {
            const cx = lane.x + lane.w * 0.5;
            const cy = lane.y + 18 + phase * (lane.h - 36);
            ctx.beginPath();
            ctx.moveTo(cx - 8, cy - 6);
            ctx.lineTo(cx, cy + 4);
            ctx.lineTo(cx + 8, cy - 6);
            ctx.stroke();
          }
        }
      } else {
        // Uncharted void corridor outline
        ctx.fillStyle = 'rgba(110, 231, 224, 0.05)';
        ctx.strokeStyle = 'rgba(110, 231, 224, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.strokeRect(lane.x + 2, lane.y + 2, lane.w - 4, lane.h - 4);
        ctx.setLineDash([]);

        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(158, 176, 201, 0.55)';
        ctx.textAlign = 'center';
        ctx.fillText('UNCHARTED', lane.x + lane.w * 0.5, lane.y + lane.h * 0.5 + 3);
      }
    }

    // Solid brass celestial decks
    for (let i = 0; i < this.level.solidDecks.length; i++) {
      const d = this.level.solidDecks[i];

      const deckGrad = ctx.createLinearGradient(d.x, d.y, d.x, d.y + d.h);
      deckGrad.addColorStop(0, '#162744');
      deckGrad.addColorStop(1, '#0d192f');
      ctx.fillStyle = deckGrad;
      ctx.beginPath();
      ctx.roundRect(d.x, d.y, d.w, d.h, 8);
      ctx.fill();

      // Engraved inner trim
      ctx.strokeStyle = '#c89b3c';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(245, 215, 135, 0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(d.x + 7, d.y + 7, d.w - 14, d.h - 14);

      // Subtle deck label
      if (d.label) {
        ctx.font = '600 10px "Cinzel", serif';
        ctx.fillStyle = 'rgba(245, 215, 135, 0.42)';
        ctx.textAlign = 'left';
        ctx.fillText(d.label, d.x + 12, d.y + 20);
      }
    }

    // Optional engraved floor tutorial/navigation annotations
    if (Array.isArray(this.level.annotations)) {
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < this.level.annotations.length; i++) {
        const ann = this.level.annotations[i];
        ctx.fillStyle = ann.color || 'rgba(110, 231, 224, 0.65)';
        ctx.fillText(ann.text, ann.x, ann.y);
      }
      ctx.textAlign = 'left';
    }

    // Active Astral Reef Barriers (blocking progression until sextant aligned)
    const blockers = this.getActiveBlockers();
    for (let i = 0; i < blockers.length; i++) {
      const b = blockers[i];
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 5 + i);

      ctx.fillStyle = `rgba(190, 48, 56, ${0.45 * pulse})`;
      ctx.strokeStyle = '#ff6b66';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 4);
      ctx.fill();
      ctx.stroke();

      // Lock bars
      ctx.strokeStyle = 'rgba(255, 190, 180, 0.7)';
      ctx.lineWidth = 1.6;
      for (let yy = b.y + 12; yy < b.y + b.h - 8; yy += 16) {
        ctx.beginPath();
        ctx.moveTo(b.x + 4, yy);
        ctx.lineTo(b.x + b.w - 4, yy + 6);
        ctx.stroke();
      }
    }

    // Destination Gate Portal
    const g = this.level.goal;
    const gateReady = this.sextant.allAligned();
    const rot = timeSec * (gateReady ? 1.4 : 0.45);

    ctx.save();
    ctx.translate(g.x, g.y);

    const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, g.radius + 22);
    aura.addColorStop(0, gateReady ? 'rgba(88, 230, 154, 0.5)' : 'rgba(245, 215, 135, 0.28)');
    aura.addColorStop(1, 'rgba(88, 230, 154, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, g.radius + 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(rot);
    ctx.strokeStyle = gateReady ? '#58e69a' : '#c89b3c';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, g.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(-rot * 2);
    ctx.strokeStyle = gateReady ? '#b8ffd9' : '#f5d787';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, g.radius * 0.64, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = gateReady ? '#58e69a' : '#f5d787';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.font = '700 10px "Cinzel", serif';
    ctx.fillStyle = gateReady ? '#9effc9' : '#f5d787';
    ctx.textAlign = 'center';
    ctx.fillText(g.label || 'GATE', g.x, g.y + g.radius + 16);

    ctx.restore();
  }
}
