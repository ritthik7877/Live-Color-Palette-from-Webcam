# ChromaLens

ChromaLens is a browser-only live color palette extractor for discovering colors from cameras and images. Camera frames and uploaded images are processed locally; there is no backend or external color library.

## Features

- Live webcam capture with front/back camera selection, mirroring, permission/error feedback, and a 64×64 sampling canvas
- Adjustable 3–8 color palette, dominance percentages, smoothed swatches, and freeze/resume
- Image upload and click-to-sample eyedropper with an 8× loupe
- HEX, RGB, and HSL swatches with copy actions
- CSS variables, Tailwind configuration, JSON, and PNG strip export
- WCAG contrast checker with text-size pass/fail results and an accessible text color suggestion
- Palette history with rename, reload, and delete (up to 20 palettes in localStorage)
- Complementary, analogous, and triadic color harmonies
- Keyboard shortcuts: **Space** freezes/resumes; **C** copies the dominant HEX color

## Setup

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Webcam access requires localhost or HTTPS and browser permission.

## Tests and production build

```sh
npm test
npm run build
npm run lint
npm run preview
```

The generated `dist/` folder is static-site deployable.

## How palette extraction works

Each video frame (or image) is downscaled to 64×64 before color analysis. K-means starts with separated RGB samples, assigns every sampled pixel to its nearest centroid, and recomputes each centroid as the mean of its assigned pixels. The final groups are ordered by pixel count; their shares become the swatch percentages. For a live source, successive centroids are blended to soften frame-to-frame changes. Processing pauses while the tab is hidden and when the palette is frozen.
