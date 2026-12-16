import { DefaultLoadingManager } from 'three';

type ProgressListener = (progress: number) => void;

/**
 * Считает реальный прогресс загрузки ассетов сцены (0..1).
 * THREE.DefaultLoadingManager учитывает TextureLoader и GLTFLoader,
 * плюс фоновые картинки из CSS, которые three не грузит.
 */
export class LoadProgress {
  private static listeners = new Set<ProgressListener>();

  private static managerLoaded = 0;

  private static managerTotal = 0;

  private static extraTotal = 0;

  private static extraLoaded = 0;

  private static attached = false;

  public static attach() {
    if (this.attached) return;
    this.attached = true;

    DefaultLoadingManager.onProgress = (_url, itemsLoaded, itemsTotal) => {
      this.managerLoaded = itemsLoaded;
      this.managerTotal = itemsTotal;
      this.emit();
    };
  }

  public static trackImage(src: string) {
    this.extraTotal += 1;

    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      this.extraLoaded += 1;
      this.emit();
    };

    const image = new Image();
    image.onload = done;
    image.onerror = done;
    image.src = src;
  }

  public static get(): number {
    const total = this.managerTotal + this.extraTotal;
    if (total === 0) return 0;

    return Math.min(1, (this.managerLoaded + this.extraLoaded) / total);
  }

  public static subscribe(listener: ProgressListener) {
    this.listeners.add(listener);
    listener(this.get());

    return () => {
      this.listeners.delete(listener);
    };
  }

  private static emit() {
    const progress = this.get();
    this.listeners.forEach((listener) => listener(progress));
  }
}
