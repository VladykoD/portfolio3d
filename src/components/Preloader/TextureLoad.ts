import { RepeatWrapping, Texture, TextureLoader } from 'three';

export class TextureLoad {
  private static textureLoader = new TextureLoader();

  private static textureCache: Map<string, Texture> = new Map();

  private static pending: Promise<void>[] = [];

  /**
   * Загружает текстуру с указанными параметрами повторения
   * @param path Путь к файлу текстуры
   * @param repeatX Коэффициент повторения по оси X
   * @param repeatY Коэффициент повторения по оси Y
   * @param useCache Использовать ли кэширование (по умолчанию true)
   * @returns Объект текстуры
   */
  public static loadTexture(
    path: string,
    repeatX: number = 1,
    repeatY: number = 1,
    useCache: boolean = true,
  ): Texture {
    const cacheKey = `${path}_${repeatX}_${repeatY}`;

    if (useCache && this.textureCache.has(cacheKey)) {
      return this.textureCache.get(cacheKey)!;
    }

    let resolveReady = () => {};
    const ready = new Promise<void>((resolve) => {
      resolveReady = resolve;
    });
    this.pending.push(ready);

    const texture = this.textureLoader.load(
      path,
      (loadedTexture) => {
        loadedTexture.wrapS = RepeatWrapping;
        loadedTexture.wrapT = RepeatWrapping;
        loadedTexture.repeat.set(repeatX, repeatY);
        loadedTexture.anisotropy = 4;
        resolveReady();
      },
      undefined,
      () => resolveReady(),
    );

    if (useCache) {
      this.textureCache.set(cacheKey, texture);
    }

    return texture;
  }

  public static whenReady(): Promise<void> {
    return Promise.all(this.pending).then(() => undefined);
  }

  public static clearCache(): void {
    this.textureCache.forEach((texture) => texture.dispose());
    this.textureCache.clear();
    this.pending = [];
  }
}
