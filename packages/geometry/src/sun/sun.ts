/**
 * Where the sun is (M2.7 sun study), with the classic astronomical approximation, good to about
 * a degree, which is enough to see shadows in a house (not for energy simulation).
 *
 * Geometry notes:
 * - Declination δ (how far north of the equator the sun is that day):
 *   δ ≈ 23.44° · sin(2π · (284 + day) / 365).
 * - Hour angle H: 15° per hour from solar noon (negative in the morning).
 * - Altitude: sin(alt) = sin φ · sin δ + cos φ · cos δ · cos H, with φ the latitude.
 * - Azimuth from north, clockwise: atan2(sin H, cos H · sin φ − tan δ · cos φ) + 180°.
 * - On the plan, north is the +Y axis turned counter-clockwise by the project's `north` angle,
 *   and east is north turned a quarter turn clockwise.
 */
import { vec3, type Vec3 } from "@grafita/core";

const DEG = Math.PI / 180;

export interface SunMoment {
  /** Day of the year, 1 to 365. */
  readonly day: number;
  /** Local solar time in hours, 0 to 24 (12 = solar noon). */
  readonly hour: number;
}

export interface SunPosition {
  readonly altitude: number;
  /** Radians from north, clockwise. */
  readonly azimuth: number;
}

export const sunPosition = (latitudeDeg: number, moment: SunMoment): SunPosition => {
  const phi = latitudeDeg * DEG;
  const delta = 23.44 * DEG * Math.sin((2 * Math.PI * (284 + moment.day)) / 365);
  const h = (moment.hour - 12) * 15 * DEG;
  const sinAlt = Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(h);
  const altitude = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const south = Math.atan2(
    Math.sin(h),
    Math.cos(h) * Math.sin(phi) - Math.tan(delta) * Math.cos(phi),
  );
  const azimuth = (south + Math.PI) % (2 * Math.PI);
  return { altitude, azimuth };
};

/** Unit vector from the model towards the sun, in model axes (Z up). */
export const sunDirection = (position: SunPosition, north: number): Vec3 => {
  const northX = -Math.sin(north);
  const northY = Math.cos(north);
  const eastX = northY;
  const eastY = -northX;
  const horizontal = Math.cos(position.altitude);
  const sa = Math.sin(position.azimuth);
  const ca = Math.cos(position.azimuth);
  return vec3(
    horizontal * (sa * eastX + ca * northX),
    horizontal * (sa * eastY + ca * northY),
    Math.sin(position.altitude),
  );
};
