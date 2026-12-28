import {
  across,
  add,
  bend,
  cross,
  DEG,
  lerp,
  mix,
  mul,
  norm,
  reach,
  sub,
  type V3,
} from "./vec";

/**
 * Every movement is a function of `effort` (0 = relaxed end of the rep,
 * 1 = the end where the working muscle is fully contracted) that returns
 * where each joint is. The mannequin is drawn from those joints.
 *
 * Units are centimetres, the floor is y = 0, the figure is 177 cm tall.
 */

type Pair = readonly [V3, V3];

export type Ellipsoid = {
  /** Centre. */
  c: V3;
  /** Two perpendicular axes. The third axis is x × y. */
  x: V3;
  y: V3;
  /** Radii along x, y and x × y. */
  r: V3;
};

export type Pose = {
  pelvis: V3;
  waist: V3;
  /** Base of the neck. */
  neck: V3;
  head: V3;
  /** Unit vector across the body. Limb 0 of every pair is on this side. */
  side: V3;
  sh: Pair;
  el: Pair;
  /** Centre of the hand. */
  ha: Pair;
  hip: Pair;
  kn: Pair;
  an: Pair;
  toe: Pair;
  /** Kettlebell: where it is gripped, which way the ball hangs, which way the handle bar runs. */
  bell?: { grip: V3; hang: V3; bar: V3 };
  /** The muscles this movement trains, drawn highlighted on top of the body. */
  muscles: Ellipsoid[];
};

export type Camera = {
  /** Degrees around the figure, 0 = straight in front, positive = toward the figure's limb-0 side. */
  azimuth: number;
  /** Degrees above the horizon. */
  elevation: number;
  distance: number;
  target: V3;
};

export type Movement = {
  pose: (effort: number) => Pose;
  /** Push ups start with the arms straight, so their rep starts at effort = 1. */
  startsAtTop: boolean;
  camera: Camera;
};

const UPPER_ARM = 30;
const FOREARM = 29;

/* ---------- muscle helpers ---------- */

/** A muscle lying on a limb bone, `off` cm out from the bone on the side facing `toward`. Radii: along the bone, across it, outward. */
const onBone = (
  from: V3,
  to: V3,
  k: number,
  toward: V3,
  off: number,
  r: V3,
): Ellipsoid => {
  const axis = norm(sub(to, from));
  const out = across(toward, axis);
  return { c: add(mix(from, to, k), mul(out, off)), x: axis, y: cross(out, axis), r };
};

/** A muscle on the trunk. Offsets and radii are: across the body, along the spine, out of the chest (negative = out of the back). */
const onTrunk = (
  centre: V3,
  up: V3,
  side: V3,
  offset: V3,
  r: V3,
): Ellipsoid => {
  const front = norm(cross(side, up));
  const c = add(
    add(add(centre, mul(side, offset[0])), mul(up, offset[1])),
    mul(front, offset[2]),
  );
  return { c, x: side, y: up, r };
};

const frontDelt = (sh: V3, el: V3): Ellipsoid =>
  onBone(sh, el, 0.1, [0, 0.35, 1], 3.4, [7.6, 6.2, 4.3]);
const sideDelt = (sh: V3, el: V3): Ellipsoid =>
  onBone(sh, el, 0.1, [1, 0.7, 0], 3.4, [7.6, 6.2, 4.3]);

const pecs = (waist: V3, neck: V3, side: V3): Ellipsoid[] => {
  const up = norm(sub(neck, waist));
  const chest = mix(waist, neck, 0.56);
  return [1, -1].map((s) =>
    onTrunk(chest, up, side, [s * 9.2, 3.5, 8.4], [9.4, 7.6, 4.4]),
  );
};

/* ---------- standing movements (figure faces +Z) ---------- */

const standing = () => ({
  side: [1, 0, 0] as V3,
  pelvis: [0, 96, 0] as V3,
  waist: [0, 114, 0.5] as V3,
  neck: [0, 146, 0] as V3,
  head: [0, 166.5, 1.5] as V3,
  sh: [
    [19.5, 141.5, 0],
    [-19.5, 141.5, 0],
  ] as Pair,
  hip: [
    [9.2, 92, 0],
    [-9.2, 92, 0],
  ] as Pair,
  kn: [
    [10, 49, 1.5],
    [-10, 49, 1.5],
  ] as Pair,
  an: [
    [10.5, 6.5, -1],
    [-10.5, 6.5, -1],
  ] as Pair,
  toe: [
    [12.5, 3.3, 13],
    [-12.5, 3.3, 13],
  ] as Pair,
});

/** The arm that is not holding the kettlebell just hangs. `s` is +1 for limb 0, -1 for limb 1. */
const hangingArm = (sh: V3, s: number) => {
  const el = reach(sh, [s * 0.13, -1, 0.04], UPPER_ARM);
  return { el, ha: reach(el, [s * 0.07, -1, 0.2], FOREARM) };
};

const shoulderPress = (effort: number): Pose => {
  const b = standing();
  // Kettlebell racked at the shoulder -> locked out overhead.
  const ha = mix([24, 143, 15], [21.5, 199, 2], effort);
  const el = bend(
    b.sh[0],
    ha,
    UPPER_ARM,
    FOREARM,
    mix([0.45, -0.85, 0.3], [0.8, -0.2, 0.5], effort),
  );
  const free = hangingArm(b.sh[1], -1);
  return {
    ...b,
    el: [el, free.el],
    ha: [ha, free.ha],
    bell: {
      grip: ha,
      // The ball rests on the outside of the forearm.
      hang: mix([0.62, -0.75, 0.2], [0.45, -0.85, -0.25], effort),
      bar: [0.3, 0, 1],
    },
    muscles: [frontDelt(b.sh[0], el)],
  };
};

const frontRaise = (effort: number): Pose => {
  const b = standing();
  // Both hands on the handle, swinging on an arc in front of the body.
  const phi = lerp(20, 90, effort) * DEG;
  const grip: V3 = [0, 141.5 - 55.6 * Math.cos(phi), 55.6 * Math.sin(phi)];
  const ha: Pair = [
    [5, grip[1], grip[2]],
    [-5, grip[1], grip[2]],
  ];
  const el: Pair = [
    bend(b.sh[0], ha[0], UPPER_ARM, FOREARM, [1, -0.3, 0]),
    bend(b.sh[1], ha[1], UPPER_ARM, FOREARM, [-1, -0.3, 0]),
  ];
  return {
    ...b,
    el,
    ha,
    bell: { grip, hang: [0, -1, 0], bar: [1, 0, 0] },
    muscles: [frontDelt(b.sh[0], el[0]), frontDelt(b.sh[1], el[1])],
  };
};

const tricepOverhead = (effort: number): Pose => {
  const b = standing();
  // Elbows stay up beside the head; only the forearms move.
  const psi = lerp(196, 96, effort) * DEG;
  const arm = (sh: V3, s: number) => {
    const el = reach(sh, [-s * 0.15, 0.96, 0.22], UPPER_ARM);
    const ha = add(el, [-s * 10.5, 27 * Math.sin(psi), 27 * Math.cos(psi)]);
    return { el, ha };
  };
  const a0 = arm(b.sh[0], 1);
  const a1 = arm(b.sh[1], -1);
  return {
    ...b,
    el: [a0.el, a1.el],
    ha: [a0.ha, a1.ha],
    bell: {
      grip: mix(a0.ha, a1.ha, 0.5),
      hang: mix([0, -1, 0], [0, -0.6, -0.8], effort),
      bar: [1, 0, 0],
    },
    muscles: [
      onBone(b.sh[0], a0.el, 0.5, [0, 0, 1], 3, [11, 4.8, lerp(3.2, 4.2, effort)]),
      onBone(b.sh[1], a1.el, 0.5, [0, 0, 1], 3, [11, 4.8, lerp(3.2, 4.2, effort)]),
    ],
  };
};

const lateralRaise = (effort: number): Pose => {
  const b = standing();
  // Arm swings out to the side, a little in front of the body.
  const dir = (a: number, forward: number): V3 => [
    Math.sin(a) * Math.cos(forward),
    -Math.cos(a),
    Math.sin(a) * Math.sin(forward),
  ];
  const a = lerp(12, 86, effort) * DEG;
  const el = reach(b.sh[0], dir(a, 14 * DEG), UPPER_ARM);
  const ha = reach(el, dir(a - 7 * DEG, 22 * DEG), FOREARM);
  const free = hangingArm(b.sh[1], -1);
  return {
    ...b,
    el: [el, free.el],
    ha: [ha, free.ha],
    bell: { grip: ha, hang: [0, -1, 0], bar: [0.2, 0, 1] },
    muscles: [sideDelt(b.sh[0], el)],
  };
};

const bicepCurl = (effort: number): Pose => {
  const b = standing();
  // Elbow pinned beside the ribs; the forearm swings up to the shoulder.
  const el = reach(b.sh[0], [0.16, -1, 0.05], UPPER_ARM);
  const phi = lerp(12, 148, effort) * DEG;
  const ha = reach(
    el,
    [lerp(0.09, -0.04, effort), -Math.cos(phi), Math.sin(phi)],
    FOREARM,
  );
  const free = hangingArm(b.sh[1], -1);
  return {
    ...b,
    el: [el, free.el],
    ha: [ha, free.ha],
    bell: {
      grip: ha,
      hang: mix([0, -1, 0], [0.25, -0.9, 0.35], effort),
      bar: [1, 0, 0],
    },
    muscles: [
      onBone(b.sh[0], el, 0.55, [0, 0, 1], lerp(3, 4, effort), [
        10,
        4.6,
        lerp(3.2, 4.6, effort),
      ]),
    ],
  };
};

/* ---------- floor movements (body lies along X, head toward +X, face down) ---------- */

const FACE_DOWN: V3 = [0, 0, -1];
/** A left/right pair of joints `half` cm either side of the body's centre line. */
const pair = (p: V3, half: number): Pair => [
  [p[0], p[1], -half],
  [p[0], p[1], half],
];
/** A point `d` cm from `o`, `angle` radians above the floor, heading toward the head. */
const raised = (o: V3, angle: number, d: number): V3 => [
  o[0] + Math.cos(angle) * d,
  o[1] + Math.sin(angle) * d,
  o[2],
];

/** The plank shared by both push ups: a straight line from `pivot` through hips and shoulders, hands planted. */
const plank = (
  pivot: V3,
  tilt: number,
  hipAt: number,
  hands: V3,
): Pick<Pose, "side" | "pelvis" | "waist" | "neck" | "head" | "sh" | "el" | "ha" | "hip" | "muscles"> => {
  const at = (d: number) => raised(pivot, tilt, d);
  const waist = at(hipAt + 22);
  const neck = at(hipAt + 54);
  const sh = pair(at(hipAt + 49.4), 19.5);
  const ha = pair(hands, 24);
  return {
    side: FACE_DOWN,
    pelvis: at(hipAt + 4),
    waist,
    neck,
    head: raised(neck, tilt + 12 * DEG, 20.5),
    sh,
    // Elbows fold back and a little out.
    el: [
      bend(sh[0], ha[0], UPPER_ARM, FOREARM, [-0.8, 0.5, -0.45]),
      bend(sh[1], ha[1], UPPER_ARM, FOREARM, [-0.8, 0.5, 0.45]),
    ],
    ha,
    hip: pair(at(hipAt), 9.2),
    muscles: pecs(waist, neck, FACE_DOWN),
  };
};

const pushUp = (effort: number): Pose => {
  const ankle: V3 = [-84, 10, 0];
  const tilt = lerp(5, 22, effort) * DEG;
  return {
    ...plank(ankle, tilt, 84.6, [46, 4, 0]),
    kn: pair(raised(ankle, tilt, 41.6), 7.5),
    an: pair(ankle, 6.5),
    toe: pair([-88, 3.3, 0], 6.5),
  };
};

const kneePushUp = (effort: number): Pose => {
  const knee: V3 = [-50, 6.5, 0];
  const tilt = lerp(8, 32, effort) * DEG;
  // Lower legs point back and up, feet off the floor.
  const ankle = raised(knee, 162 * DEG, 41.6);
  return {
    ...plank(knee, tilt, 43, [32, 4, 0]),
    kn: pair(knee, 8.5),
    an: pair(ankle, 6.5),
    toe: pair(raised(ankle, 130 * DEG, 12), 6.5),
  };
};

const backUp = (effort: number): Pose => {
  // Hips stay down; the spine curls up from the waist.
  const low = lerp(2, 14, effort) * DEG;
  const high = lerp(5, 38, effort) * DEG;
  const pelvis: V3 = [9, 10.5, 0];
  const waist = raised(pelvis, low, 18);
  const neck = raised(waist, high, 32);
  const head = raised(neck, high + 4 * DEG, 20.5);
  const up: V3 = [Math.cos(high), Math.sin(high), 0];
  const dorsal: V3 = [-Math.sin(high), Math.cos(high), 0];
  const sh = pair(raised(waist, high, 27.5), 19.5);
  // Hands by the ears, elbows out wide.
  const ha = pair(add(add(head, mul(dorsal, 3)), mul(up, -1)), 9.5);
  const pole = (s: number): V3 =>
    add(add([0, 0, s], mul(dorsal, 0.3)), mul(up, 0.15));
  const spine = norm(sub(mix(waist, neck, 0.56), pelvis));
  return {
    side: FACE_DOWN,
    pelvis,
    waist,
    neck,
    head,
    sh,
    el: [
      bend(sh[0], ha[0], UPPER_ARM, FOREARM, pole(-1)),
      bend(sh[1], ha[1], UPPER_ARM, FOREARM, pole(1)),
    ],
    ha,
    hip: pair([7, 9.5, 0], 9.2),
    kn: pair([-36, 7, 0], 9.5),
    an: pair([-77.5, 5.5, 0], 9),
    toe: pair([-89.5, 3.4, 0], 9),
    // The two long muscles either side of the spine.
    muscles: [1, -1].map((s) =>
      onTrunk(
        mix(pelvis, mix(waist, neck, 0.56), 0.5),
        spine,
        FACE_DOWN,
        [s * 5.6, 0, -6.6],
        [4.3, 19, 3.3],
      ),
    ),
  };
};

/* ---------- registry ---------- */

export const MOVEMENTS = {
  pushUp: {
    pose: pushUp,
    startsAtTop: true,
    camera: { azimuth: 35, elevation: 9, distance: 450, target: [0, 32, 0] },
  },
  kneePushUp: {
    pose: kneePushUp,
    startsAtTop: true,
    camera: { azimuth: 35, elevation: 9, distance: 450, target: [-12, 32, 0] },
  },
  shoulderPress: {
    pose: shoulderPress,
    startsAtTop: false,
    camera: { azimuth: 22, elevation: 6, distance: 560, target: [4, 101, 0] },
  },
  frontRaise: {
    pose: frontRaise,
    startsAtTop: false,
    camera: { azimuth: 52, elevation: 6, distance: 500, target: [0, 90, 14] },
  },
  tricepOverhead: {
    pose: tricepOverhead,
    startsAtTop: false,
    camera: { azimuth: 58, elevation: 6, distance: 560, target: [0, 103, -2] },
  },
  backUp: {
    pose: backUp,
    startsAtTop: false,
    camera: { azimuth: 24, elevation: 22, distance: 450, target: [0, 22, 0] },
  },
  lateralRaise: {
    pose: lateralRaise,
    startsAtTop: false,
    camera: { azimuth: 18, elevation: 6, distance: 500, target: [14, 90, 0] },
  },
  bicepCurl: {
    pose: bicepCurl,
    startsAtTop: false,
    camera: { azimuth: 55, elevation: 6, distance: 500, target: [4, 90, 6] },
  },
} satisfies Record<string, Movement>;

export type MovementId = keyof typeof MOVEMENTS;
