import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BuiltShape } from './types'

type Point = [x: number, y: number, z: number]

const DEPTH = 0.3
const FULL_TURN = Math.PI * 2

// Every triangle gets a normal of its own, which is what keeps the edges as hard as the logo's.
const joinHardEdged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const loose = parts.map((part) => (part.index ? part.toNonIndexed() : part))
  loose.forEach((part) => part.deleteAttribute('uv'))
  const joined = mergeGeometries(loose)
  joined.computeVertexNormals()
  return joined
}

const box = (size: Point, middle: Point): THREE.BufferGeometry =>
  new THREE.BoxGeometry(...size).translate(...middle)

const rod = (from: Point, to: Point, radius: number): THREE.BufferGeometry => {
  const [start, end] = [new THREE.Vector3(...from), new THREE.Vector3(...to)]
  const along = end.clone().sub(start)
  const upright = new THREE.Vector3(0, 1, 0)
  return new THREE.CylinderGeometry(radius, radius, along.length(), 6)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(upright, along.clone().normalize()))
    .translate(...start.add(end).multiplyScalar(0.5).toArray())
}

const cutOut = (shape: THREE.Shape, depth = DEPTH): THREE.BufferGeometry =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 }).translate(
    0,
    0,
    -depth / 2
  )

const polygon = (corners: [x: number, y: number][]): THREE.Shape =>
  new THREE.Shape(corners.map(([x, y]) => new THREE.Vector2(x, y)))

const ring = (x: number, y: number): THREE.Shape => {
  const shape = new THREE.Shape().absarc(x, y, 0.3, 0, FULL_TURN)
  shape.holes.push(new THREE.Path().absarc(x, y, 0.15, 0, FULL_TURN))
  return shape
}

// A post turned on its edge: a row of them makes the folded steel wall of a shipping container.
const fold = (x: number, z: number): THREE.BufferGeometry =>
  new THREE.BoxGeometry(0.15, 0.8, 0.15).rotateY(Math.PI / 4).translate(x, 0, z)

const buildContainer = (): THREE.BufferGeometry[] => [
  box([2.3, 0.9, 0.9], [0, 0, 0]),
  ...[-0.45, 0.45].flatMap((y) => [
    ...[-0.45, 0.45].map((z) => box([2.4, 0.1, 0.1], [0, y, z])),
    ...[-1.15, 1.15].map((x) => box([0.1, 0.1, 1], [x, y, 0]))
  ]),
  ...[-1.15, 1.15].flatMap((x) => [-0.45, 0.45].map((z) => box([0.1, 1, 0.1], [x, 0, z]))),
  ...[-0.38, 0.38].flatMap((z) =>
    Array.from({ length: 10 }, (_, rib) => fold(-0.954 + rib * 0.212, z))
  ),
  ...[-1.03, 1.03].flatMap((x) =>
    Array.from({ length: 4 }, (_, rib) => fold(x, -0.318 + rib * 0.212))
  )
]

const buildContainers = (): THREE.BufferGeometry =>
  joinHardEdged([
    ...buildContainer().map((part) => part.translate(0, 0, -0.55)),
    ...buildContainer().map((part) => part.translate(0.25, 0, 0.55)),
    ...buildContainer().map((part) => part.rotateY(0.22).translate(0.1, 1, -0.05))
  ])

const buildPullRequest = (): THREE.BufferGeometry => {
  const elbow = new THREE.Shape()
    .absarc(0.3, 0.45, 0.37, 0, Math.PI / 2)
    .absarc(0.3, 0.45, 0.23, Math.PI / 2, 0, true)
  const bar = (x: number): THREE.BufferGeometry => box([0.14, 0.92, DEPTH], [x, 0, 0])
  return joinHardEdged([
    ...[ring(-0.6, 0.75), ring(-0.6, -0.75), ring(0.6, -0.75), elbow].map((shape) => cutOut(shape)),
    bar(-0.6),
    bar(0.6),
    box([0.2, 0.14, DEPTH], [0.2, 0.75, 0]),
    cutOut(
      polygon([
        [0.1, 0.45],
        [0.1, 1.05],
        [-0.24, 0.75]
      ])
    )
  ])
}

// Lies on its belly facing the viewer, so a small tilt is enough to see it from above.
const buildBeetle = (): THREE.BufferGeometry => {
  const round = (size: Point, middle: Point): THREE.BufferGeometry =>
    new THREE.SphereGeometry(1, 10, 8).scale(...size).translate(...middle)
  const wingCase = (side: number): THREE.BufferGeometry =>
    new THREE.SphereGeometry(1, 7, 10, side > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI)
      .scale(0.6, 0.85, 0.45)
      .translate(side * 0.035, 0, 0)
  const leg = (side: number, hip: number, knee: number, foot: number): THREE.BufferGeometry[] => [
    rod([side * 0.4, hip, 0], [side * 0.88, knee, 0.12], 0.055),
    rod([side * 0.88, knee, 0.12], [side * 1.15, foot, -0.3], 0.045)
  ]
  const sides = [-1, 1].flatMap((side) => [
    wingCase(side),
    ...leg(side, 0.55, 0.85, 1.15),
    ...leg(side, 0.05, 0.1, -0.05),
    ...leg(side, -0.4, -0.6, -1),
    rod([side * 0.12, 1.2, 0.05], [side * 0.3, 1.5, 0.15], 0.03),
    rod([side * 0.3, 1.5, 0.15], [side * 0.58, 1.62, 0.1], 0.03)
  ])
  return joinHardEdged([
    ...sides,
    round([0.55, 0.8, 0.4], [0, 0, 0]),
    round([0.45, 0.27, 0.33], [0, 0.85, 0]),
    round([0.27, 0.2, 0.22], [0, 1.13, 0])
  ])
}

const buildLighthouse = (): THREE.BufferGeometry => {
  const drum = (top: number, bottom: number, from: number, to: number): THREE.BufferGeometry =>
    new THREE.CylinderGeometry(top, bottom, to - from, 12).translate(0, (from + to) / 2, 0)
  const railPosts = Array.from({ length: 12 }, (_, post) => {
    const angle = (post / 12) * FULL_TURN
    return box([0.03, 0.18, 0.03], [Math.cos(angle) * 0.41, 1.17, Math.sin(angle) * 0.41])
  })
  return joinHardEdged([
    drum(0.72, 0.85, -1.6, -1.42),
    drum(0.6, 0.66, -1.42, -1.28),
    drum(0.3, 0.5, -1.28, 1),
    // Raised bands stand in for the painted stripes, since everything is white
    drum(0.475, 0.512, -0.95, -0.55),
    drum(0.405, 0.442, -0.15, 0.25),
    drum(0.45, 0.32, 1, 1.09),
    drum(0.43, 0.43, 1.25, 1.28),
    ...railPosts,
    drum(0.2, 0.2, 1.09, 1.52),
    drum(0.3, 0.3, 1.5, 1.56),
    drum(0.02, 0.28, 1.56, 1.88),
    box([0.24, 0.42, 0.12], [0, -1.07, 0.46])
  ])
}

const buildNib = (): THREE.BufferGeometry => {
  const blade = new THREE.Shape()
  blade.moveTo(0, -1.2)
  blade.quadraticCurveTo(0.2, -0.45, 0.55, 0.05)
  blade.lineTo(0.36, 0.6)
  blade.lineTo(-0.36, 0.6)
  blade.lineTo(-0.55, 0.05)
  blade.quadraticCurveTo(-0.2, -0.45, 0, -1.2)
  // The breather hole and the slit that runs from it towards the tip
  const slit = new THREE.Path().absarc(0, 0, 0.13, -1.4, Math.PI + 1.4)
  slit.lineTo(-0.02, -0.85)
  slit.lineTo(0.02, -0.85)
  blade.holes.push(slit)
  return joinHardEdged([cutOut(blade), box([0.9, 0.3, DEPTH + 0.12], [0, 0.75, 0])]).rotateZ(-0.5)
}

const buildNote = (): THREE.BufferGeometry => {
  const head = (x: number, y: number): THREE.BufferGeometry =>
    cutOut(new THREE.Shape().absellipse(x, y, 0.33, 0.24, 0, FULL_TURN, false, 0.35))
  return joinHardEdged([
    head(-0.62, -0.75),
    head(0.5, -0.55),
    box([0.11, 1.35, DEPTH], [-0.36, -0.02, 0]),
    box([0.11, 1.35, DEPTH], [0.76, 0.18, 0]),
    cutOut(
      polygon([
        [-0.415, 0.5],
        [0.815, 0.72],
        [0.815, 1.04],
        [-0.415, 0.82]
      ])
    )
  ])
}

/** Builds each object that is generated rather than loaded, at any size and place. */
export const SHAPE_BUILDERS: Record<BuiltShape, () => THREE.BufferGeometry> = {
  containers: buildContainers,
  pullRequest: buildPullRequest,
  beetle: buildBeetle,
  lighthouse: buildLighthouse,
  nib: buildNib,
  note: buildNote
}

/**
 * Centres a shape on its own middle and scales it, so it turns in place at any canvas size.
 * @param geometry The shape, which is changed in place.
 * @param radius The radius of the sphere it should just fit in.
 * @returns The same geometry.
 */
export const fitShape = (geometry: THREE.BufferGeometry, radius: number): THREE.BufferGeometry => {
  geometry.center().computeBoundingSphere()
  const scale = radius / (geometry.boundingSphere?.radius || 1)
  return geometry.scale(scale, scale, scale)
}
