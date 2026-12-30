vec3 menuScene(vec2 uv, float turn) { // spiral galaxy that turns
    vec2 p = mat2(0.94, -0.34, 0.34, 0.94) * (uv - vec2(0.0, 0.04)) * vec2(1.0, 1.9); float r = length(p), a = atan(p.y, p.x);
    vec3 c = vec3(0.012, 0.010, 0.035) + vec3(0.16, 0.05, 0.28) * mnFbm(uv * 3.0 + 4.0) * 0.6;
    float arm = 0.5 + 0.5 * cos(2.0 * (a + turn * TAU * 2.0) + 5.5 * log(r + 0.05)), dust = mnFbm(p * 9.0 + vec2(cos(turn * TAU), sin(turn * TAU)) * 1.5);
    float v = pow(arm, 2.2) * smoothstep(0.75, 0.12, r) * (0.35 + 1.1 * dust);
    c += mix(vec3(1.2, 0.75, 0.95), vec3(0.18, 0.35, 1.25), smoothstep(0.05, 0.5, r)) * v * 1.4 + vec3(1.3, 0.35, 0.75) * pow(arm, 8.0) * step(0.62, dust) * smoothstep(0.65, 0.2, r) * 0.8;
    c += vec3(1.4, 1.15, 0.85) * exp(-r * 13.0) * 1.6;
    float tr = turn * TAU * 2.0; mat2 rot = mat2(cos(tr), -sin(tr), sin(tr), cos(tr));
    for (int i = 0; i < 3; i++) { float k = float(i); vec2 q = (i == 0 ? uv * 34.0 : rot * p * (30.0 + 22.0 * k)) + k * 40.0; float h = mnHash(floor(q)); c += mix(vec3(0.7, 0.85, 1.2), vec3(1.2, 0.95, 0.7), fract(h * 31.0)) * step(i == 0 ? 0.965 : 0.90, h) * step(length(fract(q) - 0.5), 0.10 + 0.12 * fract(h * 77.0)) * (i == 0 ? 1.0 : smoothstep(0.8, 0.1, r) * 1.2) * (0.7 + 0.3 * sin(turn * TAU * 80.0 + h * 500.0)); }
    float f = fract(turn * 14.0); vec2 s = uv - vec2(-0.9 + 2.4 * f, 0.42 - 0.35 * f), dir = normalize(vec2(2.4, -0.35)); float along = dot(s, -dir), side = abs(dot(s, vec2(dir.y, -dir.x))); // shooting star
    return c + vec3(1.0, 1.1, 1.3) * step(0.0, along) * exp(-along * 12.0) * smoothstep(0.004, 0.0, side) * smoothstep(1.0, 0.8, f);
}
