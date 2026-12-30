vec3 pvpSky(vec3 d, float t) {
    float y = max(d.y, 0.0);
    vec3 c = mix(vec3(1.0, 0.42, 0.25), vec3(0.85, 0.12, 0.50), smoothstep(0.0, 0.13, y));
    c = mix(c, vec3(0.28, 0.05, 0.45), smoothstep(0.10, 0.36, y));
    c = mix(c, vec3(0.04, 0.02, 0.14), smoothstep(0.32, 0.85, y));
    c += skStars(d, 100.0, 0.98, t) * smoothstep(0.25, 0.6, y);
    vec2 s = vec2(d.x, d.y - 0.20) / max(-d.z, 0.001);            // the big sun stands in the north
    float r = length(s);
    if (d.z < 0.0) {
        c += vec3(1.0, 0.25, 0.55) * exp(-r * 4.5) * 0.7;
        float bar = fract(s.y * 16.0 + t * 0.25), gap = clamp(0.42 - s.y * 2.2, 0.0, 0.8);
        if (r < 0.26 && bar > gap) c = mix(vec3(1.0, 0.18, 0.55), vec3(1.0, 0.88, 0.32), smoothstep(-0.26, 0.26, s.y));
    }
    float cl = skFbm(vec3(d.xz / (y + 0.12) * 0.7 + t * 0.01, 2.0));
    return c + vec3(0.9, 0.25, 0.5) * smoothstep(0.52, 0.75, cl) * 0.30 * smoothstep(0.02, 0.2, y);
}
