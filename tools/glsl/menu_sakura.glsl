vec3 menuScene(vec2 uv, float turn) { // cherry petals before a big moon
    vec3 c = mix(vec3(0.95, 0.42, 0.55), vec3(0.10, 0.06, 0.28), smoothstep(-0.30, 0.45, uv.y));
    vec2 st = uv * 60.0; float sh = mnHash(floor(st)); c += vec3(1.0, 0.9, 1.0) * step(0.985, sh) * step(length(fract(st) - 0.5), 0.2) * smoothstep(0.05, 0.35, uv.y);
    vec2 m = uv - vec2(-0.36, 0.12); float r = length(m); c += vec3(1.0, 0.8, 0.75) * exp(-max(0.0, r - 0.17) * 7.0) * 0.45; if (r < 0.17) c = vec3(1.25, 1.12, 1.0) * (0.85 + 0.15 * mnFbm(uv * 14.0));
    for (int i = 0; i < 3; i++) { float k = float(i), w = 60.0 - 14.0 * k, hill = -0.16 - 0.09 * k + 0.16 * floor(mnNoise(vec2(floor(uv.x * w) * (0.10 + 0.02 * k), k * 7.0)) * 12.0) / 12.0; if (uv.y < hill) c = mix(vec3(0.55, 0.22, 0.45), vec3(0.10, 0.04, 0.16), k / 2.0) + 0.05 * step(hill - uv.y, 0.008); }
    vec2 g = floor(uv * 90.0) / 90.0;                    // blocky tree on the right
    float trunk = step(abs(g.x - 0.62 - 0.05 * sin(g.y * 7.0)), 0.028 + 0.05 * smoothstep(-0.2, -0.5, g.y)) * step(g.y, 0.18); if (trunk > 0.5) c = vec3(0.13, 0.05, 0.10);
    float blob = min(min(length((g - vec2(0.62, 0.27)) * vec2(1.0, 1.7)) - 0.33, length((g - vec2(0.36, 0.17)) * vec2(1.0, 1.8)) - 0.17), length((g - vec2(0.88, 0.12)) * vec2(1.0, 1.7)) - 0.2);
    float lf = mnHash(g * 90.0); if (blob < 0.05 * (lf - 0.6)) c = mix(vec3(0.62, 0.17, 0.38), vec3(1.15, 0.62, 0.78), lf * 0.6 + 0.6 * smoothstep(0.0, 0.4, g.y));
    for (int i = 0; i < 4; i++) { // petals
        float k = float(i), n = floor(50.0 + 30.0 * k); vec2 q = uv * (6.0 + 3.5 * k) + vec2(turn * n * 0.5 + sin(turn * TAU * 10.0 + uv.y * 4.0 + k) * 0.3, turn * n) + 60.0;
        vec2 id = vec2(mod(floor(q.x), n), mod(floor(q.y), n)); float h = mnHash(id + k * 19.0), a = h * TAU + turn * TAU * floor(30.0 * h + 10.0); vec2 f = fract(q) - 0.5; f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f;
        if (h > 0.72 && abs(f.x) < 0.11 && abs(f.y) < 0.055 + 0.02 * k) c = mix(vec3(1.2, 0.72, 0.85), vec3(1.0, 0.45, 0.65), step(0.0, f.x));
    }
    return c;
}
