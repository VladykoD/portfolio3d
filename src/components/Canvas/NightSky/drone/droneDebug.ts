import GUI from 'lil-gui';
import { DronePlacement } from './droneConfig';

const POSITION_STEP = 0.01;

export interface DebugDrone {
  label: string;
  slides: DronePlacement[];
}

export function mountDroneDebug(
  gui: GUI,
  drones: readonly DebugDrone[],
  getSlideIndex: () => number,
  onApply: () => void,
): void {
  const root = gui.addFolder('дроны');

  drones.forEach((drone) => {
    const folder = root.addFolder(drone.label);
    const current = () => drone.slides[getSlideIndex()] ?? drone.slides[0];
    const proxy = {
      get x() {
        return current().x;
      },
      set x(value: number) {
        current().x = value;
      },
      get y() {
        return current().y;
      },
      set y(value: number) {
        current().y = value;
      },
      get z() {
        return current().z;
      },
      set z(value: number) {
        current().z = value;
      },
    };

    folder.add(proxy, 'x', -30, 30, POSITION_STEP).listen().onChange(onApply);
    folder.add(proxy, 'y', -10, 20, POSITION_STEP).listen().onChange(onApply);
    folder.add(proxy, 'z', 0, 160, POSITION_STEP).listen().onChange(onApply);
  });
}
