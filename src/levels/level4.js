export function createLevel4() {
  return {
    id: 3,
    code: 'CHART IV',
    name: 'TIDAL CHRONOMETER',
    subtitle: 'Thread multi-tile 2.0s causeways between aggressive shoals and twin retrograde arms.',
    parTime: 85,
    playerStart: { x: 105, y: 515 },
    goal: { x: 1194, y: 245, radius: 34, label: 'CHRONO GATE' },

    solidDecks: [
      { id: 'deck-sw', x: 46, y: 420, w: 148, h: 190, label: 'TIDAL DOCK' },
      { id: 'deck-wc', x: 318, y: 150, w: 190, h: 455, label: 'CHRONO PIER' },
      { id: 'deck-mid', x: 696, y: 160, w: 164, h: 200, label: 'PIVOT ISLE' },
      { id: 'deck-sc', x: 696, y: 456, w: 164, h: 160, label: 'SOUTH ANCHOR' },
      { id: 'deck-eb', x: 964, y: 145, w: 110, h: 465, label: 'EAST BASTION' },
      { id: 'deck-goal', x: 1140, y: 160, w: 108, h: 170, label: 'CHRONO SANCTUM' },
    ],

    seaLanes: [
      { id: 'lane-1', x: 188, y: 472, w: 136, h: 86, active: false, label: 'TIDEWAY I' },
      { id: 'lane-2', x: 736, y: 356, w: 84, h: 106, active: false, label: 'ANCHOR DROP' },
      { id: 'lane-3', x: 1068, y: 200, w: 78, h: 86, active: false, label: 'CHRONO SPAN' },
    ],

    barriers: [
      { id: 'bar-1', x: 194, y: 472, w: 24, h: 86, laneId: 'lane-1' },
      { id: 'bar-2', x: 736, y: 362, w: 84, h: 24, laneId: 'lane-2' },
      { id: 'bar-3', x: 1072, y: 200, w: 22, h: 86, laneId: 'lane-3' },
    ],

    sextantArms: [
      {
        id: 'chronos',
        name: 'Chronos I',
        pivotX: 248,
        pivotY: 260,
        length: 88,
        initialAngle: 165,
        targetAngle: 40,
        tolerance: 5.0,
        laneId: 'lane-1',
        gearRatio: 1.5,
      },
      {
        id: 'pendulum',
        name: 'Pendulum II',
        parentId: 'chronos',
        length: 80,
        initialAngle: 250,
        targetAngle: 115,
        tolerance: 5.0,
        laneId: 'lane-2',
        gearRatio: -1.9,
      },
      {
        id: 'escapement',
        name: 'Escapement III',
        pivotX: 600,
        pivotY: 468,
        length: 86,
        initialAngle: 45,
        targetAngle: 295,
        tolerance: 4.5,
        laneId: 'lane-3',
        gearRatio: 1.8,
      },
    ],

    shoals: [
      {
        id: 'shoal-1',
        type: 'ellipse',
        cx: 413,
        cy: 390,
        rx: 62,
        ry: 90,
        speed: 1.85,
        phase: 0.4,
        radius: 19,
      },
      {
        id: 'shoal-2',
        type: 'linear',
        x1: 350,
        y1: 225,
        x2: 476,
        y2: 225,
        speed: 1.9,
        phase: 1.1,
        radius: 17,
      },
      {
        id: 'shoal-3',
        type: 'linear',
        x1: 1018,
        y1: 175,
        x2: 1018,
        y2: 575,
        speed: 2.0,
        phase: 0.8,
        radius: 19,
      },
      {
        id: 'shoal-4',
        type: 'linear',
        x1: 725,
        y1: 536,
        x2: 835,
        y2: 536,
        speed: 1.75,
        phase: 2.2,
        radius: 17,
      },
    ],

    unstableTiles: [
      { id: 'tile-1', x: 504, y: 190, w: 66, h: 82 },
      { id: 'tile-2', x: 566, y: 190, w: 68, h: 82 },
      { id: 'tile-3', x: 630, y: 190, w: 70, h: 82 },
      { id: 'tile-4', x: 856, y: 494, w: 58, h: 84 },
      { id: 'tile-5', x: 910, y: 494, w: 60, h: 84 },
    ],

    planetaryArms: [
      {
        id: 'retro-west',
        pivotX: 413,
        pivotY: 380,
        length: 106,
        planetRadius: 17,
        boomRadius: 8,
        initialAngle: 0.2,
        progradeSpeed: 1.25,
        retrogradeSpeed: -1.6,
        progradeDuration: 3.6,
        retrogradeDuration: 2.8,
        transitionDuration: 0.75,
        cycleOffset: 0.4,
      },
      {
        id: 'retro-east',
        pivotX: 932,
        pivotY: 375,
        length: 120,
        planetRadius: 16,
        boomRadius: 7,
        initialAngle: -1.4,
        progradeSpeed: 1.3,
        retrogradeSpeed: -1.65,
        progradeDuration: 3.5,
        retrogradeDuration: 2.7,
        transitionDuration: 0.75,
        cycleOffset: 1.9,
      },
    ],

    annotations: [
      { x: 600, y: 176, text: '3-TILE CAUSEWAY · 2.0s', color: 'rgba(255, 179, 71, 0.8)' },
      { x: 912, y: 482, text: 'TIMED RETRO CROSSING', color: 'rgba(255, 120, 150, 0.78)' },
    ],

    getTutorialHint(state) {
      const nextArm = state.sextant.arms.find((a) => !a.locked);
      if (nextArm) {
        return `CHART IV: Align ${nextArm.name.toUpperCase()} (${Math.round(
          nextArm.angle
        )}° → ${nextArm.targetAngle}°) to open the tidal spans.`;
      }
      if (state.player.x < 680) {
        return 'Ascend Chrono Pier past the retrograde arm and dash across all 3 unstable tiles without pausing!';
      }
      if (state.player.x < 960) {
        return 'Descend Anchor Drop, evade the South Anchor shoal, and time the eastern arm before crossing!';
      }
      return 'Ascend East Bastion past the patrolling shoal and cross Chrono Span to the Sanctum!';
    },
  };
}
