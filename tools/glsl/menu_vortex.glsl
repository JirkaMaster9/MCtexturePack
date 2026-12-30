vec3 menuScene(vec2 uv, float turn) { // falling through a portal
    vec2 p = uv - 0.10 * vec2(cos(turn * TAU * 3.0), sin(turn * TAU * 2.0));
    float r = length(p) + 0.0001, a = atan(p.y, p.x), z = 0.32 / r;
    float tw = a + z * 0.55 + turn * TAU * 5.0;
    vec2 u = vec2(tw / TAU * 24.0, z * 5.0 + turn * 120.0), c0 = floor(u), f = fract(u);
    c0 = vec2(mod(c0.x, 24.0), mod(c0.y, 120.0));                   // tunnel walls made of blocks
    float h = mnHash(c0), glow = 0.5 + 0.5 * sin(turn * TAU * 50.0 + h * 40.0);
    float frame = max(smoothstep(0.42, 0.5, abs(f.x - 0.5)), smoothstep(0.42, 0.5, abs(f.y - 0.5)));
    vec3 c = mix(vec3(0.05, 0.01, 0.12), vec3(0.16, 0.05, 0.32), h);
    c += (h > 0.8 ? mix(vec3(0.75, 0.2, 1.3), vec3(0.2, 0.8, 1.3), step(0.92, h)) * glow : vec3(0.0)) + vec3(0.35, 0.10, 0.65) * frame * 0.5;
    c += vec3(0.55, 0.15, 1.0) * pow(0.5 + 0.5 * sin(tw * 3.0 - z * 4.0), 6.0) * 0.35;
    c *= smoothstep(9.0, 0.8, z);
    return c + mix(vec3(1.0, 0.85, 1.0), vec3(0.7, 0.3, 1.2), smoothstep(0.0, 0.10, r)) * exp(-r * 16.0) * 1.3;
}
