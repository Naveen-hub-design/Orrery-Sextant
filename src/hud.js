import { pointInRect, shortestAngleDiffDeg } from './collision.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from './constants.js';

/**
 * Steampunk brass HUD rendered directly on the Canvas during PLAYING state.
 * Includes interactive Pause & Mute pill buttons and live unstable tile warning.
 */
export class HudRenderer {
  constructor() {
    this.pauseBtnRect = { x: 1188, y: 12, w: 76, h: 32 };
    this.muteBtnRect = { x: 1134, y: 12, w: 46, h: 32 };
  }

  handleClick(mx, my, callbacks) {
    if (pointInRect(mx, my, this.pauseBtnRect)) {
      callbacks.onPause();
      return true;
    }
    if (pointInRect(mx, my, this.muteBtnRect)) {
      callbacks.onToggleMute();
      return true;
    }
    return false;
  }

  render(ctx, state) {
    const {
      level,
      sextant,
      tiles,
      player,
      progress,
      elapsedTime,
      score,
      calibrationLocked,
      muted,
      toastText,
      toastTimer,
      mouseX = -1,
      mouseY = -1,
    } = state;

    ctx.save();

    // Top HUD brass console bar
    const topGrad = ctx.createLinearGradient(0, 0, 0, 58);
    topGrad.addColorStop(0, 'rgba(9, 17, 34, 0.96)');
    topGrad.addColorStop(1, 'rgba(13, 24, 46, 0.88)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, 56);

    ctx.strokeStyle = '#c89b3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(LOGICAL_WIDTH, 56);
    ctx.stroke();

    // 1. Level name & Progress Bar
    ctx.font = '700 13px "Cinzel", serif';
    ctx.fillStyle = '#f5d787';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`${level.code}: ${level.name}`, 18, 22);

    // Progress track
    const progX = 18;
    const progY = 32;
    const progW = 215;
    const progH = 11;
    ctx.fillStyle = '#050b16';
    ctx.strokeStyle = 'rgba(200, 155, 60, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(progX, progY, progW, progH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#58e69a';
    ctx.beginPath();
    ctx.roundRect(progX + 1.5, progY + 1.5, Math.max(4, (progW - 3) * progress), progH - 3, 3);
    ctx.fill();

    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#d6e4f7';
    ctx.fillText(`NAV ${Math.round(progress * 100)}%`, progX + progW + 8, 41);

    // 2. Sextant Alignment Status & Selected Arm
    const lockedCount = sextant.arms.filter((a) => a.locked).length;
    const totalArms = sextant.arms.length;
    const selected = sextant.getSelectedArm();
    const allDone = sextant.allAligned();

    this._drawPanelBox(ctx, 305, 8, 340, 40);
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = allDone ? '#58e69a' : '#f5d787';
    ctx.fillText(
      `SEXTANT: ${lockedCount}/${totalArms} LOCKED  |  ROUTE: ${allDone ? 'OPEN' : 'CHARTING'}`,
      318,
      24
    );

    if (selected) {
      const diff = Math.abs(shortestAngleDiffDeg(selected.angle, selected.targetAngle));
      const inZone = selected.locked || diff <= selected.tolerance;
      ctx.fillStyle = selected.locked ? '#58e69a' : inZone ? '#f5d787' : '#6ee7e0';
      const lockBadge = calibrationLocked ? ' [LOCK]' : '';
      ctx.fillText(
        `ARM: ${selected.name.toUpperCase()} ${Math.round(selected.angle)}°/${Math.round(
          selected.targetAngle
        )}°${lockBadge}`,
        318,
        38
      );

      // Compact live alignment precision meter on right side of Sextant box
      const meterX = 562;
      const meterY = 30;
      const meterW = 70;
      const meterH = 8;
      const accuracyRatio = selected.locked ? 1 : Math.max(0, 1 - diff / 90);
      ctx.fillStyle = '#050b16';
      ctx.fillRect(meterX, meterY, meterW, meterH);
      ctx.fillStyle = selected.locked ? '#58e69a' : inZone ? '#f5d787' : '#6ee7e0';
      ctx.fillRect(meterX, meterY, meterW * accuracyRatio, meterH);
      ctx.strokeStyle = 'rgba(200, 155, 60, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(meterX, meterY, meterW, meterH);
    }

    // 3. Unstable Tile Countdown OR Position readout
    const warnTile = tiles.getActiveWarningTile();
    this._drawPanelBox(ctx, 660, 8, 232, 40, warnTile ? '#ff5252' : null);
    if (warnTile) {
      const ratio = Math.max(0, warnTile.remaining / warnTile.duration);
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = ratio > 0.4 ? '#ffb347' : '#ff6b6b';
      ctx.fillText(`TILE COLLAPSE: ${warnTile.remaining.toFixed(2)}s`, 672, 24);

      ctx.fillStyle = '#1b0c10';
      ctx.fillRect(672, 31, 206, 9);
      ctx.fillStyle = ratio > 0.4 ? '#ffb347' : '#ff5252';
      ctx.fillRect(672, 31, 206 * ratio, 9);
    } else {
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#9eb0c9';
      ctx.fillText(
        `POS: (${Math.round(player.x)}, ${Math.round(player.y)})`,
        672,
        24
      );
      ctx.fillStyle = '#f5d787';
      ctx.fillText(`ESCAPES: ${tiles.escapesAvoided}`, 672, 41);
    }

    // 4. Time & Score
    this._drawPanelBox(ctx, 906, 8, 214, 40);
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f4ebd9';
    ctx.fillText(`TIME ${elapsedTime.toFixed(1)}s`, 918, 25);
    ctx.fillStyle = '#f5d787';
    ctx.fillText(`SCORE ${Math.max(0, Math.round(score))}`, 918, 41);

    // 5. Mute & Pause Buttons with hover feedback
    const muteHovered = pointInRect(mouseX, mouseY, this.muteBtnRect);
    const pauseHovered = pointInRect(mouseX, mouseY, this.pauseBtnRect);
    this._drawHudButton(ctx, this.muteBtnRect, muted ? 'MUTE' : 'SFX', muteHovered);
    this._drawHudButton(ctx, this.pauseBtnRect, 'PAUSE', pauseHovered);

    // Bottom hint / feedback banner
    const botGrad = ctx.createLinearGradient(0, LOGICAL_HEIGHT - 44, 0, LOGICAL_HEIGHT);
    botGrad.addColorStop(0, 'rgba(13, 24, 46, 0.88)');
    botGrad.addColorStop(1, 'rgba(6, 11, 22, 0.96)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, LOGICAL_HEIGHT - 44, LOGICAL_WIDTH, 44);

    ctx.strokeStyle = 'rgba(200, 155, 60, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, LOGICAL_HEIGHT - 44);
    ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT - 44);
    ctx.stroke();

    const hintMsg =
      toastTimer > 0 && toastText
        ? toastText
        : level.getTutorialHint
        ? level.getTutorialHint({ sextant, player })
        : '';

    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = toastTimer > 0 ? '#58e69a' : '#f5d787';
    ctx.fillText(hintMsg, 18, LOGICAL_HEIGHT - 18);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#9eb0c9';
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillText(
      'Shift: Slow | Drag or Q/E: Arm | 1-4: Select | Space: Confirm | R: Restart | Esc: Pause',
      LOGICAL_WIDTH - 16,
      LOGICAL_HEIGHT - 18
    );

    ctx.restore();
  }

  _drawPanelBox(ctx, x, y, w, h, borderColor = null) {
    ctx.fillStyle = 'rgba(6, 12, 24, 0.82)';
    ctx.strokeStyle = borderColor || 'rgba(200, 155, 60, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();
    ctx.stroke();
  }

  _drawHudButton(ctx, rect, label, hovered = false) {
    ctx.fillStyle = hovered ? '#243e6c' : '#182b4d';
    ctx.strokeStyle = hovered ? '#f5d787' : '#c89b3c';
    ctx.lineWidth = hovered ? 1.8 : 1.5;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 5);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 11px "Cinzel", serif';
    ctx.fillStyle = '#f5d787';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 1);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  }
}
