export const RadialRGBShiftShader = {
  uniforms: {
    tDiffuse: { value: null },
    uAmount: { value: 0.0016 },
    uInnerRadius: { value: 0.18 },
    uOuterRadius: { value: 0.72 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uAmount;
    uniform float uInnerRadius;
    uniform float uOuterRadius;

    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);
      float falloff = smoothstep(uInnerRadius, uOuterRadius, dist);
      vec2 dir = dist > 0.0001 ? centered / dist : vec2(0.0);
      vec2 offset = dir * (uAmount * falloff);

      vec4 centerSample = texture2D(tDiffuse, vUv);
      float r = texture2D(tDiffuse, clamp(vUv + offset, 0.0, 1.0)).r;
      float b = texture2D(tDiffuse, clamp(vUv - offset, 0.0, 1.0)).b;

      gl_FragColor = vec4(r, centerSample.g, b, centerSample.a);
    }
  `,
};
