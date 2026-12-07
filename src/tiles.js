import { pointInRect } from './collision.js';
import { UNSTABLE_TILE_DURATION } from './constants.js';

/**
 * Unstable Floor Tiles:
 * Stepping onto an intact tile initiates a strict 2.000-second countdown.
 * At 0.000s, the tile collapses permanently (until level reset).
 * If the player remains on the collapsed tile without solid support, they fall.
 */
export class UnstableTileManager {
  constructor(tileConfigs = []) {
    this.tiles = tileConfigs.map((cfg, idx) => ({
      id: cfg.id || `tile-${idx}`,
      x: cfg.x,
      y: cfg.y,
      w: cfg.w ?? 64,
      h: cfg.h ?? 64,
      state: 'intact', // 'intact' | 'warning' | 'collapsed'
      remaining: UNSTABLE_TILE_DURATION,
      duration: UNSTABLE_TILE_DURATION,
      nextBeepAt: 1.6,
      collapseAnim: 0,
      escaped: false,
    }));

    this.escapesAvoided = 0;
  }

  getActiveWarningTile() {
    let mostUrgent = null;
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      if (t.state === 'warning') {
        if (!mostUrgent || t.remaining < mostUrgent.remaining) {
          mostUrgent = t;
        }
      }
    }
    return mostUrgent;
  }

  isPositionOnIntactTile(px, py) {
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      if (t.state !== 'collapsed' && pointInRect(px, py, t)) {
        return true;
      }
    }
    return false;
  }

  update(dt, player, hasOtherSolidSupport, callbacks) {
    const { audio, particles, onTileCollapsed, onTileEscaped, onPlayerFell } = callbacks;

    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      const playerOnThisTile = pointInRect(player.x, player.y, t);

      if (t.state === 'intact' && playerOnThisTile) {
        t.state = 'warning';
        t.remaining = t.duration;
        t.nextBeepAt = 1.6;
        audio.playTileWarning(0.2);
      } else if (t.state === 'warning') {
        // Exact delta-time countdown (no frame-count dependency)
        t.remaining -= dt;

        if (t.remaining > 0 && t.remaining <= t.nextBeepAt) {
          const urgency = 1 - t.remaining / t.duration;
          audio.playTileWarning(urgency);
          t.nextBeepAt -= t.remaining < 0.7 ? 0.25 : 0.4;
        }

        if (t.remaining <= 1e-6) {
          t.remaining = 0;
          t.state = 'collapsed';
          t.collapseAnim = 1.0;

          const cx = t.x + t.w * 0.5;
          const cy = t.y + t.h * 0.5;
          audio.playTileCollapse();
          particles.emitBurst(cx, cy, '#d99a4e', 20, 40, 140, 0.7, 3.8);
          particles.emitBurst(cx, cy, '#ff5252', 10, 30, 100, 0.5, 2.8);

          if (onTileCollapsed) onTileCollapsed(t);

          // Check whether player fell through the collapsed tile
          const supportedElsewhere = hasOtherSolidSupport(player.x, player.y);
          if (playerOnThisTile && !supportedElsewhere) {
            if (onPlayerFell) onPlayerFell(t);
            return;
          } else if (!t.escaped) {
            t.escaped = true;
            this.escapesAvoided += 1;
            if (onTileEscaped) onTileEscaped(t);
          }
        }
      } else if (t.state === 'collapsed') {
        if (t.collapseAnim > 0) {
          t.collapseAnim = Math.max(0, t.collapseAnim - dt * 2.5);
        }
        // If player somehow enters a collapsed tile without other solid support
        if (playerOnThisTile && !hasOtherSolidSupport(player.x, player.y)) {
          if (onPlayerFell) onPlayerFell(t);
          return;
        }
      }
    }
  }

  render(ctx) {
    ctx.save();
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      const cx = t.x + t.w * 0.5;
      const cy = t.y + t.h * 0.5;

      if (t.state === 'collapsed') {
        // Abyssal void opening with fractured brass frame
        ctx.fillStyle = '#03060d';
        ctx.fillRect(t.x + 2, t.y + 2, t.w - 4, t.h - 4);
        ctx.strokeStyle = 'rgba(184, 104, 60, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(t.x + 3, t.y + 3, t.w - 6, t.h - 6);
        ctx.setLineDash([]);

        // Crossed void lines
        ctx.strokeStyle = 'rgba(255, 82, 82, 0.25)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(t.x + 8, t.y + 8);
        ctx.lineTo(t.x + t.w - 8, t.y + t.h - 8);
        ctx.moveTo(t.x + t.w - 8, t.y + 8);
        ctx.lineTo(t.x + 8, t.y + t.h - 8);
        ctx.stroke();

        // Falling brass plate shards fading into abyss right after collapse
        if (t.collapseAnim > 0) {
          const drop = (1 - t.collapseAnim) * 14;
          const scale = 0.35 + 0.55 * t.collapseAnim;
          ctx.save();
          ctx.globalAlpha = t.collapseAnim * 0.85;
          ctx.translate(cx, cy + drop);
          ctx.scale(scale, scale);
          ctx.fillStyle = '#4a2b1c';
          ctx.strokeStyle = '#ff6b66';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-t.w * 0.32, -t.h * 0.32, t.w * 0.28, t.h * 0.28);
          ctx.strokeRect(-t.w * 0.32, -t.h * 0.32, t.w * 0.28, t.h * 0.28);
          ctx.fillRect(t.w * 0.04, t.h * 0.04, t.w * 0.28, t.h * 0.28);
          ctx.strokeRect(t.w * 0.04, t.h * 0.04, t.w * 0.28, t.h * 0.28);
          ctx.restore();
        }
        continue;
      }

      const ratio = t.remaining / t.duration;
      const shakeX = t.state === 'warning' ? (Math.random() - 0.5) * 4 * (1 - ratio + 0.25) : 0;
      const shakeY = t.state === 'warning' ? (Math.random() - 0.5) * 4 * (1 - ratio + 0.25) : 0;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // Tile base plate
      ctx.fillStyle =
        t.state === 'warning'
          ? ratio > 0.4
            ? '#3b2b18'
            : '#4a1b1e'
          : '#1c2f4f';
      ctx.strokeStyle =
        t.state === 'warning'
          ? ratio > 0.4
            ? '#ffb347'
            : '#ff5252'
          : '#c89b3c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(t.x + 2, t.y + 2, t.w - 4, t.h - 4, 5);
      ctx.fill();
      ctx.stroke();

      // Etched fracture pattern (subtle on intact, bright glowing on warning)
      ctx.strokeStyle =
        t.state === 'warning'
          ? `rgba(255, ${Math.floor(180 * ratio)}, 60, 0.92)`
          : 'rgba(245, 215, 135, 0.26)';
      ctx.lineWidth = t.state === 'warning' ? 2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(t.x + 10, t.y + 10);
      ctx.lineTo(cx - 4, cy);
      ctx.lineTo(t.x + t.w - 12, t.y + t.h - 10);
      ctx.moveTo(t.x + t.w - 10, t.y + 12);
      ctx.lineTo(cx + 3, cy - 2);
      ctx.lineTo(t.x + 14, t.y + t.h - 12);
      ctx.stroke();

      if (t.state === 'warning') {
        // Urgent crimson danger pulse in final 0.65s
        if (t.remaining <= 0.65) {
          const flash = 0.18 + 0.18 * Math.sin(t.remaining * 32);
          ctx.fillStyle = `rgba(255, 82, 82, ${flash})`;
          ctx.fillRect(t.x + 4, t.y + 4, t.w - 8, t.h - 8);
        }

        // Shrinking square border indicator
        const innerW = (t.w - 14) * ratio;
        const innerH = (t.h - 14) * ratio;
        ctx.strokeStyle = ratio > 0.4 ? '#ffd27a' : '#ff6b6b';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(cx - innerW * 0.5, cy - innerH * 0.5, innerW, innerH);

        // Shrinking radial arc + exact seconds left
        const rad = Math.min(t.w, t.h) * 0.29;
        ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = ratio > 0.4 ? '#ffb347' : '#ff5252';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();

        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fff5e0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.remaining.toFixed(1), cx, cy);
      } else {
        // Corner brass rivets + 2.0s etched badge
        ctx.fillStyle = 'rgba(245, 215, 135, 0.55)';
        [
          [t.x + 8, t.y + 8],
          [t.x + t.w - 8, t.y + 8],
          [t.x + 8, t.y + t.h - 8],
          [t.x + t.w - 8, t.y + t.h - 8],
        ].forEach(([rx, ry]) => {
          ctx.beginPath();
          ctx.arc(rx, ry, 2, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(245, 215, 135, 0.48)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('2.0s', cx, cy);
      }

      ctx.restore();
    }
    ctx.restore();
  }
}
