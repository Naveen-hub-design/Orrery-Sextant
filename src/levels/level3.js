export function createLevel3() {
  return {
    id: 2,
    code: 'CHART III',
    name: 'THE ECLIPTIC LABYRINTH',
    subtitle: 'Calibrate a four-arm epicycle network across serpentine brass meridians and vertical tiles.',
    parTime: 78,
    playerStart: { x: 110, y: 204 },
    goal: { x: 1164, y: 536, radius: 34, label: 'ECLIPTIC GATE' },

    solidDecks: [
      { id: 'deck-nw', x: 46, y: 120, w: 156, h: 170, label: 'NORTH LOCK' },
      { id: 'deck-upper', x: 338, y: 112, w: 296, h: 186, label: 'UPPER MERIDIAN' },
      { id: 'deck-lower', x: 338, y: 408, w: 296, h: 210, label: 'LOWER MERIDIAN' },
      { id: 'deck-east', x: 768, y: 140, w: 196, h: 460, label: 'ECLIPTIC PIER' },
      { id: 'deck-horizon', x: 1096, y: 150, w: 136, h: 174, label: 'HORIZON DECK' },
      { id: 'deck-goal', x: 1096, y: 454, w: 136, h: 164, label: 'ECLIPTIC SANCTUM' },
    ],

    seaLanes: [
      { id: 'lane-1', x: 196, y: 162, w: 148, h: 84, active: false, label: 'MERIDIAN SPAN' },
      { id: 'lane-2', x: 628, y: 472, w: 146, h: 86, active: false, label: 'NADIR BRIDGE' },
      { id: 'lane-3', x: 958, y: 200, w: 144, h: 86, active: false, label: 'HORIZON LANE' },
      { id: 'lane-4', x: 1122, y: 318, w: 84, h: 142, active: false, label: 'SOLSTICE DROP' },
    ],

    barriers: [
      { id: 'bar-1', x: 202, y: 162, w: 24, h: 84, laneId: 'lane-1' },
      { id: 'bar-2', x: 634, y: 472, w: 24, h: 86, laneId: 'lane-2' },
      { id: 'bar-3', x: 964, y: 200, w: 24, h: 86, laneId: 'lane-3' },
      { id: 'bar-4', x: 1122, y: 324, w: 84, h: 24, laneId: 'lane-4' },
    ],

    sextantArms: [
      {
        id: 'meridian',
        name: 'Meridian I',
        pivotX: 258,
        pivotY: 425,
        length: 92,
        initialAngle: 120,
        targetAngle: 35,
        tolerance: 5.0,
        laneId: 'lane-1',
        gearRatio: 1.4,
      },
      {
        id: 'epicycleA',
        name: 'Epicycle II',
        parentId: 'meridian',
        length: 78,
        initialAngle: 210,
        targetAngle: 315,
        tolerance: 5.0,
        laneId: 'lane-2',
        gearRatio: -1.7,
      },
      {
        id: 'epicycleB',
        name: 'Vernier III',
        parentId: 'epicycleA',
        length: 68,
        initialAngle: 115,
        targetAngle: 230,
        tolerance: 5.0,
        laneId: 'lane-3',
        gearRatio: 2.1,
      },
      {
        id: 'solstice',
        name: 'Solstice IV',
        pivotX: 702,
        pivotY: 326,
        length: 84,
        initialAngle: 20,
        targetAngle: 145,
        tolerance: 4.5,
        laneId: 'lane-4',
        gearRatio: -1.5,
      },
    ],

    shoals: [
      {
        id: 'shoal-1',
        type: 'linear',
        x1: 374,
        y1: 205,
        x2: 598,
        y2: 205,
        speed: 1.45,
        phase: 0.3,
        radius: 19,
      },
      {
        id: 'shoal-2',
        type: 'ellipse',
        cx: 486,
        cy: 515,
        rx: 92,
        ry: 46,
        speed: 1.5,
        phase: 1.2,
        radius: 19,
      },
      {
        id: 'shoal-3',
        type: 'linear',
        x1: 866,
        y1: 175,
        x2: 866,
        y2: 560,
        speed: 1.6,
        phase: 2.0,
        radius: 20,
      },
    ],

    unstableTiles: [
      { id: 'tile-1', x: 446, y: 294, w: 80, h: 60 },
      { id: 'tile-2', x: 446, y: 350, w: 80, h: 62 },
    ],

    planetaryArms: [],

    annotations: [
      { x: 486, y: 282, text: '2.0s DROP BRIDGE', color: 'rgba(255, 179, 71, 0.75)' },
      { x: 1164, y: 444, text: 'SOLSTICE SANCTUM', color: 'rgba(88, 230, 154, 0.7)' },
    ],

    getTutorialHint(state) {
      const nextArm = state.sextant.arms.find((a) => !a.locked);
      if (nextArm) {
        return `CHART III: Align ${nextArm.name.toUpperCase()} (${Math.round(
          nextArm.angle
        )}° → ${nextArm.targetAngle}°) to unlock its corridor.`;
      }
      if (state.player.y < 330 && state.player.x < 640) {
        return 'Slip past the Upper Meridian shoal and cross the 2.0s vertical tile drop!';
      }
      if (state.player.x < 760) {
        return 'Skirt the elliptical reef shoal on Lower Meridian and cross Nadir Bridge.';
      }
      return 'Ascend Ecliptic Pier past the patrolling shoal and descend Solstice Drop to the Sanctum.';
    },
  };
}
