import {
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Material,
} from 'three'

const palette = {
  red: '#b80f1f',
  redLight: '#d32232',
  blue: '#153f78',
  blueShadow: '#0b2a54',
  black: '#101318',
  eye: '#f4f4ef',
  sole: '#111923',
}

function createFabricTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null

  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = 'rgba(23, 30, 39, 0.09)'
  context.lineWidth = 1

  const size = 12
  const hexHeight = Math.sqrt(3) * size
  for (let row = -1; row < canvas.height / hexHeight + 1; row += 1) {
    for (let column = -1; column < canvas.width / (size * 1.5) + 1; column += 1) {
      const x = column * size * 1.5
      const y = row * hexHeight + (column % 2 === 0 ? 0 : hexHeight / 2)
      context.beginPath()
      for (let corner = 0; corner <= 6; corner += 1) {
        const angle = (Math.PI / 3) * corner
        const pointX = x + size * Math.cos(angle)
        const pointY = y + size * Math.sin(angle)
        if (corner === 0) context.moveTo(pointX, pointY)
        else context.lineTo(pointX, pointY)
      }
      context.stroke()
    }
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = 'srgb'
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(2, 2)
  texture.anisotropy = 4
  return texture
}

function makeFabricMaterial(color: string): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: new Color(color),
    map: createFabricTexture(),
    roughness: 0.72,
    metalness: 0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.62,
  })
}

function addEllipsoid(
  parent: Group,
  name: string,
  position: Vector3,
  scale: Vector3,
  material: Material,
  widthSegments = 28,
  heightSegments = 20,
): Mesh {
  const mesh = new Mesh(
    new SphereGeometry(1, widthSegments, heightSegments),
    material,
  )
  mesh.name = name
  mesh.position.copy(position)
  mesh.scale.copy(scale)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function addLimbSegment(
  parent: Group,
  name: string,
  start: Vector3,
  end: Vector3,
  startRadius: number,
  endRadius: number,
  material: Material,
  capEnds = true,
): void {
  const direction = new Vector3().subVectors(end, start)
  const length = direction.length()
  const mesh = new Mesh(
    new CylinderGeometry(endRadius, startRadius, length, 24, 1),
    material,
  )
  mesh.name = name
  mesh.position.copy(start).add(end).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize())
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)

  if (capEnds) {
    addEllipsoid(
      parent,
      `${name}-start-cap`,
      start,
      new Vector3(startRadius, startRadius, startRadius),
      material,
      20,
      14,
    )
    addEllipsoid(
      parent,
      `${name}-end-cap`,
      end,
      new Vector3(endRadius, endRadius, endRadius),
      material,
      20,
      14,
    )
  }
}

function addRaisedCurve(
  parent: Group,
  name: string,
  points: Vector3[],
  material: Material,
  radius: number,
): void {
  if (points.length < 2) return
  const curve = new CatmullRomCurve3(points)
  const geometry = new TubeGeometry(curve, Math.max(12, points.length * 3), radius, 6, false)
  const mesh = new Mesh(geometry, material)
  mesh.name = name
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
}

function ellipsoidFrontPoint(
  center: Vector3,
  radii: Vector3,
  u: number,
  v: number,
  lift = 0.008,
): Vector3 {
  const inside = Math.max(0.015, 1 - u * u - v * v)
  return new Vector3(
    center.x + radii.x * u,
    center.y + radii.y * v,
    center.z + radii.z * Math.sqrt(inside) + lift,
  )
}

function addSurfaceWeb(
  parent: Group,
  name: string,
  center: Vector3,
  radii: Vector3,
  material: Material,
  lineRadius: number,
): void {
  const levels = [-0.46, -0.2, 0.08, 0.35, 0.59]
  levels.forEach((v, index) => {
    const extent = Math.sqrt(1 - v * v) * 0.92
    const points = Array.from({ length: 17 }, (_, pointIndex) => {
      const u = -extent + (extent * 2 * pointIndex) / 16
      return ellipsoidFrontPoint(center, radii, u, v)
    })
    addRaisedCurve(parent, `${name}-weft-${index}`, points, material, lineRadius)
  })

  const spokeOriginV = 0.12
  for (let spoke = 0; spoke < 8; spoke += 1) {
    const angle = (Math.PI * 2 * spoke) / 8
    const points = Array.from({ length: 13 }, (_, pointIndex) => {
      const distance = 0.035 + (0.78 * pointIndex) / 12
      return ellipsoidFrontPoint(
        center,
        radii,
        Math.cos(angle) * distance,
        spokeOriginV + Math.sin(angle) * distance,
      )
    })
    addRaisedCurve(parent, `${name}-spoke-${spoke}`, points, material, lineRadius)
  }

  for (const ringRadius of [0.25, 0.45, 0.65]) {
    const points = Array.from({ length: 49 }, (_, pointIndex) => {
      const angle = (Math.PI * 2 * pointIndex) / 48
      return ellipsoidFrontPoint(
        center,
        radii,
        ringRadius * Math.cos(angle),
        spokeOriginV + ringRadius * Math.sin(angle),
      )
    })
    addRaisedCurve(parent, `${name}-orbit-${ringRadius}`, points, material, lineRadius)
  }
}

function addLimbWeb(
  parent: Group,
  name: string,
  start: Vector3,
  end: Vector3,
  startRadius: number,
  endRadius: number,
  material: Material,
): void {
  const axis = new Vector3().subVectors(end, start).normalize()
  const reference = Math.abs(axis.y) > 0.88 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
  const side = new Vector3().crossVectors(axis, reference).normalize()
  const front = new Vector3().crossVectors(axis, side).normalize()
  const radiusAt = (t: number) => startRadius + (endRadius - startRadius) * t

  for (let spoke = 0; spoke < 6; spoke += 1) {
    const angle = (Math.PI * 2 * spoke) / 6
    const radial = new Vector3()
      .addScaledVector(side, Math.cos(angle))
      .addScaledVector(front, Math.sin(angle))
    const points = Array.from({ length: 11 }, (_, index) => {
      const t = 0.08 + (0.84 * index) / 10
      return start
        .clone()
        .lerp(end, t)
        .addScaledVector(radial, radiusAt(t) + 0.004)
    })
    addRaisedCurve(parent, `${name}-long-${spoke}`, points, material, 0.0045)
  }

  for (const t of [0.24, 0.48, 0.72]) {
    const radius = radiusAt(t) + 0.004
    const points = Array.from({ length: 25 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / 24
      const radial = new Vector3()
        .addScaledVector(side, Math.cos(angle))
        .addScaledVector(front, Math.sin(angle))
      return start.clone().lerp(end, t).addScaledVector(radial, radius)
    })
    addRaisedCurve(parent, `${name}-ring-${t}`, points, material, 0.0045)
  }
}

function makeLensShape(width: number, height: number): Shape {
  const shape = new Shape()
  shape.moveTo(-width * 0.5, -height * 0.24)
  shape.bezierCurveTo(-width * 0.34, -height * 0.55, width * 0.18, -height * 0.58, width * 0.5, -height * 0.16)
  shape.bezierCurveTo(width * 0.35, height * 0.24, width * 0.04, height * 0.54, -width * 0.42, height * 0.43)
  shape.bezierCurveTo(-width * 0.27, height * 0.14, -width * 0.56, -height * 0.02, -width * 0.5, -height * 0.2)
  shape.closePath()
  return shape
}

function addSpiderEmblem(parent: Group, black: Material): void {
  const centerY = 3.28
  const centerZ = 0.334
  addEllipsoid(
    parent,
    'spider-emblem-body',
    new Vector3(0, centerY, centerZ),
    new Vector3(0.047, 0.105, 0.018),
    black,
    20,
    16,
  )
  addEllipsoid(
    parent,
    'spider-emblem-abdomen',
    new Vector3(0, centerY - 0.082, centerZ),
    new Vector3(0.063, 0.052, 0.018),
    black,
    20,
    14,
  )

  for (const side of [-1, 1]) {
    for (let leg = 0; leg < 4; leg += 1) {
      const y = centerY + 0.055 - leg * 0.045
      const spread = 0.13 + leg * 0.022
      const tipY = y + (leg < 2 ? 0.04 : -0.025)
      addRaisedCurve(
        parent,
        `spider-emblem-leg-${side}-${leg}`,
        [
          new Vector3(side * 0.028, y, centerZ + 0.006),
          new Vector3(side * 0.09, y + (leg < 2 ? 0.02 : -0.01), centerZ + 0.008),
          new Vector3(side * spread, tipY, centerZ + 0.004),
        ],
        black,
        0.012,
      )
    }
  }
}

function addEyes(parent: Group, headCenter: Vector3, black: Material, eye: Material): void {
  const localLens = new Vector2(0.14, 0.035)
  const headRadii = new Vector3(0.3, 0.37, 0.27)
  for (const side of [-1, 1]) {
    const x = side * localLens.x
    const y = headCenter.y + localLens.y
    const z = ellipsoidFrontPoint(
      headCenter,
      headRadii,
      x / headRadii.x,
      (y - headCenter.y) / headRadii.y,
      0.006,
    ).z
    const rotation = side * -0.13

    const rim = new Mesh(new ShapeGeometry(makeLensShape(0.245, 0.175), 16), black)
    rim.name = `eye-rim-${side}`
    rim.position.set(x, y, z)
    rim.rotation.z = rotation
    rim.castShadow = true
    parent.add(rim)

    const lens = new Mesh(new ShapeGeometry(makeLensShape(0.195, 0.125), 16), eye)
    lens.name = `eye-lens-${side}`
    lens.position.set(x, y, z + 0.006)
    lens.rotation.z = rotation
    lens.castShadow = true
    parent.add(lens)
  }
}

function addShoulderSeam(parent: Group, side: number, seamMaterial: Material): void {
  const points = [
    new Vector3(side * 0.23, 3.69, 0.11),
    new Vector3(side * 0.39, 3.61, 0.14),
    new Vector3(side * 0.49, 3.47, 0.12),
  ]
  addRaisedCurve(parent, `shoulder-seam-${side}`, points, seamMaterial, 0.006)
}

export function createCharacterModel(): Group {
  const model = new Group()
  model.name = 'spider-man-suit-study'

  const red = makeFabricMaterial(palette.red)
  const redLight = makeFabricMaterial(palette.redLight)
  const blue = makeFabricMaterial(palette.blue)
  const black = new MeshStandardMaterial({ color: palette.black, roughness: 0.48 })
  const seamRed = new MeshStandardMaterial({ color: '#74101b', roughness: 0.75 })
  const seamBlue = new MeshStandardMaterial({ color: palette.blueShadow, roughness: 0.8 })
  const eye = new MeshPhysicalMaterial({
    color: palette.eye,
    roughness: 0.26,
    metalness: 0.04,
    clearcoat: 0.38,
  })
  const sole = new MeshStandardMaterial({ color: palette.sole, roughness: 0.85 })

  // Core silhouette: tapered athletic torso, sculpted chest, shoulders, and waist.
  const torsoCenter = new Vector3(0, 3.02, 0)
  const torsoRadii = new Vector3(0.42, 0.73, 0.28)
  addEllipsoid(model, 'red-torso', torsoCenter, torsoRadii, red, 40, 30)
  addEllipsoid(
    model,
    'chest-panel',
    new Vector3(0, 3.36, 0.045),
    new Vector3(0.425, 0.39, 0.235),
    redLight,
    36,
    26,
  )

  for (const side of [-1, 1]) {
    addEllipsoid(
      model,
      `blue-torso-side-${side}`,
      new Vector3(side * 0.315, 3.04, 0.015),
      new Vector3(0.125, 0.61, 0.224),
      blue,
    )
    addEllipsoid(
      model,
      `shoulder-cap-${side}`,
      new Vector3(side * 0.39, 3.48, 0.015),
      new Vector3(0.25, 0.23, 0.22),
      red,
    )
    addShoulderSeam(model, side, seamRed)
  }

  addEllipsoid(
    model,
    'blue-waist-and-hips',
    new Vector3(0, 2.43, 0),
    new Vector3(0.38, 0.29, 0.235),
    blue,
  )
  addEllipsoid(
    model,
    'red-waist-band',
    new Vector3(0, 2.58, 0.012),
    new Vector3(0.355, 0.105, 0.235),
    red,
  )

  // Neck and masked head.
  addEllipsoid(
    model,
    'neck',
    new Vector3(0, 3.72, 0),
    new Vector3(0.16, 0.2, 0.17),
    red,
  )
  const headCenter = new Vector3(0, 4.12, 0)
  const headRadii = new Vector3(0.3, 0.37, 0.27)
  addEllipsoid(model, 'red-mask-head', headCenter, headRadii, redLight, 40, 32)
  addSurfaceWeb(model, 'mask-web', headCenter, headRadii, black, 0.0045)
  addEyes(model, headCenter, black, eye)

  // Raised chest webbing and the black spider insignia.
  const chestCenter = new Vector3(0, 3.36, 0.045)
  const chestRadii = new Vector3(0.425, 0.39, 0.235)
  addSurfaceWeb(model, 'chest-web', chestCenter, chestRadii, black, 0.005)
  addSpiderEmblem(model, black)

  // A-pose arms, sculpted in tapered segments with raised web geometry.
  for (const side of [-1, 1]) {
    const shoulder = new Vector3(side * 0.49, 3.46, 0.01)
    const elbow = new Vector3(side * 1.1, 3.13, 0.015)
    const wrist = new Vector3(side * 1.72, 2.83, 0.025)
    const palm = new Vector3(side * 1.85, 2.75, 0.045)

    addLimbSegment(model, `upper-arm-${side}`, shoulder, elbow, 0.18, 0.145, red)
    addLimbWeb(model, `upper-arm-web-${side}`, shoulder, elbow, 0.18, 0.145, black)
    addLimbSegment(model, `forearm-${side}`, elbow, wrist, 0.145, 0.105, red)
    addLimbWeb(model, `forearm-web-${side}`, elbow, wrist, 0.145, 0.105, black)
    addEllipsoid(model, `palm-${side}`, palm, new Vector3(0.15, 0.095, 0.09), red)

    for (let finger = 0; finger < 4; finger += 1) {
      const fingerY = palm.y + 0.06 - finger * 0.038
      const base = new Vector3(side * (1.91 + finger * 0.004), fingerY, 0.055)
      const tip = new Vector3(side * (2.04 - finger * 0.012), fingerY + 0.012, 0.055)
      addLimbSegment(model, `glove-finger-${side}-${finger}`, base, tip, 0.027, 0.021, red)
    }
  }

  // Blue leggings, red ankle boots, and forward-set feet.
  for (const side of [-1, 1]) {
    const hip = new Vector3(side * 0.18, 2.34, 0)
    const knee = new Vector3(side * 0.23, 1.31, 0.01)
    const ankle = new Vector3(side * 0.25, 0.42, 0.02)
    addLimbSegment(model, `blue-thigh-${side}`, hip, knee, 0.19, 0.145, blue)
    addLimbSegment(model, `blue-calf-${side}`, knee, ankle, 0.145, 0.105, blue)
    addLimbSegment(
      model,
      `red-boot-shaft-${side}`,
      new Vector3(side * 0.25, 0.55, 0.025),
      new Vector3(side * 0.25, 0.23, 0.045),
      0.12,
      0.13,
      red,
    )
    addEllipsoid(
      model,
      `boot-foot-${side}`,
      new Vector3(side * 0.25, 0.14, 0.15),
      new Vector3(0.14, 0.1, 0.26),
      red,
    )
    addEllipsoid(
      model,
      `boot-sole-${side}`,
      new Vector3(side * 0.25, 0.07, 0.16),
      new Vector3(0.145, 0.035, 0.255),
      sole,
    )
    addRaisedCurve(
      model,
      `knee-seam-${side}`,
      [
        new Vector3(side * 0.34, 1.39, 0.095),
        new Vector3(side * 0.23, 1.35, 0.15),
        new Vector3(side * 0.12, 1.39, 0.095),
      ],
      seamBlue,
      0.006,
    )
  }

  addRaisedCurve(
    model,
    'torso-center-seam',
    [
      ellipsoidFrontPoint(torsoCenter, torsoRadii, 0, 0.12),
      ellipsoidFrontPoint(torsoCenter, torsoRadii, 0, -0.16),
      ellipsoidFrontPoint(torsoCenter, torsoRadii, 0, -0.43),
    ],
    seamRed,
    0.005,
  )
  addEllipsoid(
    model,
    'abdominal-panel',
    new Vector3(0, 2.88, 0.17),
    new Vector3(0.23, 0.24, 0.12),
    red,
    24,
    18,
  )

  return model
}

export const modelPalette = palette

export function createStudioFloor(): Mesh {
  const floor = new Mesh(
    new PlaneGeometry(200, 200),
    new MeshStandardMaterial({ color: '#d1d2d3', roughness: 0.9 }),
  )
  floor.name = 'studio-floor'
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.02
  floor.receiveShadow = true
  return floor
}
