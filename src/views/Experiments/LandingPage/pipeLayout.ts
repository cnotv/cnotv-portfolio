import {
  CITY_MAX_PIXEL_RATIO,
  PIPE_MAX_CANVAS_SIZE,
  PIPE_FIXTURE_SPACING,
  PIPE_WHEEL_SWING,
  PIPE_WHEEL_SPEED,
  PIPE_FAN_SPEED,
  PIPE_NEEDLE_REST,
  PIPE_NEEDLE_SWEEP,
  PIPE_NEEDLE_SPEED,
  PIPE_LOGO_SWAY,
  PIPE_LOGO_SPEED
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
  FixtureMover
} from './types'

interface Size {
  width: number
  height: number
}

const onSide = (stations: PipeStation[], side: PipeSide) =>
  stations.filter((station) => station.side === side)

/**
 * Where each station's explanation goes in the page grid. On a wide page the AI side's
 * explanations stack in the left column from the bottom up, as its flow rises, and the CI side's
 * in the right column from the top down, under the pull request spanning both; the bottom pipe's
 * follow in one last row, right to left. On a narrow page one column alternates between the two
 * sides from the top, so every explanation stays level with its own fixture.
 * @param stations Every station, in flow order.
 * @returns One placement per station, in station order.
 */
export const getStationPlacements = (stations: PipeStation[]): StationPlacement[] => {
  const [left, top, right, bottom] = (['left', 'top', 'right', 'bottom'] as const).map((side) =>
    onSide(stations, side)
  )
  const firstSideRow = top.length + 1
  const bottomRow = firstSideRow + Math.max(left.length, right.length)
  // Narrow, the right side takes every other row from the first and the left side the rows between.
  const narrowBottomRow = firstSideRow + Math.max(right.length * 2 - 1, left.length * 2)
  return stations.map((station) => {
    if (station.side === 'top') {
      const index = top.indexOf(station)
      return { wideRow: index + 1, wideColumn: '1 / -1', narrowRow: index + 1 }
    }
    if (station.side === 'left') {
      const fromTop = left.length - 1 - left.indexOf(station)
      return {
        wideRow: bottomRow - 1 - left.indexOf(station),
        wideColumn: '1',
        narrowRow: firstSideRow + 1 + fromTop * 2
      }
    }
    if (station.side === 'right') {
      const index = right.indexOf(station)
      return {
        wideRow: firstSideRow + index,
        wideColumn: '2',
        narrowRow: firstSideRow + index * 2
      }
    }
    const index = bottom.indexOf(station)
    return {
      wideRow: bottomRow,
      wideColumn: String(Math.max(1, 2 - index)),
      narrowRow: narrowBottomRow + index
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

/**
 * Places stations along one straight pipe, under the middles of their explanations when those
 * are far enough apart, and spread out evenly between the pipe's ends when they are not, as on a
 * narrow page where the explanations stack in one column.
 * @param middles Where each station's explanation is centred along the pipe, in flow order.
 * @param from Where the pipe starts, along the same axis.
 * @param to Where the pipe ends.
 * @returns Where each station sits along the pipe, in flow order.
 */
export const spreadAlong = (middles: number[], from: number, to: number): number[] => {
  const isClear = middles.every(
    (middle, index) => index === 0 || Math.abs(middle - middles[index - 1]) >= PIPE_FIXTURE_SPACING
  )
  return isClear
    ? middles
    : middles.map((_, index) => from + ((to - from) * (index + 1)) / (middles.length + 1))
}

const middleOf = ({ left, top, width, height }: PlacedCard) => ({
  x: left + width / 2,
  y: top + height / 2
})

/**
 * Fits the frame of pipes round the explanations laid out on the page: the side pipes run down
 * the middle of the gutters left and right of them, the top and bottom pipes through the
 * gutters above and below, and each side station sits level with its explanation.
 * @param size The pipe works' size in pixels.
 * @param cards Every station's explanation as laid out.
 * @param stations Every station, in flow order.
 * @param pixelsPerUnit How many pixels a scene unit covers.
 * @returns The frame's corners and the stations' points, on the wall.
 */
export const getPipeFrame = (
  size: Size,
  cards: PlacedCard[],
  stations: PipeStation[],
  pixelsPerUnit: number
): PipeFrame => {
  const cardOf = (id: string) => cards.find((card) => card.id === id)
  const sideCards = stations
    .filter(({ side }) => side === 'left' || side === 'right')
    .flatMap(({ id }) => cardOf(id) ?? [])
  const pipeLeft = Math.min(...sideCards.map(({ left }) => left)) / 2
  const pipeRight = (size.width + Math.max(...sideCards.map(({ left, width }) => left + width))) / 2
  const pipeTop = Math.min(...cards.map(({ top }) => top)) / 2
  const pipeBottom = (size.height + Math.max(...cards.map(({ top, height }) => top + height))) / 2
  const toWall = (x: number, y: number) => toWallPoint(x, y, size, pixelsPerUnit)
  const corners = [
    toWall(pipeLeft, pipeBottom),
    toWall(pipeLeft, pipeTop),
    toWall(pipeRight, pipeTop),
    toWall(pipeRight, pipeBottom)
  ]
  const [bottomLeft, topLeft, topRight, bottomRight] = corners
  const acrossPipe = (side: 'top' | 'bottom', from: WallPoint, to: WallPoint, y: number) => {
    const onPipe = onSide(stations, side)
    const xs = spreadAlong(
      onPipe.map(({ id }) => {
        const card = cardOf(id)
        return card ? toWall(middleOf(card).x, 0).x : 0
      }),
      from.x,
      to.x
    )
    return onPipe.map(({ id }, index) => ({ id, point: { x: xs[index], y } }))
  }
  const upSide = (side: 'left' | 'right', x: number) =>
    onSide(stations, side).map(({ id }) => {
      const card = cardOf(id)
      return { id, point: { x, y: card ? toWall(0, middleOf(card).y).y : 0 } }
    })
  const placed = [
    ...upSide('left', bottomLeft.x),
    ...acrossPipe('top', topLeft, topRight, topLeft.y),
    ...upSide('right', topRight.x),
    ...acrossPipe('bottom', bottomRight, bottomLeft, bottomLeft.y)
  ]
  return {
    corners,
    stations: stations.flatMap(({ id }) => placed.find((station) => station.id === id) ?? [])
  }
}

/**
 * Lists the points the flow passes in order: up the left side, across the top, down the right
 * side and back along the bottom. The bottom right corner starts the return pipe's colour.
 * @param frame The frame's corners and the stations' points.
 * @param stations Every station, in flow order.
 * @param returnLane The workflow the bottom pipe carries.
 * @returns The waypoints, starting at the bottom left corner.
 */
export const buildPipeWaypoints = (
  frame: PipeFrame,
  stations: PipeStation[],
  returnLane: PipeLaneId
): PipeWaypoint[] => {
  const [bottomLeft, topLeft, topRight, bottomRight] = frame.corners
  const stationsOn = (side: PipeSide): PipeWaypoint[] =>
    onSide(stations, side).flatMap(({ id, lane }) => {
      const placed = frame.stations.find((station) => station.id === id)
      return placed ? [{ point: placed.point, lane, stationId: id }] : []
    })
  const corner = (point: WallPoint, lane: PipeLaneId | null = null): PipeWaypoint => ({
    point,
    lane,
    stationId: null
  })
  return [
    corner(bottomLeft),
    ...stationsOn('left'),
    corner(topLeft),
    ...stationsOn('top'),
    corner(topRight),
    ...stationsOn('right'),
    corner(bottomRight, returnLane),
    ...stationsOn('bottom')
  ]
}

/**
 * Cuts the frame into straight runs between waypoints, closing the loop. Each run is painted in
 * the colour of the last waypoint before it that set one, and knows the next station the flow
 * reaches, so pointing at a station can light the pipe that leads into it.
 * @param waypoints The points the flow passes, in order, with at least one station.
 * @returns The runs in flow order.
 */
export const buildPipeSegments = (waypoints: PipeWaypoint[]): PipeSegment[] =>
  waypoints.map((waypoint, index) => {
    const next = waypoints[(index + 1) % waypoints.length]
    const behind = [...waypoints.slice(index + 1), ...waypoints.slice(0, index + 1)].reverse()
    const ahead = [...waypoints.slice(index + 1), ...waypoints]
    return {
      start: waypoint.point,
      end: next.point,
      lane: behind.find(({ lane }) => lane !== null)?.lane ?? 'ai',
      startsAtCorner: waypoint.stationId === null,
      endsAtCorner: next.stationId === null,
      leadsTo: ahead.find(({ stationId }) => stationId !== null)?.stationId ?? ''
    }
  })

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
 * How far a moving part of a fixture is turned, a moment after its station was pointed at. At
 * zero every part is at rest.
 * @param kind A handwheel, a pump's impeller, a gauge needle or the logo.
 * @param seconds Time since the part started moving.
 * @returns The angle, in radians.
 */
export const getMoverAngle = (kind: FixtureMover['kind'], seconds: number): number => {
  if (kind === 'fan') return seconds * PIPE_FAN_SPEED
  if (kind === 'wheel') return Math.sin(seconds * PIPE_WHEEL_SPEED) * PIPE_WHEEL_SWING
  if (kind === 'logo') return Math.sin(seconds * PIPE_LOGO_SPEED) * PIPE_LOGO_SWAY
  return PIPE_NEEDLE_REST + (PIPE_NEEDLE_SWEEP * (1 - Math.cos(seconds * PIPE_NEEDLE_SPEED))) / 2
}
