vec3 menuScene(vec2 uv, float turn) { // neon sunset drive
    float hz = -0.10, y = uv.y - hz;
    vec3 c;
    if (y > 0.0) {
        c = mix(vec3(1.0, 0.35, 0.35), vec3(0.45, 0.06, 0.55), smoothstep(0.0, 0.22, y));
        c = mix(c, vec3(0.04, 0.02, 0.15), smoothstep(0.15, 0.55, y));
        vec2 g = uv * 60.0; float h = mnHash(floor(g));
        c += vec3(0.9) * step(0.985, h) * step(length(fract(g) - 0.5), 0.2) * smoothstep(0.1, 0.4, y) * (0.6 + 0.4 * sin(turn * TAU * 60.0 + h * 900.0));
        vec2 s = uv - vec2(0.0, hz + 0.20); float r = length(s);
        c += vec3(1.0, 0.25, 0.6) * exp(-max(r - 0.2, 0.0) * 9.0) * 0.45;
        if (r < 0.21 && fract(s.y * 20.0 + turn * 40.0) > clamp(0.40 - s.y * 3.0, 0.0, 0.85)) c = mix(vec3(1.0, 0.15, 0.6), vec3(1.0, 0.9, 0.35), smoothstep(-0.2, 0.2, s.y));
        float col = floor(uv.x * 46.0), dist = smoothstep(0.12, 0.55, abs(uv.x));     // blocky mountains
        float hill = floor((0.02 + dist * (0.07 + 0.13 * mnNoise(vec2(col * 0.23, 3.0)))) * 70.0) / 70.0;
        if (y < hill) { float edge = min(hill - y, 0.5 * (0.5 - abs(fract(uv.x * 46.0) - 0.5)) / 23.0 + 0.002); c = vec3(0.05, 0.015, 0.10) + vec3(0.1, 0.8, 1.0) * smoothstep(0.004, 0.0, hill - y) + vec3(0.25, 0.05, 0.4) * (y / 0.2); }
    } else {
        float d = 0.16 / (-y + 0.004);
        vec2 g = vec2(uv.x * d * 5.0, d * 3.0 + turn * 160.0), f = abs(fract(g) - 0.5), w = vec2(0.02 + 0.010 * d, 0.03 + 0.03 * d);
        float line = max(smoothstep(0.5 - w.x * 2.0, 0.5, f.x), smoothstep(0.5 - w.y * 2.0, 0.5, f.y));
        c = vec3(0.05, 0.01, 0.10) + vec3(1.0, 0.15, 0.75) * line * exp(-d * 0.10) + vec3(1.0, 0.3, 0.45) * exp(y * 16.0) * 0.55;
        c += vec3(1.0, 0.45, 0.4) * smoothstep(0.24, 0.0, abs(uv.x)) * exp(y * 7.0) * 0.25;
    }
    return c;
}
