// Geometry shared by the terrain worker and the illustrated models. No WebGL dependencies.
export const TAU = Math.PI * 2
export const shift = ([x, y, z], u, v, w) => [x + u, y + v, z + w]
export const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
export const radial = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z]
export const sides = [-1, 1]

// Sample vertices at whole steps and facet centres at half steps.
export function circle(sides, sample, offset = 0) {
  return Array.from({ length: sides }, (_, i) => sample(TAU * (i + offset) / sides, i))
}

export function adjacent(rows, draw) {
  for (let i = 1; i < rows.length; i++) draw(rows[i - 1], rows[i], i)
}

// One facet of a closed band, for edges with individually painted details.
export const facet = (base, rim, i, j = (i + 1) % base.length) => [base[i], base[j], rim[j], rim[i]]

// A profile lists [distance, radius, ...finish] at each step along an axis.
// Place each ring in the model's coordinates and paint the band leading to it.
export function revolve(profile, sides, place, paint) {
  const spokes = circle(sides, a => [Math.cos(a), Math.sin(a)])
  let last
  for (const [i, step] of profile.entries()) {
    const [y, r] = step
    const rim = r ? spokes.map(([x, z]) => place(r * x, y, r * z)) : place(0, y, 0)
    if (last) paint(last, rim, step, profile[i - 1])
    last = rim
  }
}

// Follow two neighbouring profiles. A pointed end narrows the strip to a triangle.
export function strip(a, b, i, j = i + 1) {
  if (a.length === 1) return [a[0], b[i], b[j]]
  if (b.length === 1) return [a[i], b[0], a[j]]
  return [a[i], b[i], b[j], a[j]]
}

// Keep the positive half of a fold. When both colours are visible, the
// other half uses the very same vertices along the cut.
export function clip(points, distance, other) {
  const out = []
  let a = points.at(-1), da = distance(a)
  for (const b of points) {
    const db = distance(b)
    if (da * db < 0) {
      const cut = between(a, b, da / (da - db))
      out.push(cut)
      other?.push(cut)
    }
    if (db >= 0) out.push(b)
    if (db <= 0) other?.push(b)
    a = b
    da = db
  }
  return out
}

export function trim(points, axis, edge, sign) {
  const distance = p => (p[axis] - edge) * sign
  return points.every(p => distance(p) >= 0) ? points : clip(points, distance)
}

// A numeric palette has only 256 possible inputs per color channel.
export function palette(convert) {
  const linear = Array.from({ length: 256 }, (_, byte) => convert(byte / 255))
  return (rgb, gain = 1) => [linear[rgb >> 16] * gain, linear[rgb >> 8 & 255] * gain, linear[rgb & 255] * gain]
}

export function grow(buffer, required) {
  const next = new buffer.constructor(Math.max(buffer.length * 2, required))
  next.set(buffer)
  return next
}
