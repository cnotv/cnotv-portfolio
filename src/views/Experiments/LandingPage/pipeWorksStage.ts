import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { loadGLTF } from '@webgamekit/threejs'
import {
  buildPipeWaypoints,
  buildPipeSegments,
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
  PIPE_HERE_STATION,
  PIPE_RADIUS,
  PIPE_RETURN_RADIUS,
  PIPE_ELBOW_RADIUS,
  PIPE_FLANGE_SCALE,
  PIPE_FLANGE_THICKNESS,
  PIPE_FIXTURE_REACH,
  PIPE_RADIAL_SEGMENTS,
  PIPE_ROUND_SEGMENTS,
  PIPE_ELBOW_SEGMENTS,
  PIPE_STRIPE_SPACING,
  PIPE_STRIPE_SPEED,
  PIPE_STRIPE_TEXTURE_SIZE,
  PIPE_STRIPE_OPACITY,
  PIPE_STRIPE_SHAPE,
  PIPE_FIXTURE_COLOR,
  PIPE_FITTING_COLOR,
  PIPE_NEEDLE_COLOR,
  PIPE_ALARM_COLOR,
  PIPE_ROUGHNESS,
  PIPE_WALL_DEPTH,
  PIPE_SHADOW_OPACITY,
  PIPE_LIGHT_DIRECTION,
  PIPE_CAMERA_DISTANCE,
  PIPE_HOVER_GLOW,
  PIPE_LOGO_WIDTH,
  PIPE_LOGO_COLOR,
  PIPE_LOGO_MODEL,
  PIPE_GAUGE_ALARM_START,
  PIPE_GAUGE_ALARM_LENGTH,
  PIPE_FIXTURE_SHAPES
} from './config'
import type {
  PipeWorksStage,
  PipeSegment,
  PipeStation,
  PipeLaneId,
  PipeFrame,
  FixtureKind,
  FixtureMover,
  FlowSleeve,
  StationFixture,
  WallPoint
} from './types'

const QUARTER_TURN = Math.PI / 2
const HALF_TURN = Math.PI
const FULL_TURN = Math.PI * 2
/** Small offsets that keep a dial's face, alarm and needle from fighting over one plane. */
const LAYER_GAP = 0.004
/** How much wider than a pipe the stripes over it are, so they never sink into it. */
const SLEEVE_SCALE = 1.06
/** Scene units of wall beyond the frame on every side, which the shadows may fall on. */
const WALL_MARGIN = 4
const COVER_THICKNESS = 0.06
const BLADE_THICKNESS = 0.05
const BAND_SPREAD = 0.04
/** The middle of the stripe texture across the pipe, which faces the visitor. */
const TEXTURE_MIDDLE = 0.5

interface FixtureMaterials {
  body: THREE.MeshStandardMaterial
  accent: THREE.MeshStandardMaterial
}

interface PipeKit {
  pipe: Record<PipeLaneId, THREE.MeshStandardMaterial>
  fitting: THREE.MeshStandardMaterial
  needle: THREE.MeshStandardMaterial
  alarm: THREE.MeshStandardMaterial
  sleeve: THREE.MeshBasicMaterial
}

interface FixtureParts {
  parts: THREE.Object3D[]
  movers: Pick<FixtureMover, 'object' | 'kind'>[]
  /** Parts turned back upright after the fixture is turned to its pipe, such as a dial. */
  upright: THREE.Object3D[]
  /** Where this page's logo goes, on the live site's badge. */
  logoAnchor: THREE.Object3D | null
}

const createMaterial = (color: number) =>
  new THREE.MeshStandardMaterial({ color, roughness: PIPE_ROUGHNESS })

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

// One chevron on a clear ground, pointing up the texture. The stripes' seam is turned to the
// wall, so the chevron is drawn round the middle of the texture, which faces the visitor.
const createFlowTexture = (): THREE.CanvasTexture => {
  const size = PIPE_STRIPE_TEXTURE_SIZE
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Unable to create 2D context for the pipe stripes')
  const { tip, tail, width, spread } = PIPE_STRIPE_SHAPE
  context.strokeStyle = 'white'
  context.lineWidth = size * width
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.beginPath()
  context.moveTo(size * (TEXTURE_MIDDLE - spread), size * tail)
  context.lineTo(size / 2, size * tip)
  context.lineTo(size * (TEXTURE_MIDDLE + spread), size * tail)
  context.stroke()
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const createKit = (flowTexture: THREE.Texture): PipeKit => ({
  pipe: Object.fromEntries(
    PIPE_LANES.map(({ id, color }) => [id, createMaterial(color)])
  ) as Record<PipeLaneId, THREE.MeshStandardMaterial>,
  fitting: createMaterial(PIPE_FITTING_COLOR),
  needle: createMaterial(PIPE_NEEDLE_COLOR),
  alarm: createMaterial(PIPE_ALARM_COLOR),
  sleeve: new THREE.MeshBasicMaterial({
    map: flowTexture,
    transparent: true,
    opacity: PIPE_STRIPE_OPACITY,
    depthWrite: false
  })
})

const radiusOf = (lane: PipeLaneId): number =>
  lane === PIPE_RETURN_LANE ? PIPE_RETURN_RADIUS : PIPE_RADIUS

const toVector = ({ x, y }: WallPoint): THREE.Vector3 => new THREE.Vector3(x, y, 0)

const getDirection = ({ start, end }: PipeSegment): THREE.Vector3 =>
  toVector(end).sub(toVector(start)).normalize()

const isSamePoint = (first: WallPoint, second: WallPoint): boolean =>
  first.x === second.x && first.y === second.y

const createFlange = (
  kit: PipeKit,
  [x, y]: readonly [number, number],
  angle: number,
  pipeRadius: number
): THREE.Mesh => {
  const radius = pipeRadius * PIPE_FLANGE_SCALE
  const flange = createMesh(
    new THREE.CylinderGeometry(radius, radius, PIPE_FLANGE_THICKNESS, PIPE_ROUND_SEGMENTS),
    kit.fitting,
    [x, y, 0]
  )
  flange.rotation.z = angle
  return flange
}

// The stripes repeat every stripe spacing along the run, and their seam is turned to the wall.
const createSleeveGeometry = (radius: number, length: number): THREE.CylinderGeometry => {
  const geometry = new THREE.CylinderGeometry(
    radius * SLEEVE_SCALE,
    radius * SLEEVE_SCALE,
    length,
    PIPE_RADIAL_SEGMENTS,
    1,
    true,
    HALF_TURN
  )
  const uv = geometry.getAttribute('uv')
  Array.from({ length: uv.count }).forEach((_, index) =>
    uv.setY(index, (uv.getY(index) * length) / PIPE_STRIPE_SPACING)
  )
  return geometry
}

// A run stops where an elbow starts. Over it lies a sleeve of stripes, hidden until the station
// the run leads into is pointed at.
const createRun = (
  segment: PipeSegment,
  kit: PipeKit
): { pipe: THREE.Mesh; sleeve: FlowSleeve } => {
  const direction = getDirection(segment)
  const angle = getPipeAngle(segment.start, segment.end)
  const radius = radiusOf(segment.lane)
  const trimStart = segment.startsAtCorner ? PIPE_ELBOW_RADIUS : 0
  const trimEnd = segment.endsAtCorner ? PIPE_ELBOW_RADIUS : 0
  const fullLength = toVector(segment.start).distanceTo(toVector(segment.end))
  const length = Math.max(fullLength - trimStart - trimEnd, LAYER_GAP)
  const middle = toVector(segment.start).addScaledVector(direction, trimStart + length / 2)
  const place = (mesh: THREE.Mesh) => {
    mesh.position.copy(middle)
    mesh.rotation.z = angle
    return mesh
  }
  const pipe = place(
    createMesh(
      new THREE.CylinderGeometry(radius, radius, length, PIPE_RADIAL_SEGMENTS, 1, true),
      kit.pipe[segment.lane]
    )
  )
  const sleeve = place(new THREE.Mesh(createSleeveGeometry(radius, length), kit.sleeve))
  sleeve.visible = false
  return { pipe, sleeve: { object: sleeve, leadsTo: segment.leadsTo } }
}

const basis = new THREE.Matrix4()

// The bend sits inside the corner, a quarter of a torus from the end of one run to the start of
// the next, in the colour and size of the run it turns into, with a flange where it meets each.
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
      radiusOf(leaving.lane),
      PIPE_RADIAL_SEGMENTS,
      PIPE_ELBOW_SEGMENTS,
      QUARTER_TURN
    ),
    kit.pipe[leaving.lane],
    [centre.x, centre.y, 0]
  )
  elbow.quaternion.setFromRotationMatrix(basis)
  return [
    elbow,
    createFlange(
      kit,
      [entry.x, entry.y],
      getPipeAngle(arriving.start, arriving.end),
      radiusOf(arriving.lane)
    ),
    createFlange(
      kit,
      [exit.x, exit.y],
      getPipeAngle(leaving.start, leaving.end),
      radiusOf(leaving.lane)
    )
  ]
}

const noExtras = { upright: [], logoAnchor: null }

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
    ...noExtras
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
    ...noExtras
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
    ...noExtras
  }
}

// A pressure gauge on a short stem out of the pipe, its dial kept upright whichever way the pipe
// runs, with the red end on the left where a sweep throws the needle.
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
    upright: [dial],
    logoAnchor: null
  }
}

// A round plate on the pipe carrying this page's logo, standing for the live site.
const createBadge = ({ body, accent }: FixtureMaterials): FixtureParts => {
  const { radius, depth, faceRadius } = PIPE_FIXTURE_SHAPES.badge
  const back = PIPE_RADIUS
  const front = back + depth
  const logoAnchor = createGroup([], [0, 0, front + LAYER_GAP])
  const plate = createGroup([
    createDisc(radius, depth, accent, back + depth / 2),
    createMesh(new THREE.CircleGeometry(faceRadius, PIPE_ROUND_SEGMENTS), body, [
      0,
      0,
      front + LAYER_GAP
    ]),
    logoAnchor
  ])
  return { parts: [plate], movers: [], upright: [plate], logoAnchor }
}

const FIXTURE_BUILDERS: Record<
  FixtureKind,
  (materials: FixtureMaterials, kit: PipeKit) => FixtureParts
> = {
  tank: createTank,
  valve: createValve,
  pump: createPump,
  gauge: createGauge,
  badge: createBadge
}

// Each fixture is built round a pipe running up through it and turned to its own pipe, with a
// flange either side sized to the pipe arriving and the pipe leaving.
const createStation = (
  station: PipeStation,
  point: WallPoint,
  segments: PipeSegment[],
  kit: PipeKit
): { fixture: StationFixture; movers: FixtureMover[]; logoAnchor: THREE.Object3D | null } => {
  const leaving = segments.find(({ start }) => isSamePoint(start, point)) ?? segments[0]
  const arriving = segments.find(({ end }) => isSamePoint(end, point)) ?? leaving
  const angle = getPipeAngle(leaving.start, leaving.end)
  const laneColor = PIPE_LANES.find(({ id }) => id === station.lane)?.color ?? PIPE_FIXTURE_COLOR
  const materials = { body: createMaterial(PIPE_FIXTURE_COLOR), accent: createMaterial(laneColor) }
  const { parts, movers, upright, logoAnchor } = FIXTURE_BUILDERS[station.fixture](materials, kit)
  const flanges = [
    createFlange(kit, [0, -PIPE_FIXTURE_REACH], 0, radiusOf(arriving.lane)),
    createFlange(kit, [0, PIPE_FIXTURE_REACH], 0, radiusOf(leaving.lane))
  ]
  const object = createGroup([...parts, ...flanges], [point.x, point.y, 0])
  object.rotation.z = angle
  upright.forEach((part) => {
    part.rotation.z = -angle
  })
  return {
    fixture: { id: station.id, object, materials: [materials.body, materials.accent], laneColor },
    movers: movers.map((mover) => ({ ...mover, stationId: station.id })),
    logoAnchor
  }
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
// own space. Moving parts, stripes, the wall, the logo and whole stations are skipped so they
// keep their own transforms, visibility and picking.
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
  works: THREE.Group,
  stations: StationFixture[],
  movers: FixtureMover[],
  kept: THREE.Object3D[]
) => {
  const moving = new Set(movers.map(({ object }) => object))
  movers
    .filter(({ kind }) => kind !== 'logo')
    .forEach(({ object }) => mergeByMaterial(object, new Set()))
  stations.forEach(({ object }) => mergeByMaterial(object, moving))
  mergeByMaterial(works, new Set([...stations.map(({ object }) => object), ...kept]))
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
  new Set(meshes.map(({ geometry }) => geometry)).forEach((geometry) => geometry.dispose())
  new Set(meshes.flatMap(({ material }) => material)).forEach((material) => material.dispose())
  works.removeFromParent()
}

// This page's logo, lettering facing the visitor, centred across and standing out of the plate.
const loadLogo = async (): Promise<THREE.Group> => {
  const { model } = await loadGLTF(PIPE_LOGO_MODEL)
  const material = createMaterial(PIPE_LOGO_COLOR)
  model.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.material = material
    mesh.castShadow = true
  })
  model.rotation.y = HALF_TURN
  const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
  model.scale.setScalar(PIPE_LOGO_WIDTH / size.x)
  model.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(model)
  const centre = bounds.getCenter(new THREE.Vector3())
  model.position.set(-centre.x, -centre.y, -bounds.min.z)
  return createGroup([model])
}

/**
 * Sets up the pipe works: a renderer, a camera looking straight at the wall the pipes hang on,
 * the skills city's light colours with a key light from the top left that casts the pipes'
 * shadows on the wall, and this page's logo. The pipes themselves are built by
 * `layoutPipeWorks` once the explanations beside them are laid out.
 * @param canvas The canvas the pipe works render into.
 * @returns The stage, with nothing on the wall yet.
 */
export const createPipeWorksStage = async (canvas: HTMLCanvasElement): Promise<PipeWorksStage> => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  // Only small parts move, so the shadows are drawn once per layout rather than every frame,
  // which halves the draw calls while a station runs.
  renderer.shadowMap.autoUpdate = false

  const scene = new THREE.Scene()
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
    stations: [],
    movers: [],
    sleeves: [],
    flowTexture: createFlowTexture(),
    logo: await loadLogo()
  }
}

// The camera shows a fixed number of pixels per scene unit, centred on the pipe works, and the
// key light's shadow covers all of it.
const fitView = (
  stage: PipeWorksStage,
  width: number,
  height: number,
  pixelsPerUnit: number
): void => {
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
 * Builds the pipe works again round the explanations as they are laid out: the frame of pipes
 * with its elbows and flanges, a fixture for every station, hidden stripes over every run, and
 * this page's logo on the live site's badge. The previous build is disposed of first.
 * @param stage The pipe works stage.
 * @param width The canvas width in CSS pixels.
 * @param height The canvas height in CSS pixels.
 * @param frame Where the frame's corners and the stations go on the wall.
 * @param pixelsPerUnit How many CSS pixels a scene unit covers.
 * @returns The stage with the new build on the wall.
 */
export const layoutPipeWorks = (
  stage: PipeWorksStage,
  width: number,
  height: number,
  frame: PipeFrame,
  pixelsPerUnit: number
): PipeWorksStage => {
  stage.logo.removeFromParent()
  disposeWorks(stage.works)
  const kit = createKit(stage.flowTexture)
  const segments = buildPipeSegments(buildPipeWaypoints(frame, PIPE_STATIONS, PIPE_RETURN_LANE))
  const runs = segments.map((segment) => createRun(segment, kit))
  const elbows = segments.flatMap((segment, index) =>
    segment.endsAtCorner ? createElbow(segment, segments[(index + 1) % segments.length], kit) : []
  )
  const built = PIPE_STATIONS.flatMap((station) => {
    const placed = frame.stations.find(({ id }) => id === station.id)
    return placed ? [createStation(station, placed.point, segments, kit)] : []
  })
  built.find(({ logoAnchor }) => logoAnchor)?.logoAnchor?.add(stage.logo)
  const stations = built.map(({ fixture }) => fixture)
  const movers: FixtureMover[] = [
    ...built.flatMap(({ movers: stationMovers }) => stationMovers),
    { object: stage.logo, kind: 'logo', stationId: PIPE_HERE_STATION }
  ]
  const sleeves = runs.map(({ sleeve }) => sleeve)
  const wall = createWall(width / pixelsPerUnit, height / pixelsPerUnit)
  const works = createGroup([
    ...runs.map(({ pipe }) => pipe),
    ...sleeves.map(({ object }) => object),
    ...elbows,
    ...stations.map(({ object }) => object),
    wall
  ])
  mergeStaticParts(works, stations, movers, [...sleeves.map(({ object }) => object), wall])
  stage.scene.add(works)
  const laidOut = { ...stage, works, stations, movers, sleeves }
  fitView(laidOut, width, height, pixelsPerUnit)
  return laidOut
}

const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()

const isWithin = (object: THREE.Object3D | null, ancestor: THREE.Object3D): boolean =>
  object !== null && (object === ancestor || isWithin(object.parent, ancestor))

/**
 * Finds the station under a pointer position on the pipe works canvas.
 * @param stage The pipe works stage.
 * @param clientX Pointer x in viewport pixels.
 * @param clientY Pointer y in viewport pixels.
 * @returns The station's id, or null over the pipes or the wall.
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
 * Shows the pipe works a moment after a station was pointed at: that station glows, stripes run
 * through the pipe into it, and its moving part turns. Everything else stays at rest.
 * @param stage The pipe works stage.
 * @param seconds Time since the station was pointed at; zero holds it still.
 * @param active The station pointed at, or null.
 */
export const movePipeWorks = (
  stage: PipeWorksStage,
  seconds: number,
  active: string | null
): void => {
  const travelled = seconds * PIPE_STRIPE_SPEED
  stage.flowTexture.offset.set(0, Math.floor(travelled) - travelled)
  stage.sleeves.forEach(({ object, leadsTo }) => {
    object.visible = leadsTo === active
  })
  stage.movers.forEach(({ object, kind, stationId }) => {
    const angle = getMoverAngle(kind, stationId === active ? seconds : 0)
    if (kind === 'logo') object.rotation.y = angle
    else object.rotation.z = angle
  })
  stage.stations.forEach(({ id, materials, laneColor }) =>
    materials.forEach((material) =>
      material.emissive.setHex(id === active ? laneColor : 0).multiplyScalar(PIPE_HOVER_GLOW)
    )
  )
}
