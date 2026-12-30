vec3 menuScene(vec2 uv, float turn) { // snowy night with northern lights
    vec3 c = mix(vec3(0.05, 0.16, 0.30), vec3(0.008, 0.015, 0.06), smoothstep(-0.2, 0.45, uv.y));
    vec2 st = uv * 64.0; float sh = mnHash(floor(st)); c += vec3(0.8, 0.9, 1.0) * step(0.98, sh) * step(length(fract(st) - 0.5), 0.2);
    for (int i = 0; i < 3; i++) { float k = float(i), b = 0.10 + 0.10 * k + 0.07 * sin(uv.x * (3.0 + k) + turn * TAU * (2.0 + k) + k * 2.0) + 0.03 * sin(uv.x * 9.0 - turn * TAU * 5.0), d = uv.y - b; c += mix(vec3(0.08, 1.0, 0.55), vec3(0.45, 0.25, 1.1), clamp(d * 4.0, 0.0, 1.0)) * smoothstep(-0.015, 0.02, d) * exp(-max(d, 0.0) * 8.0) * (0.30 + 0.4 * mnNoise(vec2(uv.x * 26.0 + k * 9.0, sin(turn * TAU * 3.0) * 2.0))); }
    for (int i = 0; i < 4; i++) { // hills with spruces
        float k = float(i), w = 70.0 - 12.0 * k, x = floor(uv.x * w), hill = -0.10 - 0.10 * k + 0.16 * floor(mnNoise(vec2(x * 0.055 + turn * 0.0, k * 5.0)) * 10.0) / 10.0;
        float tw = uv.x * (9.0 - 1.5 * k) + k * 3.3, th = mnHash(vec2(floor(tw), k)), size = (0.07 + 0.09 * th) * (0.6 + 0.35 * k), y = uv.y - (-0.12 - 0.10 * k + 0.05);
        float part = fract((size - y) / size * 3.0) * 0.55 + (size - y) / size * 0.45, trunk = step(abs(fract(tw) - 0.5), 0.40 * part * step(0.0, y) * step(y, size));
        vec3 snow = mix(vec3(0.20, 0.38, 0.55), vec3(0.62, 0.76, 0.92), k / 3.0);
        if (th > 0.35 && trunk > 0.5 && y > 0.0 && y < size) c = mix(vec3(0.03, 0.10, 0.14), snow, step(part, 0.42));
        if (uv.y < hill) c = snow * (0.55 + 0.45 * smoothstep(0.12, 0.0, hill - uv.y));
    }
    vec2 h = floor((uv - vec2(-0.42, -0.30)) * 130.0) / 130.0;  // hut with a warm window
    if (abs(h.x) < 0.075 && h.y > 0.0 && h.y < 0.085) c = vec3(0.13, 0.07, 0.05) + 0.02 * step(0.5, fract(h.y * 65.0)); if (h.y >= 0.085 && h.y < 0.15 && abs(h.x) < 0.095 - (h.y - 0.085)) c = vec3(0.75, 0.86, 1.0) * (0.75 + h.y);
    if (abs(abs(h.x) - 0.035) < 0.016 && h.y > 0.030 && h.y < 0.062) c = vec3(1.6, 0.95, 0.35) * (0.9 + 0.1 * sin(turn * TAU * 90.0)); c += vec3(1.0, 0.5, 0.15) * exp(-length(uv - vec2(-0.42, -0.25)) * 11.0) * 0.4;
    for (int i = 0; i < 4; i++) { float k = float(i), n = floor(60.0 + 40.0 * k); vec2 q = uv * (9.0 + 6.0 * k) + vec2(sin(turn * TAU * 8.0 + uv.y * 3.0 + k * 2.0) * 0.5, turn * n) + 60.0; float s = mnHash(vec2(floor(q.x), mod(floor(q.y), n)) + k * 23.0); c = mix(c, vec3(1.1), step(0.75, s) * step(length(fract(q) - 0.5 - 0.3 * (vec2(s, fract(s * 9.0)) - 0.5)), 0.055 + 0.03 * fract(s * 31.0)) * 0.85); }
    return c;
}
