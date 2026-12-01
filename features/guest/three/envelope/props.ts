/**
 * Pearl strands and rose petals on the satin, in Figma render px (Heirloom
 * Lace "Default" frames: mobile 184:3388, desktop 184:4007). Templates turn
 * them on or off and colour them (themes.ts → props).
 */
import type { Pt } from "../../lib/openingGeometry";

export type PropsLayout = {
  pearls: Pt[][];
  pearlR: number;
  /** [x, y, size, rotation°] */
  petals: [number, number, number, number][];
};

export const PROPS: Record<"portrait" | "wide", PropsLayout> = {
  portrait: {
    pearls: [
      [
        [215, -40],
        [208, 40],
        [185, 110],
        [150, 170],
        [100, 220],
        [40, 255],
        [-40, 280],
      ],
      [
        [920, 1320],
        [864, 1345],
        [800, 1390],
        [740, 1432],
        [690, 1475],
        [655, 1540],
        [640, 1600],
      ],
    ],
    pearlR: 12,
    petals: [
      [85, 112, 150, -28],
      [62, 322, 128, 18],
      [825, 1236, 150, 205],
      [738, 1352, 118, 160],
    ],
  },
  wide: {
    pearls: [
      [
        [176, -40],
        [160, 30],
        [120, 92],
        [62, 150],
        [0, 225],
        [-40, 250],
      ],
      [
        [-40, 505],
        [0, 520],
        [70, 560],
        [128, 630],
        [150, 720],
        [128, 820],
        [100, 900],
      ],
      [
        [1370, -40],
        [1395, 20],
        [1450, 70],
        [1536, 110],
        [1580, 125],
      ],
      [
        [1580, 420],
        [1536, 432],
        [1484, 482],
        [1466, 560],
        [1490, 650],
        [1536, 700],
        [1580, 715],
      ],
    ],
    pearlR: 10.5,
    petals: [
      [52, 92, 118, -35],
      [48, 368, 108, 20],
      [1502, 190, 112, 150],
      [1440, 728, 108, 200],
      [1490, 20, 96, 120],
    ],
  },
};
