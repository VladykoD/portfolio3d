import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  Object3D,
  Quaternion,
  ShaderMaterial,
  SpotLight,
  Vector3,
} from 'three';
import { DRONE_SPOTLIGHT, VOLUMETRIC_CONE } from './droneConfig';
import {
  VOLUMETRIC_CONE_FRAGMENT_SHADER,
  VOLUMETRIC_CONE_VERTEX_SHADER,
} from './volumetricConeShaders';

const UP = new Vector3(0, 1, 0);
const MIN_BEAM_LENGTH = 0.001;

/**
 * Прожектор главного дрона: SpotLight + визуальный объёмный конус.
 * Живёт в группе NightSky; каждый кадр ставится в точку линзы и целится в машину.
 */
export class DroneSpotlight {
  private readonly light: SpotLight;

  private readonly target: Object3D;

  private readonly cone: Mesh;

  private readonly coneGeometry: CylinderGeometry;

  private readonly coneMaterial: ShaderMaterial;

  // Единичные направления вершин цилиндра в плоскости XZ и признак верхнего торца.
  private readonly unitX: Float32Array;

  private readonly unitZ: Float32Array;

  private readonly isTopRing: Uint8Array;

  private readonly lensPoint = new Vector3();

  private readonly aimPoint = new Vector3();

  private readonly direction = new Vector3();

  private readonly midpoint = new Vector3();

  private readonly localPoint = new Vector3();

  private readonly orientation = new Quaternion();

  private readonly parentOrientation = new Quaternion();

  public constructor(parent: Group) {
    this.light = new SpotLight(
      DRONE_SPOTLIGHT.color,
      DRONE_SPOTLIGHT.intensity,
      DRONE_SPOTLIGHT.minDistance,
      DRONE_SPOTLIGHT.angle,
      DRONE_SPOTLIGHT.penumbra,
      DRONE_SPOTLIGHT.decay,
    );
    this.light.castShadow = false;
    this.light.name = 'drone spotlight';

    this.target = new Object3D();
    this.target.name = 'drone spotlight target';
    this.light.target = this.target;

    this.coneGeometry = new CylinderGeometry(1, 1, 1, VOLUMETRIC_CONE.radialSegments, 1, true);
    const rings = this.captureUnitRings(this.coneGeometry);
    this.unitX = rings.x;
    this.unitZ = rings.z;
    this.isTopRing = rings.top;

    this.coneMaterial = new ShaderMaterial({
      uniforms: {
        uColorLens: { value: new Color(VOLUMETRIC_CONE.colorLens) },
        uColorBeam: { value: new Color(VOLUMETRIC_CONE.colorBeam) },
        uOpacity: { value: VOLUMETRIC_CONE.opacity },
      },
      vertexShader: VOLUMETRIC_CONE_VERTEX_SHADER,
      fragmentShader: VOLUMETRIC_CONE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    });

    this.cone = new Mesh(this.coneGeometry, this.coneMaterial);
    this.cone.renderOrder = VOLUMETRIC_CONE.renderOrder;
    this.cone.frustumCulled = false;

    parent.add(this.light, this.target, this.cone);
  }

  /**
   * @param droneCenter центр главного дрона в мировых координатах
   * @param droneRadius радиус главного дрона в мировых единицах
   * @param carPoint точка привязки машины в мировых координатах
   */
  public update(droneCenter: Vector3, droneRadius: number, carPoint: Vector3) {
    const parent = this.light.parent;
    if (!parent) return;

    this.aimPoint.copy(carPoint);
    this.aimPoint.y += DRONE_SPOTLIGHT.targetHeightOffset;

    this.direction.subVectors(this.aimPoint, droneCenter);
    const centerDistance = this.direction.length();
    if (centerDistance < MIN_BEAM_LENGTH) return;
    this.direction.divideScalar(centerDistance);

    this.lensPoint
      .copy(droneCenter)
      .addScaledVector(this.direction, droneRadius * DRONE_SPOTLIGHT.lensOffsetFactor);
    const beamLength = Math.max(this.lensPoint.distanceTo(this.aimPoint), MIN_BEAM_LENGTH);

    parent.updateWorldMatrix(true, false);
    this.placeLight(beamLength);
    this.placeCone(beamLength, droneRadius);
  }

  public setVisible(visible: boolean) {
    this.light.visible = visible;
    this.cone.visible = visible;
  }

  public getBeamLength() {
    return this.lensPoint.distanceTo(this.aimPoint);
  }

  private placeLight(beamLength: number) {
    const parent = this.light.parent!;

    this.light.position.copy(parent.worldToLocal(this.localPoint.copy(this.lensPoint)));
    this.target.position.copy(parent.worldToLocal(this.localPoint.copy(this.aimPoint)));
    this.light.distance = Math.max(
      DRONE_SPOTLIGHT.minDistance,
      beamLength * DRONE_SPOTLIGHT.distanceMargin,
    );
    this.target.updateMatrixWorld();
  }

  private placeCone(beamLength: number, droneRadius: number) {
    const parent = this.cone.parent!;
    const topRadius = droneRadius * VOLUMETRIC_CONE.topRadiusFactor;
    const bottomRadius = beamLength * Math.tan(VOLUMETRIC_CONE.spreadAngle);

    this.reshapeCone(beamLength, topRadius, bottomRadius);

    // Середина отрезка линза → машина; локальная ось +Y конуса смотрит на линзу.
    this.midpoint.copy(this.lensPoint).add(this.aimPoint).multiplyScalar(0.5);
    this.cone.position.copy(parent.worldToLocal(this.localPoint.copy(this.midpoint)));

    this.orientation.setFromUnitVectors(UP, this.localPoint.copy(this.direction).negate());
    this.cone.quaternion
      .copy(parent.getWorldQuaternion(this.parentOrientation))
      .invert()
      .multiply(this.orientation);
  }

  private reshapeCone(length: number, topRadius: number, bottomRadius: number) {
    const position = this.coneGeometry.attributes.position as BufferAttribute;

    for (let i = 0; i < position.count; i += 1) {
      const isTop = this.isTopRing[i] === 1;
      const radius = isTop ? topRadius : bottomRadius;
      position.setXYZ(
        i,
        this.unitX[i] * radius,
        isTop ? length / 2 : -length / 2,
        this.unitZ[i] * radius,
      );
    }

    position.needsUpdate = true;
    this.coneGeometry.computeVertexNormals();
  }

  private captureUnitRings(geometry: CylinderGeometry) {
    const position = geometry.attributes.position;
    const x = new Float32Array(position.count);
    const z = new Float32Array(position.count);
    const top = new Uint8Array(position.count);

    for (let i = 0; i < position.count; i += 1) {
      const radial = Math.hypot(position.getX(i), position.getZ(i)) || 1;
      x[i] = position.getX(i) / radial;
      z[i] = position.getZ(i) / radial;
      top[i] = position.getY(i) > 0 ? 1 : 0;
    }

    return { x, z, top };
  }

  public dispose() {
    this.light.parent?.remove(this.light, this.target, this.cone);
    this.light.dispose();
    this.coneGeometry.dispose();
    this.coneMaterial.dispose();
  }
}
