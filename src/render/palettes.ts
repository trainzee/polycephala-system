
export type RGB = [number, number, number];

export interface Palette {
  name: string;
  stops: RGB[];
}

export const MAX_PALETTE_STOPS = 8;

export const PALETTES: Palette[] = [
  { name: 'zorgPurple', stops: [[0, 0, 0], [0, 0, 0], [0.07, 0.18, 0.38], [1., 0., 0.56], [0.58, 1., 0.2]] },
  { name: 'orangeBlue', stops: [[0, 0, 0], [0, 0, 0], [0.1, 0.2, 0.4], [0.0, 0.5, 0.6], [0.8, 0.4, 0.2], [0.9, 0.6, 0.3], [1.0, 0.9, 0.0]] },
  { name: 'mono',   stops: [[0, 0, 0], [1, 1, 1]] },
  { name: 'fire',   stops: [[0, 0, 0], [0.30, 0.05, 0.00], [0.90, 0.40, 0.10], [1.00, 0.90, 0.40], [1, 1, 1]] },
  { name: 'cyan',   stops: [[0, 0, 0], [0.00, 0.20, 0.30], [0.10, 0.60, 0.80], [0.60, 1.00, 1.00]] },
  { name: 'purple', stops: [[0, 0, 0], [0.07, 0.05, 0.20], [0.60, 0.10, 0.50], [1.00, 0.70, 0.90]] },
  { name: 'arctic', stops: [[0, 0, 0], [0.00, 0.10, 0.30], [0.40, 0.80, 1.00], [0.85, 0.96, 1.00]] },
  { name: 'leafyGreen', stops: [[0, 0, 0], [0.07, 0.16, 0.07], [0.19, 0.34, 0.17], [0.3, 0.46, 0.17], [0.56, 0.66, 0.33], [0.92, 0.95, 0.61]] },
  { name: 'deepSea', stops: [[0, 0, 0], [0.05, 0.1, 0.16], [0.1, 0.14, 0.23], [0.25, 0.35, 0.46], [0.46, 0.55, 0.66], [0.87, 0.88, 0.86]] },
  { name: 'darkMysterious', stops: [[0, 0, 0], [0.09, 0.08, 0.15], [0.23, 0.09, 0.18], [0.36, 0.08, 0.18], [0.48, 0.09, 0.18], [0.06, 0.05, 0.10]] },
  { name: 'chocolateSunset', stops: [[0, 0, 0], [0.87, 0.83, 0.54], [0.79, 0.56, 0.45], [0.55, 0.26, 0.23], [0.31, 0.09, 0.18], [0.19, 0.39, 0.15]] },
  { name: 'pastelLavender', stops: [[0, 0, 0], [0.39, 0.65, 0.74], [0.56, 0.65, 0.76], [0.67, 0.65, 0.78], [0.84, 0.72, 0.83], [0.95, 0.79, 0.87]] },
  { name: 'circleTest', stops: [[0, 0, 0], [0.31, 0.47, 0.31], [0.79, 0.83, 0.76], [0.60, 0.70, 0.56], [0.97, 0.95, 0.95], [0.88, 0.78, 0.46]] },
];

export function getPalette(name: string): Palette {
  return PALETTES.find(p => p.name === name) ?? PALETTES[0];
}

export function packPalette(palette: Palette, out: Float32Array): number {
  const last = palette.stops[palette.stops.length - 1];
  for (let i = 0; i < MAX_PALETTE_STOPS; i++) {
    const stop = i < palette.stops.length ? palette.stops[i] : last;
    out[i * 3 + 0] = stop[0];
    out[i * 3 + 1] = stop[1];
    out[i * 3 + 2] = stop[2];
  }
  return palette.stops.length;
}
