/**
 * Переход-раскрытие: полоса загрузки по центру (y = 0.5) «коротит» и взрывается
 * в рой рваных глич-полос. Полосы разлетаются вверх и вниз, а за ними из центра
 * открывается окно со сценой — рой полос служит его верхней и нижней границей.
 * У границ окна и в зоне полос строки сцены рвутся по горизонтали и расслаиваются по RGB.
 * uProgress 0 — фон загрузки с центральной линией, 1 — сцена как есть.
 * Цвета — палитра сайта: фон #01010E, ядро #EAFCFF, тёплый неон #E59036,
 * акценты #DE527F, #566DCA / #7B99EF и мягкая подложка #471F53.
 */
import { Color, Vector2 } from 'three';

// Палитра задана числами sRGB: после GammaCorrectionShader кадр уже в sRGB,
// а THREE.Color перевёл бы hex в линейное пространство.
const srgb = (hex: number) =>
  new Color().setRGB(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

export const RevealShader = {
  name: 'RevealShader',

  uniforms: {
    tDiffuse: { value: null },
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uResolution: { value: new Vector2(1, 1) },
    // Число полос, не больше MAX_STRIPES в шейдере.
    uStripeCount: { value: 46 },
    // Сила горизонтального растяжения внутри полос.
    uSmear: { value: 0.35 },
    // Сила неонового свечения полос.
    uGlow: { value: 1.0 },
    // Сила цифрового глича: разрывы строк и RGB-сплит.
    uGlitch: { value: 1.0 },
    uBg: { value: srgb(0x01010e) },
    uCore: { value: srgb(0xeafcff) },
    uYellow: { value: srgb(0xe59036) },
    uPink: { value: srgb(0xde527f) },
    uBlue: { value: srgb(0x566dca) },
    uBlueLight: { value: srgb(0x7b99ef) },
    uPurple: { value: srgb(0x471f53) },
  },

  vertexShader: /* glsl */ `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,

  fragmentShader: /* glsl */ `
    #define MAX_STRIPES 48

    uniform sampler2D tDiffuse;
    uniform float uProgress;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uStripeCount;
    uniform float uSmear;
    uniform float uGlow;
    uniform float uGlitch;
    uniform vec3 uBg;
    uniform vec3 uCore;
    uniform vec3 uYellow;
    uniform vec3 uPink;
    uniform vec3 uBlue;
    uniform vec3 uBlueLight;
    uniform vec3 uPurple;

    varying vec2 vUv;

    float hash(float n) {
      return fract(sin(n) * 43758.5453123);
    }

    float hash2(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    vec3 palette(float pick) {
      vec3 neon = uYellow;
      neon = mix(neon, uPink, step(0.55, pick) * step(pick, 0.75));
      neon = mix(neon, uBlue, step(0.75, pick) * step(pick, 0.87));
      neon = mix(neon, uBlueLight, step(0.87, pick));
      return neon;
    }

    // Сцена с горизонтальным смещением строки и RGB-сплитом по X.
    vec3 sampleSplit(vec2 uv, float shift, float split) {
      float r = texture2D(tDiffuse, vec2(clamp(uv.x + shift + split, 0.0, 1.0), uv.y)).r;
      float g = texture2D(tDiffuse, vec2(clamp(uv.x + shift, 0.0, 1.0), uv.y)).g;
      float b = texture2D(tDiffuse, vec2(clamp(uv.x + shift - split, 0.0, 1.0), uv.y)).b;
      return vec3(r, g, b);
    }

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);

      if (uProgress >= 1.0) {
        gl_FragColor = base;
        return;
      }

      float p = max(uProgress, 0.0);
      float dy = abs(vUv.y - 0.5);
      float px = 1.0 / uResolution.y;
      // Дискретные тики времени: глич дёргается ступеньками, как VHS.
      float tick = floor(uTime * 24.0);
      float fastTick = floor(uTime * 36.0);

      // К концу глич и полосы затухают.
      float glitchFade = 1.0 - smoothstep(0.6, 0.97, p);
      float glitchAmt = uGlitch * glitchFade;

      // Пучок появляется после короткого «замыкания» центральной линии.
      float appear = smoothstep(0.035, 0.09, p);
      float fadeOut = 1.0 - smoothstep(0.86, 1.0, p);
      float thin = mix(1.0, 0.4, smoothstep(0.65, 1.0, p));

      // Окно со сценой открывается из центра после вспышки и отстаёт от фронта полос.
      float wp = clamp((p - 0.08) / 0.84, 0.0, 1.0);
      float windowHalf = pow(wp, 1.0) * 0.58;

      // Рваная граница окна: блоки строк сдвигаются ступеньками.
      float edgeRow = floor(vUv.y * uResolution.y / 3.0);
      float edgeNoise = hash(edgeRow * 1.7 + tick * 5.3);
      float jag = (step(0.62, edgeNoise) - 0.3) * 0.022 * glitchAmt * step(0.0001, wp);
      float windowEdge = 0.0025;
      float inWindow = 1.0 - smoothstep(windowHalf + jag - windowEdge, windowHalf + jag + windowEdge, dy);
      inWindow *= step(0.0001, wp);

      // --- Глич внутри окна: разрывы строк и RGB-сплит у границ раскрытия. ---
      float band = floor(vUv.y * 90.0);
      float bandNoise = hash(band * 3.17 + tick * 7.91);
      float bandActive = step(0.58, bandNoise);
      // Сильнее всего у границы окна, слабее в глубине открытой сцены.
      float edgeProx = exp(-max(windowHalf - dy, 0.0) * 9.0);
      float tearZone = mix(0.25, 1.0, edgeProx);
      float tear = (hash(band * 5.71 + tick * 2.37) - 0.5) * 0.22 * bandActive * tearZone * glitchAmt;
      // Крупные блоки-сдвиги.
      float bigBlock = floor(vUv.y * 22.0);
      float bigNoise = hash(bigBlock * 9.13 + fastTick * 1.77);
      tear += (bigNoise - 0.5) * 0.12 * step(0.8, bigNoise) * glitchAmt * tearZone;

      float split = (0.004 + 0.02 * edgeProx) * glitchAmt * (0.35 + 0.65 * bandActive);
      // На старте раскрытия сплит сильнее.
      split *= 1.0 + 0.8 * (1.0 - smoothstep(0.1, 0.45, p));

      vec3 scene = inWindow > 0.0 ? sampleSplit(vUv, tear, split) : base.rgb;

      // Внутри окна сцена с гличем, снаружи фон загрузки.
      vec3 rgb = mix(uBg, scene, inWindow);
      float alpha = mix(1.0, base.a, inWindow);

      // Глич-блоки внутри окна: короткие цветные прямоугольники палитры.
      if (inWindow > 0.5) {
        float bx = floor(vUv.x * 28.0);
        float blockNoise = hash2(vec2(bx, band) + tick * 0.37);
        float blockOn = step(0.982, blockNoise) * step(0.45, edgeProx) * glitchAmt;
        vec3 blockColor = palette(hash2(vec2(band, bx) + 3.1));
        rgb = mix(rgb, blockColor * 0.9, blockOn * 0.75);
      }

      float stripeCover = 0.0;
      vec3 stripeRgb = vec3(0.0);
      vec3 glowSum = vec3(0.0);
      float stripeSplit = 0.0;

      float count = max(uStripeCount, 1.0);

      for (int i = 0; i < MAX_STRIPES; i++) {
        float id = float(i);
        if (id >= uStripeCount) break;

        float h1 = hash(id * 17.13 + 1.7);
        float h2 = hash(id * 31.71 + 4.2);
        float h3 = hash(id * 53.37 + 8.9);
        float h4 = hash(id * 11.19 + 3.3);
        float h5 = hash(id * 71.53 + 6.1);
        float h6 = hash(id * 23.91 + 9.4);
        float h7 = hash(id * 43.17 + 5.5);

        // Чётные полосы идут вверх, нечётные вниз.
        float side = mod(id, 2.0) < 0.5 ? 1.0 : -1.0;

        // Положение полосы в рое: 0 — у границы окна, 1 — внешний край роя.
        float rank = clamp((floor(id / 2.0) + h3 * 0.8) / ceil(count / 2.0), 0.0, 1.0);

        // Рой тянется за границей окна и расширяется по мере разлёта.
        float spread = mix(0.05, 0.24, smoothstep(0.05, 0.9, p));
        float dist = windowHalf + 0.012 + pow(rank, 1.1) * spread + (h4 - 0.5) * 0.018;

        // Внешние полосы вылетают чуть раньше.
        float delay = rank * 0.05 + h2 * 0.03;
        float fly = smoothstep(delay, delay + 0.12, p);

        // В начале все полосы сжаты в плотный пучок в центре.
        float cluster = smoothstep(0.04, 0.16, p);
        float packed = (h7 - 0.5) * 0.03;
        dist = mix(abs(packed) * 0.5, dist, cluster * fly);

        float center = 0.5 + side * dist;

        // Толщина: от волосяной линии до полосы в несколько процентов высоты.
        float halfThick = mix(0.001, 0.013, pow(h1, 2.0)) * thin;

        float d = abs(vUv.y - center);
        float inside = 1.0 - smoothstep(halfThick - px, halfThick + px, d);
        // Мягкое внешнее свечение вокруг полосы (фиолетовая подложка).
        float halo = exp(-max(d - halfThick, 0.0) / (halfThick * 2.2 + 0.0025));

        // Внутри открытого окна полос нет: сцена там чистая от полос.
        float borderSide = smoothstep(windowHalf - 0.01, windowHalf + 0.02, dy);
        float visible = mix(borderSide, 1.0, 1.0 - inWindow);
        if (visible <= 0.001) continue;

        // Агрессивное дискретное мерцание: часть полос на тике почти гаснет или вспыхивает.
        float fn = hash(id * 5.7 + fastTick * 1.9);
        float flick = mix(0.25, 1.0, step(0.22, fn));
        flick *= 1.0 + 0.6 * step(0.9, fn);

        // Горизонтальная протяжённость: жёсткие ступенчатые срезы,
        // короткие глич-блоки и рваные штрихи, прыгающие по тикам.
        float seg = 1.0;
        float xj = vUv.x;
        if (h5 > 0.22) {
          // Сдвиг отрезка по тикам — рывками.
          float jump = (hash(id * 9.1 + fastTick * 2.3) - 0.5) * 0.12 * glitchFade;
          float segCenter = mix(0.05, 0.95, h6) + jump;
          float segHalf = h5 > 0.8 ? mix(0.015, 0.06, h7) : mix(0.05, 0.3, pow(h7, 1.5));
          seg = step(abs(xj - segCenter), segHalf);
        }
        // Рваные пропуски внутри полосы: ступенчатые вырезы по X.
        float cutCell = floor(vUv.x * 40.0);
        float cut = step(0.12 * glitchAmt, hash(cutCell * 1.31 + id * 7.7 + tick * 3.3));
        seg *= mix(1.0, cut, 0.8);

        float w = inside * seg * flick * appear * fadeOut * visible;
        float haloW = halo * seg * flick * appear * fadeOut * visible * (1.0 - inside);
        if (w <= 0.001 && haloW <= 0.01) continue;

        vec3 acc = vec3(0.0);
        if (w > 0.001) {
          // Сильное горизонтальное растяжение и сдвиг, свои у каждой полосы.
          float shift = (h6 - 0.5) * uSmear * 1.4;
          float span = uSmear * mix(0.6, 2.0, h3);
          float sx = vUv.x + shift + (vUv.x - 0.5) * uSmear * 0.8;

          const int SAMPLES = 8;
          for (int s = 0; s < SAMPLES; s++) {
            float q = float(s) / float(SAMPLES - 1) - 0.5;
            acc += texture2D(tDiffuse, vec2(clamp(sx + q * span, 0.0, 1.0), vUv.y)).rgb;
          }
          acc /= float(SAMPLES);
        }

        // Палитра: большинство полос тёплые (#E59036), часть розовые (#DE527F),
        // часть холодные (#566DCA / #7B99EF).
        float pick = hash(id * 19.37 + 7.7);
        vec3 neon = palette(pick);

        float lum = dot(acc, vec3(0.299, 0.587, 0.114));
        // Растянутая сцена даёт только яркость, цвет задаёт неон палитры.
        vec3 tinted = neon * (0.45 + lum * 0.8);

        // RGB-сплит на краях полосы: сверху розовый сдвиг, снизу голубой.
        float edgeUp = smoothstep(halfThick * 0.35, halfThick, vUv.y - center) * inside;
        float edgeDn = smoothstep(halfThick * 0.35, halfThick, center - vUv.y) * inside;
        tinted = mix(tinted, uPink * (0.8 + lum), edgeUp * 0.55 * glitchAmt);
        tinted = mix(tinted, uBlueLight * (0.8 + lum), edgeDn * 0.55 * glitchAmt);

        float coreLine = 1.0 - smoothstep(0.0, max(halfThick * 0.6, 0.0005), d);
        float hot = (1.0 - smoothstep(0.05, 0.3, p)) * 0.45 + coreLine * 0.35;

        stripeRgb = mix(stripeRgb, tinted, w * (1.0 - stripeCover * 0.5));
        stripeCover = max(stripeCover, w);
        stripeSplit = max(stripeSplit, w * (edgeUp + edgeDn));

        vec3 glow = neon * (0.3 + 0.25 * coreLine) + mix(neon, uCore, 0.7) * hot * coreLine * 0.6;
        glowSum += glow * w * uGlow;
        // Мягкая фиолетовая подложка вокруг полосы.
        glowSum += uPurple * haloW * 0.55 * uGlow;

        // Хроматические «хвосты» по краям полосы, смещённые по X.
        float fringe = halo * (1.0 - inside) * seg * appear * fadeOut * visible * glitchAmt;
        float fx = step(0.5, hash(cutCell + id * 3.3 + tick));
        glowSum += mix(uPink, uBlueLight, fx) * fringe * 0.35;
      }

      rgb = mix(rgb, stripeRgb, clamp(stripeCover, 0.0, 1.0));
      // Складываем свечение без выжигания в белое.
      rgb += glowSum * (1.0 - 0.55 * clamp(stripeCover, 0.0, 1.0));

      // --- Старт: центральная линия полосы загрузки, затем «замыкание» и взрыв. ---
      float lineHalf = 1.6 * px;
      float lineMask = 1.0 - smoothstep(lineHalf - px, lineHalf + px, dy);
      float lineGlow = exp(-dy / (5.0 * px)) * 0.55;
      // Линия живёт до взрыва и коротко мигает перед ним.
      float lineLife = 1.0 - smoothstep(0.06, 0.1, p);
      float shorting = smoothstep(0.015, 0.06, p);
      // Разрывы линии перед взрывом.
      float lineCell = floor(vUv.x * 36.0);
      float lineCut = mix(1.0, step(0.3, hash(lineCell * 2.7 + fastTick * 4.1)), shorting);
      float lineShift = (hash(fastTick * 3.3) - 0.5) * 0.04 * shorting;
      float lineMaskShifted = 1.0 - smoothstep(lineHalf - px, lineHalf + px, abs(vUv.y - 0.5 - lineShift * 0.1));
      float lineBody = mix(lineMask, lineMaskShifted * lineCut, shorting);
      // Горизонтальные обрывки, вылетающие из линии при замыкании.
      float burst = shorting * (1.0 - smoothstep(0.08, 0.14, p));
      float burstBand = exp(-dy / (0.012 + 0.03 * shorting));
      float burstNoise = step(0.55, hash(floor(vUv.y * uResolution.y / 2.0) * 1.9 + lineCell * 0.37 + fastTick));

      vec3 lineColor = uYellow * (lineGlow + lineBody * 0.9) + uCore * lineBody * 0.85;
      // Хроматические копии линии при замыкании.
      float ghost = (1.0 - smoothstep(lineHalf, lineHalf + px * 2.0, abs(dy - 3.0 * px * shorting)));
      lineColor += uPink * ghost * shorting * 0.7;
      lineColor += (uYellow * 0.8 + uCore * 0.2) * burst * burstBand * burstNoise * 0.9;
      rgb += lineColor * lineLife;
      float lineAlpha = clamp(lineBody + lineGlow, 0.0, 1.0) * lineLife;

      alpha = max(alpha, clamp(max(stripeCover, max(max(glowSum.r, glowSum.g), glowSum.b)), 0.0, 1.0));
      alpha = max(alpha, lineAlpha);

      gl_FragColor = vec4(rgb, alpha);
    }
  `,
};
