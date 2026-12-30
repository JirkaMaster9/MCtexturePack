vec3 pvpSky(vec3 d, float t) {
    float a = atan(d.x, d.z) / 6.2831853; vec2 q = vec2(a * 150.0, d.y / max(length(d.xz), 0.35) * 26.0); float col = mod(floor(q.x), 150.0), h = skHash(vec3(col, 1, 2));
    float at = fract(q.y / 18.0 + t * (0.10 + 0.22 * h) + h * 9.0); vec2 g = floor(fract(q) * vec2(6.0, 7.0));
    float on = step(0.45, skHash(vec3(g + vec2(col, floor(q.y)) * 9.0, floor(t * 2.0 + h * 9.0)))) * step(g.x, 4.5) * step(1.0, g.y);
    vec3 c = mix(vec3(0.0, 0.09, 0.03), vec3(0.0, 0.02, 0.01), d.y) + mix(vec3(0.03, 0.75, 0.2), vec3(0.8, 1.0, 0.85), step(at, 0.05)) * on * pow(1.0 - at, 2.0) * smoothstep(0.96, 0.7, d.y);
    return c + skStars(d, 90.0, 0.985, t) * vec3(0.3, 1.0, 0.5);
}
