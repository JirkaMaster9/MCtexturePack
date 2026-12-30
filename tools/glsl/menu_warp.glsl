vec3 menuScene(vec2 uv, float turn) { // flying through hyperspace
    vec2 p = uv - 0.06 * vec2(cos(turn * TAU * 2.0), sin(turn * TAU * 3.0));
    float r = length(p) + 0.0001, a = atan(p.y, p.x) / TAU + 0.5;
    vec3 c = mix(vec3(0.02, 0.03, 0.12), vec3(0.0, 0.0, 0.02), smoothstep(0.0, 0.8, r));
    for (int k = 0; k < 4; k++) {
        float n = 90.0 + 70.0 * float(k), s = floor(a * n), h = mnHash(vec2(s, float(k) * 7.0)), g = mnHash(vec2(s, float(k) * 7.0 + 3.0));
        float at = fract(h - turn * floor(120.0 + 120.0 * g)), far = 0.03 / (at + 0.03) - 0.02;             // comes closer, then starts again
        float len = 0.05 + 0.35 * far, x = (r - far) / len;
        float w = abs(fract(a * n) - 0.5) * r * TAU / n * 1.6;
        float line = step(0.0, x) * smoothstep(1.0, 0.0, x) * smoothstep(0.0035, 0.0008, w) * step(0.35, g);
        c += mix(vec3(0.35, 0.65, 1.4), mix(vec3(1.0, 0.45, 1.4), vec3(1.3), step(0.85, g)), step(0.6, g)) * line * smoothstep(0.02, 0.25, r) * 1.6;
    }
    float swirl = mnFbm(vec2(a * 6.0 > 3.0 ? 6.0 - a * 6.0 : a * 6.0, 0.25 / r + turn * 60.0));
    c += mix(vec3(0.1, 0.25, 0.9), vec3(0.6, 0.15, 0.9), swirl) * swirl * swirl * smoothstep(0.75, 0.05, r) * 0.7;
    return c + vec3(0.75, 0.9, 1.3) * exp(-r * 22.0) * 1.6;
}
