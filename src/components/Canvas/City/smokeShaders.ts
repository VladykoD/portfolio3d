export const SMOKE_VERTEX_SHADER = /* glsl */ `
        varying vec2 vUv;

        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `;

export const SMOKE_FRAGMENT_SHADER = /* glsl */ `
        uniform float uTime;
        uniform float uCover;
        uniform float uDensity;
        uniform float uWisp;
        uniform float uFade;
        uniform float uSpeed;
        uniform float uScale;
        uniform vec3 uDeep;
        uniform vec3 uSky;

        varying vec2 vUv;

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
          vec2 p = vec2(vUv.x * uScale, vUv.y * 1.6);
          p.x += uTime * uSpeed;
          p.y -= uTime * uSpeed;
          float smoke = fbm(p);

          float rise = 1.0 - smoothstep(0.05, uFade, vUv.y);
          float side = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          float alpha = rise * side * (uDensity + uWisp * smoothstep(0.35, 0.8, smoke)) * uCover;

          vec3 col = mix(uDeep, uSky, smoothstep(0.0, uFade, vUv.y));
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `;
