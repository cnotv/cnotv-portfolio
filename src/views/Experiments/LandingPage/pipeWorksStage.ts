import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import {
  buildPipeChains,
  buildPipeSegments,
  getRunWindow,
  getFlowSchedule,
  getLiquidFill,
  getPipeAngle,
  getMoverAngle,
  getPixelRatio
} from './pipeLayout'
import {
  CITY_CAMERA_NEAR,
  CITY_SKY_COLOR,
  CITY_GROUND_COLOR,
  CITY_AMBIENT_INTENSITY,
  CITY_KEY_COLOR,
  CITY_KEY_INTENSITY,
  CITY_SHADOW_MAP_SIZE,
  PIPE_LANES,
  PIPE_STATIONS,
  PIPE_RETURN_LANE,
  PIPE_SITE_LANE,
  PIPE_RADIUS,
  PIPE_RETURN_RADIUS,
  PIPE_ELBOW_RADIUS,
  PIPE_FLANGE_SCALE,
  PIPE_FLANGE_THICKNESS,
  PIPE_FIXTURE_REACH,
  PIPE_RADIAL_SEGMENTS,
  PIPE_ROUND_SEGMENTS,
  PIPE_ELBOW_SEGMENTS,
  PIPE_LIQUID_SCALE,
  PIPE_LIQUID_SPEED,
  PIPE_GLASS_COLOR,
  PIPE_GLASS_OPACITY,
  PIPE_STEEL_COLOR,
  PIPE_METALNESS,
  PIPE_METAL_ROUGHNESS,
  PIPE_ENVIRONMENT_INTENSITY,
  PIPE_FIXTURE_COLOR,
  PIPE_FITTING_COLOR,
  PIPE_NEEDLE_COLOR,
  PIPE_ALARM_COLOR,
  PIPE_ROUGHNESS,
  PIPE_WALL_DEPTH,
  PIPE_SHADOW_OPACITY,
  PIPE_LIGHT_DIRECTION,
  PIPE_CAMERA_DISTANCE,
  PIPE_SIGN_HEIGHT,
  PIPE_SIGN_DEPTH,
  PIPE_SIGN_PADDING,
  PIPE_SIGN_LETTER_HEIGHT,
  PIPE_SIGN_LETTER_SPACING,
  PIPE_SIGN_RIVET_RADIUS,
  PIPE_SIGN_RIVET_INSET,
  PIPE_SIGN_TEXTURE_DENSITY,
  PIPE_SIGN_COLOR,
  PIPE_SIGN_SHADE,
  PIPE_SIGN_INK,
  PIPE_SIGN_HIGHLIGHT,
  PIPE_GAUGE_ALARM_START,
  PIPE_GAUGE_ALARM_LENGTH,
  PIPE_FIXTURE_SHAPES
} from './config'
import type {
  PipeWorksStage,
  PipeWorksLayout,
  PipeSegment,
  PipeStation,
  PipeLaneId,
  FixtureKind,
  FixtureMover,
  FlowSchedule,
  WallPoint
} from './types'

const QUARTER_TURN = Math.PI / 2
const FULL_TURN = Math.PI * 2
/** Small offsets that keep a dial's face, alarm and needle from fighting over one plane. */
const LAYER_GAP = 0.004
/** Scene units of wall beyond the pipes on every side, which the shadows may fall on. */
const WALL_MARGIN = 4
const COVER_THICKNESS = 0.06
const BLADE_THICKNESS = 0.05
const BAND_SPREAD = 0.04
/** How much wider than its pipe the plate is where a pipe meets the wall. */
const WALL_PLATE_SCALE = 2.4
/** How far a sign stands off the wall, so it throws a thin shadow. */
const SIGN_STANDOFF = 0.25
/** The blur of the room the metal reflects, as a share of the environment map. */
const ENVIRONMENT_BLUR = 0.04
/** Lines of brushing per texture pixel row, and how much each lightens the steel. */
const BRUSH_STEP = 2
const BRUSH_ALPHA = 0.06
/** The stamped name's lit lower edge, in texture pixels below the ink. */
const HIGHLIGHT_OFFSET = 1.5
const OUT_OF_WALL = new THREE.Vector3(0, 0, 1)
const INTO_WALL = new THREE.Vector3(0, 0, -1)
const UP = new THREE.Vector3(0, 1, 0)

interface FixtureMaterials {
  body: THREE.MeshStandardMaterial
  accent: THREE.MeshStandardMaterial
}

interface PipeKit {
  pipe: THREE.MeshStandardMaterial
  fitting: THREE.MeshStandardMaterial
  needle: THREE.MeshStandardMaterial
  alarm: THREE.MeshStandardMaterial
  glass: THREE.MeshStandardMaterial
  sign: THREE.MeshStandardMaterial
}

interface FixtureParts {
  parts: THREE.Object3D[]
  movers: Pick<FixtureMover, 'object' | 'kind'>[]
  /** Parts turned back upright after the fixture is turned to its pipe, such as a dial. */
  upright: THREE.Object3D[]
}

const createMaterial = (color: number) =>
  new THREE.MeshStandardMaterial({ color, roughness: PIPE_ROUGHNESS })

const createMetal = (color: number) =>
  new THREE.MeshStandardMaterial({
    color,
    metalness: PIPE_METALNESS,
    roughness: PIPE_METAL_ROUGHNESS
  })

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
  if (children.length > 0) group.add(...children)
  return group
}

// A round part whose flat face looks out of the wall, at the visitor.
const createDisc = (
  radius: number,
  depth: number,
  material: THREE.Material,
  z: number
): THREE.Mesh => {
  const disc = createMesh(
    new THREE.CylinderGeometry(radius, radius, depth, PIPE_ROUND_SEGMENTS),
    material,
    [0, 0, z]
  )
  disc.rotation.x = QUARTER_TURN
  return disc
}

const createKit = (): PipeKit => ({
  pipe: createMetal(PIPE_STEEL_COLOR),
  fitting: createMetal(PIPE_FITTING_COLOR),
  needle: createMaterial(PIPE_NEEDLE_COLOR),
  alarm: createMaterial(PIPE_ALARM_COLOR),
  glass: new THREE.MeshStandardMaterial({
    color: PIPE_GLASS_COLOR,
    roughness: 0,
    transparent: true,
    opacity: PIPE_GLASS_OPACITY,
    depthWrite: false,
    side: THREE.DoubleSide
  }),
  sign: createMetal(PIPE_SIGN_COLOR)
})

const radiusOf = (lane: PipeLaneId): number =>
  lane === PIPE_RETURN_LANE ? PIPE_RETURN_RADIUS : PIPE_RADIUS

const toVector = ({ x, y }: WallPoint): THREE.Vector3 => new THREE.Vector3(x, y, 0)

const getDirection = ({ start, end }: PipeSegment): THREE.Vector3 =>
  toVector(end).sub(toVector(start)).normalize()

const isSamePoint = (first: WallPoint, second: WallPoint): boolean =>
  first.x === second.x && first.y === second.y

// A ring round the pipe where two pieces meet, square to the way the pipe runs.
const createFlange = (
  kit: PipeKit,
  position: THREE.Vector3,
  direction: THREE.Vector3,
  pipeRadius: number
): THREE.Mesh => {
  const radius = pipeRadius * PIPE_FLANGE_SCALE
  const flange = createMesh(
    new THREE.CylinderGeometry(radius, radius, PIPE_FLANGE_THICKNESS, PIPE_ROUND_SEGMENTS),
    kit.fitting,
    [position.x, position.y, position.z]
  )
  flange.quaternion.setFromUnitVectors(UP, direction)
  return flange
}

// A straight piece of one run, from one distance along it to another.
const createTube = (
  segment: PipeSegment,
  from: number,
  to: number,
  radius: number,
  material: THREE.Material
): THREE.Mesh => {
  const middle = toVector(segment.start).addScaledVector(getDirection(segment), (from + to) / 2)
  const tube = createMesh(
    new THREE.CylinderGeometry(radius, radius, to - from, PIPE_RADIAL_SEGMENTS, 1, true),
    material,
    [middle.x, middle.y, 0]
  )
  tube.rotation.z = getPipeAngle(segment.start, segment.end)
  return tube
}

// A run is metal from bend or fixture to bend or fixture, with a glass window in its middle,
// flanged at both ends, that the liquid shows through.
const createRun = (segment: PipeSegment, kit: PipeKit): THREE.Mesh[] => {
  const radius = radiusOf(segment.lane)
  const metal = kit.pipe
  const length = toVector(segment.start).distanceTo(toVector(segment.end))
  const from = segment.startsAtBend ? PIPE_ELBOW_RADIUS : 0
  const to = length - (segment.endsAtBend ? PIPE_ELBOW_RADIUS : 0)
  const window = getRunWindow(segment)
  if (!window) return [createTube(segment, from, Math.max(to, from + LAYER_GAP), radius, metal)]
  const windowEnd = window.from + window.length
  const direction = getDirection(segment)
  const flangeAt = (distance: number) =>
    createFlange(
      kit,
      toVector(segment.start).addScaledVector(direction, distance),
      direction,
      radius
    )
  const glass = createTube(segment, window.from, windowEnd, radius, kit.glass)
  glass.receiveShadow = false
  return [
    createTube(segment, from, window.from, radius, metal),
    glass,
    createTube(segment, windowEnd, to, radius, metal),
    flangeAt(window.from),
    flangeAt(windowEnd)
  ]
}

const basis = new THREE.Matrix4()

// A quarter of a torus from the end of one straight piece to the start of the next, either both
// on the wall or one coming out of it, with a flange where it meets each.
const createBend = (
  kit: PipeKit,
  corner: THREE.Vector3,
  incoming: THREE.Vector3,
  outgoing: THREE.Vector3,
  [arrivingLane, leavingLane]: readonly [PipeLaneId, PipeLaneId]
): THREE.Mesh[] => {
  const entry = corner.clone().addScaledVector(incoming, -PIPE_ELBOW_RADIUS)
  const exit = corner.clone().addScaledVector(outgoing, PIPE_ELBOW_RADIUS)
  const centre = entry.clone().addScaledVector(outgoing, PIPE_ELBOW_RADIUS)
  const startArm = outgoing.clone().negate()
  basis.makeBasis(startArm, incoming, new THREE.Vector3().crossVectors(startArm, incoming))
  const bend = createMesh(
    new THREE.TorusGeometry(
      PIPE_ELBOW_RADIUS,
      radiusOf(leavingLane),
      PIPE_RADIAL_SEGMENTS,
      PIPE_ELBOW_SEGMENTS,
      QUARTER_TURN
    ),
    kit.pipe,
    [centre.x, centre.y, centre.z]
  )
  bend.quaternion.setFromRotationMatrix(basis)
  return [
    bend,
    createFlange(kit, entry, incoming, radiusOf(arrivingLane)),
    createFlange(kit, exit, outgoing, radiusOf(leavingLane))
  ]
}

// Where a pipe comes out of the wall or goes back in, a plate bolted to the wall round it.
const createWallPort = (
  kit: PipeKit,
  segment: PipeSegment,
  point: WallPoint,
  isInlet: boolean
): THREE.Mesh[] => {
  const radius = radiusOf(segment.lane)
  const direction = getDirection(segment)
  const plate = createDisc(
    radius * WALL_PLATE_SCALE,
    PIPE_FLANGE_THICKNESS,
    kit.fitting,
    -PIPE_WALL_DEPTH + PIPE_FLANGE_THICKNESS / 2
  )
  plate.position.x = point.x
  plate.position.y = point.y
  return [
    plate,
    ...createBend(
      kit,
      toVector(point),
      isInlet ? OUT_OF_WALL : direction,
      isInlet ? direction : INTO_WALL,
      [segment.lane, segment.lane]
    )
  ]
}

// Every turn of every pipe: corners between runs, and ports where a pipe meets the wall.
const createBends = (segments: PipeSegment[], kit: PipeKit): THREE.Mesh[] =>
  segments.flatMap((segment, index) => {
    const previous = segments[index - 1]
    const next = segments[index + 1]
    const isFirst = previous?.chain !== segment.chain
    const isLast = next?.chain !== segment.chain
    return [
      ...(segment.startsAtBend && isFirst ? createWallPort(kit, segment, segment.start, true) : []),
      ...(segment.endsAtBend && isLast ? createWallPort(kit, segment, segment.end, false) : []),
      ...(segment.endsAtBend && !isLast
        ? createBend(kit, toVector(segment.end), getDirection(segment), getDirection(next), [
            segment.lane,
            next.lane
          ])
        : [])
    ]
  })

// A pressure vessel round the pipe, domed at both ends, with two bands in its workflow's colour.
const createTank = ({ body, accent }: FixtureMaterials): FixtureParts => {
  const { radius, length, domeDepth, bandHeight, bandLevels } = PIPE_FIXTURE_SHAPES.tank
  const createDome = (thetaStart: number, y: number) => {
    const dome = createMesh(
      new THREE.SphereGeometry(
        radius,
        PIPE_ROUND_SEGMENTS,
        PIPE_ROUND_SEGMENTS / 2,
        0,
        FULL_TURN,
        thetaStart,
        QUARTER_TURN
      ),
      body,
      [0, y, 0]
    )
    dome.scale.y = domeDepth / radius
    return dome
  }
  return {
    parts: [
      createMesh(new THREE.CylinderGeometry(radius, radius, length, PIPE_ROUND_SEGMENTS), body),
      createDome(0, length / 2),
      createDome(QUARTER_TURN, -length / 2),
      ...bandLevels.map((level) =>
        createMesh(
          new THREE.CylinderGeometry(
            radius + BAND_SPREAD,
            radius + BAND_SPREAD,
            bandHeight,
            PIPE_ROUND_SEGMENTS
          ),
          accent,
          [0, level, 0]
        )
      )
    ],
    movers: [],
    upright: []
  }
}

const createCross = (length: number, thickness: number, material: THREE.Material) =>
  [0, QUARTER_TURN].map((turn) => {
    const bar = createMesh(new THREE.BoxGeometry(length, thickness, thickness), material)
    bar.rotation.z = turn
    return bar
  })

// A ball valve whose handwheel faces the visitor on a bonnet out of the wall.
const createValve = ({ body, accent }: FixtureMaterials, kit: PipeKit): FixtureParts => {
  const { bodyRadius, bonnetRadius, bonnetLength, wheelRadius, wheelTube, spokeWidth } =
    PIPE_FIXTURE_SHAPES.valve
  const bonnetStart = bodyRadius / 2
  const wheel = createGroup(
    [
      createMesh(
        new THREE.TorusGeometry(
          wheelRadius,
          wheelTube,
          PIPE_RADIAL_SEGMENTS / 2,
          PIPE_ROUND_SEGMENTS
        ),
        accent
      ),
      ...createCross(wheelRadius * 2, spokeWidth, accent)
    ],
    [0, 0, bonnetStart + bonnetLength]
  )
  return {
    parts: [
      createMesh(
        new THREE.SphereGeometry(bodyRadius, PIPE_ROUND_SEGMENTS, PIPE_ROUND_SEGMENTS / 2),
        body
      ),
      createDisc(bonnetRadius, bonnetLength, kit.fitting, bonnetStart + bonnetLength / 2),
      wheel
    ],
    movers: [{ object: wheel, kind: 'wheel' }],
    upright: []
  }
}

// A round pump housing with its impeller showing through the cover.
const createPump = ({ body, accent }: FixtureMaterials, kit: PipeKit): FixtureParts => {
  const {
    housingRadius,
    housingDepth,
    coverRadius,
    hubRadius,
    bladeLength,
    bladeWidth,
    bladeCount
  } = PIPE_FIXTURE_SHAPES.pump
  const front = housingDepth / 2
  const blades = Array.from({ length: bladeCount }, (_, index) => {
    const geometry = new THREE.BoxGeometry(bladeWidth, bladeLength, BLADE_THICKNESS)
    geometry.translate(0, bladeLength / 2, 0)
    const blade = createMesh(geometry, accent)
    blade.rotation.z = (index * FULL_TURN) / bladeCount
    return blade
  })
  const impeller = createGroup(
    [createDisc(hubRadius, BLADE_THICKNESS * 2, kit.fitting, 0), ...blades],
    [0, 0, front + COVER_THICKNESS + BLADE_THICKNESS]
  )
  return {
    parts: [
      createDisc(housingRadius, housingDepth, accent, 0),
      createDisc(coverRadius, COVER_THICKNESS, body, front + COVER_THICKNESS / 2),
      impeller
    ],
    movers: [{ object: impeller, kind: 'fan' }],
    upright: []
  }
}

// A pressure gauge on a short stem out of the pipe, its dial kept upright whichever way the pipe
// runs, with the red end on the left.
const createGauge = ({ body, accent }: FixtureMaterials, kit: PipeKit): FixtureParts => {
  const {
    stemRadius,
    stemLength,
    dialRadius,
    dialDepth,
    faceRadius,
    alarmInner,
    alarmOuter,
    needleWidth,
    needleLength,
    hubRadius
  } = PIPE_FIXTURE_SHAPES.gauge
  const front = dialDepth / 2
  const needleGeometry = new THREE.BoxGeometry(needleWidth, needleLength, needleWidth / 2)
  needleGeometry.translate(0, needleLength / 2, 0)
  const needle = createGroup(
    [createMesh(needleGeometry, kit.needle)],
    [0, 0, front + LAYER_GAP * 3]
  )
  needle.rotation.z = getMoverAngle('needle', 0)
  const dial = createGroup(
    [
      createDisc(dialRadius, dialDepth, accent, 0),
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
      createDisc(hubRadius, LAYER_GAP * 2, kit.needle, front + LAYER_GAP * 4),
      needle
    ],
    [0, 0, stemLength + front]
  )
  return {
    parts: [createDisc(stemRadius, stemLength, kit.fitting, stemLength / 2), dial],
    movers: [{ object: needle, kind: 'needle' }],
    upright: [dial]
  }
}

const FIXTURE_BUILDERS: Record<
  FixtureKind,
  (materials: FixtureMaterials, kit: PipeKit) => FixtureParts
> = {
  tank: createTank,
  valve: createValve,
  pump: createPump,
  gauge: createGauge
}

// Each fixture is built round a pipe running up through it and turned to its own pipe, with a
// flange either side sized to the pipe arriving and the pipe leaving.
const createStation = (
  station: PipeStation,
  point: WallPoint,
  segments: PipeSegment[],
  kit: PipeKit
): { object: THREE.Group; movers: FixtureMover[] } => {
  const leaving = segments.find(({ start }) => isSamePoint(start, point)) ?? segments[0]
  const arriving = segments.find(({ end }) => isSamePoint(end, point)) ?? leaving
  const angle = getPipeAngle(leaving.start, leaving.end)
  const laneColor = PIPE_LANES.find(({ id }) => id === station.lane)?.color ?? PIPE_FIXTURE_COLOR
  const materials = { body: createMaterial(PIPE_FIXTURE_COLOR), accent: createMetal(laneColor) }
  const { parts, movers, upright } = FIXTURE_BUILDERS[station.fixture](materials, kit)
  const flanges = [
    createFlange(kit, new THREE.Vector3(0, -PIPE_FIXTURE_REACH, 0), UP, radiusOf(arriving.lane)),
    createFlange(kit, new THREE.Vector3(0, PIPE_FIXTURE_REACH, 0), UP, radiusOf(leaving.lane))
  ]
  const object = createGroup([...parts, ...flanges], [point.x, point.y, 0])
  object.rotation.z = angle
  upright.forEach((part) => {
    part.rotation.z = -angle
  })
  return { object, movers: movers.map((mover) => ({ ...mover, stationId: station.id })) }
}

const toStyle = (color: number) => new THREE.Color(color).getStyle()

// The steel face of a sign with the name stamped in it, as wide as the name needs.
const createSignFace = (
  title: string,
  fontFamily: string
): { texture: THREE.CanvasTexture; width: number } => {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Unable to create 2D context for a pipe sign')
  const density = PIPE_SIGN_TEXTURE_DENSITY
  const font = `${PIPE_SIGN_LETTER_HEIGHT * density}px ${fontFamily}`
  const name = title.toUpperCase()
  const setLettering = () => {
    context.font = font
    context.letterSpacing = PIPE_SIGN_LETTER_SPACING
    context.textAlign = 'center'
    context.textBaseline = 'middle'
  }
  setLettering()
  const width = context.measureText(name).width / density + PIPE_SIGN_PADDING * 2
  canvas.width = Math.ceil(width * density)
  canvas.height = Math.ceil(PIPE_SIGN_HEIGHT * density)
  const steel = context.createLinearGradient(0, 0, 0, canvas.height)
  steel.addColorStop(0, toStyle(PIPE_SIGN_COLOR))
  steel.addColorStop(1, toStyle(PIPE_SIGN_SHADE))
  context.fillStyle = steel
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = `rgb(255 255 255 / ${BRUSH_ALPHA})`
  Array.from({ length: Math.ceil(canvas.height / BRUSH_STEP / 2) }).forEach((_, index) =>
    context.fillRect(0, index * BRUSH_STEP * 2, canvas.width, 1)
  )
  setLettering()
  context.fillStyle = toStyle(PIPE_SIGN_HIGHLIGHT)
  context.fillText(name, canvas.width / 2, canvas.height / 2 + HIGHLIGHT_OFFSET)
  context.fillStyle = toStyle(PIPE_SIGN_INK)
  context.fillText(name, canvas.width / 2, canvas.height / 2)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return { texture, width }
}

// A steel plate standing off the wall over a station's explanation, riveted at its corners.
const createSign = (
  title: string,
  point: WallPoint,
  fontFamily: string,
  kit: PipeKit
): THREE.Group => {
  const { texture, width } = createSignFace(title, fontFamily)
  const front = PIPE_SIGN_DEPTH / 2
  const face = createMesh(
    new THREE.PlaneGeometry(width, PIPE_SIGN_HEIGHT),
    new THREE.MeshStandardMaterial({
      map: texture,
      metalness: PIPE_METALNESS,
      roughness: PIPE_METAL_ROUGHNESS
    }),
    [0, 0, front + LAYER_GAP]
  )
  const rivetX = width / 2 - PIPE_SIGN_RIVET_INSET
  const rivetY = PIPE_SIGN_HEIGHT / 2 - PIPE_SIGN_RIVET_INSET
  const rivets = [-1, 1].flatMap((across) =>
    [-1, 1].map((up) =>
      createMesh(
        new THREE.SphereGeometry(PIPE_SIGN_RIVET_RADIUS, PIPE_RADIAL_SEGMENTS / 2, 4),
        kit.fitting,
        [across * rivetX, up * rivetY, front + LAYER_GAP]
      )
    )
  )
  return createGroup(
    [
      createMesh(new THREE.BoxGeometry(width, PIPE_SIGN_HEIGHT, PIPE_SIGN_DEPTH), kit.sign),
      face,
      ...rivets
    ],
    [point.x, point.y, -PIPE_WALL_DEPTH + SIGN_STANDOFF + front]
  )
}

// One instance of liquid per window: a cylinder standing on its upstream end, in the colour of
// the run's workflow, stretched along the run as the window fills.
const createLiquid = (schedule: FlowSchedule): THREE.InstancedMesh | null => {
  if (schedule.runs.length === 0) return null
  const geometry = new THREE.CylinderGeometry(1, 1, 1, PIPE_RADIAL_SEGMENTS)
  geometry.translate(0, 1 / 2, 0)
  // Unlit, so the liquid keeps its workflow's exact colour behind the glass.
  const liquid = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshBasicMaterial(),
    schedule.runs.length
  )
  schedule.runs.forEach(({ segment }, index) =>
    liquid.setColorAt(
      index,
      new THREE.Color(PIPE_LANES.find(({ id }) => id === segment.lane)?.color ?? PIPE_GLASS_COLOR)
    )
  )
  return liquid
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
// own space. Moving parts, the liquid and the wall are skipped so they keep their own
// transforms.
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
    const combined = createMesh(merged, material)
    combined.castShadow = sharing.some(({ castShadow }) => castShadow)
    combined.receiveShadow = sharing.some(({ receiveShadow }) => receiveShadow)
    container.add(combined)
  })
}

const createWall = (width: number, height: number): THREE.Mesh => {
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(width + WALL_MARGIN * 2, height + WALL_MARGIN * 2),
    new THREE.ShadowMaterial({ opacity: PIPE_SHADOW_OPACITY })
  )
  wall.position.z = -PIPE_WALL_DEPTH
  wall.receiveShadow = true
  return wall
}

const disposeWorks = (works: THREE.Group): void => {
  const meshes = collectMeshes(works, new Set())
  const materials = new Set(meshes.flatMap(({ material }) => material))
  new Set(meshes.map(({ geometry }) => geometry)).forEach((geometry) => geometry.dispose())
  materials.forEach((material) => {
    if (material instanceof THREE.MeshStandardMaterial) material.map?.dispose()
    material.dispose()
  })
  works.removeFromParent()
}

const emptySchedule: FlowSchedule = { runs: [], arrivals: {}, lengths: {} }

/**
 * Sets up the pipe works: a renderer, a camera looking straight at the wall the pipes hang on,
 * the skills city's light colours with a key light from the top left that casts the pipes'
 * shadows on the wall, and a soft room for the metal to reflect. The pipes themselves are built
 * by `layoutPipeWorks` once the explanations beside them are laid out.
 * @param canvas The canvas the pipe works render into.
 * @returns The stage, with nothing on the wall yet.
 */
export const createPipeWorksStage = (canvas: HTMLCanvasElement): PipeWorksStage => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  // Only small parts move, so the shadows are drawn once per layout rather than every frame.
  renderer.shadowMap.autoUpdate = false

  const scene = new THREE.Scene()
  const environment = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = environment.fromScene(room, ENVIRONMENT_BLUR).texture
  scene.environmentIntensity = PIPE_ENVIRONMENT_INTENSITY
  room.dispose()
  environment.dispose()
  scene.add(new THREE.HemisphereLight(CITY_SKY_COLOR, CITY_GROUND_COLOR, CITY_AMBIENT_INTENSITY))
  const light = new THREE.DirectionalLight(CITY_KEY_COLOR, CITY_KEY_INTENSITY)
  light.position
    .set(...PIPE_LIGHT_DIRECTION)
    .normalize()
    .multiplyScalar(PIPE_CAMERA_DISTANCE)
  light.castShadow = true
  light.shadow.mapSize.setScalar(CITY_SHADOW_MAP_SIZE)
  const works = new THREE.Group()
  scene.add(light, light.target, works)

  const camera = new THREE.OrthographicCamera(
    -1,
    1,
    1,
    -1,
    CITY_CAMERA_NEAR,
    PIPE_CAMERA_DISTANCE * 2
  )
  camera.position.set(0, 0, PIPE_CAMERA_DISTANCE)
  camera.lookAt(0, 0, 0)

  return {
    renderer,
    scene,
    camera,
    light,
    works,
    movers: [],
    liquid: null,
    schedule: emptySchedule
  }
}

// The camera shows a fixed number of pixels per scene unit, centred on the pipe works, and the
// key light's shadow covers all of it.
const fitView = (stage: PipeWorksStage, { width, height, pixelsPerUnit }: PipeWorksLayout) => {
  const halfWidth = width / 2 / pixelsPerUnit
  const halfHeight = height / 2 / pixelsPerUnit
  Object.assign(stage.camera, {
    left: -halfWidth,
    right: halfWidth,
    top: halfHeight,
    bottom: -halfHeight
  })
  stage.camera.updateProjectionMatrix()
  const reach = Math.hypot(halfWidth, halfHeight) + WALL_MARGIN
  Object.assign(stage.light.shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    far: PIPE_CAMERA_DISTANCE * 2
  })
  stage.light.shadow.camera.updateProjectionMatrix()
  stage.renderer.setPixelRatio(getPixelRatio(window.devicePixelRatio, width, height))
  stage.renderer.setSize(width, height, false)
  stage.renderer.shadowMap.needsUpdate = true
}

/**
 * Builds the pipe works again round the explanations as they are laid out: both pipes with
 * their bends, wall ports and glass windows, a fixture for every station, a metal sign over
 * every explanation, and the liquid, all empty until a station starts. The previous build is
 * disposed of first.
 * @param stage The pipe works stage.
 * @param layout The canvas size, where everything goes on the wall, and the page's lettering.
 * @returns The stage with the new build on the wall.
 */
export const layoutPipeWorks = (stage: PipeWorksStage, layout: PipeWorksLayout): PipeWorksStage => {
  disposeWorks(stage.works)
  const { frame, fontFamily, width, height, pixelsPerUnit } = layout
  const kit = createKit()
  const segments = buildPipeChains(frame, PIPE_STATIONS, PIPE_RETURN_LANE, PIPE_SITE_LANE).flatMap(
    (chain, index) => buildPipeSegments(chain, index)
  )
  const schedule = getFlowSchedule(segments)
  const stations = PIPE_STATIONS.flatMap((station) => {
    const placed = frame.stations.find(({ id }) => id === station.id)
    return placed ? [createStation(station, placed.point, segments, kit)] : []
  })
  const signs = PIPE_STATIONS.flatMap(({ id, title }) => {
    const placed = frame.signs.find((sign) => sign.id === id)
    return placed ? [createSign(title, placed.point, fontFamily, kit)] : []
  })
  const movers = stations.flatMap(({ movers: stationMovers }) => stationMovers)
  const liquid = createLiquid(schedule)
  const wall = createWall(width / pixelsPerUnit, height / pixelsPerUnit)
  const works = createGroup([
    ...segments.flatMap((segment) => createRun(segment, kit)),
    ...createBends(segments, kit),
    ...stations.map(({ object }) => object),
    ...signs,
    ...(liquid ? [liquid] : []),
    wall
  ])
  movers.forEach(({ object }) => mergeByMaterial(object, new Set()))
  mergeByMaterial(
    works,
    new Set([...movers.map(({ object }) => object), wall, ...(liquid ? [liquid] : [])])
  )
  stage.scene.add(works)
  const laidOut = { ...stage, works, movers, liquid, schedule }
  fitView(laidOut, layout)
  return laidOut
}

const placing = new THREE.Object3D()

/**
 * Shows the pipe works some time after each station started: the liquid flows through the
 * windows leading into it and on through any tail past it, and once it arrives the station's
 * moving part runs once and stops. A station that has not started stays empty and at rest.
 * @param stage The pipe works stage.
 * @param secondsSince Seconds since a station started, or undefined if it has not.
 */
export const movePipeWorks = (
  stage: PipeWorksStage,
  secondsSince: (stationId: string) => number | undefined
): void => {
  const { liquid, schedule } = stage
  if (liquid) {
    schedule.runs.forEach((run, index) => {
      const { segment, window } = run
      const seconds = secondsSince(segment.leadsTo)
      const fill = seconds === undefined ? 0 : getLiquidFill(run, seconds * PIPE_LIQUID_SPEED)
      const length = Math.hypot(segment.end.x - segment.start.x, segment.end.y - segment.start.y)
      const along = window.from / length
      const radius = radiusOf(segment.lane) * PIPE_LIQUID_SCALE
      placing.position.set(
        segment.start.x + (segment.end.x - segment.start.x) * along,
        segment.start.y + (segment.end.y - segment.start.y) * along,
        0
      )
      placing.rotation.z = getPipeAngle(segment.start, segment.end)
      placing.scale.set(radius, Math.max(fill * window.length, LAYER_GAP), radius)
      placing.updateMatrix()
      liquid.setMatrixAt(index, placing.matrix)
    })
    liquid.instanceMatrix.needsUpdate = true
  }
  stage.movers.forEach(({ object, kind, stationId }) => {
    const seconds = secondsSince(stationId)
    const arrival = (schedule.arrivals[stationId] ?? 0) / PIPE_LIQUID_SPEED
    object.rotation.z = getMoverAngle(kind, seconds === undefined ? 0 : seconds - arrival)
  })
}

/**
 * Frees what the pipe works hold on the graphics card: the build on the wall and the room the
 * metal reflects. The renderer and scene are left to `disposeScene`.
 * @param stage The pipe works stage.
 */
export const disposePipeWorks = (stage: PipeWorksStage): void => {
  disposeWorks(stage.works)
  stage.scene.environment?.dispose()
}
