const STORAGE_KEY = 'orrery_sextant_progress_v1';

/**
 * Manages strict sequential level unlocking and localStorage persistence.
 * Level 0 (Chart I) is unlocked by default; subsequent levels unlock only upon
 * genuine completion of the preceding level.
 */
export class ProgressionManager {
  constructor(totalLevels = 5, storage = null) {
    this.totalLevels = totalLevels;
    this.storage =
      storage ?? (typeof window !== 'undefined' && window.localStorage ? window.localStorage : null);

    this.highestUnlockedLevel = 0;
    this.completedLevels = new Set();
    this.bestTimes = {};
    this.bestScores = {};

    this.load();
  }

  load() {
    this.highestUnlockedLevel = 0;
    this.completedLevels = new Set();
    this.bestTimes = {};
    this.bestScores = {};

    if (!this.storage) return;

    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;

      if (Array.isArray(parsed.completedLevels)) {
        for (const id of parsed.completedLevels) {
          const idx = Number(id);
          if (Number.isInteger(idx) && idx >= 0 && idx < this.totalLevels) {
            this.completedLevels.add(idx);
          }
        }
      }

      // Compute highest contiguous unlock strictly from completed levels
      let contiguousUnlocked = 0;
      while (
        contiguousUnlocked < this.totalLevels - 1 &&
        this.completedLevels.has(contiguousUnlocked)
      ) {
        contiguousUnlocked += 1;
      }

      const savedHighest = Number(parsed.highestUnlockedLevel);
      const validSaved = Number.isInteger(savedHighest) ? savedHighest : 0;
      this.highestUnlockedLevel = Math.max(
        0,
        Math.min(this.totalLevels - 1, Math.min(validSaved, contiguousUnlocked))
      );

      if (parsed.bestTimes && typeof parsed.bestTimes === 'object') {
        for (let i = 0; i < this.totalLevels; i++) {
          const t = Number(parsed.bestTimes[i]);
          if (Number.isFinite(t) && t > 0) {
            this.bestTimes[i] = t;
          }
        }
      }

      if (parsed.bestScores && typeof parsed.bestScores === 'object') {
        for (let i = 0; i < this.totalLevels; i++) {
          const s = Number(parsed.bestScores[i]);
          if (Number.isFinite(s) && s >= 0) {
            this.bestScores[i] = Math.round(s);
          }
        }
      }
    } catch {
      // Ignore malformed storage and start with default progression
    }
  }

  save() {
    if (!this.storage) return;
    try {
      const payload = {
        highestUnlockedLevel: this.highestUnlockedLevel,
        completedLevels: Array.from(this.completedLevels).sort((a, b) => a - b),
        bestTimes: this.bestTimes,
        bestScores: this.bestScores,
      };
      this.storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota/availability errors
    }
  }

  isLevelUnlocked(index) {
    return (
      Number.isInteger(index) &&
      index >= 0 &&
      index < this.totalLevels &&
      index <= this.highestUnlockedLevel
    );
  }

  isLevelCompleted(index) {
    return this.completedLevels.has(index);
  }

  getLevelStatus(index) {
    if (this.isLevelCompleted(index)) return 'completed';
    if (this.isLevelUnlocked(index)) return 'unlocked';
    return 'locked';
  }

  getSummaryStats() {
    let totalBestScore = 0;
    let totalBestTime = 0;
    for (let i = 0; i < this.totalLevels; i++) {
      if (this.bestScores[i] != null) totalBestScore += this.bestScores[i];
      if (this.bestTimes[i] != null) totalBestTime += this.bestTimes[i];
    }
    return {
      completedCount: this.completedLevels.size,
      totalLevels: this.totalLevels,
      highestUnlockedLevel: this.highestUnlockedLevel,
      totalBestScore,
      totalBestTime: Number(totalBestTime.toFixed(1)),
    };
  }

  resetProgress() {
    this.highestUnlockedLevel = 0;
    this.completedLevels = new Set();
    this.bestTimes = {};
    this.bestScores = {};
    this.save();
  }

  /**
   * Called strictly after genuine completion of a level's objective.
   */
  recordLevelCompletion(index, timeSec, score) {
    if (!this.isLevelUnlocked(index)) return;

    this.completedLevels.add(index);

    if (index >= this.highestUnlockedLevel && index + 1 < this.totalLevels) {
      this.highestUnlockedLevel = index + 1;
    }

    if (Number.isFinite(timeSec) && timeSec > 0) {
      const prevTime = this.bestTimes[index];
      if (prevTime == null || timeSec < prevTime) {
        this.bestTimes[index] = Number(timeSec.toFixed(2));
      }
    }

    if (Number.isFinite(score) && score >= 0) {
      const rounded = Math.round(score);
      const prevScore = this.bestScores[index];
      if (prevScore == null || rounded > prevScore) {
        this.bestScores[index] = rounded;
      }
    }

    this.save();
  }
}
