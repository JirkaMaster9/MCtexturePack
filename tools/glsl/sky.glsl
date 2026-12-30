float skHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float skNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    vec4 a = mix(vec4(skHash(i), skHash(i + vec3(0, 1, 0)), skHash(i + vec3(0, 0, 1)), skHash(i + vec3(0, 1, 1))),
                 vec4(skHash(i + vec3(1, 0, 0)), skHash(i + vec3(1, 1, 0)), skHash(i + vec3(1, 0, 1)), skHash(i + vec3(1, 1, 1))), f.x);
    vec2 b = mix(a.xz, a.yw, f.y);
    return mix(b.x, b.y, f.z);
}
float skFbm(vec3 p) {
    float s = 0.0, a = 0.5;
    mat3 r = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
    for (int i = 0; i < 4; i++) { s += a * skNoise(p); p = r * p * 2.02 + vec3(7.1, 3.7, 9.2); a *= 0.5; }
    return s;
}
vec3 skStars(vec3 d, float n, float rare, float t) {
    vec3 p = d * n, c = floor(p), f = abs(fract(p) - 0.5);
    float h = skHash(c);
    if (h < rare) return vec3(0.0);
    float k = skHash(c + 17.0);
    return mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.92, 0.8), k) * step(max(f.x, max(f.y, f.z)), 0.16 + 0.2 * k) * (0.6 + 0.4 * sin(t * (1.0 + 2.0 * k) + h * 99.0));
}
