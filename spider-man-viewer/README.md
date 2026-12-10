# Spider-Man Suit Study

A small, self-contained browser viewer for a procedural full-body Spider-Man suit model. The figure is assembled from Three.js geometry with raised web lines, a woven fabric texture, chest insignia, and soft studio lighting.

## Requirements

- Node.js 22 or newer
- npm 10 or newer

## Commands

Run these from this directory:

```sh
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run preview -- --host 0.0.0.0 --port 8080 --strictPort
```

The browser view supports drag-to-orbit, scroll or buttons to zoom, arrow-key orbit when the canvas is focused, a reset control, and a turntable toggle. It uses system fonts and does not require external model or image assets.
