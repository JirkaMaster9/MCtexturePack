vec3 menuScene(vec2 uv, float turn) { // a night forest with fireflies
    vec2 q = floor(uv * 180.0) / 180.0;
    vec3 c = mix(vec3(0.05, 0.16, 0.20), vec3(0.01, 0.03, 0.10), smoothstep(-0.3, 0.5, q.y));
    float moon = length(q - vec2(0.38, 0.26));
    c += vec3(0.75, 0.9, 0.95) * step(moon, 0.075) * (0.75 + 0.35 * mnNoise(q * 40.0)) + vec3(0.12, 0.25, 0.28) * exp(-moon * 5.0);
    c += vec3(0.8) * step(0.9985, mnHash(q * 180.0)) * step(0.0, q.y);
    for (int k = 0; k < 4; k++) {
        float z = float(k), size = 0.10 + 0.07 * z, x = q.x + 0.35 * z + turn * (1.0 + z) * 4.0 * size * 5.0;     // whole numbers of trees go by
        float n = floor(x / size), f = fract(x / size) - 0.5, per = mod(n, (1.0 + z) * 20.0), h = mnHash(vec2(per, z));
        float base = -0.12 - 0.09 * z, top = base + size * (1.9 + 1.4 * h), up = (q.y - base) / (top - base);
        float wide = 0.5 * (1.0 - up) * (0.55 + 0.45 * fract(up * 5.0 * -1.0));
        bool tree = up > 0.12 && up < 1.0 && abs(f) < wide || abs(f) < 0.05 && up < 0.2 || q.y < base + 0.012 * mnNoise(vec2(per + f, z) * 9.0);
        vec3 leaf = mix(vec3(0.05, 0.17, 0.18), vec3(0.004, 0.016, 0.02), z / 3.0);
        if (tree) c = leaf * (0.8 + 0.4 * mnHash(floor(vec2(f * 20.0, q.y * 180.0)) + per));
        c += vec3(0.05, 0.12, 0.12) * smoothstep(0.10, 0.0, abs(q.y - base)) * (1.0 - z / 4.0) * mnFbm(vec2(q.x * 3.0 + z, q.y * 9.0 + sin(turn * TAU * 6.0 + z)));
    }
    for (int i = 0; i < 34; i++) {
        float h = mnHash(vec2(float(i), 3.0)), g = mnHash(vec2(float(i), 9.0)), s = floor(4.0 + 14.0 * h);
        vec2 at = vec2((h * 2.0 - 1.0) * 0.95 + 0.07 * sin(turn * TAU * s + g * 9.0), -0.34 + 0.42 * g + 0.05 * sin(turn * TAU * (s + 3.0) * 2.0 + h * 9.0));
        float d = length(q - at), on = pow(0.5 + 0.5 * sin(turn * TAU * (30.0 + floor(30.0 * g)) + h * 40.0), 2.0);
        c += vec3(1.0, 1.1, 0.35) * on * (step(d, 0.0045) * 1.6 + exp(-d * 55.0) * 0.45);
    }
    return c;
}
