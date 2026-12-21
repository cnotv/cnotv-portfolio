import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { loadGLTF } from '@webgamekit/threejs'
import { createCityLights, fitCityCamera } from './cityStage'
import {
  toGroundPoint,
  buildPipeSegments,
  getOutward,
  getFixtureYaw,
  getMoverAngle
} from './pipeLayout'
import {
  CITY_VIEW_DIRECTION,
  CITY_CAMERA_DISTANCE,
  CITY_CAMERA_NEAR,
  CITY_MAX_PIXEL_RATIO,
  PIPE_CORNERS,
  PIPE_LANES,
  PIPE_STATIONS,
  PIPE_HERE_STATION,
  PIPE_HEIGHT,
  PIPE_RADIUS,
  PIPE_ELBOW_RADIUS,
  PIPE_RADIAL_SEGMENTS,
  PIPE_FLANGE_RADIUS,
  PIPE_FLANGE_THICKNESS,
  PIPE_FIXTURE_REACH,
  PIPE_SUPPORT_MIN_RUN,
  PIPE_SUPPORT,
  PIPE_STRIPE_SPACING,
  PIPE_STRIPE_SPEED,
  PIPE_STRIPE_TEXTURE_SIZE,
  PIPE_STRIPE_TONE,
  PIPE_STRIPE_SHAPE,
  PIPE_FIXTURE_COLOR,
  PIPE_FITTING_COLOR,
  PIPE_NEEDLE_COLOR,
  PIPE_ALARM_COLOR,
  PIPE_SCREEN_COLOR,
  PIPE_ROUGHNESS,
  PIPE_SHADOW_OPACITY,
  PIPE_HOVER_GLOW,
  PIPE_FRAME_MARGIN,
  PIPE_FRAME_SIDE_MARGIN,
  PIPE_LABEL_OFFSET,
  PIPE_LABEL_HEIGHT,
  PIPE_LABEL_AWAY,
  PIPE_PANEL_WIDTH,
  PIPE_PANEL_HEIGHT,
  PIPE_PANEL_BEZEL,
  PIPE_PANEL_DEPTH,
  PIPE_PANEL_RISE,
  PIPE_PANEL_LEAN,
  PIPE_PANEL_SETBACK,
  PIPE_PANEL_TALL_SCALE,
  PIPE_LOGO_WIDTH,
  PIPE_LOGO_MODEL,
  PIPE_LOGO_COLOR,
  PIPE_ROUND_SEGMENTS,
  PIPE_ELBOW_SEGMENTS,
  PIPE_FIXTURE_SHAPES,
  PIPE_GAUGE_ALARM_START,
  PIPE_GAUGE_ALARM_LENGTH
} from './config'
import type {
  PipeWorksStage,
  PipeSegment,
  PipeStation,
  PipeLaneId,
  FixtureKind,
  FixtureMover,
  GroundPoint,
  StationFixture,
  CanvasLabel,
  LabelSide
} from './types'

const UP = new THREE.Vector3(0, 1, 0)
const QUARTER_TURN = Math.PI / 2
const HALF_TURN = Math.PI
const FULL_TURN = Math.PI * 2
/** Seconds between the phases of neighbouring moving parts, so they never move in step. */
const MOVER_PHASE_STEP = 1.3
/** The camera's bearing round the up axis; the loop turns by it so its front faces the camera. */
const VIEW_YAW = Math.atan2(CITY_VIEW_DIRECTION[0], CITY_VIEW_DIRECTION[2])
/** Small offsets that keep the dial's face, alarm and needle from fighting over one plane. */
const LAYER_GAP = 0.004
const SHADOW_FLOOR_SIZE = 80
const BEZEL_CORNER = 0.08
const ROUNDED_SEGMENTS = 3

interface FixtureMaterials {
  body: THREE.MeshStandardMaterial
  accent: THREE.MeshStandardMaterial
}

interface PipeKit {
  painted: Record<PipeLaneId, THREE.MeshStandardMaterial>
  plain: Record<PipeLaneId, THREE.MeshStandardMaterial>
  fitting: THREE.MeshStandardMaterial
  needle: THREE.MeshStandardMaterial
  alarm: THREE.MeshStandardMaterial
  flowTexture: THREE.CanvasTexture
}

interface FixtureParts {
  parts: THREE.Object3D[]
  movers: FixtureMover[]
}

const createMaterial = (color: number, map: THREE.Texture | null = null) =>
  new THREE.MeshStandardMaterial({ color, map, roughness: PIPE_ROUGHNESS })

const createMesh = (
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  [x, y, z]: readonly [number, number, number] = [0, 0, 0]
): THREE.Mesh => {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

const createGroup = (
  children: THREE.Object3D[],
  [x, y, z]: readonly [number, number, number] = [0, 0, 0]
): THREE.Group => {
  const group = new THREE.Group()
  group.position.set(x, y, z)
  group.add(...children)
  return group
}

// Chevrons pointing along the pipe, with the tip on top of it: the pipes are turned so the
// texture's seam runs along their crown, which the camera always sees.
const createFlowTexture = (): THREE.CanvasTexture => {
  const size = PIPE_STRIPE_TEXTURE_SIZE
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Unable to create 2D context for the pipe stripes')
  context.fillStyle = 'white'
  context.fillRect(0, 0, size, size)
  context.strokeStyle = PIPE_STRIPE_TONE
  context.lineWidth = size * PIPE_STRIPE_SHAPE.width
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(0, size * PIPE_STRIPE_SHAPE.tip)
  context.lineTo(size / 2, size * PIPE_STRIPE_SHAPE.tail)
  context.lineTo(size, size * PIPE_STRIPE_SHAPE.tip)
  context.stroke()
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const createKit = (): PipeKit => {
  const flowTexture = createFlowTexture()
  const byLane = (map: THREE.Texture | null) =>
    Object.fromEntries(
      PIPE_LANES.map(({ id, color }) => [id, createMaterial(color, map)])
    ) as Record<PipeLaneId, THREE.MeshStandardMaterial>
  return {
    painted: byLane(flowTexture),
    plain: byLane(null),
    fitting: createMaterial(PIPE_FITTING_COLOR),
    needle: createMaterial(PIPE_NEEDLE_COLOR),
    alarm: createMaterial(PIPE_ALARM_COLOR),
    flowTexture
  }
}

const toVector = ({ x, z }: GroundPoint, y = PIPE_HEIGHT): THREE.Vector3 =>
  new THREE.Vector3(x, y, z)

const getDirection = ({ start, end }: PipeSegment): THREE.Vector3 =>
  toVector(end).sub(toVector(start)).normalize()

const basis = new THREE.Matrix4()
const side = new THREE.Vector3()

// A cylinder's axis is its y; turning it so its z points up puts the texture's seam on top.
const alongPipe = <T extends THREE.Object3D>(object: T, direction: THREE.Vector3): T => {
  side.crossVectors(direction, UP)
  basis.makeBasis(side, direction, UP)
  object.quaternion.setFromRotationMatrix(basis)
  return object
}

const createFlange = (kit: PipeKit, position: THREE.Vector3, direction: THREE.Vector3) =>
  alongPipe(
    createMesh(
      new THREE.CylinderGeometry(
        PIPE_FLANGE_RADIUS,
        PIPE_FLANGE_RADIUS,
        PIPE_FLANGE_THICKNESS,
        PIPE_ROUND_SEGMENTS
      ),
      kit.fitting,
      [position.x, position.y, position.z]
    ),
    direction
  )

const createSupport = (kit: PipeKit, { x, z }: THREE.Vector3): THREE.Group => {
  const { postRadius, footRadius, footHeight, saddleWidth, saddleHeight } = PIPE_SUPPORT
  const postHeight = PIPE_HEIGHT - PIPE_RADIUS
  return createGroup(
    [
      createMesh(new THREE.CylinderGeometry(footRadius, footRadius, footHeight), kit.fitting, [
        0,
        footHeight / 2,
        0
      ]),
      createMesh(new THREE.CylinderGeometry(postRadius, postRadius, postHeight), kit.fitting, [
        0,
        postHeight / 2,
        0
      ]),
      createMesh(new THREE.BoxGeometry(saddleWidth, saddleHeight, saddleWidth), kit.fitting, [
        0,
        postHeight - saddleHeight / 2,
        0
      ])
    ],
    [x, 0, z]
  )
}

// A run stops where an elbow starts, and its stripes repeat every stripe spacing along it.
const createPipeRun = (segment: PipeSegment, kit: PipeKit): THREE.Object3D[] => {
  const direction = getDirection(segment)
  const fullLength = toVector(segment.start).distanceTo(toVector(segment.end))
  const trimStart = segment.startsAtCorner ? PIPE_ELBOW_RADIUS : 0
  const trimEnd = segment.endsAtCorner ? PIPE_ELBOW_RADIUS : 0
  const length = fullLength - trimStart - trimEnd
  const geometry = new THREE.CylinderGeometry(
    PIPE_RADIUS,
    PIPE_RADIUS,
    length,
    PIPE_RADIAL_SEGMENTS,
    1,
    true
  )
  const uv = geometry.getAttribute('uv')
  Array.from({ length: uv.count }).forEach((_, index) =>
    uv.setY(index, (uv.getY(index) * length) / PIPE_STRIPE_SPACING)
  )
  const middle = toVector(segment.start).addScaledVector(direction, trimStart + length / 2)
  const pipe = alongPipe(
    createMesh(geometry, kit.painted[segment.lane], [middle.x, middle.y, middle.z]),
    direction
  )
  return length >= PIPE_SUPPORT_MIN_RUN ? [pipe, createSupport(kit, middle)] : [pipe]
}

// The bend sits inside the corner, a quarter of a torus from the end of one run to the start of
// the next, with a flange where it meets each.
const createElbow = (arriving: PipeSegment, leaving: PipeSegment, kit: PipeKit) => {
  const incoming = getDirection(arriving)
  const outgoing = getDirection(leaving)
  const corner = toVector(arriving.end)
  const entry = corner.clone().addScaledVector(incoming, -PIPE_ELBOW_RADIUS)
  const exit = corner.clone().addScaledVector(outgoing, PIPE_ELBOW_RADIUS)
  const centre = entry.clone().addScaledVector(outgoing, PIPE_ELBOW_RADIUS)
  const startArm = outgoing.clone().negate()
  basis.makeBasis(startArm, incoming, new THREE.Vector3().crossVectors(startArm, incoming))
  const elbow = createMesh(
    new THREE.TorusGeometry(
      PIPE_ELBOW_RADIUS,
      PIPE_RADIUS,
      PIPE_RADIAL_SEGMENTS,
      PIPE_ELBOW_SEGMENTS,
      QUARTER_TURN
    ),
    kit.plain[arriving.lane],
    [centre.x, centre.y, centre.z]
  )
  elbow.quaternion.setFromRotationMatrix(basis)
  return [elbow, createFlange(kit, entry, incoming), createFlange(kit, exit, outgoing)]
}

const createTank = ({ body, accent }: FixtureMaterials): FixtureParts => {
  const { radius, height, bandHeight, bandLevels, knobRadius, knobHeight } =
    PIPE_FIXTURE_SHAPES.tank
  const bandRadius = radius + PIPE_FLANGE_THICKNESS / 4
  return {
    parts: [
      createMesh(new THREE.CylinderGeometry(radius, radius, height, PIPE_ROUND_SEGMENTS), body, [
        0,
        height / 2,
        0
      ]),
      createMesh(
        new THREE.SphereGeometry(
          radius,
          PIPE_ROUND_SEGMENTS,
          PIPE_ROUND_SEGMENTS / 2,
          0,
          FULL_TURN,
          0,
          QUARTER_TURN
        ),
        body,
        [0, height, 0]
      ),
      ...bandLevels.map((level) =>
        createMesh(
          new THREE.CylinderGeometry(bandRadius, bandRadius, bandHeight, PIPE_ROUND_SEGMENTS),
          accent,
          [0, level, 0]
        )
      ),
      createMesh(
        new THREE.CylinderGeometry(knobRadius, knobRadius, knobHeight, PIPE_ROUND_SEGMENTS),
        accent,
        [0, height + radius, 0]
      )
    ],
    movers: []
  }
}

const createCross = (length: number, thickness: number, material: THREE.Material) =>
  [0, QUARTER_TURN].map((turn) => {
    const bar = createMesh(new THREE.BoxGeometry(length, thickness, thickness), material)
    bar.rotation.y = turn
    return bar
  })

const createValve = ({ body, accent }: FixtureMaterials, kit: PipeKit): FixtureParts => {
  const {
    bodyRadius,
    bonnetRadius,
    bonnetHeight,
    stemRadius,
    stemHeight,
    wheelRadius,
    wheelTube,
    spokeWidth
  } = PIPE_FIXTURE_SHAPES.valve
  const bonnetBase = PIPE_HEIGHT + bodyRadius / 2
  const wheelHeight = bonnetBase + bonnetHeight + stemHeight
  const rim = createMesh(
    new THREE.TorusGeometry(wheelRadius, wheelTube, PIPE_RADIAL_SEGMENTS / 2, PIPE_ROUND_SEGMENTS),
    accent
  )
  rim.rotation.x = QUARTER_TURN
  const wheel = createGroup(
    [rim, ...createCross(wheelRadius * 2, spokeWidth, accent)],
    [0, wheelHeight, 0]
  )
  return {
    parts: [
      createMesh(
        new THREE.SphereGeometry(bodyRadius, PIPE_ROUND_SEGMENTS, PIPE_ROUND_SEGMENTS / 2),
        body,
        [0, PIPE_HEIGHT, 0]
      ),
      createMesh(new THREE.CylinderGeometry(bonnetRadius, bonnetRadius * 2, bonnetHeight), body, [
        0,
        bonnetBase + bonnetHeight / 2,
        0
      ]),
      createMesh(new THREE.CylinderGeometry(stemRadius, stemRadius, stemHeight), kit.fitting, [
        0,
        bonnetBase + bonnetHeight + stemHeight / 2,
        0
      ]),
      wheel
    ],
    movers: [{ object: wheel, kind: 'wheel', phase: 0 }]
  }
}

const createPump = ({ body, accent }: FixtureMaterials, kit: PipeKit): FixtureParts => {
  const {
    baseWidth,
    baseHeight,
    baseDepth,
    voluteRadius,
    voluteDepth,
    motorRadius,
    motorHeight,
    fanRadius,
    fanHeight,
    bladeWidth
  } = PIPE_FIXTURE_SHAPES.pump
  const volute = createMesh(
    new THREE.CylinderGeometry(voluteRadius, voluteRadius, voluteDepth, PIPE_ROUND_SEGMENTS),
    accent,
    [0, PIPE_HEIGHT, 0]
  )
  volute.rotation.x = QUARTER_TURN
  const motorBase = PIPE_HEIGHT + voluteRadius * (3 / 4)
  const fan = createGroup(
    [
      createMesh(
        new THREE.CylinderGeometry(fanRadius, fanRadius, fanHeight, PIPE_ROUND_SEGMENTS),
        kit.fitting
      ),
      ...createCross(fanRadius * 2, bladeWidth, accent)
    ],
    [0, motorBase + motorHeight, 0]
  )
  return {
    parts: [
      createMesh(new THREE.BoxGeometry(baseWidth, baseHeight, baseDepth), kit.fitting, [
        0,
        baseHeight / 2,
        0
      ]),
      volute,
      createMesh(
        new THREE.CylinderGeometry(motorRadius, motorRadius, motorHeight, PIPE_ROUND_SEGMENTS),
        body,
        [0, motorBase + motorHeight / 2, 0]
      ),
      fan
    ],
    movers: [{ object: fan, kind: 'fan', phase: 0 }]
  }
}

// The dial is built facing its own z and turned round to face out of the loop, towards the
// visitor, with the red end on the left where an error throws the needle.
const createGauge = ({ body, accent }: FixtureMaterials, kit: PipeKit): FixtureParts => {
  const {
    riserRadius,
    riserHeight,
    dialRadius,
    dialDepth,
    faceRadius,
    alarmInner,
    alarmOuter,
    needleWidth,
    needleLength
  } = PIPE_FIXTURE_SHAPES.gauge
  const front = dialDepth / 2
  const casing = createMesh(
    new THREE.CylinderGeometry(dialRadius, dialRadius, dialDepth, PIPE_ROUND_SEGMENTS),
    accent
  )
  casing.rotation.x = QUARTER_TURN
  const needleGeometry = new THREE.BoxGeometry(needleWidth, needleLength, needleWidth / 2)
  needleGeometry.translate(0, needleLength / 2, 0)
  const needle = createGroup(
    [createMesh(needleGeometry, kit.needle)],
    [0, 0, front + LAYER_GAP * 3]
  )
  const dial = createGroup(
    [
      casing,
      createMesh(new THREE.CircleGeometry(faceRadius, PIPE_ROUND_SEGMENTS), body, [
        0,
        0,
        front + LAYER_GAP
      ]),
      createMesh(
        new THREE.RingGeometry(
          alarmInner,
          alarmOuter,
          PIPE_ROUND_SEGMENTS,
          1,
          QUARTER_TURN + PIPE_GAUGE_ALARM_START,
          PIPE_GAUGE_ALARM_LENGTH
        ),
        kit.alarm,
        [0, 0, front + LAYER_GAP * 2]
      ),
      needle
    ],
    [0, PIPE_HEIGHT + riserHeight + dialRadius, 0]
  )
  dial.rotation.y = HALF_TURN
  const tee = createMesh(
    new THREE.CylinderGeometry(PIPE_FLANGE_RADIUS, PIPE_FLANGE_RADIUS, PIPE_FIXTURE_REACH),
    kit.fitting,
    [0, PIPE_HEIGHT, 0]
  )
  tee.rotation.z = QUARTER_TURN
  return {
    parts: [
      tee,
      createMesh(new THREE.CylinderGeometry(riserRadius, riserRadius, riserHeight), kit.fitting, [
        0,
        PIPE_HEIGHT + riserHeight / 2,
        0
      ]),
      dial
    ],
    movers: [{ object: needle, kind: 'needle', phase: 0 }]
  }
}

const createOutlet = ({ body, accent }: FixtureMaterials): FixtureParts => {
  const { width, height, corner, plateRadius, plateHeight } = PIPE_FIXTURE_SHAPES.outlet
  return {
    parts: [
      createMesh(new RoundedBoxGeometry(width, height, width, ROUNDED_SEGMENTS, corner), body, [
        0,
        height / 2,
        0
      ]),
      createMesh(
        new THREE.CylinderGeometry(plateRadius, plateRadius, plateHeight, PIPE_ROUND_SEGMENTS),
        accent,
        [0, height + plateHeight / 2, 0]
      )
    ],
    movers: []
  }
}

const FIXTURE_BUILDERS: Record<
  FixtureKind,
  (materials: FixtureMaterials, kit: PipeKit) => FixtureParts
> = {
  tank: createTank,
  valve: createValve,
  pump: createPump,
  gauge: createGauge,
  outlet: createOutlet
}

const isSamePoint = (first: GroundPoint, second: GroundPoint): boolean =>
  first.x === second.x && first.z === second.z

// Each fixture is turned so its x runs along the pipe leaving it, with a flange either side.
const createStation = (
  station: PipeStation,
  segments: PipeSegment[],
  kit: PipeKit,
  index: number
): { fixture: StationFixture; movers: FixtureMover[] } => {
  const point = toGroundPoint(station.position)
  const leaving = segments.find(({ start }) => isSamePoint(start, point)) ?? segments[0]
  const laneColor = PIPE_LANES.find(({ id }) => id === station.lane)?.color ?? PIPE_FIXTURE_COLOR
  const materials = { body: createMaterial(PIPE_FIXTURE_COLOR), accent: createMaterial(laneColor) }
  const { parts, movers } = FIXTURE_BUILDERS[station.fixture](materials, kit)
  const flanges = [-PIPE_FIXTURE_REACH, PIPE_FIXTURE_REACH].map((offset) =>
    createFlange(kit, new THREE.Vector3(offset, PIPE_HEIGHT, 0), new THREE.Vector3(1, 0, 0))
  )
  const object = createGroup([...parts, ...flanges], [point.x, 0, point.z])
  object.rotation.y = getFixtureYaw(leaving.start, leaving.end)
  return {
    fixture: {
      id: station.id,
      object,
      materials: [materials.body, materials.accent],
      laneColor,
      outward: getOutward(leaving.start, leaving.end)
    },
    movers: movers.map((mover) => ({ ...mover, phase: index * MOVER_PHASE_STEP }))
  }
}

// A console standing in the middle of the loop, leaning back towards the camera, whose screen
// the page covers with the same LED display as the city's sign.
const createPanel = (kit: PipeKit): { panel: THREE.Group; screen: THREE.Object3D } => {
  const frameWidth = PIPE_PANEL_WIDTH + PIPE_PANEL_BEZEL * 2
  const frameHeight = PIPE_PANEL_HEIGHT + PIPE_PANEL_BEZEL * 2
  const screen = createMesh(
    new THREE.PlaneGeometry(PIPE_PANEL_WIDTH, PIPE_PANEL_HEIGHT),
    new THREE.MeshBasicMaterial({ color: PIPE_SCREEN_COLOR }),
    [0, 0, PIPE_PANEL_DEPTH / 2 + LAYER_GAP]
  )
  screen.userData.width = PIPE_PANEL_WIDTH
  screen.userData.height = PIPE_PANEL_HEIGHT
  const board = createGroup(
    [
      createMesh(
        new RoundedBoxGeometry(
          frameWidth,
          frameHeight,
          PIPE_PANEL_DEPTH,
          ROUNDED_SEGMENTS,
          BEZEL_CORNER
        ),
        kit.fitting
      ),
      screen
    ],
    [0, PIPE_PANEL_RISE + (frameHeight / 2) * Math.cos(PIPE_PANEL_LEAN), 0]
  )
  board.rotation.x = -PIPE_PANEL_LEAN
  const plinth = createMesh(
    new THREE.BoxGeometry(frameWidth / 2, PIPE_PANEL_RISE * 2, PIPE_PANEL_DEPTH * 2),
    kit.fitting
  )
  const panel = createGroup(
    [board, plinth],
    [-Math.sin(VIEW_YAW) * PIPE_PANEL_SETBACK, 0, -Math.cos(VIEW_YAW) * PIPE_PANEL_SETBACK]
  )
  panel.rotation.y = VIEW_YAW
  return { panel, screen }
}

const collectMeshes = (root: THREE.Object3D, skip: Set<THREE.Object3D>): THREE.Mesh[] =>
  root.children.flatMap((child) => {
    if (skip.has(child)) return []
    const mesh = child as THREE.Mesh
    return [...(mesh.isMesh ? [mesh] : []), ...collectMeshes(child, skip)]
  })

const toContainer = new THREE.Matrix4()
const bake = new THREE.Matrix4()

// Every part under a container that shares a material is drawn as one mesh in the container's
// own space, which takes the pipe works from about 250 draw calls a frame to under 100. Parts
// that move, and whole stations, are skipped so they keep their own transforms and stay
// pickable on their own.
const mergeByMaterial = (container: THREE.Object3D, skip: Set<THREE.Object3D>): void => {
  container.updateMatrixWorld(true)
  toContainer.copy(container.matrixWorld).invert()
  const meshes = collectMeshes(container, skip)
  const materials = [...new Set(meshes.map(({ material }) => material as THREE.Material))]
  materials.forEach((material) => {
    const sharing = meshes.filter((mesh) => mesh.material === material)
    const geometries = sharing.map((mesh) =>
      (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()).applyMatrix4(
        bake.multiplyMatrices(toContainer, mesh.matrixWorld)
      )
    )
    const merged = mergeGeometries(geometries)
    geometries.forEach((geometry) => geometry.dispose())
    sharing.forEach((mesh) => {
      mesh.geometry.dispose()
      mesh.removeFromParent()
    })
    container.add(createMesh(merged, material))
  })
}

const mergeStaticParts = (
  stations: StationFixture[],
  movers: FixtureMover[],
  works: THREE.Group
) => {
  const moving = new Set(movers.map(({ object }) => object))
  movers.forEach(({ object }) => mergeByMaterial(object, new Set()))
  stations.forEach(({ object }) => mergeByMaterial(object, moving))
  mergeByMaterial(works, new Set(stations.map(({ object }) => object)))
}

const createShadowFloor = (): THREE.Mesh => {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(SHADOW_FLOOR_SIZE, SHADOW_FLOOR_SIZE),
    new THREE.ShadowMaterial({ opacity: PIPE_SHADOW_OPACITY })
  )
  floor.rotation.x = -QUARTER_TURN
  floor.receiveShadow = true
  return floor
}

// The loop and room for its labels, at the floor and at the height of the labels over fixtures.
// Turned upright, the long sides' labels hang beside the loop and need more room across.
const createOutline = (isTall: boolean): THREE.Vector3[] => {
  const xs = PIPE_CORNERS.map(([x]) => x)
  const zs = PIPE_CORNERS.map(([, z]) => z)
  const depthMargin = isTall ? PIPE_FRAME_SIDE_MARGIN : PIPE_FRAME_MARGIN
  const [left, right] = [Math.min(...xs) - PIPE_FRAME_MARGIN, Math.max(...xs) + PIPE_FRAME_MARGIN]
  const [back, front] = [Math.min(...zs) - depthMargin, Math.max(...zs) + depthMargin]
  return [0, PIPE_LABEL_HEIGHT].flatMap((height) => [
    new THREE.Vector3(left, height, back),
    new THREE.Vector3(right, height, back),
    new THREE.Vector3(right, height, front),
    new THREE.Vector3(left, height, front)
  ])
}

// This page's own logo stands on its outlet, facing out of the loop towards the visitor.
const placeLogo = async (fixture: StationFixture): Promise<void> => {
  const { model } = await loadGLTF(PIPE_LOGO_MODEL)
  const material = createMaterial(PIPE_LOGO_COLOR)
  model.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.material = material
    mesh.castShadow = true
  })
  const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
  model.scale.setScalar(PIPE_LOGO_WIDTH / size.x)
  model.rotation.y = HALF_TURN
  model.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(model)
  const centre = bounds.getCenter(new THREE.Vector3())
  const { height, plateHeight } = PIPE_FIXTURE_SHAPES.outlet
  model.position.set(-centre.x, height + plateHeight - bounds.min.y, -centre.z)
  fixture.object.add(model)
}

/**
 * Builds the pipe works: the loop of painted pipes with its elbows, flanges and stands, a
 * fixture for every station, the control panel in the middle and this page's logo on its outlet,
 * lit like the skills city and seen from the same isometric camera.
 * @param canvas The canvas the pipe works render into.
 * @returns The stage, ready to fit to the canvas and render.
 */
export const createPipeWorksStage = async (canvas: HTMLCanvasElement): Promise<PipeWorksStage> => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, CITY_MAX_PIXEL_RATIO))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const kit = createKit()
  const segments = buildPipeSegments(PIPE_CORNERS.map(toGroundPoint), PIPE_STATIONS)
  const runs = segments.flatMap((segment) => createPipeRun(segment, kit))
  const elbows = segments.flatMap((segment, index) =>
    segment.endsAtCorner ? createElbow(segment, segments[(index + 1) % segments.length], kit) : []
  )
  const placed = PIPE_STATIONS.map((station, index) => createStation(station, segments, kit, index))
  const stations = placed.map(({ fixture }) => fixture)
  const works = createGroup([...runs, ...elbows, ...stations.map(({ object }) => object)])
  works.rotation.y = VIEW_YAW
  const movers = placed.flatMap(({ movers }) => movers)
  mergeStaticParts(stations, movers, works)
  const { panel, screen } = createPanel(kit)

  const scene = new THREE.Scene()
  scene.add(works, panel, createShadowFloor())
  scene.updateMatrixWorld(true)
  createCityLights(scene, new THREE.Box3().setFromObject(works))

  const camera = new THREE.OrthographicCamera(
    -1,
    1,
    1,
    -1,
    CITY_CAMERA_NEAR,
    CITY_CAMERA_DISTANCE * 2
  )
  camera.position
    .set(...CITY_VIEW_DIRECTION)
    .normalize()
    .multiplyScalar(CITY_CAMERA_DISTANCE)
  camera.lookAt(0, 0, 0)

  const here = stations.find(({ id }) => id === PIPE_HERE_STATION)
  if (here) await placeLogo(here)

  return {
    renderer,
    scene,
    camera,
    works,
    stations,
    movers,
    flowTexture: kit.flowTexture,
    panel,
    screen
  }
}

/**
 * Frames the whole loop and its labels for a canvas shape. A tall canvas, such as a phone held
 * upright, gets the loop turned a quarter so it runs down the screen, and a smaller panel.
 * @param stage The pipe works stage.
 * @param aspect Canvas width over height.
 */
export const fitPipeWorksCamera = (stage: PipeWorksStage, aspect: number): void => {
  const isTall = aspect < 1
  // Turned this way, the flow starts at the top of the screen and runs down the right.
  stage.works.rotation.y = VIEW_YAW - (isTall ? QUARTER_TURN : 0)
  stage.panel.scale.setScalar(isTall ? PIPE_PANEL_TALL_SCALE : 1)
  stage.scene.updateMatrixWorld(true)
  fitCityCamera(
    stage.camera,
    createOutline(isTall).map((point) => point.applyMatrix4(stage.works.matrixWorld)),
    aspect
  )
}

const labelPoint = new THREE.Vector3()
const outwardInWorld = new THREE.Vector3()
const towardsCamera = new THREE.Vector3()
const cameraRight = new THREE.Vector3()

const projectToCanvas = (camera: THREE.Camera): Omit<CanvasLabel, 'side'> => {
  labelPoint.project(camera)
  return { left: (labelPoint.x + 1) / 2, top: (1 - labelPoint.y) / 2 }
}

const LABEL_HEIGHTS: Record<LabelSide, number> = {
  above: PIPE_LABEL_HEIGHT,
  below: 0,
  left: PIPE_HEIGHT,
  right: PIPE_HEIGHT,
  centre: PIPE_HEIGHT
}

// The side of the loop a station is on, as the camera sees it: the far side, the near side, or
// one of the ends.
const getLabelSide = (outward: THREE.Vector3): LabelSide => {
  const facing = outward.dot(towardsCamera)
  if (facing < -PIPE_LABEL_AWAY) return 'above'
  if (facing > PIPE_LABEL_AWAY) return 'below'
  return outward.dot(cameraRight) > 0 ? 'right' : 'left'
}

/**
 * Where each station's label goes on the canvas: just outside the loop, over a fixture on the far
 * side, under one on the near side and beside one at either end, so no label covers the pipe.
 * @param stage The pipe works stage, already fitted.
 * @returns One label per station, in station order.
 */
export const getStationLabels = (stage: PipeWorksStage): CanvasLabel[] => {
  towardsCamera.copy(stage.camera.position).setY(0).normalize()
  cameraRight.crossVectors(UP, towardsCamera)
  return stage.stations.map(({ object, outward }) => {
    outwardInWorld.set(outward.x, 0, outward.z).transformDirection(stage.works.matrixWorld)
    const side = getLabelSide(outwardInWorld)
    labelPoint.set(
      object.position.x + outward.x * PIPE_LABEL_OFFSET,
      LABEL_HEIGHTS[side],
      object.position.z + outward.z * PIPE_LABEL_OFFSET
    )
    stage.works.localToWorld(labelPoint)
    return { ...projectToCanvas(stage.camera), side }
  })
}

/**
 * Where each workflow's pipe marker goes on the canvas, stuck on its pipe.
 * @param stage The pipe works stage, already fitted.
 * @returns One marker per workflow, in workflow order.
 */
export const getMarkerLabels = (stage: PipeWorksStage): CanvasLabel[] =>
  PIPE_LANES.map(({ marker: [x, z] }) => {
    stage.works.localToWorld(labelPoint.set(x, PIPE_HEIGHT, z))
    return { ...projectToCanvas(stage.camera), side: 'centre' }
  })

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()

const isWithin = (object: THREE.Object3D | null, ancestor: THREE.Object3D): boolean =>
  object !== null && (object === ancestor || isWithin(object.parent, ancestor))

/**
 * Finds the station under a pointer position on the pipe works canvas.
 * @param stage The pipe works stage.
 * @param clientX Pointer x in viewport pixels.
 * @param clientY Pointer y in viewport pixels.
 * @returns The station's id, or null over the pipes or the floor.
 */
export const pickStation = (
  stage: PipeWorksStage,
  clientX: number,
  clientY: number
): string | null => {
  const bounds = stage.renderer.domElement.getBoundingClientRect()
  pointer.set(
    ((clientX - bounds.left) / bounds.width) * 2 - 1,
    -((clientY - bounds.top) / bounds.height) * 2 + 1
  )
  raycaster.setFromCamera(pointer, stage.camera)
  const [hit] = raycaster.intersectObjects(
    stage.stations.map(({ object }) => object),
    true
  )
  return stage.stations.find(({ object }) => isWithin(hit?.object ?? null, object))?.id ?? null
}

/**
 * Moves the pipe works to a moment: the stripes slide along the pipes in the direction of the
 * flow, handwheels rock, fans spin, the gauge's needle twitches, and the station pointed at glows.
 * @param stage The pipe works stage.
 * @param seconds Time since the pipe works started moving.
 * @param hovered The station pointed at, or null.
 */
export const movePipeWorks = (
  stage: PipeWorksStage,
  seconds: number,
  hovered: string | null
): void => {
  const travelled = seconds * PIPE_STRIPE_SPEED
  stage.flowTexture.offset.set(0, Math.floor(travelled) - travelled)
  stage.movers.forEach(({ object, kind, phase }) => {
    const angle = getMoverAngle(kind, seconds, phase)
    if (kind === 'needle') object.rotation.z = angle
    else object.rotation.y = angle
  })
  stage.stations.forEach(({ id, materials, laneColor }) =>
    materials.forEach((material) =>
      material.emissive.setHex(id === hovered ? laneColor : 0).multiplyScalar(PIPE_HOVER_GLOW)
    )
  )
}
