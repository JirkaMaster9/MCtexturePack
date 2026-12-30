vec3 menuScene(vec2 uv, float turn) { // volcano over a lava lake
    float hz = -0.18; bool lake = uv.y < hz; vec2 p = lake ? vec2(uv.x + 0.010 * sin(uv.y * 160.0 + turn * TAU * 40.0), 2.0 * hz - uv.y) : uv;
    float sm = mnFbm(vec2(p.x * 2.5 + 3.0 * sin(turn * TAU), p.y * 3.5 - 2.0 * cos(turn * TAU)) + 9.0);
    vec3 c = mix(vec3(0.55, 0.10, 0.03), vec3(0.03, 0.015, 0.03), smoothstep(-0.2, 0.45, p.y + 0.25 * (sm - 0.5))) + vec3(0.35, 0.07, 0.02) * smoothstep(0.45, 0.8, sm);
    vec2 v = p - vec2(0.30, 0.02);                       // plume and glow over the crater
    c += vec3(1.3, 0.42, 0.08) * exp(-length(v * vec2(1.0, 0.6)) * 6.0) * (0.85 + 0.15 * sin(turn * TAU * 70.0));
    for (int i = 0; i < 26; i++) { // thrown lava
        float k = float(i), f = fract(turn * 45.0 + mnHash(vec2(k, 1.0))), a = (mnHash(vec2(k, 2.0)) - 0.5) * 0.65;
        vec2 q = v - vec2(a * f, 0.62 * f * (0.7 + 0.5 * mnHash(vec2(k, 3.0))) - 0.75 * f * f);
        c += vec3(1.5, 0.6, 0.12) * step(max(abs(q.x), abs(q.y)), 0.0055 * (1.2 - f)) ;
    }
    float cone = 0.02 - max(0.0, abs(floor(p.x * 90.0) / 90.0 - 0.30) - 0.045) * 0.62 + 0.012 * mnNoise(vec2(floor(p.x * 90.0) * 0.4, 1.0));
    if (p.y < cone) {
        c = vec3(0.045, 0.018, 0.022) + vec3(0.18, 0.04, 0.01) * smoothstep(0.02, 0.0, cone - p.y);
        float river = abs(p.x - 0.30 + 0.05 * sin(p.y * 26.0) + (p.y - 0.02) * 0.35); c += vec3(1.4, 0.45, 0.05) * smoothstep(0.018, 0.004, river) * (0.7 + 0.3 * sin(p.y * 90.0 + turn * TAU * 90.0));
    }
    float ridge = -0.13 + 0.10 * floor(mnNoise(vec2(floor(p.x * 34.0) * 0.21, 8.0)) * 9.0) / 9.0 * smoothstep(0.1, 0.8, abs(p.x + 0.1)); if (p.y < ridge) c = vec3(0.02, 0.008, 0.014);
    if (lake) { float w = 1.0 - abs(2.0 * mnFbm(vec2(uv.x * 7.0, uv.y * 26.0) + vec2(2.0 * sin(turn * TAU * 2.0), 3.0)) - 1.0); c = c * 0.45 + mix(vec3(0.20, 0.03, 0.01), vec3(1.2, 0.42, 0.06), smoothstep(0.72, 0.98, w)) * 0.8; }
    vec2 e = uv * 13.0 + vec2(sin(turn * TAU * 12.0 + uv.y * 7.0) * 0.4, -turn * 170.0 + 200.0); float h = mnHash(vec2(floor(e.x), mod(floor(e.y), 170.0))); // embers
    return c + vec3(1.4, 0.5, 0.1) * step(0.93, h) * step(length(fract(e) - 0.5), 0.07);
}
