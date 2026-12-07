export function createLevel2() {
  return {
    id: 1,
    code: 'CHART II',
    name: 'RETROGRADE GAUNTLET',
    subtitle: 'Master coupled epicycles amidst reversing planetary arms and unstable causeways.',
    parTime: 68,
    playerStart: { x: 105, y: 500 },
    goal: { x: 1180, y: 492, radius: 34, label: 'APEX GATE' },

    solidDecks: [
      { id: 'deck-west', x: 46, y: 150, w: 152, h: 420, label: 'WEST BULWARK' },
      { id: 'deck-center', x: 348, y: 135, w: 324, h: 450, label: 'ORRERY RING' },
      { id: 'deck-ne', x: 824, y: 145, w: 164, h: 174, label: 'NORTH PIER' },
      { id: 'deck-se', x: 824, y: 414, w: 164, h: 162, label: 'SOUTH PIER' },
      { id: 'deck-goal', x: 1112, y: 408, w: 132, h: 168, label: 'APEX SANCTUM' },
    ],

    seaLanes: [
      { id: 'lane-1', x: 192, y: 450, w: 162, h: 86, active: false, label: 'WEST CHANNEL' },
      { id: 'lane-2', x: 666, y: 185, w: 164, h: 88, active: false, label: 'ZENITH BRIDGE' },
      { id: 'lane-3', x: 982, y: 450, w: 78, h: 84, active: false, label: 'APEX LANE' },
    ],

    barriers: [
      { id: 'bar-1', x: 198, y: 450, w: 24, h: 86, laneId: 'lane-1' },
      { id: 'bar-2', x: 672, y: 185, w: 24, h: 88, laneId: 'lane-2' },
      { id: 'bar-3', x: 986, y: 450, w: 24, h: 84, laneId: 'lane-3' },
    ],

    sextantArms: [
      {
        id: 'astrolabe',
        name: 'Astrolabe I',
        pivotX: 432,
        pivotY: 422,
        length: 92,
        initialAngle: 185,
        targetAngle: 35,
        tolerance: 5.5,
        laneId: 'lane-1',
        gearRatio: 1.5,
      },
      {
        id: 'zenith',
        name: 'Epicycle II',
        parentId: 'astrolabe',
        length: 84,
        initialAngle: 195,
        targetAngle: 300,
        tolerance: 5.5,
        laneId: 'lane-2',
        gearRatio: -2.0,
      },
      {
        id: 'azimuth',
        name: 'Azimuth III',
        pivotX: 745,
        pivotY: 410,
        length: 92,
        initialAngle: 130,
        targetAngle: 260,
        tolerance: 5.5,
        laneId: 'lane-3',
        gearRatio: 1.6,
      },
    ],

    shoals: [
      {
        id: 'shoal-1',
        type: 'linear',
        x1: 392,
        y1: 168,
        x2: 632,
        y2: 168,
        speed: 1.5,
        phase: 0.2,
        radius: 19,
      },
      {
        id: 'shoal-2',
        type: 'linear',
        x1: 852,
        y1: 274,
        x2: 962,
        y2: 274,
        speed: 1.65,
        phase: 1.4,
        radius: 18,
      },
      {
        id: 'shoal-3',
        type: 'ellipse',
        cx: 906,
        cy: 496,
        rx: 48,
        ry: 36,
        speed: 1.55,
        phase: 0.7,
        radius: 18,
      },
    ],

    unstableTiles: [
      { id: 'tile-1', x: 866, y: 312, w: 80, h: 55 },
      { id: 'tile-2', x: 866, y: 363, w: 80, h: 55 },
      { id: 'tile-3', x: 1054, y: 450, w: 64, h: 84 },
    ],

    planetaryArms: [
      {
        id: 'retro-central',
        pivotX: 510,
        pivotY: 325,
        length: 118,
        planetRadius: 17,
        boomRadius: 8,
        initialAngle: -1.2,
        progradeSpeed: 1.05,
        retrogradeSpeed: -1.35,
        progradeDuration: 4.4,
        retrogradeDuration: 3.1,
        transitionDuration: 0.9,
        cycleOffset: 0,
      },
      {
        id: 'retro-apex',
        pivotX: 1054,
        pivotY: 365,
        length: 128,
        planetRadius: 16,
        boomRadius: 7,
        initialAngle: 0.1,
        progradeSpeed: 1.1,
        retrogradeSpeed: -1.4,
        progradeDuration: 4.1,
        retrogradeDuration: 2.9,
        transitionDuration: 0.95,
        cycleOffset: 1.8,
      },
    ],

    annotations: [
      { x: 510, y: 568, text: 'SKIRT EDGE OR TIME REVERSAL', color: 'rgba(110, 231, 224, 0.58)' },
      { x: 906, y: 300, text: '2.0s TILES', color: 'rgba(255, 179, 71, 0.72)' },
    ],

    getTutorialHint(state) {
      const nextArm = state.sextant.arms.find((a) => !a.locked);
      if (nextArm) {
        return `CHART II: Align ${nextArm.name.toUpperCase()} (${Math.round(
          nextArm.angle
        )}° → ${nextArm.targetAngle}°) to unlock ${nextArm.laneId.toUpperCase()}.`;
      }
      if (state.player.x < 780) {
        return 'Watch the central planetary arm hub countdown — skirt the edge or cross on reversal!';
      }
      return 'Cross the 2.0s unstable tiles and slip beneath the Apex arm when it swings clear upward!';
    },
  };
}
