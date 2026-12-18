import GUI from 'lil-gui';
import { CarChase } from './chase';

export function mountCarChaseDebug(chases: readonly CarChase[]): GUI {
  const gui = new GUI({ title: 'chase', closeFolders: true });
  gui.domElement.style.left = '0';
  gui.domElement.style.right = 'auto';

  const vector = chases.filter((chase) => chase.root.name === 'Vector');
  const precinct = chases.filter((chase) => chase.root.name === 'Precinct');

  if (vector.length) {
    const state = { on: true, candela: 22 };
    const folder = gui.addFolder('Vector');
    const apply = () => vector.forEach((chase) => chase.headlights(state.on, state.candela));
    folder.add(state, 'on').name('headlights').onChange(apply);
    folder.add(state, 'candela', 0, 3000, 1).onChange(apply);
  }

  if (precinct.length) {
    const state = { on: true, candela: 22, red: 1, blue: 1, flash: 1.2, marquee: 0 };
    const folder = gui.addFolder('Precinct');
    const apply = () => {
      precinct.forEach((chase) => {
        chase.headlights(state.on, state.candela);
        chase.siren(state.red, state.blue, state.flash);
        chase.scroll(state.marquee);
      });
    };
    folder.add(state, 'on').name('headlights').onChange(apply);
    folder.add(state, 'candela', 0, 3000, 1).onChange(apply);
    folder.add(state, 'red', 0, 1, 0.01).onChange(apply);
    folder.add(state, 'blue', 0, 1, 0.01).onChange(apply);
    folder.add(state, 'flash', 0, 400, 0.1).name('siren candela').onChange(apply);
    folder.add(state, 'marquee', 0, 3, 0.01).name('marquee s').onChange(apply);
  }

  gui.close();
  return gui;
}
