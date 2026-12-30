vec3 pvpSky(vec3 d, float t) {
    vec3 p = vec3(d.xz / (abs(d.y) + 0.22), 1.0) * 1.3 + vec3(t * 0.03, 0.0, t * 0.012);
    float n = skFbm(p + skNoise(p * 1.7) * 0.8), v = smoothstep(0.18, 0.62, n);
    vec3 c = mix(vec3(0.05, 0.004, 0.01), vec3(0.55, 0.03, 0.03), v * v) + vec3(1.0, 0.25, 0.08) * smoothstep(0.50, 0.75, n) * 0.6;
    c += vec3(0.65, 0.07, 0.03) * exp(-abs(d.y) * 7.0) * 0.8;
    float k = floor(t * 0.4), f = fract(t * 0.4);                  // lightning inside the clouds
    vec3 at = normalize(vec3(skHash(vec3(k, 2, 7)) - 0.5, 0.35, skHash(vec3(k, 9, 1)) - 0.5));
    float flash = step(0.45, skHash(vec3(k, 4, 4))) * exp(-f * 9.0) * (0.6 + 0.4 * sin(f * 70.0));
    return c + vec3(1.0, 0.55, 0.5) * flash * exp(-(1.0 - dot(d, at)) * 7.0) * (0.3 + v);
}
