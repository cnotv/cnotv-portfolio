import {
  CITY_MAX_PIXEL_RATIO,
  PIPE_MAX_CANVAS_SIZE,
  PIPE_ELBOW_RADIUS,
  PIPE_FIXTURE_REACH,
  PIPE_TOP_CLEARANCE,
  PIPE_BOTTOM_CLEARANCE,
  PIPE_PORT_INSET,
  PIPE_SIGN_GAP,
  PIPE_SIGN_HEIGHT,
  PIPE_WINDOW_MARGIN,
  PIPE_WINDOW_MIN_LENGTH,
  PIPE_WINDOW_MAX_LENGTH,
  PIPE_LIQUID_SPEED,
  PIPE_MOVE_DURATION,
  PIPE_WHEEL_TURN,
  PIPE_FAN_TURNS,
  PIPE_NEEDLE_REST,
  PIPE_NEEDLE_READING
} from './config'
import type {
  WallPoint,
  PipeSide,
  PipeLaneId,
  PipeStation,
  StationPlacement,
  PlacedCard,
  PipeFrame,
  PipeWaypoint,
  PipeSegment,
  RunWindow,
  ScheduledRun,
  FlowSchedule,
  FixtureMover
} from './types'

interface Size {
  width: number
  height: number
}

const FULL_TURN = Math.PI * 2
/** A moving part eases out on a cubic, fast at first and settling gently. */
const EASE_POWER = 3

const onSide = (stations: PipeStation[], side: PipeSide) =>
  stations.filter((station) => station.side === side)

/**
 * Where each station's explanation goes in the page grid, one screen tall a row. On a wide page
 * the pull request spans the first row, then each row pairs an AI step on the left with a CI step
 * on the right: the AI side from the top down, which is its flow backwards, and the CI side in
 * its flow order. Sentry spans the last row. On a narrow page the rows alternate between the
 * two sides in the same order, one step each.
 * @param stations Every station, in flow order.
 * @returns One placement per station, in station order.
 */
export const getStationPlacements = (stations: PipeStation[]): StationPlacement[] => {
  const [left, top, right, bottom] = (['left', 'top', 'right', 'bottom'] as const).map((side) =>
    onSide(stations, side)
  )
  const firstLevelRow = top.length + 1
  const levels = Math.max(left.length, right.length)
  return stations.map((station) => {
    if (station.side === 'top') {
      const index = top.indexOf(station)
      return { wideRow: index + 1, wideColumn: '1 / -1', narrowRow: index + 1 }
    }
    if (station.side === 'left') {
      const level = left.length - 1 - left.indexOf(station)
      return {
        wideRow: firstLevelRow + level,
        wideColumn: '1',
        narrowRow: firstLevelRow + level * 2
      }
    }
    if (station.side === 'right') {
      const level = right.indexOf(station)
      return {
        wideRow: firstLevelRow + level,
        wideColumn: '2',
        narrowRow: firstLevelRow + level * 2 + 1
      }
    }
    const index = bottom.indexOf(station)
    return {
      wideRow: firstLevelRow + levels + index,
      wideColumn: '1 / -1',
      narrowRow: firstLevelRow + levels * 2 + index
    }
  })
}

/**
 * Turns a point on the page into a point on the wall, for a camera centred on the pipe works
 * that shows a fixed number of pixels per scene unit.
 * @param x Pixels from the left of the pipe works.
 * @param y Pixels from the top of the pipe works.
 * @param size The pipe works' size in pixels.
 * @param pixelsPerUnit How many pixels a scene unit covers.
 * @returns The point on the wall.
 */
export const toWallPoint = (
  x: number,
  y: number,
  { width, height }: Size,
  pixelsPerUnit: number
): WallPoint => ({ x: (x - width / 2) / pixelsPerUnit, y: (height / 2 - y) / pixelsPerUnit })

const middleOf = ({ left, top, width, height }: PlacedCard) => ({
  x: left + width / 2,
  y: top + height / 2
})

/**
 * Fits the pipes round the explanations laid out on the page. The two side pipes run down the
 * middle of the gutters left and right of them, with each side station level with its
 * explanation. The top pipe crosses above the pull request's sign, fed by a pipe out of the wall
 * at the top of the section, under the hero. The CI side runs back into the wall below its last
 * explanation, and the thin pipe from Sentry comes out of the wall under it, runs along the
 * bottom under Sentry's explanation and up the AI side to the issue. Every sign sits over its
 * explanation.
 * @param size The pipe works' size in pixels.
 * @param cards Every station's explanation as laid out.
 * @param stations Every station, in flow order.
 * @param pixelsPerUnit How many pixels a scene unit covers.
 * @returns The corners, ports, stations and signs, on the wall.
 */
export const getPipeFrame = (
  size: Size,
  cards: PlacedCard[],
  stations: PipeStation[],
  pixelsPerUnit: number
): PipeFrame => {
  const cardOf = (id: string) => cards.find((card) => card.id === id)
  const cardsOn = (side: PipeSide) => onSide(stations, side).flatMap(({ id }) => cardOf(id) ?? [])
  const toPixels = (units: number) => units * pixelsPerUnit
  const toWall = (x: number, y: number) => toWallPoint(x, y, size, pixelsPerUnit)
  const sideCards = [...cardsOn('left'), ...cardsOn('right')]
  const signBlock = toPixels(PIPE_SIGN_GAP + PIPE_SIGN_HEIGHT)
  const [topCard] = cardsOn('top')
  const [bottomCard] = cardsOn('bottom')
  const pipeLeft = Math.min(...sideCards.map(({ left }) => left)) / 2
  const pipeRight = (size.width + Math.max(...sideCards.map(({ left, width }) => left + width))) / 2
  const pipeTop =
    (topCard?.top ?? Math.min(...sideCards.map(({ top }) => top))) -
    signBlock -
    toPixels(PIPE_TOP_CLEARANCE)
  const pipeBottom = bottomCard
    ? bottomCard.top + bottomCard.height + toPixels(PIPE_BOTTOM_CLEARANCE)
    : size.height - toPixels(PIPE_BOTTOM_CLEARANCE)
  const lastRightBottom = Math.max(...cardsOn('right').map(({ top, height }) => top + height))
  const outletY = (lastRightBottom + (bottomCard ? bottomCard.top - signBlock : pipeBottom)) / 2
  const placeOn = (side: PipeSide) =>
    onSide(stations, side).flatMap(({ id }) => {
      const card = cardOf(id)
      if (!card) return []
      const { x, y } = middleOf(card)
      if (side === 'left') return [{ id, point: toWall(pipeLeft, y) }]
      if (side === 'right') return [{ id, point: toWall(pipeRight, y) }]
      return [{ id, point: toWall(x, side === 'top' ? pipeTop : pipeBottom) }]
    })
  const placed = (['bottom', 'left', 'top', 'right'] as const).flatMap(placeOn)
  return {
    corners: {
      bottomLeft: toWall(pipeLeft, pipeBottom),
      topLeft: toWall(pipeLeft, pipeTop),
      topRight: toWall(pipeRight, pipeTop)
    },
    ports: {
      site: toWall(topCard ? middleOf(topCard).x : size.width / 2, toPixels(PIPE_PORT_INSET)),
      outlet: toWall(pipeRight, outletY),
      returnInlet: toWall(pipeRight, pipeBottom)
    },
    stations: stations.flatMap(({ id }) => placed.find((station) => station.id === id) ?? []),
    signs: stations.flatMap(({ id }) => {
      const card = cardOf(id)
      if (!card) return []
      const { x, y } = toWall(middleOf(card).x, card.top)
      return [{ id, point: { x, y: y + PIPE_SIGN_GAP + PIPE_SIGN_HEIGHT / 2 } }]
    })
  }
}

/**
 * Lists the points each pipe passes, in flow order. The main pipe comes out of the wall under
 * Sentry's explanation, runs through Sentry, up the AI side, across the top through the pull
 * request and down the CI side back into the wall. The second pipe comes out of the wall under
 * the hero and drops into the pull request.
 * @param frame Where the corners, ports and stations are.
 * @param stations Every station, in flow order.
 * @param returnLane The workflow the pipe from Sentry carries.
 * @param siteLane The workflow the pipe from the hero carries.
 * @returns The main pipe's waypoints, then the hero's.
 */
export const buildPipeChains = (
  frame: PipeFrame,
  stations: PipeStation[],
  returnLane: PipeLaneId,
  siteLane: PipeLaneId
): PipeWaypoint[][] => {
  const stationsOn = (side: PipeSide): PipeWaypoint[] =>
    onSide(stations, side).flatMap(({ id, lane }) => {
      const placed = frame.stations.find((station) => station.id === id)
      return placed ? [{ point: placed.point, kind: 'station', lane, stationId: id }] : []
    })
  const bend = (
    point: WallPoint,
    kind: 'corner' | 'port',
    lane: PipeLaneId | null = null
  ): PipeWaypoint => ({ point, kind, lane, stationId: null })
  const { corners, ports } = frame
  return [
    [
      bend(ports.returnInlet, 'port', returnLane),
      ...stationsOn('bottom'),
      bend(corners.bottomLeft, 'corner'),
      ...stationsOn('left'),
      bend(corners.topLeft, 'corner'),
      ...stationsOn('top'),
      bend(corners.topRight, 'corner'),
      ...stationsOn('right'),
      bend(ports.outlet, 'port')
    ],
    [bend(ports.site, 'port', siteLane), ...stationsOn('top')]
  ]
}

/**
 * Cuts one pipe into straight runs between its waypoints. Each run carries the workflow of the
 * last waypoint at or before its start that set one, and fills with liquid when the next station
 * along starts; a tail past the last station fills after it.
 * @param chain The waypoints of one pipe, in flow order, starting with one that sets a workflow.
 * @param chainIndex Which pipe it is.
 * @returns The runs in flow order.
 */
export const buildPipeSegments = (chain: PipeWaypoint[], chainIndex: number): PipeSegment[] =>
  chain.slice(0, -1).map((waypoint, index) => {
    const next = chain[index + 1]
    const passed = chain.slice(0, index + 1).reverse()
    return {
      start: waypoint.point,
      end: next.point,
      lane: passed.find(({ lane }) => lane !== null)?.lane ?? 'site',
      chain: chainIndex,
      startsAtBend: waypoint.kind !== 'station',
      endsAtBend: next.kind !== 'station',
      leadsTo:
        chain.slice(index + 1).find(({ stationId }) => stationId !== null)?.stationId ??
        passed.find(({ stationId }) => stationId !== null)?.stationId ??
        ''
    }
  })

const lengthOf = ({ start, end }: PipeSegment): number =>
  Math.hypot(end.x - start.x, end.y - start.y)

/**
 * Where a run's glass window goes: centred between the bend or fixture at either end and clear
 * of both, no longer than the longest window, so the pipe stays metal either side of it. A run
 * too short for one stays plain metal.
 * @param segment The run.
 * @returns The window from the run's start, or null.
 */
export const getRunWindow = (segment: PipeSegment): RunWindow | null => {
  const keepClear = (atBend: boolean) =>
    (atBend ? PIPE_ELBOW_RADIUS : PIPE_FIXTURE_REACH) + PIPE_WINDOW_MARGIN
  const clearFrom = keepClear(segment.startsAtBend)
  const room = lengthOf(segment) - clearFrom - keepClear(segment.endsAtBend)
  const length = Math.min(room, PIPE_WINDOW_MAX_LENGTH)
  return length >= PIPE_WINDOW_MIN_LENGTH ? { from: clearFrom + (room - length) / 2, length } : null
}

/**
 * Times the liquid by how far it has flowed since a station started: along each pipe, from the
 * first run that leads to the station, it fills one window after another, reaches the station,
 * and goes on through any tail past it.
 * @param segments The runs of every pipe, each pipe in flow order.
 * @returns Every window with the distance it starts filling at, when the liquid reaches each
 *   station, and when each station's last window is full.
 */
export const getFlowSchedule = (segments: PipeSegment[]): FlowSchedule => {
  const groupOf = ({ chain, leadsTo }: PipeSegment) => `${chain}:${leadsTo}`
  const startsAt = segments.map((segment, index) =>
    segments
      .slice(0, index)
      .filter((other) => groupOf(other) === groupOf(segment))
      .reduce((total, other) => total + lengthOf(other), 0)
  )
  const runs: ScheduledRun[] = segments.flatMap((segment, index) => {
    const window = getRunWindow(segment)
    return window ? [{ segment, window, flowFrom: startsAt[index] + window.from }] : []
  })
  const arrivals = segments.reduce<Record<string, number>>(
    (found, segment, index) =>
      segment.endsAtBend
        ? found
        : {
            ...found,
            [segment.leadsTo]: Math.max(
              found[segment.leadsTo] ?? 0,
              startsAt[index] + lengthOf(segment)
            )
          },
    {}
  )
  const lengths = runs.reduce<Record<string, number>>(
    (found, { segment, window, flowFrom }) => ({
      ...found,
      [segment.leadsTo]: Math.max(found[segment.leadsTo] ?? 0, flowFrom + window.length)
    }),
    arrivals
  )
  return { runs, arrivals, lengths }
}

/**
 * How full a window is, once the liquid has flowed this far since its station started.
 * @param run The window and where it starts filling.
 * @param flowed Scene units the liquid has flowed.
 * @returns From zero, empty, to one, full.
 */
export const getLiquidFill = ({ window, flowFrom }: ScheduledRun, flowed: number): number =>
  Math.min(Math.max((flowed - flowFrom) / window.length, 0), 1)

/**
 * How long a station plays: until its last window is full and its moving part has settled.
 * @param schedule The liquid's timetable.
 * @param stationId The station.
 * @returns Seconds from the station starting.
 */
export const getPlaySeconds = (schedule: FlowSchedule, stationId: string): number =>
  Math.max(
    (schedule.lengths[stationId] ?? 0) / PIPE_LIQUID_SPEED,
    (schedule.arrivals[stationId] ?? 0) / PIPE_LIQUID_SPEED + PIPE_MOVE_DURATION
  )

/**
 * The turn about the axis out of the wall that points a fixture's up along the pipe.
 * @param start Where the pipe comes from.
 * @param end Where the pipe goes.
 * @returns The angle, in radians.
 */
export const getPipeAngle = (start: WallPoint, end: WallPoint): number =>
  Math.atan2(-(end.x - start.x), end.y - start.y)

/**
 * How finely to draw a canvas: as sharp as the screen allows up to the page's limit, but never
 * past the largest drawing buffer a phone accepts, which a long section reaches.
 * @param devicePixelRatio The screen's device pixels per CSS pixel.
 * @param width The canvas width in CSS pixels.
 * @param height The canvas height in CSS pixels.
 * @returns Device pixels per CSS pixel.
 */
export const getPixelRatio = (devicePixelRatio: number, width: number, height: number): number =>
  Math.min(
    devicePixelRatio,
    CITY_MAX_PIXEL_RATIO,
    PIPE_MAX_CANVAS_SIZE / Math.max(width, height, 1)
  )

/**
 * How far a fixture's moving part has turned since the liquid reached its station. It moves
 * once and stops: a handwheel opens, a pump spins down, a gauge's needle rises to its reading.
 * @param kind A handwheel, a pump's impeller or a gauge needle.
 * @param seconds Time since the part started moving; zero or less is at rest.
 * @returns The angle, in radians.
 */
export const getMoverAngle = (kind: FixtureMover['kind'], seconds: number): number => {
  const progress = Math.min(Math.max(seconds / PIPE_MOVE_DURATION, 0), 1)
  const eased = 1 - (1 - progress) ** EASE_POWER
  if (kind === 'fan') return eased * PIPE_FAN_TURNS * FULL_TURN
  if (kind === 'wheel') return eased * PIPE_WHEEL_TURN
  return PIPE_NEEDLE_REST + eased * (PIPE_NEEDLE_READING - PIPE_NEEDLE_REST)
}
