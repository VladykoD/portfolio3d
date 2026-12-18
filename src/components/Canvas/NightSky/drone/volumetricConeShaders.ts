export const VOLUMETRIC_CONE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying float vAlong;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    // uv.y = 1 на верхнем торце (+Y, у линзы), 0 на нижнем (у дороги): t = 0 у линзы, 1 у дороги.
    vAlong = 1.0 - uv.y;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const VOLUMETRIC_CONE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorLens;
  uniform vec3 uColorBeam;
  uniform float uOpacity;

  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying float vAlong;

  void main() {
    float t = clamp(vAlong, 0.0, 1.0);
    float fresnel = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
    float along = smoothstep(0.0, 0.06, t) * pow(1.0 - t, 1.8);
    vec3 color = mix(uColorLens, uColorBeam, smoothstep(0.0, 0.25, t));
    gl_FragColor = vec4(color, uOpacity * fresnel * along);
  }
`;
