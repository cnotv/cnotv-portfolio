import * as THREE from 'three'

// Browsers only allow a page a few WebGL canvases, so everything is drawn by one that is never
// shown, and each canvas on the page copies its picture from there.
const shared: { renderer: THREE.WebGLRenderer | null; users: number } = { renderer: null, users: 0 }

/** Draws scenes into one canvas on the page. */
export interface CanvasPainter {
  paint: (scene: THREE.Scene, camera: THREE.Camera) => void
  /** How finely textures seen at an angle can be read. */
  maxAnisotropy: number
  release: () => void
}

/**
 * Borrows the page's renderer for a canvas.
 * @param canvas The canvas to draw into, at whatever size it has when painted.
 * @returns The painter. It throws when WebGL is missing.
 */
export const createCanvasPainter = (canvas: HTMLCanvasElement): CanvasPainter => {
  shared.renderer ??= new THREE.WebGLRenderer({ antialias: true, alpha: true })
  shared.users += 1
  const { renderer } = shared
  const source = renderer.domElement
  const context = canvas.getContext('2d')

  return {
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    paint: (scene, camera) => {
      const { width, height } = canvas
      // The shared canvas only ever grows: resizing it for each picture in turn would be slow
      if (source.width < width || source.height < height)
        renderer.setSize(Math.max(source.width, width), Math.max(source.height, height), false)
      renderer.setViewport(0, 0, width, height)
      renderer.render(scene, camera)
      context?.clearRect(0, 0, width, height)
      context?.drawImage(source, 0, source.height - height, width, height, 0, 0, width, height)
    },
    release: () => {
      shared.users -= 1
      if (shared.users > 0) return
      shared.renderer?.dispose()
      shared.renderer = null
    }
  }
}
