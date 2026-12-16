import { buildTerrain } from './terrain.js'
export { buildTerrain }

// Transfer ownership once. The worker does not keep copies of the mesh data.
if (typeof document === 'undefined') {
  const scene = buildTerrain()
  const buffers = [scene.heights.buffer]
  for (const tile of scene.tiles) buffers.push(tile.positions.buffer, tile.colors.buffer, tile.indices.buffer)
  self.postMessage(scene, buffers)
  self.close()
}
