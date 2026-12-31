import type { SkyStops } from '@core/theme/atmosphere';

const NOISE = `
// 1 below the first edge, 0 above the second. A smoothstep with reversed edges is undefined.
float fade(float near, float far, float x) { return 1.0 - smoothstep(near, far, x); }
float hash(float2 p) {
  float3 q = fract(float3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1, 0)), f.x),
             mix(hash(i + float2(0, 1)), hash(i + float2(1, 1)), f.x), f.y);
}
`;

/** Gradient, stars, sun or moon, cloud, sheet lightning, and 1.5% film grain that hides banding. */
export const SKY_SHADER = `
uniform float2 uSize;
uniform float uTime;
uniform float3 uStops[5];
uniform float2 uBody;
uniform float uBodyOpacity;
uniform float uMoon;
uniform float uClouds;
uniform float uStars;
uniform float uLightning;
uniform float2 uParallax;
${NOISE}
float3 gradient(float y) {
  float3 c = mix(uStops[0], uStops[1], saturate(y / 0.28));
  c = mix(c, uStops[2], saturate((y - 0.28) / 0.27));
  c = mix(c, uStops[3], saturate((y - 0.55) / 0.25));
  return mix(c, uStops[4], saturate((y - 0.8) / 0.2));
}
float star(float2 p, float cell, float density) {
  float2 id = floor(p / cell);
  float r = hash(id);
  if (r > density) return 0.0;
  float2 at = (id + 0.2 + 0.6 * float2(hash(id + 7.0), hash(id + 13.0))) * cell;
  float twinkle = 0.65 + 0.35 * sin(uTime * (0.6 + 2.0 * r / density) + 40.0 * r);
  return twinkle * fade(0.2, 1.3, distance(p, at));
}
half4 main(float2 p) {
  float2 uv = p / uSize;
  float3 color = gradient(uv.y);

  if (uStars > 0.0) {
    float2 q = p + uParallax * 0.4;
    float s = star(q, 34.0, 0.22) + 0.6 * star(q + 90.0, 21.0, 0.16);
    color += s * uStars * fade(0.2, 0.85, uv.y);
  }
  if (uBodyOpacity > 0.0) {
    float2 m = p - uBody - uParallax * 0.7;
    float d = length(m);
    float3 tint = mix(float3(1.0, 0.93, 0.78), float3(0.86, 0.90, 1.0), uMoon);
    float glow = 0.42 * exp(-d / 34.0) + 0.14 * exp(-d / 120.0);
    color = mix(color, tint, glow * uBodyOpacity * mix(1.0, 0.6, uMoon));
    float disc = fade(18.5, 20.0, d);
    float seas = fade(2.0, 9.0, distance(m, float2(-5, -4))) + fade(1.0, 7.0, distance(m, float2(6, 3)));
    float shade = 1.0 - uMoon * 0.12 * seas;
    color = mix(color, tint * shade, disc * uBodyOpacity);
  }
  if (uClouds > 0.0) {
    float2 q = (p + uParallax) / uSize.x * float2(2.2, 4.4) + float2(uTime * 0.012, 0.0);
    float n = 0.55 * noise(q) + 0.3 * noise(q * 2.1 + 5.0) + 0.15 * noise(q * 4.3 + 9.0);
    float body = smoothstep(0.42, 0.85, n) * fade(0.25, 1.0, uv.y);
    color = mix(color, mix(uStops[4], uStops[3], 0.4), 0.34 * body * uClouds);
  }
  if (uLightning > 0.0) {
    // One flash or none in each 6 s slot. That is far below the 3 per second safety limit.
    float slot = floor(uTime / 6.0);
    float t = uTime - slot * 6.0 - 4.0 * hash(float2(slot, 3.0));
    float flash = step(0.45, hash(float2(slot, 9.0))) * step(0.0, t) * exp(-max(t, 0.0) * 5.0);
    float2 at = float2(uSize.x * hash(float2(slot, 5.0)), uSize.y * 0.45);
    float reach = exp(-distance(p, at) / (uSize.x * 0.55));
    color += float3(0.75, 0.8, 1.0) * 0.3 * flash * reach * uLightning;
  }
  color += (hash(p + fract(uTime) * 61.0) - 0.5) * 0.015;
  return half4(half3(color), 1.0);
}
`;

/** Rain and snow in three depths. The near layer is larger, faster and moves more with the phone. */
export const PARTICLE_SHADER = `
uniform float2 uSize;
uniform float uTime;
uniform float uRain;
uniform float uSnow;
uniform float2 uParallax;
${NOISE}
float rain(float2 p, float depth) {
  float scale = mix(1.0, 0.45, depth);
  float2 q = (p + uParallax * (1.0 - depth)) / scale;
  q.x += q.y * 0.08;
  float column = floor(q.x / 15.0);
  float speed = 760.0 + 260.0 * hash(float2(column, depth * 9.0));
  float y = q.y - uTime * speed + 900.0 * hash(float2(column, 2.0));
  float2 id = float2(column, floor(y / 230.0));
  if (hash(id + depth * 31.0) > 0.42) return 0.0;
  float along = fract(y / 230.0);
  float across = abs(fract(q.x / 15.0) - 0.5) * 15.0;
  float streak = smoothstep(0.0, 0.14, along) * fade(0.14, 0.16, along);
  return streak * fade(0.2, 0.9, across) * mix(0.42, 0.16, depth);
}
float snow(float2 p, float depth) {
  float cell = mix(74.0, 34.0, depth);
  float2 q = p + uParallax * (1.0 - depth);
  q.y -= uTime * mix(46.0, 18.0, depth);
  float row = floor(q.y / cell);
  q.x += 10.0 * sin(uTime * 0.5 + row) + cell * hash(float2(row, depth));
  float2 id = floor(q / cell);
  if (hash(id + depth * 17.0) > 0.6) return 0.0;
  float2 at = (id + 0.25 + 0.5 * float2(hash(id + 3.0), hash(id + 11.0))) * cell;
  float size = mix(3.4, 1.3, depth);
  return fade(size * 0.25, size, distance(q, at)) * mix(0.9, 0.5, depth);
}
half4 main(float2 p) {
  float a = 0.0;
  if (uRain > 0.0) a += uRain * (rain(p, 0.0) + rain(p, 0.5) + rain(p, 1.0));
  if (uSnow > 0.0) a += uSnow * (snow(p, 0.0) + snow(p, 0.5) + snow(p, 1.0));
  a = min(a, 0.9);
  return half4(half(a));
}
`;

/** Five colours as one list of numbers from 0 to 1, for `uStops`. */
export function stopUniform(stops: SkyStops): number[] {
  'worklet';
  return stops.flatMap((color) => color.map((channel) => channel / 255));
}
