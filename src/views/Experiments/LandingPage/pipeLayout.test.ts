import { describe, it, expect } from 'vitest'
import {
  getStationPlacements,
  toWallPoint,
  getPipeFrame,
  buildPipeChains,
  buildPipeSegments,
  getRunWindow,
  getFlowSchedule,
  getLiquidFill,
  getPlaySeconds,
  getPipeAngle,
  getPixelRatio,
  getMoverAngle
} from './pipeLayout'
import {
  PIPE_STATIONS,
  PIPE_LANES,
  PIPE_RETURN_LANE,
  PIPE_SITE_LANE,
  PIPE_SIGN_GAP,
  PIPE_SIGN_HEIGHT,
  PIPE_TOP_CLEARANCE,
  PIPE_BOTTOM_CLEARANCE,
  PIPE_PORT_INSET,
  PIPE_FIXTURE_REACH,
  PIPE_ELBOW_RADIUS,
  PIPE_WINDOW_MARGIN,
  PIPE_WINDOW_MAX_LENGTH,
  PIPE_LIQUID_SPEED,
  PIPE_MOVE_DURATION,
  PIPE_FAN_TURNS,
  PIPE_WHEEL_TURN,
  PIPE_NEEDLE_REST,
  PIPE_NEEDLE_READING,
  PIPE_MAX_CANVAS_SIZE,
  CITY_MAX_PIXEL_RATIO
} from './config'
import type { PipeStation, PlacedCard, PipeSegment } from './types'

const station = (id: string, side: PipeStation['side'], lane: PipeStation['lane']) =>
  ({ id, side, lane, fixture: 'valve', title: id, text: id }) satisfies PipeStation

// Sentry on the bottom, two up the left, the pull request on top and two down the right, in flow order.
const STATIONS = [
  station('s1', 'bottom', 'debug'),
  station('a1', 'left', 'ai'),
  station('a2', 'left', 'ai'),
  station('pr', 'top', 'ci'),
  station('c1', 'right', 'ci'),
  station('c2', 'right', 'ci')
]

const SIZE = { width: 400, height: 1000 }
const PIXELS_PER_UNIT = 10
const SIGN_BLOCK = (PIPE_SIGN_GAP + PIPE_SIGN_HEIGHT) * PIXELS_PER_UNIT

// The explanations of a wide page: the pull request centred in the first row, the sides in two
// columns between gutters 40 pixels wide, Sentry centred in the last row.
const CARDS: PlacedCard[] = [
  { id: 'pr', left: 120, top: 200, width: 160, height: 80 },
  { id: 'a2', left: 40, top: 400, width: 150, height: 100 },
  { id: 'c1', left: 210, top: 400, width: 150, height: 100 },
  { id: 'a1', left: 40, top: 600, width: 150, height: 100 },
  { id: 'c2', left: 210, top: 600, width: 150, height: 100 },
  { id: 's1', left: 120, top: 800, width: 160, height: 80 }
]

const toWall = (x: number, y: number) => toWallPoint(x, y, SIZE, PIXELS_PER_UNIT)
const PIPE_TOP = 200 - SIGN_BLOCK - PIPE_TOP_CLEARANCE * PIXELS_PER_UNIT
const PIPE_BOTTOM = 880 + PIPE_BOTTOM_CLEARANCE * PIXELS_PER_UNIT

const frame = getPipeFrame(SIZE, CARDS, STATIONS, PIXELS_PER_UNIT)
const pointOf = (id: string) => frame.stations.find((placed) => placed.id === id)?.point
const [mainChain, siteChain] = buildPipeChains(frame, STATIONS, PIPE_RETURN_LANE, PIPE_SITE_LANE)
const segments = [...buildPipeSegments(mainChain, 0), ...buildPipeSegments(siteChain, 1)]
const schedule = getFlowSchedule(segments)

describe('getStationPlacements', () => {
  const placements = Object.fromEntries(
    STATIONS.map(({ id }, index) => [id, getStationPlacements(STATIONS)[index]])
  )

  it.each([
    ['pr', 1, '1 / -1'],
    ['a2', 2, '1'],
    ['c1', 2, '2'],
    ['a1', 3, '1'],
    ['c2', 3, '2'],
    ['s1', 4, '1 / -1']
  ])('puts %s in row %i, column %s, on a wide page', (id, row, column) => {
    // Arrange: the placements above

    // Act
    const { wideRow, wideColumn } = placements[id]

    // Assert
    expect([wideRow, wideColumn]).toEqual([row, column])
  })

  it('gives every step its own row on a narrow page, the AI side first at each level', () => {
    // Arrange
    const order = ['pr', 'a2', 'c1', 'a1', 'c2', 's1']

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
    [200, 500, 0, 0],
    [0, 0, -20, 50],
    [400, 1000, 20, -50]
  ])('turns pixel %i, %i into %f, %f on the wall', (x, y, wallX, wallY) => {
    // Arrange: a 400 by 1000 page, ten pixels a unit

    // Act
    const point = toWallPoint(x, y, SIZE, PIXELS_PER_UNIT)

    // Assert
    expect(point).toEqual({ x: wallX, y: wallY })
  })
})

describe('getPipeFrame', () => {
  it('runs the side pipes down the middle of the gutters, the top pipe above the sign and the bottom one under Sentry', () => {
    // Arrange: gutters of 40 pixels either side

    // Act
    const { bottomLeft, topLeft, topRight } = frame.corners

    // Assert
    expect(topLeft).toEqual(toWall(20, PIPE_TOP))
    expect(topRight).toEqual(toWall(380, PIPE_TOP))
    expect(bottomLeft).toEqual(toWall(20, PIPE_BOTTOM))
  })

  it('brings the hero pipe out of the wall above the pull request, near the top of the section', () => {
    // Arrange: the pull request centred across the page

    // Act
    const { site } = frame.ports

    // Assert
    expect(site).toEqual(toWall(200, PIPE_PORT_INSET * PIXELS_PER_UNIT))
  })

  it('runs the CI side into the wall between its last step and Sentry, and Sentry out under it', () => {
    // Arrange: the last CI step ends at 700, Sentry's sign starts a sign block over 800

    // Act
    const { outlet, returnInlet } = frame.ports

    // Assert
    expect(outlet).toEqual(toWall(380, (700 + 800 - SIGN_BLOCK) / 2))
    expect(returnInlet).toEqual(toWall(380, PIPE_BOTTOM))
  })

  it.each([
    ['a2', 20, 450],
    ['a1', 20, 650],
    ['c1', 380, 450],
    ['c2', 380, 650],
    ['pr', 200, PIPE_TOP],
    ['s1', 200, PIPE_BOTTOM]
  ])('puts %s level with its explanation on its pipe', (id, x, y) => {
    // Arrange: the cards above

    // Act
    const point = pointOf(id)

    // Assert
    expect(point).toEqual(toWall(x, y))
  })

  it('hangs every sign just over its explanation', () => {
    // Arrange
    const card = CARDS[0]

    // Act
    const sign = frame.signs.find(({ id }) => id === card.id)?.point

    // Assert
    expect(sign?.x).toBeCloseTo(toWall(200, 0).x)
    expect(sign?.y).toBeCloseTo(toWall(0, card.top).y + PIPE_SIGN_GAP + PIPE_SIGN_HEIGHT / 2)
  })
})

describe('buildPipeSegments', () => {
  it('carries Sentry up to the first AI step, then the AI side to the pull request, then CI', () => {
    // Arrange: the main pipe

    // Act
    const lanes = segments.filter(({ chain }) => chain === 0).map(({ lane }) => lane)

    // Assert
    expect(lanes).toEqual(['debug', 'debug', 'debug', 'ai', 'ai', 'ai', 'ci', 'ci', 'ci', 'ci'])
  })

  it('fills each run when the next station starts, and the tail past the last when that one does', () => {
    // Arrange: the main pipe

    // Act
    const leadsTo = segments.filter(({ chain }) => chain === 0).map(({ leadsTo }) => leadsTo)

    // Assert
    expect(leadsTo).toEqual(['s1', 'a1', 'a1', 'a2', 'pr', 'pr', 'c1', 'c1', 'c2', 'c2'])
  })

  it('bends at corners and where a pipe meets the wall, never at a station', () => {
    // Arrange: the main pipe

    // Act
    const bends = segments
      .filter(({ chain }) => chain === 0)
      .map(({ startsAtBend, endsAtBend }) => [startsAtBend, endsAtBend])

    // Assert
    expect(bends).toEqual([
      [true, false],
      [false, true],
      [true, false],
      [false, false],
      [false, true],
      [true, false],
      [false, true],
      [true, false],
      [false, false],
      [false, true]
    ])
  })

  it('drops the hero pipe out of the wall into the pull request', () => {
    // Arrange: the hero's pipe

    // Act
    const drop = segments.find(({ chain }) => chain === 1)

    // Assert
    expect(drop).toMatchObject({
      start: frame.ports.site,
      end: pointOf('pr'),
      lane: PIPE_SITE_LANE,
      leadsTo: 'pr',
      startsAtBend: true,
      endsAtBend: false
    })
  })

  it('joins every run to the next on the main pipe', () => {
    // Arrange
    const main = segments.filter(({ chain }) => chain === 0)

    // Act
    const gaps = main.slice(1).filter(({ start }, index) => start !== main[index].end)

    // Assert
    expect(gaps).toEqual([])
  })
})

describe('getRunWindow', () => {
  const run = (length: number, startsAtBend: boolean, endsAtBend: boolean): PipeSegment => ({
    start: { x: 0, y: 0 },
    end: { x: 0, y: length },
    lane: 'ai',
    chain: 0,
    startsAtBend,
    endsAtBend,
    leadsTo: 'a1'
  })

  it('keeps the window clear of a fixture at the start and a bend at the end', () => {
    // Arrange: a run with less room than the longest window
    const from = PIPE_FIXTURE_REACH + PIPE_WINDOW_MARGIN
    const room = PIPE_WINDOW_MAX_LENGTH / 2
    const segment = run(from + room + PIPE_ELBOW_RADIUS + PIPE_WINDOW_MARGIN, false, true)

    // Act
    const window = getRunWindow(segment)

    // Assert
    expect(window?.from).toBeCloseTo(from)
    expect(window?.length).toBeCloseTo(room)
  })

  it('centres the longest window in a long run, metal either side', () => {
    // Arrange
    const clear = PIPE_FIXTURE_REACH + PIPE_WINDOW_MARGIN
    const length = clear * 2 + PIPE_WINDOW_MAX_LENGTH * 3
    const segment = run(length, false, false)

    // Act
    const window = getRunWindow(segment)

    // Assert
    expect(window?.length).toBeCloseTo(PIPE_WINDOW_MAX_LENGTH)
    expect(window?.from).toBeCloseTo((length - PIPE_WINDOW_MAX_LENGTH) / 2)
  })

  it('leaves a run too short for a window plain metal', () => {
    // Arrange
    const segment = run(PIPE_FIXTURE_REACH * 2, false, false)

    // Act
    const window = getRunWindow(segment)

    // Assert
    expect(window).toBeNull()
  })
})

describe('getFlowSchedule', () => {
  it('reaches a station after every run that leads to it, along the longer of its pipes', () => {
    // Arrange: the pull request is fed from the AI side and from the hero
    const fromAi = segments.filter(({ chain, leadsTo }) => chain === 0 && leadsTo === 'pr')

    // Act
    const arrival = schedule.arrivals.pr

    // Assert
    const length = fromAi.reduce(
      (total, { start, end }) => total + Math.hypot(end.x - start.x, end.y - start.y),
      0
    )
    expect(arrival).toBeCloseTo(length)
  })

  it("fills a station's windows one after another", () => {
    // Arrange
    const windows = schedule.runs.filter(
      ({ segment }) => segment.chain === 0 && segment.leadsTo === 'c1'
    )

    // Act
    const [first, second] = windows

    // Assert
    expect(windows).toHaveLength(2)
    expect(second.flowFrom).toBeGreaterThan(first.flowFrom + first.window.length)
  })

  it('fills the tail into the wall only after the liquid reaches the last station', () => {
    // Arrange
    const tail = schedule.runs.find(({ segment }) => segment.end === frame.ports.outlet)

    // Act
    const startsAt = tail?.flowFrom ?? 0

    // Assert
    expect(startsAt).toBeGreaterThan(schedule.arrivals.c2)
    expect(schedule.lengths.c2).toBeCloseTo(startsAt + (tail?.window.length ?? 0))
  })
})

describe('getLiquidFill', () => {
  const [run] = schedule.runs

  it.each([
    [run.flowFrom - 1, 0],
    [run.flowFrom + run.window.length / 2, 0.5],
    [run.flowFrom + run.window.length + 1, 1]
  ])('fills a window to a share after the liquid flows %f', (flowed, fill) => {
    // Arrange: the first window

    // Act
    const share = getLiquidFill(run, flowed)

    // Assert
    expect(share).toBeCloseTo(fill)
  })
})

describe('getPlaySeconds', () => {
  it('plays until the last window is full or the moving part has settled, whichever is later', () => {
    // Arrange
    const id = 'c2'

    // Act
    const seconds = getPlaySeconds(schedule, id)

    // Assert
    expect(seconds).toBeCloseTo(
      Math.max(
        schedule.lengths[id] / PIPE_LIQUID_SPEED,
        schedule.arrivals[id] / PIPE_LIQUID_SPEED + PIPE_MOVE_DURATION
      )
    )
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
  it.each([
    ['wheel', 0, PIPE_WHEEL_TURN],
    ['fan', 0, PIPE_FAN_TURNS * Math.PI * 2],
    ['needle', PIPE_NEEDLE_REST, PIPE_NEEDLE_READING]
  ] as const)('moves a %s once, from rest to where it stops', (kind, rest, stop) => {
    // Arrange
    const before = -1
    const after = PIPE_MOVE_DURATION * 2

    // Act
    const angles = [before, 0, after].map((seconds) => getMoverAngle(kind, seconds))

    // Assert
    expect(angles[0]).toBeCloseTo(rest)
    expect(angles[1]).toBeCloseTo(rest)
    expect(angles[2]).toBeCloseTo(stop)
  })

  it('never loops: a part stays where it stopped', () => {
    // Arrange
    const moments = [PIPE_MOVE_DURATION, PIPE_MOVE_DURATION * 10, PIPE_MOVE_DURATION * 100]

    // Act
    const angles = moments.map((seconds) => getMoverAngle('fan', seconds))

    // Assert
    expect(new Set(angles).size).toBe(1)
  })

  it('turns a pump one way while it spins down', () => {
    // Arrange
    const moments = [0.2, 0.6, 1, 1.4].map((share) => share * PIPE_MOVE_DURATION)

    // Act
    const angles = moments.map((seconds) => getMoverAngle('fan', seconds))

    // Assert
    expect(angles).toEqual([...angles].sort((first, second) => first - second))
  })
})

describe('the stations on this page', () => {
  it('run from Sentry on the bottom, up the left, across the top and down the right, in that order', () => {
    // Arrange
    const sideOrder = ['bottom', 'left', 'top', 'right']

    // Act
    const sides = PIPE_STATIONS.map(({ side }) => sideOrder.indexOf(side))

    // Assert
    expect(sides).toEqual([...sides].sort((first, second) => first - second))
  })

  it('pair every AI step with a CI step, so each row is full', () => {
    // Arrange
    const count = (side: PipeStation['side']) =>
      PIPE_STATIONS.filter((item) => item.side === side).length

    // Act
    const [left, right] = [count('left'), count('right')]

    // Assert
    expect(left).toBe(right)
  })

  it('only use workflows that have a colour', () => {
    // Arrange
    const lanes = PIPE_LANES.map(({ id }) => id)

    // Act
    const unknown = PIPE_STATIONS.filter(({ lane }) => !lanes.includes(lane))

    // Assert
    expect(unknown).toEqual([])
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
