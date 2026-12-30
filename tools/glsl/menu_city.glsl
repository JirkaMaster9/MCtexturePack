vec3 menuScene(vec2 uv, float turn) { // flight over a neon city at night
    vec3 c = mix(vec3(0.75, 0.10, 0.55), vec3(0.03, 0.02, 0.14), smoothstep(-0.25, 0.42, uv.y));
    vec2 m = uv - vec2(0.45, 0.30); c += vec3(0.6, 0.9, 1.0) * (step(length(m), 0.075) * (0.75 + 0.25 * mnNoise(uv * 40.0)) + 0.25 * exp(-length(m) * 9.0));
    vec2 st = uv * 70.0; float sh = mnHash(floor(st)); c += vec3(0.8) * step(0.988, sh) * step(length(fract(st) - 0.5), 0.2) * smoothstep(0.0, 0.3, uv.y);
    for (int i = 0; i < 5; i++) {
        float k = float(i), w = 9.0 - 1.35 * k, span = 40.0;
        float x = uv.x * w + turn * span * (1.0 + k) + k * 5.7, id = mod(floor(x), span), f = fract(x);
        float h = mnHash(vec2(id, k)), top = -0.30 + 0.07 * (4.0 - k) + 0.24 * h * (0.6 + 0.12 * k);
        if (uv.y < top && f > 0.05 && f < 0.95) {
            vec3 wall = mix(vec3(0.20, 0.06, 0.30), vec3(0.03, 0.02, 0.07), k / 4.0);
            vec2 q = vec2(f * 7.0, (top - uv.y) * (52.0 - 5.0 * k)), g = fract(q); float lit = mnHash(floor(q) + vec2(id * 11.0, k));
            vec3 hue = h > 0.66 ? vec3(0.1, 0.9, 1.1) : h > 0.33 ? vec3(1.2, 0.2, 0.8) : vec3(1.1, 0.75, 0.25);
            float on = step(0.62, lit) * step(0.25, g.x) * step(g.x, 0.75) * step(0.3, g.y) * step(g.y, 0.8) * step(0.5, q.y) * (0.75 + 0.25 * sin(turn * TAU * floor(lit * 60.0)));
            c = wall + hue * on * (0.55 + 0.20 * k);
            if (h > 0.72 && abs(f - 0.12) < 0.03) c += hue * 0.8;             // neon strip
            c += hue * smoothstep(0.006, 0.0, top - uv.y) * 0.7;
        }
    }
    for (int i = 0; i < 6; i++) { // flying cars
        float k = float(i), dir = mod(k, 2.0) * 2.0 - 1.0; vec2 p = uv - vec2((fract(turn * (9.0 + 3.0 * k) + k * 0.37) * 2.8 - 1.4) * dir, -0.05 + 0.05 * k - 0.1 * step(3.0, k));
        c += (dir > 0.0 ? vec3(1.2, 0.2, 0.2) : vec3(0.6, 0.9, 1.3)) * (step(max(abs(p.x), abs(p.y) * 2.5), 0.008) * 1.5 + exp(-abs(p.y) * 260.0) * exp(-max(0.0, -p.x * dir) * 24.0) * step(p.x * dir, 0.0) * 0.6);
    }
    return c;
}
