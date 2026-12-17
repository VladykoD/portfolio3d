---
name: mountain-noise
description: >-
  Builds synthwave mountain vertex heights on a Three.js PlaneGeometry with
  ImprovedNoise and random spikes, then bakes z into src/components/Canvas/Mountains/data.ts. Use when
  regenerating portfolio mountains, setNoise, or the mountain silhouette.
disable-model-invocation: true
---

# Высоты гор

Рантайм горы не строит. `MOUNTAIN_Z` в `src/components/Canvas/Mountains/data.ts` — один прогон функции ниже. Сетка: `PlaneGeometry(MOUNTAIN_WIDTH, 16, MOUNTAIN_X_SEGMENTS, 16)`. `MOUNTAIN_X_SEGMENTS = round(MOUNTAIN_WIDTH * 8 / 10)`, сейчас 24, вершин 425. `uvShift = (1, 1)`, `amplitude = 1`. Пики берёт `Math.random()`: каждый прогон даёт другой силуэт.

Новый силуэт: вызови `setNoise` один раз, прочитай `position.z`, замени массив в `MOUNTAIN_Z`. В конструктор `Mountains` функцию не возвращай.

```ts
import { BufferAttribute, BufferGeometry, Vector2 } from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

function setNoise(g: BufferGeometry, uvShift: Vector2, amplitude: number) {
  const perlin = new ImprovedNoise();
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const vec2 = new Vector2();

  if (!(uv instanceof BufferAttribute)) return;

  const heightAmplitude = amplitude * 0.9;

  for (let i = 0; i < pos.count; i++) {
    vec2.fromBufferAttribute(uv, i);

    const normalizedX = vec2.x;
    const edgeMaskX = 1 - Math.pow(Math.abs(normalizedX - 0.5) * 2, 1.5);
    const edgeMaskY = 1;

    vec2.add(uvShift).multiplyScalar(heightAmplitude * 5);

    let noise = 0;
    noise += perlin.noise(vec2.y * 0.5, vec2.x * 2, 0) * 1.2;
    noise = Math.abs(noise);
    noise = Math.pow(noise, 0.25);

    const height = noise * heightAmplitude * edgeMaskX * edgeMaskY;

    if (edgeMaskX > 0.2) {
      const spikeIntensity = Math.random() * Math.random();
      const spike = spikeIntensity * 3.0 * heightAmplitude * edgeMaskX * edgeMaskY;
      pos.setZ(i, height + spike);
    } else {
      pos.setZ(i, height);
    }
  }

  pos.needsUpdate = true;
  g.computeVertexNormals();
}
```
