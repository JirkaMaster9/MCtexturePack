vec3 pvpSky(vec3 d, float t) { // violet and cyan storm with aurora ribbons
    vec3 p = d * 2.4 + vec3(t * 0.006, 0.0, t * 0.004);
    float w = skFbm(p + 3.0), n = skFbm(p + vec3(w * 2.6, w * 1.4, -w * 2.0));
    vec3 tone = mix(mix(vec3(0.42, 0.14, 1.0), vec3(1.0, 0.22, 0.80), smoothstep(0.35, 0.55, w)), vec3(0.15, 0.80, 1.0), smoothstep(0.50, 0.68, skNoise(d * 3.1 + 11.0 + t * 0.01)) * 0.85);
    vec3 c = vec3(0.020, 0.008, 0.055) + tone * smoothstep(0.28, 0.78, n) * 1.05 + vec3(1.0, 0.85, 1.0) * smoothstep(0.62, 0.82, n) * 0.45;
    c += skStars(d, 120.0, 0.975, t) + skStars(d.yzx, 210.0, 0.985, t) * 0.6;
    if (d.y > 0.02) {
        vec2 q = d.xz / (d.y + 0.12);
        for (int i = 0; i < 6; i++) {
            float k = float(i) / 6.0, m = skNoise(vec3(q * (0.8 + 0.12 * k) + vec2(t * 0.03, 0.0), t * 0.04));
            c += mix(vec3(0.15, 1.0, 0.8), vec3(0.8, 0.25, 1.0), k) * smoothstep(0.05, 0.0, abs(m - 0.5)) * (1.0 - k) * 0.22 * smoothstep(0.02, 0.3, d.y);
        }
    }
    return c * 0.78;
}
