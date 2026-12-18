import GUI from 'lil-gui';
import { CarChase, CHASE_DEFAULTS } from './chase';

export interface ChaseDebugState {
  vector: { on: boolean; candela: number } | null;
  precinct: {
    on: boolean;
    candela: number;
    red: number;
    blue: number;
    flash: number;
    marquee: number;
  } | null;
}

export function mountCarChaseDebug(parent: GUI, chases: readonly CarChase[]): ChaseDebugState {
  const folder = parent.addFolder('chase');
  const vector = chases.filter((chase) => chase.root.name === 'Vector');
  const precinct = chases.filter((chase) => chase.root.name === 'Precinct');
  const snapshot: ChaseDebugState = { vector: null, precinct: null };

  if (vector.length) {
    const state = { ...CHASE_DEFAULTS.vector };
    snapshot.vector = state;
    const car = folder.addFolder('Main Car');
    const apply = () => vector.forEach((chase) => chase.headlights(state.on, state.candela));
    car.add(state, 'on').name('headlights').onChange(apply);
    car.add(state, 'candela', 0, 100, 1).onChange(apply);
  }

  if (precinct.length) {
    const state = { ...CHASE_DEFAULTS.precinct };
    snapshot.precinct = state;
    const car = folder.addFolder('Precinct');
    const applyHeadlights = () => {
      precinct.forEach((chase) => chase.headlights(state.on, state.candela));
    };
    const applySiren = () => {
      precinct.forEach((chase) => chase.siren(state.red, state.blue, state.flash));
    };
    const applyMarquee = () => {
      precinct.forEach((chase) => chase.scroll(state.marquee, 1));
    };
    car.add(state, 'on').name('headlights').onChange(applyHeadlights);
    car.add(state, 'candela', 0, 100, 1).onChange(applyHeadlights);
    car.add(state, 'red', 0, 1, 0.01).onChange(applySiren);
    car.add(state, 'blue', 0, 1, 0.01).onChange(applySiren);
    car.add(state, 'flash', 0, 10, 0.1).name('siren candela').onChange(applySiren);
    car.add(state, 'marquee', 0, 1, 0.01).name('marquee s').onChange(applyMarquee);
  }

  return snapshot;
}
