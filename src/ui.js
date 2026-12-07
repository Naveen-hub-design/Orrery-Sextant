import { GAME_STATES } from './constants.js';

/**
 * Manages DOM-layered steampunk menu screens, settings controls,
 * level selection, pause menu, and victory/game-over summaries.
 */
export class UIManager {
  constructor(audio, callbacks) {
    this.audio = audio;
    this.callbacks = callbacks;
    this.returnScreen = GAME_STATES.MENU;

    this.screens = {
      [GAME_STATES.MENU]: document.getElementById('screen-menu'),
      [GAME_STATES.LEVEL_SELECT]: document.getElementById('screen-levels'),
      [GAME_STATES.HOW_TO_PLAY]: document.getElementById('screen-howto'),
      [GAME_STATES.SETTINGS]: document.getElementById('screen-settings'),
      [GAME_STATES.PAUSED]: document.getElementById('screen-pause'),
      [GAME_STATES.LEVEL_COMPLETE]: document.getElementById('screen-win'),
      [GAME_STATES.VICTORY]: document.getElementById('screen-win'),
      [GAME_STATES.GAME_OVER]: document.getElementById('screen-lose'),
    };

    this._bindButtons();
  }

  _bindButtons() {
    const unlockAndRun = (fn) => () => {
      this.audio.unlock();
      this.audio.playSelectArm();
      fn();
    };

    document.getElementById('btn-play').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onPlayCampaign())
    );
    document.getElementById('btn-levels').addEventListener(
      'click',
      unlockAndRun(() => {
        this.clearLockedNotice();
        this.callbacks.onOpenState(GAME_STATES.LEVEL_SELECT);
      })
    );
    document.getElementById('btn-howto').addEventListener(
      'click',
      unlockAndRun(() => {
        this.returnScreen = GAME_STATES.MENU;
        this.callbacks.onOpenState(GAME_STATES.HOW_TO_PLAY);
      })
    );
    document.getElementById('btn-settings').addEventListener(
      'click',
      unlockAndRun(() => {
        this.returnScreen = GAME_STATES.MENU;
        this.callbacks.onOpenState(GAME_STATES.SETTINGS);
      })
    );

    document.getElementById('btn-quick-mute').addEventListener(
      'click',
      unlockAndRun(() => {
        const muted = this.audio.toggleMute();
        this.syncAudioUI(muted);
      })
    );

    document.querySelectorAll('.level-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        const lvl = Number(card.dataset.level);
        if (card.classList.contains('locked')) {
          e.preventDefault();
          this.showLockedNotice('Complete the previous level to unlock this level.');
        } else if (e.target.closest('.launch-level-btn')) {
          this.audio.unlock();
          this.audio.playSelectArm();
          this.callbacks.onStartLevel(lvl);
        }
      });
    });

    document.getElementById('btn-levels-back').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onOpenState(GAME_STATES.MENU))
    );
    document.getElementById('btn-howto-back').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onOpenState(this.returnScreen))
    );
    document.getElementById('btn-settings-back').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onOpenState(this.returnScreen))
    );

    // Pause screen
    document.getElementById('btn-resume').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onResume())
    );
    document.getElementById('btn-pause-restart').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onRestart())
    );
    document.getElementById('btn-pause-howto').addEventListener(
      'click',
      unlockAndRun(() => {
        this.returnScreen = GAME_STATES.PAUSED;
        this.callbacks.onOpenState(GAME_STATES.HOW_TO_PLAY);
      })
    );
    document.getElementById('btn-pause-settings').addEventListener(
      'click',
      unlockAndRun(() => {
        this.returnScreen = GAME_STATES.PAUSED;
        this.callbacks.onOpenState(GAME_STATES.SETTINGS);
      })
    );
    document.getElementById('btn-pause-menu').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onMainMenu())
    );

    // Win / Victory screen
    document.getElementById('btn-next-level').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onNextLevel())
    );
    document.getElementById('btn-win-replay').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onRestart())
    );
    document.getElementById('btn-win-menu').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onMainMenu())
    );

    // Lose screen
    document.getElementById('btn-retry').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onRestart())
    );
    document.getElementById('btn-lose-menu').addEventListener(
      'click',
      unlockAndRun(() => this.callbacks.onMainMenu())
    );

    // Settings sliders & toggles
    const sliderMusic = document.getElementById('slider-music');
    const sliderSfx = document.getElementById('slider-sfx');
    const valMusic = document.getElementById('val-music');
    const valSfx = document.getElementById('val-sfx');

    sliderMusic.addEventListener('input', () => {
      this.audio.unlock();
      const v = Number(sliderMusic.value);
      valMusic.textContent = `${v}%`;
      this.audio.setMusicVolume(v / 100);
    });

    sliderSfx.addEventListener('input', () => {
      this.audio.unlock();
      const v = Number(sliderSfx.value);
      valSfx.textContent = `${v}%`;
      this.audio.setSfxVolume(v / 100);
    });

    document.getElementById('btn-settings-mute').addEventListener('click', () => {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      this.syncAudioUI(muted);
    });

    const shakeBtn = document.getElementById('btn-settings-shake');
    shakeBtn.addEventListener('click', () => {
      this.audio.unlock();
      const enabled = this.callbacks.onToggleScreenShake();
      shakeBtn.textContent = enabled ? 'ENABLED' : 'DISABLED';
    });

    const resetProgBtn = document.getElementById('btn-reset-progress');
    let confirmResetArmed = false;
    let resetArmTimer = null;
    resetProgBtn.addEventListener('click', () => {
      this.audio.unlock();
      if (!confirmResetArmed) {
        confirmResetArmed = true;
        resetProgBtn.textContent = 'CONFIRM RESET?';
        if (resetArmTimer) clearTimeout(resetArmTimer);
        resetArmTimer = setTimeout(() => {
          confirmResetArmed = false;
          resetProgBtn.textContent = 'RESET CAMPAIGN';
        }, 3000);
        return;
      }
      confirmResetArmed = false;
      if (resetArmTimer) clearTimeout(resetArmTimer);
      resetProgBtn.textContent = 'PROGRESS CLEARED';
      this.callbacks.onResetProgress();
      setTimeout(() => {
        resetProgBtn.textContent = 'RESET CAMPAIGN';
      }, 1500);
    });
  }

  syncAudioUI(muted) {
    document.getElementById('quick-mute-label').textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
    document.getElementById('quick-mute-icon').innerHTML = muted ? '&#128263;' : '&#128266;';
    document.getElementById('btn-settings-mute').textContent = muted ? 'MUTED' : 'UNMUTED';
  }

  showLockedNotice(message) {
    const el = document.getElementById('level-lock-notice');
    if (!el) return;
    el.textContent = message;
    el.classList.add('visible');
    if (this._lockNoticeTimer) clearTimeout(this._lockNoticeTimer);
    this._lockNoticeTimer = setTimeout(() => {
      el.classList.remove('visible');
    }, 2600);
  }

  clearLockedNotice() {
    const el = document.getElementById('level-lock-notice');
    if (el) {
      el.textContent = '';
      el.classList.remove('visible');
    }
  }

  updateProgression(progression) {
    const stats = progression.getSummaryStats();
    const campaignBadge = document.getElementById('menu-campaign-badge');
    if (campaignBadge) {
      campaignBadge.textContent = `CHARTS MASTERED: ${stats.completedCount} / ${stats.totalLevels}`;
    }

    const summaryComp = document.getElementById('summary-completed');
    const summaryScore = document.getElementById('summary-total-score');
    if (summaryComp) {
      summaryComp.textContent = `CHARTS COMPLETED: ${stats.completedCount} / ${stats.totalLevels}`;
    }
    if (summaryScore) {
      summaryScore.textContent = `TOTAL BEST SCORE: ${stats.totalBestScore}`;
    }

    const romans = ['I', 'II', 'III', 'IV', 'V'];
    for (let idx = 0; idx < progression.totalLevels; idx++) {
      const status = progression.getLevelStatus(idx);
      const card = document.querySelector(`.level-card[data-level="${idx}"]`);
      const pill = document.getElementById(`status-level-${idx}`);
      const bestEl = document.getElementById(`best-level-${idx}`);
      const btn = card ? card.querySelector('.launch-level-btn') : null;

      if (card) {
        card.classList.remove('locked', 'unlocked', 'completed', 'frontier');
        card.classList.add(status);
        if (idx === progression.highestUnlockedLevel && status === 'unlocked') {
          card.classList.add('frontier');
        }
      }

      if (pill) {
        pill.className = `level-status-pill status-${status}`;
        pill.textContent =
          status === 'completed' ? 'COMPLETED' : status === 'unlocked' ? 'UNLOCKED' : 'LOCKED';
      }

      if (btn) {
        if (status === 'locked') {
          btn.disabled = true;
          btn.classList.add('locked-btn');
          btn.textContent = `LOCKED · CHART ${romans[idx]}`;
        } else if (status === 'completed') {
          btn.disabled = false;
          btn.classList.remove('locked-btn');
          btn.textContent = `REPLAY CHART ${romans[idx]}`;
        } else {
          btn.disabled = false;
          btn.classList.remove('locked-btn');
          btn.textContent = `LAUNCH CHART ${romans[idx]}`;
        }
      }

      if (bestEl) {
        const s = progression.bestScores[idx];
        const t = progression.bestTimes[idx];
        if (s != null && t != null) {
          bestEl.textContent = `Best: ${s} pts · ${t.toFixed(1)}s`;
        } else if (s != null) {
          bestEl.textContent = `Best: ${s} pts`;
        } else {
          bestEl.textContent = 'Best: —';
        }
      }
    }
  }

  showState(gameState, payload = {}) {
    Object.values(this.screens).forEach((el) => {
      if (el) el.classList.remove('active');
    });

    if (gameState === GAME_STATES.PLAYING) {
      return;
    }

    const panel = this.screens[gameState];
    if (!panel) return;
    panel.classList.add('active');

    if (gameState === GAME_STATES.LEVEL_COMPLETE || gameState === GAME_STATES.VICTORY) {
      const isFinal = gameState === GAME_STATES.VICTORY;
      document.getElementById('win-kicker').textContent = isFinal
        ? 'ALL CELESTIAL CHARTS MASTERED'
        : 'SAFE PASSAGE CHARTED';
      document.getElementById('win-title').textContent = isFinal
        ? 'GRAND ORRERY VICTORY'
        : `${payload.levelName || 'CHART'} COMPLETE`;
      document.getElementById('win-subtitle').textContent = isFinal
        ? 'You conquered all five celestial charts and mastered the Grand Orrery Sextant.'
        : `Your sextant calibration held true. ${payload.nextLevelCode || 'The next chart'} is now unlocked.`;

      document.getElementById('stat-time').textContent = `${(payload.time || 0).toFixed(1)}s`;
      document.getElementById('stat-accuracy').textContent = `${Math.round(
        payload.accuracy ?? 100
      )}%`;
      document.getElementById('stat-escapes').textContent = String(payload.escapes ?? 0);
      document.getElementById('stat-score').textContent = String(Math.round(payload.score || 0));

      const nextBtn = document.getElementById('btn-next-level');
      nextBtn.style.display = isFinal ? 'none' : 'inline-flex';
    } else if (gameState === GAME_STATES.GAME_OVER) {
      document.getElementById('lose-reason').textContent =
        payload.reason || 'Navigation failure.';
      document.getElementById('lose-time').textContent = `${(payload.time || 0).toFixed(1)}s`;
      document.getElementById('lose-score').textContent = String(
        Math.max(0, Math.round(payload.score || 0))
      );
    }
  }
}
