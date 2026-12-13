import assert from "node:assert/strict";
import test from "node:test";
import { BRUSH_WIDTH, hasSeparatedDigits } from "../src/components/interactive/prepareDigit.ts";

// Each entry represents the sum of pixel opacities in one canvas column.
const band = (width, ink = 0) => Array(width).fill(ink);
const separated = (height, ...bands) =>
  hasSeparatedDigits(Float64Array.from(bands.flat()), height);

test("accepts a narrow digit and ignores isolated taps on either side", () => {
  const one = band(BRUSH_WIDTH, 140);
  const dot = band(BRUSH_WIDTH, BRUSH_WIDTH);
  assert.equal(separated(140, one), false);
  assert.equal(separated(140, dot, band(60), one, band(60), dot), false);
});

test("measures gaps relative to drawing size, even with faint noise", () => {
  const pair = (height, gap) =>
    separated(height, band(BRUSH_WIDTH, height), band(gap, 0.5), band(60, height / 2));
  assert.equal(pair(100, 12), true);
  assert.equal(pair(200, 12), false);
  assert.equal(pair(200, 24), true);
  assert.equal(pair(100, 0), false);
});

test("detects three groups including a thin first digit", () => {
  assert.equal(separated(150,
    band(BRUSH_WIDTH, 125), band(25), band(65, 60), band(25), band(60, 65)
  ), true);
});
