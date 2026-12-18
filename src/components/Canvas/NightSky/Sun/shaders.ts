export const SUN_CONFIG = {
  radius: 17.6,
  position: [0, 4.2, -51.1] as const,
  discColors: {
    top: '#dfdf6d',
    mid: '#E59036',
    bot: '#dfdf6d',
  },
  smokeColors: {
    hot: '#ff7aa6',
    deep: '#d43b78',
  },
  smokeScale: 2.8,
  smokeZOffset: 0.4,
} as const;

export const SUN_VERTEX_SHADER = /* glsl */ `
        varying vec2 vLocal;

        void main() {
          vLocal = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `;

export const SUN_DISC_FRAGMENT_SHADER = /* glsl */ `
        #define STRIPES 8

        uniform float uRadius;
        uniform vec3 uColorTop;
        uniform vec3 uColorMid;
        uniform vec3 uColorBot;

        varying vec2 vLocal;

        void main() {
          if (length(vLocal) > uRadius) discard;

          // Верх полос — 60% высоты диска от низа. Шаг и толщина с рефа.
          float cut = 0.0;
          float gap = uRadius * 0.123;
          float thick = uRadius * 0.032;
          float y = mix(-uRadius, uRadius, 0.6) - thick * 0.5;
          for (int i = 0; i < STRIPES; i++) {
            cut = max(cut, step(abs(vLocal.y - y), thick * 0.5));
            y -= gap;
          }
          if (cut > 0.5) discard;

          float h = clamp(vLocal.y / uRadius * 0.5 + 0.5, 0.0, 1.0);
          vec3 col = mix(uColorBot, uColorMid, smoothstep(0.0, 0.55, h));
          col = mix(col, uColorTop, smoothstep(0.42, 1.0, h));

          float core = smoothstep(0.72, 0.0, length(vLocal) / uRadius);
          col = mix(col, uColorTop, core * smoothstep(0.25, 0.9, h) * 0.4);

          // Полосы: emissive 3. Диск бледнее, поэтому множитель ниже, иначе центр уходит в белый.
          col *= 2.4;

          gl_FragColor = vec4(col, 1.0);
        }
      `;

export const SUN_SMOKE_FRAGMENT_SHADER = /* glsl */ `
        uniform float uTime;
        uniform float uRadius;
        uniform vec3 uHot;
        uniform vec3 uDeep;

        varying vec2 vLocal;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          float r = length(vLocal) / uRadius;
          if (r > 1.4) discard;

          vec2 p = vLocal * 0.12;
          p.x += uTime * 0.04;
          p.y -= uTime * 0.05;
          float n = fbm(p);
          float n2 = fbm(p * 1.8 + vec2(3.0, -uTime * 0.03));
          float smoke = n * 0.65 + n2 * 0.35;

          float edge = smoothstep(1.35, 0.95, r);
          float low = smoothstep(0.15, -0.9, vLocal.y / uRadius);
          float alpha = smoothstep(0.4, 0.78, smoke) * edge * low * 0.35;

          gl_FragColor = vec4(mix(uDeep, uHot, smoke), alpha);
        }
      `;
