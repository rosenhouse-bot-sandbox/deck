import { buildTrack } from './track.js';

// Tracks are given as radii around the origin, so a loop can never cross itself.
function loop(radii, height = () => 0) {
  return radii.map((r, i) => {
    const a = (i / radii.length) * Math.PI * 2;
    return { x: Math.cos(a) * r, y: height(a), z: Math.sin(a) * r };
  });
}

const flat = () => 0;
const dunes = (x, z) => 4 * Math.sin(x / 37) * Math.cos(z / 29) + 2 * Math.sin((x + z) / 17);
const peaks = (x, z) => 7 * Math.sin(x / 55) * Math.sin(z / 47) + 2.5 * Math.cos((x - z) / 23);
const frosting = (x, z) => 3.5 * Math.sin(x / 45) * Math.sin(z / 51) + Math.sin((x - z) / 19);
const jungle = (x, z) => 9 * Math.sin(x / 57) * Math.cos(z / 51) + 2 * Math.sin((x + z) / 21);
const seabed = (x, z) => 3 * Math.sin(x / 43) * Math.cos(z / 37) + 1.5 * Math.sin((x - z) / 18);
const moor = (x, z) => 5 * Math.sin(x / 63) * Math.cos(z / 44) + 1.5 * Math.cos((x + z) / 20);

// Speeds are metres per second, turn rates radians per second. Critters wander `sway` metres
// either side of their spots.
export const LEVELS = [
  {
    id: 'circuit',
    name: 'Turbo Raceway',
    vehicle: 'car',
    critter: { kind: 'cone', sway: 0 },
    blurb: 'Race cars on a smooth, grippy circuit',
    points: loop([200, 215, 205, 165, 150, 185, 220, 200, 160, 150, 190, 225, 195, 165]),
    terrain: flat,
    halfWidth: 11,
    shoulder: 9,
    offroad: 0.55,
    handling: { maxSpeed: 42, accel: 24, brake: 50, coast: 10, turnRate: 2.0, grip: 12 },
  },
  {
    id: 'dunes',
    name: 'Dusty Dunes',
    vehicle: 'atv',
    critter: { kind: 'tumbleweed', sway: 3 },
    blurb: 'ATVs over bumpy sand',
    points: loop([190, 215, 180, 150, 175, 220, 205, 165, 150, 185, 225, 200, 160, 170]),
    terrain: dunes,
    halfWidth: 10,
    shoulder: 9,
    offroad: 0.6,
    handling: { maxSpeed: 36, accel: 22, brake: 45, coast: 10, turnRate: 1.9, grip: 8 },
  },
  {
    id: 'lagoon',
    name: 'Splash Lagoon',
    vehicle: 'boat',
    critter: { kind: 'duck', sway: 2 },
    blurb: 'Speed boats that love to drift',
    points: loop([210, 230, 205, 175, 195, 225, 190, 170, 200, 235, 215, 185]),
    terrain: flat,
    water: true,
    halfWidth: 13,
    shoulder: 9,
    offroad: 0.7,
    handling: { maxSpeed: 38, accel: 18, brake: 30, coast: 8, turnRate: 1.6, grip: 3.5 },
  },
  {
    id: 'peaks',
    name: 'Frosty Peaks',
    vehicle: 'sled',
    critter: { kind: 'penguin', sway: 2.5 },
    blurb: 'Snowmobiles on slippery hills',
    points: loop([180, 210, 220, 180, 155, 190, 225, 190, 155, 170, 215, 205, 165]),
    terrain: peaks,
    halfWidth: 11,
    shoulder: 9,
    offroad: 0.65,
    handling: { maxSpeed: 34, accel: 20, brake: 35, coast: 7, turnRate: 1.8, grip: 4 },
  },
  {
    id: 'stars',
    name: 'Star Loop',
    vehicle: 'ship',
    critter: { kind: 'alien', sway: 3 },
    blurb: 'Spaceships on a roller coaster in the sky',
    points: loop(
      [200, 225, 190, 160, 195, 225, 180, 155, 190, 230, 205, 170],
      (a) => 18 * Math.sin(2 * a) + 8 * Math.sin(3 * a),
    ),
    floating: true,
    halfWidth: 11,
    shoulder: 3,
    offroad: 0.8,
    handling: { maxSpeed: 44, accel: 26, brake: 45, coast: 9, turnRate: 2.0, grip: 6 },
  },
  {
    id: 'candy',
    name: 'Candy Kingdom',
    vehicle: 'cupcake',
    critter: { kind: 'gummy', sway: 2 },
    blurb: 'Cupcake karts on a road of frosting',
    // The road draws a heart.
    points: loop([205, 220, 232, 205, 160, 205, 232, 220, 205, 188, 184, 204, 226, 204, 184, 188]),
    terrain: frosting,
    halfWidth: 11,
    shoulder: 9,
    offroad: 0.6,
    handling: { maxSpeed: 39, accel: 26, brake: 50, coast: 10, turnRate: 2.1, grip: 10 },
  },
  {
    id: 'jungle',
    name: 'Dino Jungle',
    vehicle: 'truck',
    critter: { kind: 'dino', sway: 2.5 },
    blurb: 'Monster trucks among the dinosaurs',
    points: loop([195, 230, 235, 190, 130, 120, 165, 215, 235, 215, 165, 125, 135, 160]),
    terrain: jungle,
    halfWidth: 12,
    shoulder: 9,
    // Big wheels hardly notice the rough.
    offroad: 0.85,
    handling: { maxSpeed: 37, accel: 19, brake: 42, coast: 9, turnRate: 1.7, grip: 7 },
  },
  {
    id: 'reef',
    name: 'Coral Reef',
    vehicle: 'sub',
    critter: { kind: 'crab', sway: 3 },
    blurb: 'Submarines at the bottom of the sea',
    // The road draws a starfish.
    points: loop([168, 187, 217, 217, 187, 168, 187, 217, 217, 187, 168, 187, 217, 217, 187, 168, 187, 217, 217, 187]),
    terrain: seabed,
    halfWidth: 12,
    shoulder: 8,
    offroad: 0.7,
    handling: { maxSpeed: 35, accel: 17, brake: 32, coast: 7, turnRate: 1.9, grip: 5 },
  },
  {
    id: 'spooky',
    name: 'Spooky Hollow',
    vehicle: 'broom',
    critter: { kind: 'pumpkin', sway: 1.5 },
    blurb: 'Flying brooms on a moonlit night',
    // The road draws a bone.
    points: loop([105, 112, 140, 205, 235, 215, 235, 205, 140, 112, 105, 112, 140, 205, 235, 215, 235, 205, 140, 112]),
    terrain: moor,
    halfWidth: 10,
    shoulder: 8,
    offroad: 0.65,
    handling: { maxSpeed: 41, accel: 25, brake: 45, coast: 9, turnRate: 2.1, grip: 7 },
  },
  {
    id: 'rainbow',
    name: 'Rainbow Skies',
    vehicle: 'plane',
    critter: { kind: 'cloud', sway: 3 },
    blurb: 'Planes on a rainbow above the clouds',
    // The road draws a cloud.
    points: loop(
      [235, 215, 175, 190, 205, 190, 175, 215, 235, 205, 155, 125, 115, 125, 155, 205],
      (a) => 22 * Math.sin(a) + 7 * Math.cos(4 * a),
    ),
    floating: true,
    halfWidth: 12,
    shoulder: 3,
    offroad: 0.8,
    handling: { maxSpeed: 45, accel: 24, brake: 45, coast: 8, turnRate: 2.0, grip: 5.5 },
  },
];

const tracks = new Map();

export function trackFor(level) {
  if (!tracks.has(level.id)) {
    const track = buildTrack(level.points);
    if (!level.floating) for (const p of track.pos) p.y = level.terrain(p.x, p.z);
    tracks.set(level.id, track);
  }
  return tracks.get(level.id);
}
