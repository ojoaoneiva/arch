/**
 * The eight people of the entourage (M10.27), drawn from their joints: own figures, made here.
 * Millimetres from between the feet, y up, a person of 1.70 m; walkers go to the right. From
 * above, a person is a head over the shoulders, facing +x.
 */
import type { EntourageFigure } from "@grafita/core";
import type { Ring } from "@grafita/geometry";
import { ellipse, limb, mirroredPart, movedPart, panel, silhouette } from "./body.ts";
import type { Figure } from "./figure.ts";

const leg = limb([70, 900, 88], [88, 480, 60], [92, 90, 42], [100, 38, 34], [128, 32, 30]);
const arm = limb([185, 1370, 48], [232, 1090, 38], [222, 850, 32]);
const head = [ellipse(0, 1592, 88, 112), ...limb([0, 1490, 50], [0, 1420, 62])];
const trunk = panel([-190, 1405], [-135, 1090], [-160, 880], [160, 880], [135, 1090], [190, 1405]);

const standing: Ring[] = [
  ...head,
  trunk,
  ...limb([-150, 1390, 40], [150, 1390, 40]),
  ...leg,
  ...mirroredPart(leg),
  ...arm,
  ...mirroredPart(arm),
];

/** In a dress, the weight on one leg, a hand on the hip. */
const waiting: Ring[] = [
  ellipse(8, 1560, 84, 108),
  ellipse(8, 1640, 52, 46),
  ...limb([4, 1460, 44], [0, 1390, 54]),
  panel([-155, 1370], [-105, 1090], [-185, 640], [170, 640], [105, 1090], [155, 1370]),
  ...limb([-120, 1355, 38], [120, 1355, 38]),
  ...limb([-60, 700, 62], [-55, 420, 50], [-50, 80, 34], [-72, 30, 28]),
  ...limb([60, 700, 62], [82, 420, 50], [105, 80, 34], [150, 30, 26]),
  ...limb([150, 1345, 42], [275, 1140, 34], [120, 1010, 30]),
  ...limb([-150, 1345, 42], [-195, 1090, 34], [-190, 850, 28]),
];

const walking: Ring[] = [
  ellipse(42, 1600, 96, 112),
  ...limb([24, 1490, 52], [10, 1400, 66]),
  ...limb([5, 1340, 122], [0, 1100, 104], [-5, 930, 116]),
  ...limb([10, 900, 92], [150, 500, 62], [250, 105, 40], [272, 62, 36], [360, 60, 24]),
  ...limb([-10, 900, 92], [-60, 490, 62], [-290, 165, 40], [-318, 128, 34], [-262, 40, 24]),
  ...limb([0, 1360, 50], [-150, 1110, 40], [-150, 860, 32]),
  ...limb([10, 1360, 48], [120, 1100, 38], [270, 950, 32]),
];

/** A coat to the knees and a bag on the shoulder. */
const strolling: Ring[] = [
  ellipse(34, 1575, 92, 110),
  ellipse(-52, 1560, 44, 62),
  ...limb([18, 1470, 46], [6, 1390, 58]),
  panel([-120, 1390], [-120, 1080], [-215, 560], [205, 560], [115, 1080], [130, 1390]),
  ...limb([-70, 1370, 48], [80, 1370, 48]),
  ...limb([60, 600, 60], [130, 420, 52], [205, 95, 34], [228, 52, 30], [312, 50, 20]),
  ...limb([-60, 600, 60], [-120, 420, 52], [-255, 150, 34], [-278, 112, 30], [-226, 34, 20]),
  ...limb([20, 1350, 44], [95, 1110, 36], [220, 1010, 30]),
  panel([-250, 1000], [-262, 720], [-40, 720], [-60, 1000]),
  ...limb([-150, 1000, 12], [-60, 1370, 12]),
];

/** Sitting on a seat 450 mm high, turned to the right. */
const sitting: Ring[] = [
  ellipse(-60, 1180, 94, 112),
  ...limb([-78, 1070, 50], [-95, 990, 62]),
  ...limb([-110, 920, 116], [-120, 700, 106], [-110, 545, 104]),
  ...limb([-100, 540, 92], [330, 520, 66], [360, 90, 42], [372, 48, 34], [470, 44, 24]),
  ...limb([-95, 950, 48], [0, 720, 38], [215, 640, 32]),
];

/** Looking at a phone. */
const phone: Ring[] = [
  ellipse(40, 1580, 94, 110),
  ...limb([10, 1480, 50], [-10, 1400, 62]),
  ...limb([-20, 1340, 118], [-15, 1100, 104], [-10, 920, 116]),
  ...limb([-35, 890, 92], [-40, 480, 62], [-55, 90, 42], [-50, 40, 34], [40, 36, 26]),
  ...limb([25, 890, 88], [70, 490, 60], [60, 90, 40], [68, 40, 34], [160, 36, 26]),
  ...limb([-5, 1350, 50], [40, 1090, 40], [230, 1230, 32]),
  panel([215, 1215], [255, 1205], [290, 1335], [250, 1345]),
];

const child: Ring[] = [
  ellipse(0, 1010, 92, 106),
  ...limb([0, 910, 40], [0, 860, 48]),
  panel([-125, 860], [-108, 640], [-130, 520], [130, 520], [108, 640], [125, 860]),
  ...limb([-95, 845, 32], [95, 845, 32]),
  ...limb([58, 540, 66], [64, 280, 46], [66, 62, 32], [90, 28, 26]),
  ...limb([-58, 540, 66], [-64, 280, 46], [-66, 62, 32], [-90, 28, 26]),
  ...limb([118, 835, 34], [190, 680, 27], [270, 560, 24]),
  ...limb([-118, 835, 34], [-160, 660, 27], [-150, 500, 24]),
];

const pair: Ring[] = [...movedPart(waiting, -300, 0.97), ...movedPart(standing, 300, 1.03)];

const SIDE: Readonly<Record<EntourageFigure, readonly Ring[]>> = {
  standing,
  waiting,
  walking,
  strolling,
  sitting,
  phone,
  pair,
  child,
};

const shoulders = (x: number, y: number, k = 1): Ring => ellipse(x, y, 125 * k, 235 * k);
const crown = (x: number, y: number, k = 1): Ring => ellipse(x + 25 * k, y, 105 * k, 92 * k);
const feet = [...limb([60, 90, 45], [260, 85, 38]), ...limb([-240, -90, 40], [-60, -85, 45])];

/** Shoulders, legs and arms, then the heads over them. */
const TOP: Readonly<Record<EntourageFigure, readonly [readonly Ring[], readonly Ring[]]>> = {
  standing: [[shoulders(0, 0)], [crown(0, 0)]],
  waiting: [[shoulders(0, 0, 0.94)], [crown(0, 0, 0.94)]],
  walking: [[shoulders(0, 0), ...feet], [crown(0, 0)]],
  strolling: [[shoulders(0, 0, 0.96), ...feet], [crown(0, 0, 0.96)]],
  sitting: [
    [
      shoulders(-90, 0),
      ...limb([-60, 95, 70], [330, 90, 52]),
      ...limb([-60, -95, 70], [330, -90, 52]),
    ],
    [crown(-90, 0)],
  ],
  phone: [
    [shoulders(0, 0), ...limb([0, 200, 45], [230, 40, 32]), ...limb([0, -200, 45], [230, -40, 32])],
    [crown(0, 0)],
  ],
  pair: [
    [shoulders(0, 290), shoulders(0, -290, 0.94)],
    [crown(0, 290), crown(0, -290, 0.94)],
  ],
  child: [[shoulders(0, 0, 0.68)], [crown(0, 0, 0.8)]],
};

const known = new Map<string, Figure>();

/** A person from the side (facing the viewer or walking to the right) or from above. */
export const personDrawing = (figure: EntourageFigure, angle: "side" | "top"): Figure => {
  const key = `${figure}:${angle}`;
  const ready = known.get(key);
  if (ready !== undefined) return ready;
  const made = angle === "top" ? silhouette(...TOP[figure]) : silhouette(SIDE[figure]);
  known.set(key, made);
  return made;
};
