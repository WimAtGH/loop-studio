window.LOOP_PALETTES = {
  cyber:   { c0: [0.01, 0.03, 0.08], c1: [0.05, 0.55, 1.00], c2: [0.45, 0.15, 0.95] },
  gold:    { c0: [0.05, 0.03, 0.01], c1: [1.00, 0.72, 0.18], c2: [1.00, 0.38, 0.08] },
  cyan:    { c0: [0.01, 0.04, 0.06], c1: [0.00, 0.85, 0.95], c2: [0.10, 0.45, 1.00] },
  neon:    { c0: [0.04, 0.01, 0.07], c1: [1.00, 0.12, 0.65], c2: [0.00, 0.90, 1.00] },
  emerald: { c0: [0.01, 0.05, 0.04], c1: [0.10, 0.95, 0.55], c2: [0.05, 0.55, 0.85] },
  crimson: { c0: [0.06, 0.01, 0.02], c1: [1.00, 0.18, 0.25], c2: [1.00, 0.55, 0.10] }
};

window.LOOP_HELPERS = `
float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
float glowLine(vec2 p, vec2 a, vec2 b, float w) {
  float d = segDist(p, a, b);
  return w / (d + w) * smoothstep(w * 14.0, 0.0, d);
}
float bokeh(vec2 p, vec2 c, float r, float blur) {
  float d = length(p - c);
  return smoothstep(r + blur, r - blur, d) * (0.6 + 0.4 * smoothstep(r, 0.0, d));
}
`;

window.LOOP_TEMPLATES = {
  neural: `// Neural Network & Glowing Data Nodes (Shutterstock Tech Style)
vec3 scene(vec2 uv) {
  vec3 c = C0 * (1.2 - 0.35 * length(uv));
  float centerMask = mix(1.0, smoothstep(0.18, 0.72, length(uv)), M);
  int count = int(14.0 + D * 12.0);
  vec2 pts[26];
  for (int i = 0; i < 26; i++) {
    if (i >= count) break;
    float fi = float(i);
    float a1 = P * L * (1.0 + mod(fi, 2.0)) + fi * 2.399;
    float a2 = P * L * (1.0 + mod(fi + 1.0, 2.0)) + fi * 1.713;
    vec2 base = vec2(sin(fi * 12.9898) * 1.45, cos(fi * 78.233) * 0.82);
    pts[i] = base + 0.16 * vec2(cos(a1), sin(a2));
  }
  for (int i = 0; i < 26; i++) {
    if (i >= count) break;
    for (int j = i + 1; j < 26; j++) {
      if (j >= count) break;
      float dist = length(pts[i] - pts[j]);
      if (dist < 0.72) {
        float fade = smoothstep(0.72, 0.18, dist);
        float pulse = 0.65 + 0.35 * sin(P * L * 2.0 - dist * 8.0 + float(i));
        c += mix(C1, C2, float(j) / 26.0) * glowLine(uv, pts[i], pts[j], 0.0022) * fade * pulse * G * 0.75 * centerMask;
      }
    }
  }
  for (int i = 0; i < 26; i++) {
    if (i >= count) break;
    float fi = float(i);
    float tw = 0.7 + 0.3 * sin(P * L * 3.0 + fi * 1.9);
    float d = length(uv - pts[i]);
    c += mix(C1, vec3(1.0), 0.45) * (0.0045 / (d * d + 0.0025)) * tw * G * 0.45 * centerMask;
  }
  return c;
}`,

  tunnel: `// High-Speed Velocity Light Trails Tunnel
vec3 scene(vec2 uv) {
  vec3 c = C0;
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float centerMask = mix(1.0, smoothstep(0.12, 0.55, r), M);
  int lanes = int(28.0 + D * 36.0);
  float sector = floor((ang + 3.14159265) / TAU * float(lanes));
  float sectorCenter = (sector + 0.5) / float(lanes) * TAU - 3.14159265;
  float angDist = abs(ang - sectorCenter) * r;
  float rnd = fract(sin(sector * 91.345) * 47453.5453);
  float speed = 1.0 + floor(rnd * 3.0);
  float z = fract(0.35 / max(r, 0.04) - (P / TAU) * L * speed + rnd);
  float streak = smoothstep(0.0, 0.15, z) * smoothstep(0.85, 0.25, z);
  float beam = smoothstep(0.018 * (0.4 + rnd), 0.001, angDist);
  vec3 col = mix(C1, C2, fract(rnd * 7.13));
  c += col * beam * streak * smoothstep(0.05, 0.35, r) * G * 1.6 * centerMask;
  c += C1 * 0.08 * exp(-r * 3.5) * (1.0 - M * 0.6);
  return c;
}`,

  circuit: `// Microchip Data Flow & Circuit Grid
vec3 scene(vec2 uv) {
  vec3 c = C0 * (1.1 - 0.25 * length(uv));
  float centerMask = mix(1.0, smoothstep(0.22, 0.75, length(uv)), M);
  float scale = 4.0 + floor(D * 4.0);
  vec2 g = uv * scale;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float rnd = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
  if (rnd > 0.5) f.x = -f.x;
  float d = abs(abs(f.x + f.y) - 0.5);
  float line = smoothstep(0.045, 0.01, d);
  float pulsePos = fract((P / TAU) * L * 2.0 + rnd * 4.0);
  float pulse = smoothstep(0.18, 0.0, abs(fract(f.x - f.y) - pulsePos));
  vec3 col = mix(C1, C2, step(0.65, rnd));
  c += col * line * (0.18 + 1.35 * pulse) * G * centerMask;
  float node = smoothstep(0.09, 0.03, length(abs(f) - 0.5));
  c += mix(C1, vec3(1.0), 0.35) * node * 0.45 * G * centerMask;
  return c;
}`,

  ring: `// Glowing Energy Particle Ring & Bokeh
vec3 scene(vec2 uv) {
  vec3 c = C0;
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float ringRadius = 0.54;
  float halo = exp(-abs(r - ringRadius) * 14.0);
  float wave = 0.8 + 0.2 * sin(ang * 6.0 + P * L * 2.0);
  c += mix(C1, C2, 0.5 + 0.5 * cos(ang * 2.0 - P * L)) * halo * wave * G * 0.9;
  int count = int(32.0 + D * 32.0);
  for (int i = 0; i < 64; i++) {
    if (i >= count) break;
    float fi = float(i);
    float rnd = fract(sin(fi * 45.123) * 19283.43);
    float orbit = ringRadius + (rnd - 0.5) * 0.26;
    float spd = (rnd > 0.5 ? 1.0 : -1.0) * (1.0 + floor(rnd * 2.0));
    float a = fi / float(count) * TAU + P * L * spd;
    vec2 pos = vec2(cos(a), sin(a)) * orbit;
    float size = 0.008 + rnd * 0.016;
    float tw = 0.6 + 0.4 * sin(P * L * 3.0 + fi * 2.1);
    c += mix(C1, C2, rnd) * bokeh(uv, pos, size, size * 0.8) * tw * G * 0.95;
  }
  return c;
}`,

  ribbons: `// Abstract Glass Ribbons & RGB Flow
vec3 scene(vec2 uv) {
  vec3 c = C0 * (1.15 - 0.3 * length(uv));
  float centerMask = mix(1.0, smoothstep(0.15, 0.68, length(uv)), M);
  int count = 4 + int(D * 4.0);
  for (int i = 0; i < 8; i++) {
    if (i >= count) break;
    float fi = float(i);
    float phase = P * L + fi * 0.85;
    float y = 0.28 * sin(uv.x * (2.2 + fi * 0.35) + phase)
            + 0.14 * cos(uv.x * 3.5 - P * L * 2.0 + fi);
    float dist = abs(uv.y - y);
    float ribbon = smoothstep(0.14, 0.0, dist);
    float core = 0.006 / (dist + 0.005);
    vec3 col = mix(C1, C2, fi / float(count));
    c += col * (ribbon * 0.32 + core * 0.45) * G * centerMask;
  }
  return c;
}`
};
