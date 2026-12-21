import { describe, it, expect } from 'vitest'
import {
  toGroundPoint,
  projectOntoPath,
  buildPipeSegments,
  getOutward,
  getFixtureYaw,
  getMoverAngle
} from './pipeLayout'
import {
  PIPE_CORNERS,
  PIPE_STATIONS,
  PIPE_LANES,
  PIPE_NEEDLE_REST,
  PIPE_NEEDLE_SWAY,
  PIPE_NEEDLE_SPIKE,
  PIPE_NEEDLE_SPIKE_PERIOD
} from './config'
import type { PipeStation } from './types'

const SQUARE = [
  { x: 0, z: 0 },
  { x: 10, z: 0 },
  { x: 10, z: 10 },
  { x: 0, z: 10 }
]

const createStation = (id: string, lane: PipeStation['lane'], x: number, z: number) => ({
  id,
  lane,
  fixture: 'valve' as const,
  title: id,
  line: id,
  position: [x, z] as const
})

describe('projectOntoPath', () => {
  it.each([
    { point: { x: 0, z: 0 }, distance: 0, gap: 0 },
    { point: { x: 4, z: 0 }, distance: 4, gap: 0 },
    { point: { x: 10, z: 3 }, distance: 13, gap: 0 },
    { point: { x: 5, z: 10 }, distance: 25, gap: 0 },
    { point: { x: 0, z: 6 }, distance: 34, gap: 0 },
    { point: { x: 4, z: 1 }, distance: 4, gap: 1 }
  ])('places $point $distance along the loop', ({ point, distance, gap }) => {
    // Act
    const projection = projectOntoPath(SQUARE, point)

    // Assert
    expect(projection.distance).toBeCloseTo(distance)
    expect(projection.gap).toBeCloseTo(gap)
  })
})

describe('buildPipeSegments', () => {
  const stations = [createStation('a', 'ai', 5, 0), createStation('b', 'ci', 5, 10)]

  it('paints each run in the colour of the last station the flow passed', () => {
    // Act
    const segments = buildPipeSegments(SQUARE, stations)

    // Assert
    expect(segments.map(({ lane }) => lane)).toEqual(['ci', 'ai', 'ai', 'ai', 'ci', 'ci'])
  })

  it('joins every run to the next, closing the loop', () => {
    // Act
    const segments = buildPipeSegments(SQUARE, stations)

    // Assert
    segments.forEach((segment, index) => {
      const next = segments[(index + 1) % segments.length]
      expect(segment.end).toEqual(next.start)
    })
  })

  it('marks the ends that meet a corner, where an elbow takes over', () => {
    // Act
    const segments = buildPipeSegments(SQUARE, stations)

    // Assert
    expect(
      segments.map(({ startsAtCorner, endsAtCorner }) => [startsAtCorner, endsAtCorner])
    ).toEqual([
      [true, false],
      [false, true],
      [true, true],
      [true, false],
      [false, true],
      [true, true]
    ])
  })
})

describe('getOutward', () => {
  it.each([
    { start: { x: 0, z: 0 }, end: { x: 4, z: 0 }, outward: { x: 0, z: -1 } },
    { start: { x: 0, z: 0 }, end: { x: 0, z: 4 }, outward: { x: 1, z: 0 } },
    { start: { x: 4, z: 0 }, end: { x: 0, z: 0 }, outward: { x: 0, z: 1 } }
  ])('points away from the middle of a loop that runs clockwise', ({ start, end, outward }) => {
    // Act
    const result = getOutward(start, end)

    // Assert
    expect(result.x).toBeCloseTo(outward.x)
    expect(result.z).toBeCloseTo(outward.z)
  })
})

describe('getFixtureYaw', () => {
  // A turn of yaw about the up axis carries the x axis to (cos yaw, 0, -sin yaw).
  it.each([{ end: { x: 1, z: 0 } }, { end: { x: 0, z: 1 } }, { end: { x: -1, z: 0 } }])(
    'turns a fixture to face along the pipe towards $end',
    ({ end }) => {
      // Act
      const yaw = getFixtureYaw({ x: 0, z: 0 }, end)

      // Assert
      expect(Math.cos(yaw)).toBeCloseTo(end.x)
      expect(-Math.sin(yaw)).toBeCloseTo(end.z)
    }
  )
})

describe('getMoverAngle', () => {
  it('keeps a fan turning one way', () => {
    // Act
    const angles = [0, 1, 2].map((seconds) => getMoverAngle('fan', seconds, 0))

    // Assert
    expect(angles[1]).toBeGreaterThan(angles[0])
    expect(angles[2]).toBeGreaterThan(angles[1])
  })

  it('swings a needle into the red while an error comes in', () => {
    // Act
    const angle = getMoverAngle('needle', 0, 0)

    // Assert
    expect(angle).toBe(PIPE_NEEDLE_SPIKE)
  })

  it('keeps a needle near its rest the rest of the time', () => {
    // Act
    const angle = getMoverAngle('needle', PIPE_NEEDLE_SPIKE_PERIOD / 2, 0)

    // Assert
    expect(Math.abs(angle - PIPE_NEEDLE_REST)).toBeLessThanOrEqual(PIPE_NEEDLE_SWAY)
  })
})

describe('the pipe works layout', () => {
  const corners = PIPE_CORNERS.map(toGroundPoint)

  it.each([
    ...PIPE_STATIONS.map(({ id, position }) => ({ name: id, position })),
    ...PIPE_LANES.map(({ id, marker }) => ({ name: `${id} marker`, position: marker }))
  ])('puts $name on the pipe', ({ position }) => {
    // Act
    const { gap } = projectOntoPath(corners, toGroundPoint(position))

    // Assert
    expect(gap).toBeCloseTo(0)
  })

  it('lists the stations in the order the flow reaches them', () => {
    // Act
    const distances = PIPE_STATIONS.map(
      ({ position }) => projectOntoPath(corners, toGroundPoint(position)).distance
    )

    // Assert
    expect(distances).toEqual([...distances].sort((first, second) => first - second))
  })

  it('gives every workflow at least one station', () => {
    // Act
    const lanesWithStations = new Set(PIPE_STATIONS.map(({ lane }) => lane))

    // Assert
    expect([...lanesWithStations].sort()).toEqual(PIPE_LANES.map(({ id }) => id).sort())
  })
})
