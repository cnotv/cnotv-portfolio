import {
  PIPE_WHEEL_SWING,
  PIPE_WHEEL_SPEED,
  PIPE_FAN_SPEED,
  PIPE_NEEDLE_REST,
  PIPE_NEEDLE_SWAY,
  PIPE_NEEDLE_SWAY_SPEED,
  PIPE_NEEDLE_SPIKE,
  PIPE_NEEDLE_SPIKE_PERIOD,
  PIPE_NEEDLE_SPIKE_SHARE
} from './config'
import type { GroundPoint, PipeStation, PipeSegment, PipeLaneId, FixtureMover } from './types'

/**
 * Reads a floor position written as a pair in the config.
 * @param position x and z, in scene units.
 * @returns The point on the floor.
 */
export const toGroundPoint = ([x, z]: readonly [number, number]): GroundPoint => ({ x, z })

const getLegs = (corners: GroundPoint[]) =>
  corners.map((start, index) => {
    const end = corners[(index + 1) % corners.length]
    return { start, end, length: Math.hypot(end.x - start.x, end.z - start.z) }
  })

/**
 * Finds where a point falls along a closed loop of straight runs.
 * @param corners The loop's corners, in the order the flow passes them.
 * @param point A point on or near the loop.
 * @returns How far along the loop its nearest point is, from the first corner, and how far off
 *   the loop the point sits.
 */
export const projectOntoPath = (
  corners: GroundPoint[],
  point: GroundPoint
): { distance: number; gap: number } => {
  const legs = getLegs(corners)
  const projections = legs.map(({ start, end, length }, index) => {
    const along =
      length === 0
        ? 0
        : Math.min(
            length,
            Math.max(
              0,
              ((point.x - start.x) * (end.x - start.x) + (point.z - start.z) * (end.z - start.z)) /
                length
            )
          )
    const share = length === 0 ? 0 : along / length
    const gap = Math.hypot(
      point.x - (start.x + (end.x - start.x) * share),
      point.z - (start.z + (end.z - start.z) * share)
    )
    const before = legs.slice(0, index).reduce((total, leg) => total + leg.length, 0)
    return { distance: before + along, gap }
  })
  return projections.reduce((nearest, projection) =>
    projection.gap < nearest.gap ? projection : nearest
  )
}

/**
 * Cuts the loop into straight runs at every corner and station, painting each run in the colour
 * of the last station the flow passed, so a workflow's colour runs from its first station to the
 * next workflow's.
 * @param corners The loop's corners, in the order the flow passes them.
 * @param stations The stations on the loop, none of them on a corner.
 * @returns The runs in flow order, closing the loop.
 */
export const buildPipeSegments = (
  corners: GroundPoint[],
  stations: PipeStation[]
): PipeSegment[] => {
  const placedStations = stations.map((station) => {
    const point = toGroundPoint(station.position)
    return { point, lane: station.lane, distance: projectOntoPath(corners, point).distance }
  })
  const placedCorners = corners.map((point) => ({
    point,
    lane: null,
    distance: projectOntoPath(corners, point).distance
  }))
  const waypoints = [...placedCorners, ...placedStations].sort(
    (first, second) => first.distance - second.distance
  )
  const lastStation = placedStations.reduce((last, station) =>
    station.distance > last.distance ? station : last
  )
  return waypoints.map((waypoint, index) => {
    const next = waypoints[(index + 1) % waypoints.length]
    const passed = waypoints
      .slice(0, index + 1)
      .findLast(
        (candidate): candidate is (typeof placedStations)[number] => candidate.lane !== null
      )
    const lane: PipeLaneId = (passed ?? lastStation).lane
    return {
      start: waypoint.point,
      end: next.point,
      lane,
      startsAtCorner: waypoint.lane === null,
      endsAtCorner: next.lane === null
    }
  })
}

/**
 * The side of a run facing out of the loop, for a loop that runs clockwise seen from above with
 * z towards the viewer.
 * @param start Where the run starts.
 * @param end Where the run ends.
 * @returns A unit direction on the floor.
 */
export const getOutward = (start: GroundPoint, end: GroundPoint): GroundPoint => {
  const length = Math.hypot(end.x - start.x, end.z - start.z)
  return { x: (end.z - start.z) / length, z: -(end.x - start.x) / length }
}

/**
 * The turn about the up axis that points a fixture's x axis along the pipe.
 * @param start Where the pipe comes from.
 * @param end Where the pipe goes.
 * @returns The yaw, in radians.
 */
export const getFixtureYaw = (start: GroundPoint, end: GroundPoint): number =>
  Math.atan2(-(end.z - start.z), end.x - start.x)

const fraction = (value: number): number => value - Math.floor(value)

/**
 * How far a moving part of a fixture is turned at a moment.
 * @param kind A handwheel, a fan or a gauge needle.
 * @param seconds Time since the pipe works started moving.
 * @param phase Seconds by which this part runs ahead of the others.
 * @returns The angle, in radians.
 */
export const getMoverAngle = (
  kind: FixtureMover['kind'],
  seconds: number,
  phase: number
): number => {
  const time = seconds + phase
  if (kind === 'fan') return time * PIPE_FAN_SPEED
  if (kind === 'wheel') return Math.sin(time * PIPE_WHEEL_SPEED) * PIPE_WHEEL_SWING
  const isSpiking = fraction(time / PIPE_NEEDLE_SPIKE_PERIOD) < PIPE_NEEDLE_SPIKE_SHARE
  return isSpiking
    ? PIPE_NEEDLE_SPIKE
    : PIPE_NEEDLE_REST + Math.sin(time * PIPE_NEEDLE_SWAY_SPEED) * PIPE_NEEDLE_SWAY
}
