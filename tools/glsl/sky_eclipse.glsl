vec3 pvpSky(vec3 d, float t) {
    vec3 at = normalize(vec3(0.0, 0.55, -1.0)), u = vec3(1.0, 0.0, 0.0), v = cross(at, u); float z = dot(d, at); vec2 s = vec2(dot(d, u), dot(d, v)) / max(z, 0.001); float r = length(s), a = atan(s.y, s.x);
    vec3 c = mix(vec3(0.20, 0.07, 0.06), vec3(0.012, 0.014, 0.045), smoothstep(0.0, 0.35, d.y)) + skStars(d, 95.0, 0.972, t);
    vec3 p = vec3(d.xz / (d.y + 0.25) + t * 0.01, 5.0); c = mix(c, vec3(0.05, 0.03, 0.06), smoothstep(0.45, 0.7, skFbm(p * 1.4)) * 0.7);
    if (z > 0.0) {
        float rays = skNoise(vec3(cos(a) * 5.0, sin(a) * 5.0, t * 0.15)) * 0.7 + skNoise(vec3(cos(a) * 14.0, sin(a) * 14.0, t * 0.25)) * 0.5;
        c += vec3(1.0, 0.72, 0.42) * exp(-max(r - 0.17, 0.0) * (13.0 - 9.0 * rays)) * step(0.17, r) * 1.1 + vec3(0.9, 0.3, 0.12) * exp(-r * 3.0) * 0.35;
        if (r < 0.17) c = vec3(0.004); c += vec3(1.3, 1.1, 0.9) * smoothstep(0.012, 0.0, abs(r - 0.17)) + vec3(1.5) * exp(-length(s - 0.17 * vec2(0.707, 0.707)) * 26.0);
    }
    return c;
}
