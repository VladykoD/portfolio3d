import { Curve, Vector3 } from 'three';
import { tunnelAxis, tunnelLength } from '@/components/Canvas/RoadMarkings/RoadMarkings';
import { FORE_INNER } from '@/components/Canvas/Mountains/data';

export const STRIPE_CONFIG = {
  y: -1.92,
  offset: 1.85,
  radius: 0.04,
  startZ: 82.7,
  aheadExtension: 2.4,
  tubularSegments: 240,
  radialSegments: 4,
} as const;

export class StripeCurve extends Curve<Vector3> {
  private readonly length: number;

  private readonly lead: number;

  private readonly total: number;

  private readonly point = new Vector3();

  private readonly tangent = new Vector3();

  private readonly start = new Vector3();

  private readonly backX: number;

  private readonly backZ: number;

  private readonly extra: Vector3[];

  private readonly extraLength: number;

  constructor(private readonly side: number) {
    super();
    this.length = tunnelLength();

    const startTangent = new Vector3();
    tunnelAxis(0, this.start, startTangent);
    const startHoriz = Math.hypot(startTangent.x, startTangent.z) || 1;
    this.backX = -startTangent.x / startHoriz;
    this.backZ = -startTangent.z / startHoriz;
    this.lead = (STRIPE_CONFIG.startZ - this.start.z) / this.backZ;

    const end = new Vector3();
    const endTangent = new Vector3();
    tunnelAxis(1, end, endTangent);
    const endHoriz = Math.hypot(endTangent.x, endTangent.z) || 1;
    const join = new Vector3(
      end.x + (-endTangent.z / endHoriz) * this.side * STRIPE_CONFIG.offset,
      STRIPE_CONFIG.y,
      end.z + (endTangent.x / endHoriz) * this.side * STRIPE_CONFIG.offset,
    );
    const ahead = new Vector3(
      join.x + (endTangent.x / endHoriz) * STRIPE_CONFIG.aheadExtension,
      STRIPE_CONFIG.y,
      join.z + (endTangent.z / endHoriz) * STRIPE_CONFIG.aheadExtension,
    );
    const rim = FORE_INNER[this.side].map(([x, z]) => new Vector3(x, STRIPE_CONFIG.y, z));
    this.extra = [join, ahead, ...rim];
    this.extraLength = this.extra.reduce(
      (sum, point, index) => sum + (index === 0 ? 0 : this.extra[index - 1].distanceTo(point)),
      0,
    );
    this.total = this.lead + this.length + this.extraLength;
  }

  getPoint(t: number, target = new Vector3()) {
    const dist = t * this.total - this.lead;

    if (dist > this.length) {
      let remain = dist - this.length;

      for (let i = 0; i < this.extra.length - 1; i++) {
        const from = this.extra[i];
        const to = this.extra[i + 1];
        const span = from.distanceTo(to) || 1;
        if (remain <= span || i === this.extra.length - 2) {
          return target.lerpVectors(from, to, Math.min(1, remain / span));
        }
        remain -= span;
      }
    }

    let nx: number;
    let nz: number;

    if (dist <= 0) {
      const back = -dist;
      this.point.set(
        this.start.x + this.backX * back,
        this.start.y,
        this.start.z + this.backZ * back,
      );
      nx = this.backZ;
      nz = -this.backX;
    } else {
      tunnelAxis(Math.min(1, dist / this.length), this.point, this.tangent);
      const horiz = Math.hypot(this.tangent.x, this.tangent.z) || 1;
      nx = -this.tangent.z / horiz;
      nz = this.tangent.x / horiz;
    }

    const lateral = this.side * STRIPE_CONFIG.offset;
    target.set(this.point.x + nx * lateral, STRIPE_CONFIG.y, this.point.z + nz * lateral);
    return target;
  }
}
