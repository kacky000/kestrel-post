// Named places of the Saltwind Isles: airstrips, ring course, drop zones.
// Positions are metres in world space (x east, z south, y up).

export const WORLD_SIZE = 9000;

export const AIRSTRIPS = [
  {
    id: 'kestrel',
    name: 'Kestrel Field',
    code: 'KST',
    x: -1700,
    z: 1500,
    heading: 0, // degrees, direction of the take-off roll (0 = north)
    length: 1000,
    width: 36,
    elevation: 24,
    home: true,
  },
  {
    id: 'gannet',
    name: 'Gannet Strip',
    code: 'GNT',
    x: 2300,
    z: -1500,
    heading: 300,
    length: 760,
    width: 28,
    elevation: 70,
    home: false,
  },
];

// The ring course climbs the Corrie valley and swings back over the bay.
export const RING_COURSE = [
  [-1700, 250],
  [-1450, -350],
  [-900, -900],
  [-200, -1250],
  [500, -1000],
  [900, -350],
  [600, 350],
  [-150, 700],
  [-900, 900],
];

// Hut clearings on the ridge that need a supply crate.
export const DROP_ZONES = [
  { name: 'Shieling Hut', x: -350, z: -650 },
  { name: 'Corrie Bothy', x: 650, z: -1350 },
  { name: 'Lookout Cairn', x: 1250, z: 250 },
];

export function headingVector(deg) {
  const r = (deg * Math.PI) / 180;
  return { x: Math.sin(r), z: -Math.cos(r) };
}
