export function createLevel1() {
  return {
    id: 0,
    code: 'CHART I',
    name: 'THE CELESTIAL CHAMBER',
    subtitle: 'Align the brass sextant network, evade drifting shoals, and cross unstable tiles.',
    parTime: 45,
    playerStart: { x: 115, y: 360 },
    goal: { x: 1164, y: 360, radius: 34, label: 'DEST. GATE' },

    solidDecks: [
      { id: 'deck-west', x: 52, y: 265, w: 176, h: 190, label: 'EMBARK BAY' },
      { id: 'deck-center', x: 378, y: 195, w: 268, h: 330, label: 'OBSERVATORY' },
      { id: 'deck-east', x: 780, y: 205, w: 174, h: 310, label: 'EAST PIER' },
      { id: 'deck-goal', x: 1094, y: 265, w: 138, h: 190, label: 'SANCTUM' },
    ],

    seaLanes: [
      { id: 'lane-1', x: 222, y: 314, w: 162, h: 92, active: false, label: 'SEA LANE I' },
      { id: 'lane-2', x: 640, y: 314, w: 146, h: 92, active: false, label: 'SEA LANE II' },
    ],

    barriers: [
      { id: 'bar-1', x: 228, y: 314, w: 24, h: 92, laneId: 'lane-1' },
      { id: 'bar-2', x: 644, y: 314, w: 24, h: 92, laneId: 'lane-2' },
    ],

    sextantArms: [
      {
        id: 'alidade',
        name: 'Alidade I',
        pivotX: 470,
        pivotY: 360,
        length: 104,
        initialAngle: 205,
        targetAngle: 315,
        tolerance: 5.5,
        laneId: 'lane-1',
        gearRatio: 1.4,
      },
      {
        id: 'epicycle',
        name: 'Epicycle II',
        parentId: 'alidade',
        length: 84,
        initialAngle: 155,
        targetAngle: 45,
        tolerance: 5.5,
        laneId: 'lane-2',
        gearRatio: -1.8,
      },
    ],

    shoals: [
      {
        id: 'shoal-1',
        type: 'linear',
        x1: 565,
        y1: 235,
        x2: 565,
        y2: 485,
        speed: 1.05,
        phase: 0.4,
        radius: 20,
      },
      {
        id: 'shoal-2',
        type: 'linear',
        x1: 866,
        y1: 240,
        x2: 866,
        y2: 480,
        speed: 1.25,
        phase: 2.1,
        radius: 21,
      },
    ],

    unstableTiles: [
      { id: 'tile-1', x: 948, y: 315, w: 76, h: 90 },
      { id: 'tile-2', x: 1021, y: 315, w: 78, h: 90 },
    ],

    planetaryArms: [],

    annotations: [
      { x: 140, y: 440, text: 'START · WASD/ARROWS', color: 'rgba(110, 231, 224, 0.65)' },
      { x: 985, y: 300, text: '2.0s TILE BRIDGE', color: 'rgba(255, 179, 71, 0.78)' },
    ],

    getTutorialHint(state) {
      const arms = state.sextant.arms;
      if (!arms[0].locked) {
        const cur = Math.round(arms[0].angle);
        return `TUTORIAL 1/4: Drag ALIDADE I (now ${cur}°) or press Q/E / Space+A/D to ${arms[0].targetAngle}° to open Sea Lane I.`;
      }
      if (!arms[1].locked) {
        const cur = Math.round(arms[1].angle);
        return `TUTORIAL 2/4: Click or press 2 for EPICYCLE II (now ${cur}°) and align to ${arms[1].targetAngle}° to open Sea Lane II.`;
      }
      if (state.player.x < 920) {
        return 'TUTORIAL 3/4: Pilot with WASD / Arrows (hold Shift for precision) past the Moving Shoals onto East Pier.';
      }
      return 'TUTORIAL 4/4: Unstable tiles collapse in 2.0s! Cross briskly into the Destination Gate.';
    },
  };
}
