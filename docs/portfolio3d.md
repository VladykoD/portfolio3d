# portfolio3d

Next.js 14 Pages, React 18, TypeScript, SCSS Modules, Three.js 0.163, GSAP, Swiper. Алиас `@/*` → `src/*`.

Цепочка экрана: `src/pages/index.tsx` → `src/components/MainPage/MainPage.tsx` → `src/components/Canvas/CanvasHandler.ts`.

Сцена: `Car`, `Road`, `RoadMarkings`, `NightSky`, `Mountains`. Стилистика сцены — Synthwave. Цикл — `src/assets/helpers/FrameHandler.ts`. Слайды — вертикальный Swiper, `updateSlide`. Анимация камеры и машин — GSAP. `dispose` уже есть.

Новый объект сцены — папка в `src/components/Canvas/`. Хуки и хелперы не переписывать: они в `src/hooks/` и `src/assets/helpers/`. Брать локальные копии, не создавать новые.

Анимация — GSAP. Ручной таймлайн не подменять.

`effector` есть в `package.json`, импортов нет. Стор не заводить, пока нет задачи на глобальный UI-флаг.

Брейкпоинты проекта: 375 / 640 / 961 / 1400. Набор 640 / 960 / 1440 / 1600 не подставлять.

## Скиллы

Читать, когда задача их касается:

- `three.js` — сцена, рендерер, камера, свет
- `react-imperative-handler` — canvas в React, `useEffect`, `dispose`
- `webgl-dispose-lifecycle` — очистка рендерера, композера, мешей
- `three-gltf-custom-materials` — только когда меняется материал машины (`GLTFLoader` в `Car.ts`)
- `ts-frame-handler`, `project-references` — локальные копии, не новые файлы
- `nextjs-react-typescript`, `typescript`, `scss-modules-next` — страницы, типы, стили
- `frontend-ui-engineering` — кнопки и блоки страницы

По задаче: `interactive-ui`, `browser-testing-with-devtools`, `media-lazy-motion`, `scroll-lock-transitions`, `mountain-noise`.

Не использовать: `vite`, `webgl2-scene-pipeline`, `webgl2-twgl-handler`, `webgl2-raw-effect-handler`, `game/*`, `ts-animation-timeline`, `effector-ui-state`, `layout-resilience`, `axios-api-layer`, `next-pages-isr`, `lottie`, `msdf-*`, `svg-sprite`.

## shaders-authoring

Источник: `~/.cursor/skills/shaders-authoring/SKILL.md` и `catalog.md`. В проект не копировать.

Только точечная правка. Сцену, `CanvasHandler` и материалы не переписывать на `shaders/react` и не переносить на сырой WebGL. Правка меша, GLTF или прохода `EffectComposer` идёт скиллами Three.js.

Точечная правка на `shaders/std` начинается с чтения этих двух файлов. Эффект собирается словами std и монтируется через `shaders/react`. Сырой WGSL — только если слова std нет.

`Car`, `Road`, `RoadMarkings`, `NightSky`, `Mountains`, bloom, film и RGB shift остаются в `CanvasHandler` на Three.js.

Пакет `shaders` ставить только когда точечная правка требует `shaders/std`. MCP `npx shaders install-mcp` не ставить.
