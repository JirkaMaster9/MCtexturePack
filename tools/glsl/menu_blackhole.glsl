vec3 menuScene(vec2 uv, float turn) { // flying past a black hole
    vec2 hole = vec2(0.42, 0.08), p = uv - hole;
    float r = length(p), pull = 0.030 / max(r, 0.02);
    vec2 q = uv - normalize(p) * pull;                              // light bends around it
    vec2 swirl = 0.6 * vec2(cos(turn * TAU), sin(turn * TAU));
    float n = mnFbm(q * 2.2 + swirl), m = mnFbm(q * 3.1 - swirl + 9.0);
    vec3 c = vec3(0.010, 0.010, 0.035) + vec3(0.42, 0.12, 0.85) * n * n * n * 2.0 + vec3(0.02, 0.35, 0.80) * m * m * m * 1.8;
    for (int i = 0; i < 18; i++) {                                  // star flight
        float k = float(i), z = fract(k / 18.0 + turn * 14.0);
        vec2 s = q * (1.0 - z) * 26.0 + k * 13.7, f = fract(s) - 0.5;
        float h = mnHash(floor(s) + k * 31.0);
        if (h > 0.965) { vec2 o = (vec2(fract(h * 731.0), fract(h * 1733.0)) - 0.5) * 0.5; c += mix(vec3(0.6, 0.8, 1.0), vec3(1.0, 0.85, 0.7), fract(h * 97.0)) * smoothstep(0.13, 0.0, length(f - o)) * z * smoothstep(1.0, 0.85, z) * 1.5; }
    }
    mat2 tilt = mat2(0.96, -0.28, 0.28, 0.96);
    vec2 e = tilt * p; e.y *= 4.2;
    float ring = length(e), ang = atan(e.y, e.x);
    float disk = smoothstep(0.17, 0.21, ring) * smoothstep(0.52, 0.24, ring) * (0.55 + 0.45 * sin(ang * 3.0 - ring * 38.0 + turn * TAU * 40.0));
    vec3 hot = mix(vec3(1.0, 0.85, 0.55), vec3(1.0, 0.30, 0.10), smoothstep(0.2, 0.5, ring)) * (1.0 + 0.6 * sin(ang + 0.6));
    bool front = e.y < 0.0;
    if (!front) c += hot * disk * 1.5;
    c *= smoothstep(0.112, 0.122, r);
    c += vec3(1.0, 0.75, 0.45) * exp(-abs(r - 0.128) * 130.0) * 1.3 + vec3(1.0, 0.45, 0.2) * exp(-abs(r - 0.13) * 14.0) * 0.28;
    if (front) c += hot * disk * 1.5;
    return c;
}
