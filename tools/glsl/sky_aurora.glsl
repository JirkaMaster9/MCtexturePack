vec3 pvpSky(vec3 d, float t) {
    float a = atan(d.x, d.z);
    vec3 c = mix(vec3(0.02, 0.07, 0.12), vec3(0.008, 0.012, 0.04), smoothstep(0.0, 0.7, d.y)) + skStars(d, 110.0, 0.98, t);
    for (int i = 0; i < 4; i++) {
        float k = float(i), e = 0.16 + 0.12 * k + 0.08 * sin(a * 2.0 + t * 0.10 * (1.0 + k * 0.4) + k * 1.7) + 0.03 * sin(a * 7.0 - t * 0.23 + k * 3.1);
        float y = d.y - e, body = y > 0.0 ? exp(-y * (4.0 + k * 2.0)) : exp(y * 60.0);
        float rays = 0.5 + 0.3 * sin(a * 41.0 + t * 0.9 + k * 5.0) + 0.2 * sin(a * 97.0 - t * 1.3 + k * 2.0);
        float mask = smoothstep(-0.5, 0.6, sin(a * 2.0 + k * 2.3 + t * 0.07));
        vec3 low = mix(vec3(0.10, 1.0, 0.55), vec3(0.15, 0.85, 1.0), 0.5 + 0.5 * sin(a * 3.0 + t * 0.3 + k));
        vec3 high = mix(vec3(0.55, 0.30, 1.0), vec3(1.0, 0.25, 0.75), 0.5 + 0.5 * sin(a * 2.0 - t * 0.2 + k));
        c += mix(low, high, clamp(y * 3.0, 0.0, 1.0)) * body * rays * rays * mask * (1.0 - 0.17 * k);
    }
    return c;
}
