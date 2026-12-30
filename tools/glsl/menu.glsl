// The menu has no clock, but its camera turns once in a while: turn runs from 0 to 1 and every
// motion below fits a whole number of times into it, so nothing jumps.
const float TAU = 6.2831853;
float mnHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float mnNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mnHash(i), mnHash(i + vec2(1, 0)), f.x), mix(mnHash(i + vec2(0, 1)), mnHash(i + vec2(1)), f.x), f.y);
}
float mnFbm(vec2 p) { return 0.5 * mnNoise(p) + 0.28 * mnNoise(p * 2.1 + 5.2) + 0.15 * mnNoise(p * 4.3 + 1.7) + 0.07 * mnNoise(p * 8.7 + 3.1); }
