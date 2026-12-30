vec3 pvpSky(vec3 d, float t) {
    vec3 p = d * 2.6 + vec3(0.0, t * 0.012, t * 0.008); float w = skFbm(p), n = skFbm(p + vec3(w * 2.2, w, 0.0)), k = 1.0 - abs(2.0 * skFbm(p * 1.7 + w * 1.5) - 1.0);
    vec3 c = vec3(0.003, 0.022, 0.028) + vec3(0.02, 0.55, 0.34) * smoothstep(0.34, 0.68, n) + vec3(0.55, 0.95, 0.25) * pow(k, 9.0) * smoothstep(0.38, 0.6, n) * 0.6 + vec3(0.0, 0.22, 0.45) * smoothstep(0.45, 0.8, w);
    return c + skStars(d, 85.0, 0.965, t) + skStars(d.zxy, 140.0, 0.975, t) * 0.6;
}
