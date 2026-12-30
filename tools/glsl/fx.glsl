// PvP pack effects: seen through the item like a window, so they stand still behind it
float pvpHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float pvpNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(pvpHash(i), pvpHash(i + vec2(1.0, 0.0)), f.x), mix(pvpHash(i + vec2(0.0, 1.0)), pvpHash(i + vec2(1.0)), f.x), f.y);
}
float pvpFbm(vec2 p) { return 0.55 * pvpNoise(p) + 0.3 * pvpNoise(p * 2.1 + 5.2) + 0.15 * pvpNoise(p * 4.3 + 1.7); }
vec3 pvpHue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
vec3 pvpFx(int mode, vec3 raw, vec2 uv, float t) {
    vec3 c;
    if (mode == 0) { // galaxy
        float n = pvpFbm(uv * 4.0 + vec2(t * 0.05, t * 0.02)), m = pvpFbm(uv * 6.0 - vec2(t * 0.04, 3.0));
        c = vec3(0.05, 0.02, 0.12) + vec3(0.75, 0.15, 1.1) * n * n * 1.5 + vec3(0.0, 0.55, 1.1) * m * m * 1.2;
        for (int i = 0; i < 3; i++) {
            float k = float(i);
            vec2 q = uv * (26.0 + 20.0 * k) + vec2(t * (0.5 - 0.13 * k), t * 0.15 + k * 7.3), f = abs(fract(q) - 0.5);
            float h = pvpHash(floor(q));
            if (h > 0.86 && max(f.x, f.y) < 0.16 + 0.1 * fract(h * 57.0)) c += vec3(0.9, 0.95, 1.0) * (0.6 + 0.5 * sin(t * 3.0 + h * 90.0));
        }
    } else if (mode == 1) { // lava
        float w = pvpFbm(uv * 5.0 + vec2(0.0, -t * 0.12)), n = pvpFbm(uv * 9.0 + w * 3.0 + t * 0.06);
        float v = 1.0 - abs(2.0 * n - 1.0);
        c = mix(vec3(0.16, 0.03, 0.02), vec3(1.0, 0.28, 0.02), smoothstep(0.45, 0.85, v));
        c = mix(c, vec3(1.3, 0.95, 0.35), smoothstep(0.82, 0.99, v));
    } else if (mode == 2) { // RGB
        c = pvpHue(uv.x * 0.9 + uv.y * 0.9 - t * 0.3) * 1.15 + 0.08;
    } else if (mode == 4) { // ice
        float n = pvpFbm(uv * 5.0), k = pow(1.0 - abs(2.0 * pvpFbm(uv * 8.0 + n * 2.0) - 1.0), 14.0);
        c = mix(vec3(0.10, 0.35, 0.65), vec3(0.55, 0.88, 1.05), n) + vec3(0.8) * k;
        vec2 q = uv * 40.0, f = abs(fract(q) - 0.5); float h = pvpHash(floor(q));
        c += vec3(1.0) * step(0.93, h) * step(f.x * f.y, 0.012) * pow(max(0.0, sin(t * 1.5 + h * 300.0)), 6.0);
    } else if (mode == 5) { // code rain
        vec2 q = uv * vec2(46.0, 34.0); float col = floor(q.x), sp = 4.0 + 7.0 * pvpHash(vec2(col, 3.0));
        float row = floor(q.y), at = fract((q.y + t * sp) / 26.0 + pvpHash(vec2(col, 9.0)));
        vec2 g = floor(fract(q) * vec2(4.0, 5.0));
        float on = step(0.45, pvpHash(g + vec2(col, row) * 7.0 + floor(t * 3.0 + pvpHash(vec2(col, row)) * 9.0))) * step(g.x, 2.5) * step(0.5, g.y);
        c = vec3(0.0, 0.22, 0.07) + mix(vec3(0.05, 0.9, 0.25), vec3(0.85, 1.2, 0.9), step(at, 0.05)) * on * pow(1.0 - at, 2.0) * 1.5;
    } else if (mode == 6) { // plasma
        float v = sin(uv.x * 14.0 + t) + sin(uv.y * 17.0 - t * 1.3) + sin((uv.x + uv.y) * 11.0 + t * 0.7) + sin(length(uv - vec2(0.8, 0.5)) * 24.0 - t * 2.0);
        c = mix(vec3(0.15, 0.0, 0.5), vec3(1.1, 0.1, 0.7), 0.5 + 0.5 * sin(v * 1.6)) + vec3(0.1, 0.8, 1.1) * pow(0.5 + 0.5 * cos(v * 2.2), 5.0);
    } else if (mode == 7) { // liquid gold
        float n = pvpFbm(uv * 4.0 + t * 0.06), m = 0.5 + 0.5 * sin(n * 26.0 + t * 0.6);
        c = mix(vec3(0.42, 0.20, 0.02), vec3(1.05, 0.68, 0.14), m) + vec3(1.0, 0.95, 0.65) * pow(m, 12.0) * 0.8;
    } else if (mode == 8) { // toxic slime
        float n = pvpFbm(uv * 6.0 + vec2(0.0, -t * 0.15)); vec2 q = uv * 16.0 + vec2(0.0, -t * 0.5), f = fract(q) - 0.5; float h = pvpHash(floor(q)), r = length(f) / (0.12 + 0.3 * h);
        c = mix(vec3(0.02, 0.16, 0.02), vec3(0.30, 0.95, 0.06), smoothstep(0.3, 0.75, n)) + vec3(0.7, 1.0, 0.3) * step(0.6, h) * smoothstep(1.0, 0.85, r) * smoothstep(0.5, 0.9, r);
    } else { // lightning
        float a = pvpFbm(uv * 7.0 + vec2(t * 0.5, -t * 0.3)), b = pvpFbm(uv * 13.0 - vec2(t * 0.7, t * 0.2));
        float v = pow(1.0 - abs(2.0 * a - 1.0), 9.0) + 0.6 * pow(1.0 - abs(2.0 * b - 1.0), 12.0);
        c = vec3(0.02, 0.07, 0.2) + vec3(0.25, 0.75, 1.3) * v * 1.5;
    }
    float lum = dot(raw, vec3(0.3333));
    return c * (0.4 + 1.7 * lum) + raw * 0.12;
}
