import { describe, it, expect } from 'vitest'
import {
  getStationPlacements,
  toWallPoint,
  spreadAlong,
  getPipeFrame,
  buildPipeWaypoints,
  buildPipeSegments,
  getPipeAngle,
  getPixelRatio,
  getMoverAngle
} from './pipeLayout'
import {
  PIPE_STATIONS,
  PIPE_LANES,
  PIPE_RETURN_LANE,
  PIPE_NEEDLE_REST,
  PIPE_FIXTURE_SPACING,
  PIPE_MAX_CANVAS_SIZE,
  CITY_MAX_PIXEL_RATIO
} from './config'
import type { PipeStation, PlacedCard } from './types'

const station = (id: string, side: PipeStation['side'], lane: PipeStation['lane']) =>
  ({ id, side, lane, fixture: 'valve', title: id, text: id }) satisfies PipeStation

// Two up the left, one on top, two down the right and one on the bottom, in flow order.
const STATIONS = [
  station('a1', 'left', 'ai'),
  station('a2', 'left', 'ai'),
  station('pr', 'top', 'ci'),
  station('c1', 'right', 'ci'),
  station('c2', 'right', 'ci'),
  station('d1', 'bottom', 'debug')
]

const SIZE = { width: 400, height: 600 }
const PIXELS_PER_UNIT = 10

// The explanations of a wide page: the pull request centred on top, the sides in two columns
// between gutters 40 pixels wide, the bottom pipe's in the right column of the last row.
const CARDS: PlacedCard[] = [
  { id: 'pr', left: 120, top: 60, width: 160, height: 80 },
  { id: 'a2', left: 40, top: 160, width: 150, height: 100 },
  { id: 'c1', left: 210, top: 160, width: 150, height: 100 },
  { id: 'a1', left: 40, top: 280, width: 150, height: 100 },
  { id: 'c2', left: 210, top: 280, width: 150, height: 100 },
  { id: 'd1', left: 210, top: 400, width: 150, height: 100 }
]

const frame = getPipeFrame(SIZE, CARDS, STATIONS, PIXELS_PER_UNIT)
const pointOf = (id: string) => frame.stations.find((placed) => placed.id === id)?.point

describe('getStationPlacements', () => {
  const placements = Object.fromEntries(
    STATIONS.map(({ id }, index) => [id, getStationPlacements(STATIONS)[index]])
  )

  it.each([
    ['pr', 1, '1 / -1'],
    ['a2', 2, '1'],
    ['a1', 3, '1'],
    ['c1', 2, '2'],
    ['c2', 3, '2'],
    ['d1', 4, '2']
  ])('puts %s in row %i, column %s, on a wide page', (id, row, column) => {
    // Arrange: the placements above

    // Act
    const { wideRow, wideColumn } = placements[id]

    // Assert
    expect([wideRow, wideColumn]).toEqual([row, column])
  })

  it('alternates the sides on a narrow page, the right side first, with every row taken once', () => {
    // Arrange
    const order = ['pr', 'c1', 'a2', 'c2', 'a1', 'd1']

    // Act
    const rows = order.map((id) => placements[id].narrowRow)

    // Assert
    expect(rows).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('never puts two of the real stations in one cell', () => {
    // Arrange
    const placementsOfPage = getStationPlacements(PIPE_STATIONS)

    // Act
    const wideCells = placementsOfPage.map(({ wideRow, wideColumn }) => `${wideRow}:${wideColumn}`)
    const narrowRows = placementsOfPage.map(({ narrowRow }) => narrowRow)

    // Assert
    expect(new Set(wideCells).size).toBe(PIPE_STATIONS.length)
    expect(new Set(narrowRows).size).toBe(PIPE_STATIONS.length)
  })
})

describe('toWallPoint', () => {
  it.each([
    [200, 300, 0, 0],
    [0, 0, -20, 30],
    [400, 600, 20, -30]
  ])('turns pixel %i, %i into %f, %f on the wall', (x, y, wallX, wallY) => {
    // Arrange: a 400 by 600 page, ten pixels a unit

    // Act
    const point = toWallPoint(x, y, SIZE, PIXELS_PER_UNIT)

    // Assert
    expect(point).toEqual({ x: wallX, y: wallY })
  })
})

describe('spreadAlong', () => {
  it('keeps the middles of explanations that are far enough apart', () => {
    // Arrange
    const middles = [8, 8 - PIPE_FIXTURE_SPACING]

    // Act
    const placed = spreadAlong(middles, 10, -10)

    // Assert
    expect(placed).toEqual(middles)
  })

  it('spreads stations out evenly when their explanations stack', () => {
    // Arrange
    const middles = [0, 0]

    // Act
    const placed = spreadAlong(middles, 9, -9)

    // Assert
    expect(placed).toEqual([3, -3])
  })
})

describe('getPipeFrame', () => {
  it('runs the frame through the middle of the gutters round the explanations', () => {
    // Arrange: gutters of 40 pixels at either side, 60 on top and 100 underneath

    // Act
    const [bottomLeft, topLeft, topRight, bottomRight] = frame.corners

    // Assert
    expect(topLeft).toEqual({ x: -18, y: 27 })
    expect(topRight).toEqual({ x: 18, y: 27 })
    expect(bottomRight).toEqual({ x: 18, y: -25 })
    expect(bottomLeft).toEqual({ x: -18, y: -25 })
  })

  it.each([
    ['a1', -18, -3],
    ['a2', -18, 9],
    ['c1', 18, 9],
    ['c2', 18, -3],
    ['pr', 0, 27],
    ['d1', 8.5, -25]
  ])('puts %s on its pipe, level with its explanation', (id, x, y) => {
    // Arrange: the frame above

    // Act
    const point = pointOf(id)

    // Assert
    expect(point).toEqual({ x, y })
  })
})

describe('buildPipeSegments', () => {
  const segments = buildPipeSegments(buildPipeWaypoints(frame, STATIONS, PIPE_RETURN_LANE))

  it('paints each run in the colour of the workflow it carries', () => {
    // Arrange: up the left from the corner, across the top, down the right, back along the bottom

    // Act
    const lanes = segments.map(({ lane }) => lane)

    // Assert
    expect(lanes).toEqual(['debug', 'ai', 'ai', 'ai', 'ci', 'ci', 'ci', 'ci', 'debug', 'debug'])
  })

  it('knows which station each run leads into', () => {
    // Arrange: the runs above

    // Act
    const leadsTo = segments.map(({ leadsTo }) => leadsTo)

    // Assert
    expect(leadsTo).toEqual(['a1', 'a2', 'pr', 'pr', 'c1', 'c1', 'c2', 'd1', 'd1', 'a1'])
  })

  it('closes the loop, every run starting where the one before it ends', () => {
    // Arrange: the runs above

    // Act
    const joins = segments.map((segment, index) => [segment.start, segments.at(index - 1)?.end])

    // Assert
    joins.forEach(([start, previousEnd]) => expect(start).toEqual(previousEnd))
  })

  it('marks the ends that meet a corner, where an elbow goes', () => {
    // Arrange: the runs above

    // Act
    const cornerEnds = segments.map(({ startsAtCorner, endsAtCorner }) => [
      startsAtCorner,
      endsAtCorner
    ])

    // Assert
    expect(cornerEnds).toEqual([
      [true, false],
      [false, false],
      [false, true],
      [true, false],
      [false, true],
      [true, false],
      [false, false],
      [false, true],
      [true, false],
      [false, true]
    ])
  })
})

describe('getPipeAngle', () => {
  it.each([
    ['up', { x: 0, y: 1 }, 0],
    ['right', { x: 1, y: 0 }, -Math.PI / 2],
    ['left', { x: -1, y: 0 }, Math.PI / 2]
  ])('turns a fixture to face %s', (_, end, angle) => {
    // Arrange
    const start = { x: 0, y: 0 }

    // Act
    const turned = getPipeAngle(start, end)

    // Assert
    expect(turned).toBeCloseTo(angle)
  })

  it('turns a fixture half way round on a pipe running down', () => {
    // Arrange
    const start = { x: 0, y: 0 }

    // Act
    const turned = getPipeAngle(start, { x: 0, y: -1 })

    // Assert
    expect(Math.abs(turned)).toBeCloseTo(Math.PI)
  })
})

describe('getPixelRatio', () => {
  it.each([
    [1, 1200, 1300, 1],
    [3, 390, 900, CITY_MAX_PIXEL_RATIO],
    [3, 390, 2600, PIPE_MAX_CANVAS_SIZE / 2600]
  ])('draws a %i times screen at %i by %i at the right ratio', (screen, width, height, ratio) => {
    // Arrange: the arguments

    // Act
    const drawn = getPixelRatio(screen, width, height)

    // Assert
    expect(drawn).toBeCloseTo(ratio)
  })
})

describe('getMoverAngle', () => {
  it.each(['wheel', 'fan', 'logo'] as const)('rests a %s at zero', (kind) => {
    // Arrange: no time since it was pointed at

    // Act
    const angle = getMoverAngle(kind, 0)

    // Assert
    expect(angle).toBe(0)
  })

  it('rests a gauge needle where it reads calm, and sweeps it away from there', () => {
    // Arrange
    const moments = [0, 0.5, 1]

    // Act
    const [rest, ...sweeping] = moments.map((seconds) => getMoverAngle('needle', seconds))

    // Assert
    expect(rest).toBe(PIPE_NEEDLE_REST)
    sweeping.forEach((angle) => expect(angle).toBeGreaterThan(PIPE_NEEDLE_REST))
  })

  it('keeps a pump spinning one way', () => {
    // Arrange
    const moments = [0.1, 0.2, 0.3]

    // Act
    const angles = moments.map((seconds) => getMoverAngle('fan', seconds))

    // Assert
    expect(angles).toEqual([...angles].sort((first, second) => first - second))
  })
})

describe('the stations on this page', () => {
  it('run up the left, across the top, down the right and along the bottom, in that order', () => {
    // Arrange
    const sideOrder = ['left', 'top', 'right', 'bottom']

    // Act
    const sides = PIPE_STATIONS.map(({ side }) => sideOrder.indexOf(side))

    // Assert
    expect(sides).toEqual([...sides].sort((first, second) => first - second))
  })

  it('give every workflow a station', () => {
    // Arrange
    const lanes = PIPE_LANES.map(({ id }) => id)

    // Act
    const missing = lanes.filter((lane) => !PIPE_STATIONS.some((item) => item.lane === lane))

    // Assert
    expect(missing).toEqual([])
  })

  it('name no host, registry, address or secret', () => {
    // Arrange
    const sensitive =
      /hetzner|ghcr|netlify|github\.io|\b\d{1,3}(\.\d{1,3}){3}\b|_token|_key|:\d{4}\b/i

    // Act
    const leaks = PIPE_STATIONS.flatMap(({ title, text, diagram }) =>
      [title, text, ...(diagram ?? []).flat()].filter((words) => sensitive.test(words))
    )

    // Assert
    expect(leaks).toEqual([])
  })
})
