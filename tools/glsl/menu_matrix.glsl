vec3 menuScene(vec2 uv, float turn) { // code rain in three depths
    vec3 c = vec3(0.0, 0.015, 0.006);
    for (int i = 0; i < 3; i++) {
        float k = float(i), z = 22.0 + 16.0 * k;
        vec2 q = uv * vec2(z, z * 0.7) + 50.0; float col = floor(q.x), row = floor(q.y), h = mnHash(vec2(col, 7.0 + k));
        float at = fract(q.y / 20.0 + turn * floor(20.0 + 40.0 * h) + h * 13.0);
        vec2 g = floor(fract(q) * vec2(6.0, 7.0));
        float on = step(0.45, mnHash(g + vec2(col, row) * 9.0 + floor(turn * 240.0 + mnHash(vec2(col, row)) * 8.0))) * step(g.x, 4.5) * step(1.0, g.y);
        c += mix(vec3(0.04, 0.85, 0.25), vec3(0.8, 1.3, 0.9), step(at, 0.05)) * on * pow(1.0 - at, 2.2) * (1.0 - 0.28 * k);
    }
    return c + vec3(0.0, 0.10, 0.04) * exp(-dot(uv, uv) * 3.0);
}
