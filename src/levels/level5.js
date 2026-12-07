export function createLevel5() {
  return {
    id: 4,
    code: 'CHART V',
    name: 'GRAND ASTROLABE FINALE',
    subtitle: 'Conquer every instrument: four coupled arms, reversing planetary booms, dense shoals, and dual tile gauntlets.',
    parTime: 100,
    playerStart: { x: 95, y: 204 },
    goal: { x: 1191, y: 515, radius: 34, label: 'CELESTIAL CROWN' },

    solidDecks: [
      { id: 'deck-start', x: 42, y: 120, w: 136, h: 170, label: 'APEX ORIGIN' },
      { id: 'deck-wm', x: 300, y: 125, w: 160, h: 200, label: 'BRASS BASTION' },
      { id: 'deck-sw', x: 300, y: 430, w: 160, h: 185, label: 'SOUTH QUADRANT' },
      { id: 'deck-center', x: 584, y: 130, w: 220, h: 480, label: 'GRAND ORRERY' },
      { id: 'deck-et', x: 926, y: 130, w: 140, h: 190, label: 'ZENITH VAULT' },
      { id: 'deck-eb', x: 926, y: 446, w: 140, h: 164, label: 'FINAL THRESHOLD' },
      { id: 'deck-goal', x: 1138, y: 420, w: 106, h: 190, label: 'CELESTIAL CROWN' },
    ],

    seaLanes: [
      { id: 'lane-1', x: 338, y: 320, w: 84, h: 114, active: false, label: 'QUADRANT DROP' },
      { id: 'lane-2', x: 454, y: 478, w: 136, h: 84, active: false, label: 'ORRERY BRIDGE' },
      { id: 'lane-3', x: 798, y: 182, w: 134, h: 84, active: false, label: 'ZENITH SPAN' },
      { id: 'lane-4', x: 1060, y: 480, w: 84, h: 84, active: false, label: 'CROWN GATEWAY' },
    ],

    barriers: [
      { id: 'bar-1', x: 338, y: 326, w: 84, h: 24, laneId: 'lane-1' },
      { id: 'bar-2', x: 460, y: 478, w: 24, h: 84, laneId: 'lane-2' },
      { id: 'bar-3', x: 804, y: 182, w: 24, h: 84, laneId: 'lane-3' },
      { id: 'bar-4', x: 1066, y: 480, w: 24, h: 84, laneId: 'lane-4' },
    ],

    sextantArms: [
      {
        id: 'orrery',
        name: 'Orrery I',
        pivotX: 148,
        pivotY: 470,
        length: 86,
        initialAngle: 270,
        targetAngle: 15,
        tolerance: 4.5,
        laneId: 'lane-1',
        gearRatio: 1.5,
      },
      {
        id: 'vernal',
        name: 'Vernal II',
        parentId: 'orrery',
        length: 76,
        initialAngle: 180,
        targetAngle: 310,
        tolerance: 4.5,
        laneId: 'lane-2',
        gearRatio: -1.8,
      },
      {
        id: 'sidereal',
        name: 'Sidereal III',
        pivotX: 520,
        pivotY: 288,
        length: 82,
        initialAngle: 110,
        targetAngle: 235,
        tolerance: 4.5,
        laneId: 'lane-3',
        gearRatio: 1.6,
      },
      {
        id: 'apogee',
        name: 'Apogee IV',
        parentId: 'sidereal',
        length: 74,
        initialAngle: 45,
        targetAngle: 165,
        tolerance: 4.5,
        laneId: 'lane-4',
        gearRatio: -2.0,
      },
    ],

    shoals: [
      {
        id: 'shoal-1',
        type: 'linear',
        x1: 328,
        y1: 265,
        x2: 432,
        y2: 265,
        speed: 1.75,
        phase: 0.2,
        radius: 17,
      },
      {
        id: 'shoal-2',
        type: 'linear',
        x1: 614,
        y1: 165,
        x2: 774,
        y2: 165,
        speed: 1.95,
        phase: 1.3,
        radius: 18,
      },
      {
        id: 'shoal-3',
        type: 'ellipse',
        cx: 694,
        cy: 520,
        rx: 72,
        ry: 42,
        speed: 1.85,
        phase: 0.5,
        radius: 18,
      },
      {
        id: 'shoal-4',
        type: 'linear',
        x1: 952,
        y1: 565,
        x2: 1042,
        y2: 565,
        speed: 1.8,
        phase: 2.1,
        radius: 16,
      },
    ],

    unstableTiles: [
      { id: 'tile-1', x: 174, y: 162, w: 66, h: 84 },
      { id: 'tile-2', x: 236, y: 162, w: 68, h: 84 },
      { id: 'tile-3', x: 956, y: 316, w: 80, h: 68 },
      { id: 'tile-4', x: 956, y: 380, w: 80, h: 70 },
    ],

    planetaryArms: [
      {
        id: 'retro-grand',
        pivotX: 694,
        pivotY: 345,
        length: 96,
        planetRadius: 17,
        boomRadius: 8,
        initialAngle: -0.5,
        progradeSpeed: 1.35,
        retrogradeSpeed: -1.7,
        progradeDuration: 3.4,
        retrogradeDuration: 2.7,
        transitionDuration: 0.75,
        cycleOffset: 0.3,
      },
      {
        id: 'retro-crown',
        pivotX: 1094,
        pivotY: 375,
        length: 118,
        planetRadius: 16,
        boomRadius: 7,
        initialAngle: 0.4,
        progradeSpeed: 1.4,
        retrogradeSpeed: -1.75,
        progradeDuration: 3.3,
        retrogradeDuration: 2.6,
        transitionDuration: 0.75,
        cycleOffset: 1.6,
      },
    ],

    annotations: [
      { x: 238, y: 150, text: 'OPENING 2.0s BRIDGE', color: 'rgba(255, 179, 71, 0.8)' },
      { x: 996, y: 306, text: 'FINAL 2.0s DROP', color: 'rgba(255, 179, 71, 0.8)' },
      { x: 1102, y: 578, text: 'TIME CROWN SWEEP', color: 'rgba(255, 120, 150, 0.8)' },
    ],

    getTutorialHint(state) {
      const nextArm = state.sextant.arms.find((a) => !a.locked);
      if (nextArm) {
        return `CHART V FINALE: Align ${nextArm.name.toUpperCase()} (${Math.round(
          nextArm.angle
        )}° → ${nextArm.targetAngle}°) to unlock its gateway.`;
      }
      if (state.player.x < 570) {
        return 'Dash across the opening 2.0s tiles, slip past the bastion shoal, and enter the Grand Orrery.';
      }
      if (state.player.x < 910) {
        return 'Time the Grand Orrery retrograde reversal to thread past the central arm toward Zenith Vault!';
      }
      return 'Cross the final 2.0s tile drop and wait for the Crown planetary arm to swing clear!';
    },
  };
}
