export const hall = {
  halfWidth: 3.25, height: 6.35, length: 65, start: -15, eye: 1.65,
  first: 4.55, pitch: 4.9, centre: 2.2, projection: 0.135,
  lens: 58, phoneLens: 69, seconds: 1.48, damping: 10.5, pixelsPerMetre: 148,
};

export const lighting = {
  trackX: 1.62, warm: [1, 0.625, 0.33], intensity: 131, exposure: 1,
  haze: [0.003, 0.005, 0.011],
  reveal(progress: number) {
    const t = Math.min(1, Math.max(0, (progress - 0.23) / 0.77));
    return t * t * t * (4 - 3 * t);
  },
};

export const divisions = [11.9, 21.7, 41.3, 51.1, 60.9];
export const garden = { start: 22.55, end: 40.45, center: 31.5, top: 4.88 };
export const plaque = { width: .248, height: .108, drop: .169, columns: 6, rows: 4 };

export type Side = -1 | 1;
export type Exhibition = {
  id: string;
  side: Side;
  width: number;
  height: number;
  depth: number;
  normal: [number, number, number];
  position: [number, number, number];
  lamp: [number, number, number];
};

// Permanent inventory keys are independent of the hanging order.
export const hangs = [
  ["L01", 1.64, 2.14, "R01", 2.16, 1.78],
  ["L02", 2.32, 1.55, "R02", 1.47, 2.08],
  ["L03", 1.68, 1.68, "R03", 1.86, 1.86],
  ["L04", 1.49, 2.0,  "R04", 2.62, 1.76],
  ["L05", 2.55, 2.12, "R05", 1.48, 1.9],
  ["L06", 1.42, 1.91, "R06", 1.66, 1.66],
  ["L07", 1.78, 1.78, "R07", 2.25, 1.5],
  ["L08", 2.24, 1.62, "R08", 1.65, 2.26],
  ["L09", 1.6, 2.15,  "R09", 1.76, 1.76],
  ["L10", 1.71, 1.71, "R10", 2.46, 1.71],
  ["L11", 2.44, 1.63, "R11", 1.48, 1.98],
  ["L12", 1.89, 2.28, "R12", 1.9, 2.28],
] as const;

// Optical centre of the tilted can, shared by the beam and its geometry.
export const fixture = { pivot: hall.height-.245, lensOffset: .156 };
const tilt = Math.atan2(hall.halfWidth-hall.projection-lighting.trackX,fixture.pivot-hall.centre);
export const optic = {
  x: lighting.trackX+Math.sin(tilt)*fixture.lensOffset,
  y: fixture.pivot-Math.cos(tilt)*fixture.lensOffset,
};

export const frames: Exhibition[] = hangs.flatMap(([l, lw, lh, r, rw, rh], i) => {
  const depth = hall.first + i * hall.pitch;
  function hang(side: Side, id: string, width: number, height: number): Exhibition {
    return {
      id, side, width, height, depth,
      normal: [-side, 0, 0],
      position: [side * (hall.halfWidth - hall.projection), hall.centre, -depth],
      lamp: [side * optic.x, optic.y, -depth],
    };
  }
  return [hang(-1, l, lw, lh), hang(1, r, rw, rh)];
});

export function lens(aspect: number) {
  const fov = hall.lens + (hall.phoneLens - hall.lens) * Math.max(0, Math.min(1, (1.2 - aspect) / 0.75));
  const vertical = Math.tan(fov * Math.PI / 360);
  const horizontal = vertical * aspect;
  // Extend the entrance behind the normal starting line for narrow phone screens.
  const start = Math.max(hall.start + 0.5, Math.min(0, hall.first - 3.66 / horizontal));
  const finish = hall.length - Math.min(9, Math.max(4.45, 1.85 / horizontal));
  return { fov, vertical, horizontal, start, finish };
}

export type Inspection = Pick<Exhibition, "depth" | "normal" | "position" | "side" | "width" | "height">;

export function focusPose(frame: Inspection, aspect: number) {
  const { horizontal, vertical } = lens(aspect);
  const distance = Math.max(frame.width / (1.46 * horizontal), frame.height / (1.36 * vertical));
  const safe = Math.min(distance, 2 * hall.halfWidth - 2 * hall.projection - 0.45);
  return {
    x: frame.position[0] + frame.normal[0] * safe,
    y: frame.position[1], z: frame.position[2],
    yaw: -frame.side * Math.PI / 2,
    fov: Math.atan(vertical * distance / safe) * 360 / Math.PI,
  };
}
