// Midnight Purple Sky by JirkaMaster. Same picture with one cloud layer instead of three, which costs far less FPS.
float skFbm5(vec3 p) {
    float s = 0.0, a = 0.5;
    mat3 r = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
    for (int i = 0; i < 5; i++) { s += a * skNoise(p); p = r * p * 2.02 + vec3(7.1, 3.7, 9.2); a *= 0.5; }
    return s;
}
vec3 pvpSky(vec3 d, float t) {
    vec3 p = d * 5.0;
    vec3 warp = vec3(skFbm(p + vec3(2.0, 7.1, 3.4)), skFbm(p + vec3(8.2, 3.4, 6.1)), skFbm(p + vec3(4.3, 9.2, 1.7))) + 0.015;
    float cloud = smoothstep(0.28, 0.72, skFbm5(p + (warp - 0.5) * 3.0 + vec3(t * 0.004, 0.0, 0.0)));
    float angle = acos(clamp(dot(d, normalize(vec3(0.0, 0.25, 1.0))), -1.0, 1.0));
    float rough = skFbm(d * 3.0 + vec3(4.0, 2.0, 7.0)) * 0.12;
    float hole = smoothstep(0.28 + rough, 0.75 + rough, angle);
    vec3 c = mix(vec3(0.055, 0.045, 0.13), vec3(0.20, 0.19, 0.39), smoothstep(0.08, 0.70, cloud));
    c = mix(c, vec3(0.48, 0.46, 0.72), smoothstep(0.45, 0.90, cloud) * 0.60);
    return c * cloud * hole * 1.15 + skStars(d, 160.0, 0.985, t) * 0.6;
}
