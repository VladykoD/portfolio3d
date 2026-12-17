import { CatmullRomCurve3, Vector3 } from 'three';

const pointsTunnel = [
  new Vector3(-4, 0, 42),
  new Vector3(-4, 0, 32),
  new Vector3(0, 0, 24),
  new Vector3(-4, 0, 16),
  new Vector3(0, 0, 8),
  new Vector3(0, 0, 5),
];

const tunnelCurve = new CatmullRomCurve3(pointsTunnel);
const tunnelShift = new Vector3(4, -1, 15);

export function tunnelLength() {
  return tunnelCurve.getLength();
}

export function tunnelAxis(t: number, point: Vector3, tangent: Vector3) {
  tunnelCurve.getPointAt(t, point);
  tunnelCurve.getTangentAt(t, tangent);
  point.add(tunnelShift);
}
