import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
  PCFSoftShadowMap,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import './style.css'
import { createCharacterModel, createStudioFloor } from './model.ts'

function mountViewer(): void {
const app = document.querySelector<HTMLDivElement>('#app')
if (!app) throw new Error('The viewer root element is missing.')

app.innerHTML = `
  <div class="app-shell">
    <header class="topbar">
      <a class="brand" href="#top" aria-label="Spider-Man suit study home">
        <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
        <span>FORM / STUDY</span>
      </a>
      <div class="topbar-meta" aria-label="Collection and format">
        <span>CHARACTER SERIES <b>01</b></span>
        <span class="topbar-divider" aria-hidden="true"></span>
        <span>INTERACTIVE MODEL</span>
      </div>
      <span class="topbar-index">3D&nbsp; — &nbsp;01</span>
    </header>

    <main id="top" class="page-layout">
      <section class="character-copy" aria-labelledby="character-title">
        <div class="identity-block">
          <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span> SUIT STUDY <span class="eyebrow-number">/ 001</span></p>
          <h1 id="character-title">SPIDER<span>MAN</span></h1>
          <p class="intro">A classic red-and-blue suit, translated into a tactile, full-body 3D study.</p>
        </div>

        <div class="suit-swatches" aria-label="Suit colors">
          <span class="swatch swatch-red"><i aria-hidden="true"></i> CARMINE</span>
          <span class="swatch swatch-blue"><i aria-hidden="true"></i> COBALT</span>
          <span class="swatch swatch-black"><i aria-hidden="true"></i> GRAPHITE</span>
        </div>

        <div class="detail-card">
          <p class="card-kicker">MODEL DETAILS</p>
          <dl>
            <div><dt>POSE</dt><dd>Neutral A-pose</dd></div>
            <div><dt>SURFACE</dt><dd>Raised web / woven suit</dd></div>
            <div><dt>LIGHT</dt><dd>Soft studio, 3-point</dd></div>
          </dl>
        </div>

        <p class="copy-note"><span>01</span> Drag to inspect the silhouette and suit details from every angle.</p>
      </section>

      <section class="viewer-panel" aria-label="Interactive 3D character viewer">
        <div class="stage-heading">
          <span><i class="live-dot" aria-hidden="true"></i> CHARACTER / FRONT STUDY</span>
          <span>360° VIEW</span>
        </div>
        <div id="model-stage" class="model-stage">
          <canvas id="model-canvas" tabindex="0" aria-label="Interactive 3D Spider-Man model. Drag to orbit, scroll to zoom, or focus and use the arrow keys."></canvas>
          <div class="stage-caption" aria-hidden="true">
            <span>FIG. 01</span>
            <span>FULL-BODY / A-POSE</span>
          </div>
          <div class="control-dock" role="group" aria-label="3D model controls">
            <button id="spin-toggle" class="control-button spin-button" type="button" aria-pressed="true">
              <svg class="pause-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9M11 3.5v9" /></svg>
              <svg class="play-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m5 3.2 7 4.8-7 4.8z" /></svg>
              <span class="button-label">Pause turntable</span>
            </button>
            <span class="control-separator" aria-hidden="true"></span>
            <button id="zoom-out" class="icon-button" type="button" aria-label="Zoom out"><span aria-hidden="true">−</span></button>
            <button id="zoom-in" class="icon-button" type="button" aria-label="Zoom in"><span aria-hidden="true">+</span></button>
            <button id="reset-view" class="control-button reset-button" type="button">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 7.1a4.9 4.9 0 1 1 .2 2.5M3 3.9v3.4h3.4" /></svg>
              <span>Reset view</span>
            </button>
          </div>
          <p id="viewer-status" class="sr-only" role="status" aria-live="polite">3D model ready. Turntable is playing.</p>
        </div>
      </section>
    </main>

    <footer class="page-footer">
      <span>SPIDER-MAN / SUIT STUDY</span>
      <span>PROCEDURAL 3D MODEL <i aria-hidden="true">·</i> REAL-TIME STUDIO VIEW</span>
    </footer>
  </div>
`

const stage = document.querySelector<HTMLDivElement>('#model-stage')
const canvas = document.querySelector<HTMLCanvasElement>('#model-canvas')
const spinToggle = document.querySelector<HTMLButtonElement>('#spin-toggle')
const resetButton = document.querySelector<HTMLButtonElement>('#reset-view')
const zoomInButton = document.querySelector<HTMLButtonElement>('#zoom-in')
const zoomOutButton = document.querySelector<HTMLButtonElement>('#zoom-out')
const status = document.querySelector<HTMLParagraphElement>('#viewer-status')

if (!stage || !canvas || !spinToggle || !resetButton || !zoomInButton || !zoomOutButton || !status) {
  throw new Error('The 3D viewer controls could not be initialized.')
}

const viewerStage = stage
const spinButton = spinToggle
const resetControl = resetButton
const zoomInControl = zoomInButton
const zoomOutControl = zoomOutButton
const viewerStatus = status

let renderer: WebGLRenderer
try {
  renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
} catch {
  const notice = document.createElement('div')
  notice.className = 'viewer-fallback'
  notice.setAttribute('role', 'status')
  notice.textContent = 'WebGL is unavailable in this browser, so the 3D model cannot be displayed.'
  viewerStage.replaceChildren(notice)
  for (const button of [spinButton, resetControl, zoomInControl, zoomOutControl]) button.disabled = true
  viewerStatus.textContent = '3D model unavailable. This browser does not support WebGL.'
  return
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
renderer.outputColorSpace = 'srgb'
renderer.toneMapping = ACESFilmicToneMapping
renderer.toneMappingExposure = 1.12
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap

const scene = new Scene()
scene.background = new Color('#d8dadd')

const camera = new PerspectiveCamera(38, 1, 0.1, 60)
camera.position.set(4.6, 3.72, 8.3)

const controls = new OrbitControls(camera, canvas)
controls.target.set(0, 2.18, 0)
controls.enableDamping = true
controls.dampingFactor = 0.075
controls.enablePan = false
controls.minDistance = 5
controls.maxDistance = 11
controls.minPolarAngle = 0.18
controls.maxPolarAngle = Math.PI * 0.49
controls.autoRotateSpeed = 1.25
controls.listenToKeyEvents(canvas)
controls.update()
controls.saveState()

const keyLight = new DirectionalLight('#fff6ed', 4.2)
keyLight.position.set(-4.5, 8, 6)
keyLight.castShadow = true
keyLight.shadow.mapSize.set(2048, 2048)
keyLight.shadow.camera.left = -5
keyLight.shadow.camera.right = 5
keyLight.shadow.camera.top = 7
keyLight.shadow.camera.bottom = -2
keyLight.shadow.bias = -0.00012
keyLight.shadow.normalBias = 0.035
keyLight.shadow.radius = 5
scene.add(keyLight)

const fillLight = new DirectionalLight('#dceaff', 2.3)
fillLight.position.set(5, 4.5, 4)
scene.add(fillLight)

const rimLight = new DirectionalLight('#ffffff', 3.2)
rimLight.position.set(1.5, 6, -4)
scene.add(rimLight)

scene.add(new HemisphereLight('#f4f6ff', '#9b9da4', 2.1))
scene.add(createStudioFloor())
scene.add(createCharacterModel())

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
controls.autoRotate = !reduceMotion.matches

function updateSpinButton(): void {
  const isPlaying = controls.autoRotate
  spinButton.setAttribute('aria-pressed', String(isPlaying))
  const label = spinButton.querySelector<HTMLSpanElement>('.button-label')
  if (label) label.textContent = isPlaying ? 'Pause turntable' : 'Start turntable'
  viewerStatus.textContent = isPlaying ? 'Turntable is playing.' : 'Turntable is paused.'
}

updateSpinButton()

spinButton.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate
  updateSpinButton()
})

resetControl.addEventListener('click', () => {
  controls.reset()
  viewerStatus.textContent = 'View reset to the front three-quarter angle.'
})

function zoom(factor: number): void {
  const distance = camera.position.distanceTo(controls.target)
  const nextDistance = Math.min(controls.maxDistance, Math.max(controls.minDistance, distance * factor))
  camera.position.sub(controls.target).setLength(nextDistance).add(controls.target)
  controls.update()
  viewerStatus.textContent = factor < 1 ? 'Zoomed in.' : 'Zoomed out.'
}

zoomInControl.addEventListener('click', () => zoom(0.86))
zoomOutControl.addEventListener('click', () => zoom(1.16))

function resizeViewer(): void {
  const width = viewerStage.clientWidth
  const height = viewerStage.clientHeight
  if (!width || !height) return
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
}

const resizeObserver = new ResizeObserver(resizeViewer)
resizeObserver.observe(viewerStage)
window.addEventListener('resize', resizeViewer)
resizeViewer()

let animationFrame = 0
function render(): void {
  controls.update()
  renderer.render(scene, camera)
  animationFrame = window.requestAnimationFrame(render)
}
render()

window.addEventListener('pagehide', () => {
  window.cancelAnimationFrame(animationFrame)
  resizeObserver.disconnect()
  controls.dispose()
  renderer.dispose()
})
}

mountViewer()
