vec3 menuScene(vec2 uv, float turn) { // deep under water
    float y = uv.y + 0.5;
    vec3 c = mix(vec3(0.0, 0.03, 0.09), vec3(0.02, 0.32, 0.45), y * y);
    vec2 s = uv - vec2(0.25, 0.75); float a = atan(s.x, -s.y);
    float ray = mnNoise(vec2(a * 9.0 + sin(turn * TAU * 4.0), 1.0)) * mnNoise(vec2(a * 21.0 - sin(turn * TAU * 6.0) * 1.5, 5.0));
    c += vec3(0.25, 0.85, 0.85) * ray * exp(-length(s) * 1.1) * 1.8;
    for (int i = 0; i < 4; i++) { // rising bubbles
        float k = float(i); vec2 q = uv * (7.0 + 4.0 * k) + vec2(sin(turn * TAU * 9.0 + uv.y * 6.0 + k) * 0.25 + k * 3.0, -turn * floor(40.0 + 24.0 * k));
        q.y = q.y + 100.0; vec2 id = vec2(floor(q.x), mod(floor(q.y), floor(40.0 + 24.0 * k))), f = fract(q) - 0.5; float h = mnHash(id + k * 31.0), r = length(f - 0.25 * (vec2(h, fract(h * 17.0)) - 0.5)) / (0.05 + 0.16 * fract(h * 7.0));
        if (h > 0.80) c += vec3(0.4, 0.9, 1.0) * (smoothstep(1.0, 0.9, r) * smoothstep(0.5, 1.0, r) * 0.7 + smoothstep(0.35, 0.2, length(f - 0.25 * (vec2(h, fract(h * 17.0)) - 0.5) - vec2(-0.03, 0.03)) / 0.12) * 0.25);
    }
    for (int i = 0; i < 7; i++) { // a school of blocky fish
        float k = float(i); vec2 p = uv - vec2(fract(turn * 8.0 + k * 0.045 + 0.1 * mnHash(vec2(k, 1.0))) * 2.8 - 1.4, 0.10 + 0.17 * (mnHash(vec2(k, 2.0)) - 0.5) + 0.015 * sin(turn * TAU * 60.0 + k));
        p = floor(p * 170.0) / 170.0; float tail = step(abs(p.y), 0.016) * step(p.x, -0.026) * step(-0.045, p.x), eye = step(length(p - vec2(0.018, 0.003)), 0.004);
        c = mix(c, vec3(1.0, 0.55, 0.12) * (0.7 + 10.0 * p.y), max(step(abs(p.x), 0.028) * step(abs(p.y), 0.013), tail)); c *= 1.0 - eye;
    }
    float bed = -0.36 + 0.05 * floor(mnNoise(vec2(floor(uv.x * 28.0) * 0.35, 2.0)) * 5.0) / 2.5;
    if (uv.y < bed) c = vec3(0.01, 0.06, 0.09) + vec3(0.05, 0.25, 0.25) * smoothstep(0.03, 0.0, bed - uv.y);
    float x = uv.x * 16.0, id = floor(x), h = mnHash(vec2(id, 6.0)), top = -0.30 + 0.38 * h; // kelp
    float sway = sin(turn * TAU * 14.0 + uv.y * 9.0 + id) * 0.10 * (uv.y + 0.5);
    if (h > 0.45 && uv.y < top) { float d = abs(fract(x) - 0.5 + sway); float leaf = 0.05 + 0.12 * step(0.5, fract(uv.y * 26.0 + step(0.0, fract(x) - 0.5) * 0.5)); if (d < leaf) c = mix(vec3(0.01, 0.13, 0.08), vec3(0.08, 0.45, 0.18), smoothstep(-0.5, 0.1, uv.y)); }
    return c;
}
