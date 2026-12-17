/**
 * Lightweight, self-contained Bodymovin v5.7 (Lottie) vector animations
 * color-keyed for KoboTax's Olive (#4F5330) & Bone (#EEE7D7) palette.
 * Uses strict Bodymovin v5.7 keyframe format (with explicit matching-dimension i/o tangents)
 * so lottie-web never extrapolates scale matrices.
 */

const OLIVE_LIGHT: [number, number, number, number] = [0.31, 0.325, 0.188, 1]; // #4F5330
const OLIVE_DARK: [number, number, number, number] = [0.69, 0.725, 0.447, 1]; // #B0B972
const GOLD_LIGHT: [number, number, number, number] = [0.525, 0.424, 0.196, 1]; // #866C32
const GOLD_DARK: [number, number, number, number] = [0.835, 0.749, 0.525, 1]; // #D5BF86

const IDENTITY_GROUP_TRANSFORM = {
  ty: "tr",
  p: { a: 0, k: [0, 0] },
  a: { a: 0, k: [0, 0] },
  s: { a: 0, k: [100, 100] },
  r: { a: 0, k: 0 },
  o: { a: 0, k: 100 },
  sk: { a: 0, k: 0 },
  sa: { a: 0, k: 0 },
};

const EASE_3D_IN = { x: [0.42, 0.42, 0.42], y: [1, 1, 1] };
const EASE_3D_OUT = { x: [0.16, 0.16, 0.16], y: [0, 0, 0] };
const EASE_1D_IN = { x: [0.42], y: [1] };
const EASE_1D_OUT = { x: [0.16], y: [0] };
const LINEAR_1D_IN = { x: [1], y: [1] };
const LINEAR_1D_OUT = { x: [0], y: [0] };

/**
 * 1. Shield Radar Pulse Lottie — crisp transparent pulsing ring + rotating brass arc + steady core dot.
 */
export function buildShieldPulseLottie(isDark: boolean) {
  const primary = isDark ? OLIVE_DARK : OLIVE_LIGHT;
  const accent = isDark ? GOLD_DARK : GOLD_LIGHT;

  return {
    v: "5.7.4",
    fr: 60,
    ip: 0,
    op: 120,
    w: 48,
    h: 48,
    nm: "KoboTaxShieldPulse",
    ddd: 0,
    assets: [],
    layers: [
      {
        ddd: 0,
        ind: 1,
        ty: 4,
        nm: "PulseRingOuter",
        sr: 1,
        ks: {
          o: {
            a: 1,
            k: [
              { t: 0, s: [80], i: EASE_1D_IN, o: EASE_1D_OUT },
              { t: 96, s: [0], i: LINEAR_1D_IN, o: LINEAR_1D_OUT },
              { t: 120, s: [0] },
            ],
          },
          r: { a: 0, k: 0 },
          p: { a: 0, k: [24, 24, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: {
            a: 1,
            k: [
              { t: 0, s: [38, 38, 100], i: EASE_3D_IN, o: EASE_3D_OUT },
              { t: 96, s: [96, 96, 100], i: EASE_3D_IN, o: EASE_3D_OUT },
              { t: 120, s: [96, 96, 100] },
            ],
          },
        },
        shapes: [
          {
            ty: "gr",
            nm: "OuterGroup",
            it: [
              { ty: "el", d: 1, p: { a: 0, k: [0, 0] }, s: { a: 0, k: [38, 38] }, nm: "Ellipse" },
              { ty: "st", c: { a: 0, k: primary }, o: { a: 0, k: 100 }, w: { a: 0, k: 3 }, lc: 2, lj: 2, nm: "Stroke" },
              IDENTITY_GROUP_TRANSFORM,
            ],
          },
        ],
        ip: 0,
        op: 120,
        st: 0,
      },
      {
        ddd: 0,
        ind: 2,
        ty: 4,
        nm: "RotatingArc",
        sr: 1,
        ks: {
          o: { a: 0, k: 95 },
          r: {
            a: 1,
            k: [
              { t: 0, s: [0], i: LINEAR_1D_IN, o: LINEAR_1D_OUT },
              { t: 120, s: [360] },
            ],
          },
          p: { a: 0, k: [24, 24, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          {
            ty: "gr",
            nm: "ArcGroup",
            it: [
              { ty: "el", d: 1, p: { a: 0, k: [0, 0] }, s: { a: 0, k: [24, 24] }, nm: "InnerRing" },
              { ty: "tm", s: { a: 0, k: 0 }, e: { a: 0, k: 68 }, o: { a: 0, k: 0 }, m: 1, nm: "Trim" },
              { ty: "st", c: { a: 0, k: accent }, o: { a: 0, k: 100 }, w: { a: 0, k: 3.2 }, lc: 2, lj: 2, nm: "Stroke" },
              IDENTITY_GROUP_TRANSFORM,
            ],
          },
        ],
        ip: 0,
        op: 120,
        st: 0,
      },
      {
        ddd: 0,
        ind: 3,
        ty: 4,
        nm: "CoreDot",
        sr: 1,
        ks: {
          o: { a: 0, k: 100 },
          r: { a: 0, k: 0 },
          p: { a: 0, k: [24, 24, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: { a: 0, k: [100, 100, 100] },
        },
        shapes: [
          {
            ty: "gr",
            nm: "CoreGroup",
            it: [
              { ty: "el", d: 1, p: { a: 0, k: [0, 0] }, s: { a: 0, k: [10, 10] }, nm: "Core" },
              { ty: "fl", c: { a: 0, k: primary }, o: { a: 0, k: 100 }, r: 1, nm: "Fill" },
              IDENTITY_GROUP_TRANSFORM,
            ],
          },
        ],
        ip: 0,
        op: 120,
        st: 0,
      },
    ],
  };
}

/**
 * 2. Copilot Equalizer Wave Lottie — 3 crisp rounded voice/AI equalizer bars.
 */
export function buildCopilotWaveLottie(isDark: boolean) {
  const primary = isDark ? OLIVE_DARK : OLIVE_LIGHT;
  const accent = isDark ? GOLD_DARK : GOLD_LIGHT;

  const makeBar = (
    ind: number,
    x: number,
    phase: number,
    color: [number, number, number, number]
  ) => {
    const startH = phase === 0 ? 45 : phase === 1 ? 100 : 65;
    const midH = phase === 0 ? 100 : phase === 1 ? 45 : 100;
    return {
      ddd: 0,
      ind,
      ty: 4,
      nm: `Bar${ind}`,
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [x, 24, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [100, startH, 100], i: EASE_3D_IN, o: EASE_3D_OUT },
            { t: 30, s: [100, midH, 100], i: EASE_3D_IN, o: EASE_3D_OUT },
            { t: 60, s: [100, startH, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: "gr",
          nm: `BarGroup${ind}`,
          it: [
            {
              ty: "rc",
              d: 1,
              s: { a: 0, k: [6, 26] },
              p: { a: 0, k: [0, 0] },
              r: { a: 0, k: 3 },
              nm: "Rect",
            },
            { ty: "fl", c: { a: 0, k: color }, o: { a: 0, k: 100 }, r: 1, nm: "Fill" },
            IDENTITY_GROUP_TRANSFORM,
          ],
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
    };
  };

  return {
    v: "5.7.4",
    fr: 60,
    ip: 0,
    op: 60,
    w: 48,
    h: 48,
    nm: "KoboTaxCopilotWave",
    ddd: 0,
    assets: [],
    layers: [
      makeBar(1, 13, 0, primary),
      makeBar(2, 24, 1, accent),
      makeBar(3, 35, 2, primary),
    ],
  };
}
