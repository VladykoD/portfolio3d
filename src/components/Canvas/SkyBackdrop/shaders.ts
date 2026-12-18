export const SKY_BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec3 vLocal;
  varying vec2 vUv;

  void main() {
    vLocal = position;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SKY_BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uStars;
  uniform vec2 uStarRepeat;
  uniform vec3 uTop;
  uniform vec3 uBot;
  uniform float uStop;

  varying vec3 vLocal;
  varying vec2 vUv;

  void main() {
    float down = 1.0 - clamp(vLocal.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uTop, uBot, clamp(down / uStop, 0.0, 1.0));
    vec4 stars = texture2D(uStars, vUv * uStarRepeat);
    col = mix(col, stars.rgb, stars.a);
    gl_FragColor = vec4(col, 1.0);
  }
`;
