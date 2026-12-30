vec3 pvpSky(vec3 d, float t) {
    vec3 c = mix(vec3(1.0, 0.76, 0.62), vec3(1.0, 0.55, 0.75), smoothstep(0.0, 0.22, d.y)); c = mix(c, vec3(0.62, 0.55, 0.98), smoothstep(0.18, 0.55, d.y)); c = mix(c, vec3(0.36, 0.62, 1.0), smoothstep(0.5, 1.0, d.y));
    vec3 p = vec3(d.xz / (d.y + 0.25) * 1.1 + vec2(t * 0.012, t * 0.004), 3.0); float n = skFbm(p + 0.5 * skNoise(p * 2.0)), v = smoothstep(0.42, 0.62, n);
    c = mix(c, mix(vec3(1.0, 0.72, 0.86), vec3(1.0, 0.97, 0.98), smoothstep(0.48, 0.72, n)), v * 0.9);
    return c + skStars(d, 70.0, 0.985, t) * smoothstep(0.45, 0.8, d.y) * (1.0 - v);
}
