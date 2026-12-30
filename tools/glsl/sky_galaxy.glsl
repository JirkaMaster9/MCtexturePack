vec3 pvpSky(vec3 d, float t) {
    vec3 axis = normalize(vec3(0.55, 0.62, -0.35));
    float b = dot(d, axis), n = skFbm(d * 4.0 + vec3(0.0, t * 0.004, 0.0)), dust = skFbm(d * 9.0 + 4.0);
    float band = exp(-b * b * 14.0), core = exp(-b * b * 60.0);
    vec3 c = mix(vec3(0.010, 0.014, 0.045), vec3(0.035, 0.02, 0.09), n);
    c += band * n * n * vec3(0.55, 0.30, 0.95) * 1.7 + core * n * vec3(1.0, 0.72, 0.62) * 0.9;
    c += band * vec3(0.05, 0.40, 0.75) * smoothstep(0.45, 0.8, skFbm(d * 5.0 - 8.0)) * 1.1;
    c *= 1.0 - 0.75 * core * smoothstep(0.42, 0.62, dust);
    c += skStars(d, 90.0, 0.975 - 0.03 * band, t) + skStars(d.zxy, 190.0, 0.985 - 0.06 * band, t) * 0.7;
    // a shooting star every few seconds
    float k = floor(t / 5.0), f = fract(t / 5.0) * 5.0;
    vec3 a = normalize(vec3(skHash(vec3(k, 1, 2)) - 0.5, 0.35 + 0.4 * skHash(vec3(k, 3, 4)), skHash(vec3(k, 5, 6)) - 0.5));
    vec3 dir = normalize(cross(a, vec3(0.3, 1.0, 0.2)) - vec3(0.0, 0.5, 0.0));
    vec3 r = d - a; float along = dot(r, dir), off = length(r - dir * along), head = f * 0.9;
    if (f < 1.0) c += vec3(0.8, 0.92, 1.0) * smoothstep(0.006, 0.0, off) * smoothstep(head - 0.35, head, along) * step(along, head) * (1.0 - f);
    return c;
}
