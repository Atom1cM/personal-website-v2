import { Color, Group, Vector3 } from 'three'
import { craft } from './craft.js'

const tau = 2 * Math.PI
const iron = 0x352c32, bark = 0x663729, wood = 0xb36639, honey = 0xe7a355
const brass = 0xd98b36, gold = 0xffcf70, flax = 0xffe9ab, pine = 0x11483f
const sides = [-1, 1]

function along(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * t)
}

// Sweep a continuous section round the bends of a wire, welt or hose.
// Transport the frame along the path so there are no gaps or buried caps.
function cord(g, ink, points, radius, facets = 5) {
  const path = points.map(p => new Vector3(...p))
  const axis = new Vector3(), side = new Vector3(), up = new Vector3()
  const key = new Vector3(-.53, .81, .26)
  const angles = Array.from({ length: facets }, (_, i) =>
    [Math.cos(tau * i / facets), Math.sin(tau * i / facets)])
  let last
  for (let j = 0; j < path.length; j++) {
    const center = path[j]
    axis.subVectors(path[j + 1] || center, path[j - 1] || center).normalize()
    if (!j) {
      if (Math.abs(axis.z) > .9) up.set(0, 1, 0)
      else up.set(0, 0, 1)
    }
    side.crossVectors(axis, up).normalize()
    up.crossVectors(side, axis)
    const ring = angles.map(([u, v]) =>
      center.clone().addScaledVector(side, radius * u).addScaledVector(up, radius * v).toArray())
    if (!j || j === path.length - 1) g.face(ink, ring, j ? 1.1 : .76)
    if (last) {
      const a = key.dot(side), b = key.dot(up)
      for (let i = 0; i < facets; i++) {
        const k = (i + 1) % facets
        const light = .92 + .27 * (a * (angles[i][0] + angles[k][0]) + b * (angles[i][1] + angles[k][1]))
        g.face(ink, [last[i], last[k], ring[k], ring[i]], light)
      }
    }
    last = ring
  }
}

// The folds of a sheet meet at shared edges. The two triangular facets
// catch different amounts of light, especially where the cloth is gathered.
function cloth(g, ink, a, b, c, d, light = 1, fold = .94) {
  g.face(ink, [a, b, c], light, light * fold)
  g.face(ink, [c, d, a], light * fold, light * .97)
}

// A luminous globe has a hot centre, amber shoulders and a rolled lower
// lip. Keep it bright right round the back, even at the edge of the trail.
function glass(g, x, z, profile, count) {
  let last
  for (const [y, radius, ink, low = 1, high = 1] of profile) {
    const ring = Array.from({ length: count }, (_, i) => {
      const a = tau * i / count
      return [x + radius * Math.cos(a), y, z + radius * Math.sin(a)]
    })
    if (last) for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      const shade = .79 + .29 * Math.abs(Math.sin(tau * (i + .5) / count))
      if (radius) g.face(ink, [last[i], last[j], ring[j], ring[i]], low * shade, high * shade)
      else g.face(ink, [last[i], last[j], ring[i]], low * shade, high * shade)
    }
    last = ring
  }
}

function lights() {
  const g = craft(), light = craft()
  const wire = t => [1.53 * t - .765, .862 - .398 * t * (1 - t), .029 + .11 * t * (1 - t)]
  for (const s of sides) {
    const post = y => [s * (.747 + .02 * y), y, 0]
    g.rod(wood, post(-.06), post(.931), .03, .033, 9)
    g.rod(iron, post(-.061), post(.078), .034, .032, 9)
    g.rod(brass, post(.07), post(.086), .034, .035, 9)
    g.rod(honey, post(.927), post(.937), .033, .031, 9)
    for (const y of [.813, .834, .896]) {
      g.rod(y === .834 ? bark : honey, post(y), post(y + .018), .038, .039, 9)
    }
    g.rod(flax, [s * .741, .814, .032], [s * .788, .9, .033], .009)
    g.rod(gold, [s * .738, .853, .027], [s * .795, .821, .025], .005)
    for (const y of [.11, .47, .673]) {
      const x = post(y)[0]
      g.face(0xe89e51, [[x - .013, y, .028], [x - .006, y + .103, .033], [x - .013, y + .143, .029]])
    }
  }
  cord(g, iron, Array.from({ length: 21 }, (_, i) => wire(i / 20)), .011, 7)
  for (let i = 1; i <= 9; i++) {
    const [x, y, z] = wire(i / 10)
    g.turn('y', x, y, z, [[-.05, .015], [-.046, .024, brass], [-.039, .025, gold],
      [-.034, .022, iron], [-.022, .02, bark], [-.017, .021, honey], [-.013, .015, iron],
      [.002, .011, iron]], 8)
    const bulb = [[-.046, .016], [-.058, .031, 0xffb62d], [-.079, .045, 0xffdb54, .85, 1.26],
      [-.101, .044, 0xfffbc5, 1, 1.07], [-.12, .031, 0xffdf68, 1.14, .89],
      [-.128, .019, 0xffac29], [-.131, 0, 0xef7915]]
    glass(light, x, z, bulb.map(([dy, ...band]) => [y + dy, ...band]), 10)
    light.oval(0xffffef, [x - .013, y - .085, z + .041], [.009, .017, .005], 6, 3, -.26)
  }
  // Cast shadows from the posts and wire. The bulbs stay bright from
  // both sides, with a small pool of warm light on the coffee cart.
  const frame = g.mesh(), glow = light.mesh(false)
  glow.style.color = new Color(1.58, 1.41, .96)
  frame.add(glow)
  frame.userData.light = [0, .68, .05]
  return frame
}

// Hewn billets share a grain direction from end to end. At the hearth
// the bark blackens through the middle, leaving the cut ends intact.
function billet(g, a, b, r) {
  const axis = b.map((v, i) => v - a[i])
  const [dx, dy, dz] = axis.map(v => v / Math.hypot(...axis))
  const h = Math.hypot(dx, dz)
  const scale = [1, .96, .98, 1.04, .92, 1, .97, 1.03, .94, 1.02]
  function grain(t, i, radius = 1) {
    const c = r * radius * Math.cos(tau * i / 10)
    const v = r * radius * Math.sin(tau * i / 10)
    const [x, y, z] = along(a, b, t)
    return [x + (c * dz - v * dy * dx) / h, y + v * h, z - (c * dx + v * dy * dz) / h]
  }
  const ring = (t, radius) => scale.map((k, i) => grain(t, i, k * radius))
  const timber = [0x8a4228, 0xa6582d, 0x642d25, 0x834029, 0x603025]
  const char = [0x3d2227, 0x632e23, 0x2c232a, 0x60291f, 0x301922]
  let last = ring(.016, .96)
  for (const [t, radius] of [[.246, 1.02], [.69, .99], [.982, 1]]) {
    const edge = ring(t, radius)
    for (let i = 0; i < 10; i++) {
      const j = (i + 1) % 10
      const lit = .84 + .48 * Math.sin(tau * (i + .5) / 10)
      const ink = t === .69 ? char[i % 5] : timber[i % 5]
      cloth(g, ink, last[i], last[j], edge[j], edge[i], lit, .86)
      if (t === .69) {
        const seam = i % 2 ? 0xff6920 : i < 4 ? 0xdb8644 : bark
        g.face(seam, [grain(.17, i, scale[i] + .013), grain(.53, i + .19, scale[i] + .04),
          grain(.83, i, scale[i] + .016)], .72, 1.31)
      }
    }
    last = edge
  }
  for (const end of [0, 1]) {
    let outer = end ? last : ring(.016, .96)
    for (const [radius, ink] of [[.86, 0x90402a], [.729, honey], [.665, 0xb66331],
      [.39, 0xffce75], [.328, 0xca7a3e], [.105, honey]]) {
      const inner = ring(end, radius)
      for (let i = 0; i < 10; i++) {
        const j = (i + 1) % 10
        const shade = .92 + .24 * Math.sin(tau * (i + .5) / 10)
        g.face(ink, [outer[i], outer[j], inner[j], inner[i]], shade)
      }
      outer = inner
    }
    g.face(bark, outer)
    const tip = end ? 1.002 : -.002
    g.face(0x78432a, [grain(tip, 6.72, .9), grain(tip, 6.93, .88), grain(tip, 6.5, .43)])
  }
}

function hearth(g) {
  // Each fieldstone has its own footprint, split crest and warm inward face.
  const stones = [0x776661, 0xa49279, 0x81747a, 0xa3886d, 0x635765, 0x907a78]
  for (let i = 0; i < 15; i++) {
    const a = tau * i / 15 + .048 * Math.sin(2.18 * i)
    const wide = .073 + .017 * Math.cos(7 * a), deep = .064 + .012 * Math.cos(4 * a)
    const h = .066 + .022 * Math.sin(4 * a) + .011 * Math.cos(7 * a) - .009 * Math.sin(a)
    function edge(k, y, taper) {
      const b = tau * k / 7 + .32 * Math.cos(2 * a)
      const r = .313 + .017 * Math.cos(3 * a) + deep * Math.cos(b) * taper
      const offset = wide * Math.sin(b) * taper
      return [r * Math.cos(a) - offset * Math.sin(a), y, r * Math.sin(a) + offset * Math.cos(a)]
    }
    const ink = stones[i % stones.length]
    const rim = k => edge(k, h * (.4 + .14 * Math.sin(tau * k / 7 + i)), 1 + .11 * Math.cos(tau * k / 7 - i))
    const crown = k => edge(k, h * (.83 + .18 * Math.sin(tau * k / 7 + 3 * i)), .58 + .14 * Math.sin(tau * k / 7 + i))
    for (let j = 0; j < 7; j++) {
      const p = rim(j), q = rim(j + 1)
      const hot = j >= 2 && j <= 4
      const shade = .95 - .29 * Math.cos(a + tau * (j + .5) / 7)
      g.face(ink, [edge(j, -.042, .73), edge(j + 1, -.042, .73), q, p], shade * .42, shade * .74)
      cloth(g, hot ? 0xde9759 : ink, p, q, crown(j + 1), crown(j), shade * 1.1, 1.19)
      g.face(hot ? 0xf4c176 : ink, [crown(j), crown(j + 1), edge(3, h, .25)], 1.47, 1.2)
    }
  }
  g.turn('y', 0, 0, 0, [[-.024, .284], [.024, .281, 0x462528], [.036, .197, 0xa43920],
    [.035, 0, 0xf4551c]], 15)
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996, r = .24 * Math.sqrt((i + .5) / 34)
    const ink = [0x321f25, 0xff8e17, 0xac2e16, 0x54282a, 0xffcb38][i % 5]
    g.oval(ink, [r * Math.sin(a), .045, r * Math.cos(a)], [.042, .023, .036], 5, 3, a * .18)
  }
  billet(g, [-.306, .098, -.116], [.254, .073, .188], .057)
  billet(g, [.282, .212, -.166], [-.224, .123, .191], .056)
  billet(g, [-.195, .084, -.199], [.194, .106, -.185], .049)
}

// Bend a succession of oval sections into a single pointed flame. The
// hollows between these tongues stay visible when seen from the side.
function tongue(g, path, ink, start = 1, tip = 1) {
  let last
  for (let n = 0; n < path.length; n++) {
    const [x, y, z, w, d] = path[n]
    const band = Array.from({ length: 8 }, (_, i) =>
      [x + w * Math.cos(tau * i / 8), y, z + d * Math.sin(tau * i / 8)])
    if (last) for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      const light = [1.02, 1.17, 1.08, .84, .97, 1.13, 1.06, .81][i]
      const heat = (tip - start) / (path.length - 1)
      const face = w ? [last[i], last[j], band[j], band[i]] : [last[i], last[j], band[i]]
      g.face(ink, face, light * (start + (n - 1) * heat), light * (start + n * heat))
    }
    last = band
  }
}

function fire() {
  const root = new Group(), bed = craft(), outer = craft(), core = craft(), sparks = craft()
  hearth(bed)
  tongue(outer, [[0, -.047, 0, .062, .044], [0, 0, 0, .12, .087], [.009, .109, .004, .169, .129],
    [.028, .235, -.017, .119, .112], [.012, .369, -.012, .087, .079],
    [-.043, .497, -.024, .047, .041], [-.106, .604, -.026, 0, 0]],
    0xf9580e, 1.37, .88)
  tongue(outer, [[.048, .021, .01, .067, .065], [.113, .109, .022, .089, .081],
    [.153, .211, .006, .064, .057], [.172, .29, .015, .032, .029], [.183, .375, .03, 0, 0]],
    0xe84d0d, .94, 1.21)
  tongue(outer, [[-.061, .02, -.003, .068, .072], [-.122, .105, .015, .073, .079],
    [-.158, .227, 0, .049, .057], [-.181, .299, .015, .019, .025], [-.176, .354, .02, 0, 0]],
    0xff6512, 1.14, .84)
  tongue(core, [[-.019, -.023, .061, .061, .046], [.005, .091, .088, .134, .085],
    [.024, .204, .083, .089, .062], [.045, .303, .079, .054, .049],
    [.035, .407, .073, 0, 0]], 0xffbd1e, 1.18, .9)
  tongue(core, [[-.034, .018, .077, .075, .056], [-.09, .132, .071, .065, .069],
    [-.109, .2, .059, .037, .045], [-.102, .292, .053, 0, 0]], 0xffb319, 1.22, .9)
  for (const s of sides) {
    tongue(core, [[s * .015, -.045, .093, .012, .019], [s * .025, .011, .135, .046, .044],
      [s * .033, .071, .144, .052, .042],
      [s * .042, .13, .151, .03, .023], [s * .044, .194 - s * .016, .165, 0, 0]],
      0xfff598, 1.22, .92)
  }
  const shell = outer.mesh(false), heart = core.mesh(false)
  shell.position.y = .146
  heart.position.y = .143
  for (const [x, y, z, size] of [[-.203, -.117, .013, .019], [.153, -.016, .033, .025],
    [-.12, .142, -.025, .029], [.085, .063, -.034, .011]]) {
    spark(sparks, x, y, z, size)
  }
  const embers = sparks.mesh(false)
  root.add(bed.mesh(), shell, heart, embers)
  root.userData.light = [0, .225, .015]
  root.userData.animate = t => {
    const breeze = Math.sin(3.73 * t) * .053 + Math.sin(6.12 * t) * .034
    const height = .068 * Math.sin(5.07 * t) + .036 * Math.sin(9.17 * t)
    shell.scale.set(1 - .48 * height, 1 + height, 1)
    shell.rotation.z = breeze
    shell.rotation.x = .062 * Math.sin(3.69 * t)
    heart.scale.set(1 + height * .38, 1 - .093 * Math.sin(6.51 * t + .33), 1)
    heart.rotation.z = -.89 * breeze + .046 * Math.sin(8.4 * t)
    // One little gust lifts the sparks. They shrink to nothing before
    // wrapping, with no geometry updates or per-frame allocations.
    const phase = (t * .63 + .57) % 1
    const size = Math.sin(Math.PI * phase)
    embers.scale.setScalar(size)
    embers.position.set(.034 * Math.sin(t * 3.9), .363 + .509 * phase, .035 * Math.cos(t * 2.2))
    embers.rotation.z = .145 * Math.sin(t * 4.53)
  }
  root.userData.animate(0)
  return root
}

function spark(g, x, y, z, r) {
  const mid = [x, y, z, r * .44, r * .34]
  tongue(g, [[x - .55 * r, y - r, z, .001, .001], mid, [x + .64 * r, y + r, z, 0, 0]],
    0xffce39, .79, 1.31)
}

function chairFrame(g, s) {
  const outer = s * .296, inner = s * .256
  const legs = [
    [[outer, -.023, .286], [outer, .555, -.177]],
    [[inner, -.024, -.284], [inner, .374, .268]]
  ]
  for (const [foot, end] of legs) {
    g.beam(wood, foot, end, .041, .053)
    g.beam(0x542d28, foot, along(foot, end, .12), .044, .055)
    const highlight = v => {
      const [x, y, z] = along(foot, end, v)
      return [x + s * .021, y + .008, z + .009]
    }
    g.beam(honey, highlight(.13), highlight(.96), .006, .011)
  }
  g.beam(0x9c522d, [inner, .138, -.061], [inner, .91, -.354], .041, .039)
  g.beam(wood, [outer, .365, .251], [outer, .538, .109], .04, .05)
  g.beam(wood, [outer, .556, -.251], [outer, .522, .27], .098, .038)
  g.beam(honey, [outer, .578, -.25], [outer, .544, .27], .099, .011)
  for (const [y, z] of [[.237, .077], [.365, .251], [.526, .114], [.552, -.177]]) {
    g.rod(bark, [inner, y, z], [s * .322, y, z], .021, .023)
    g.rod(gold, [s * .321, y, z], [s * .334, y, z], .016, .012)
  }
}

// The chair is one continuous sling, folded over the upper stretcher
// and the front rail. The unsupported centre dips between the stiles.
function sling(g) {
  const profile = [
    [.837, -.365, .036, pine], [.911, -.37, .019, 0x206c5a],
    [.92, -.34, .016, 0xffd873], [.911, -.315, .015, 0xc9ba65],
    [.868, -.299, .02, 0x4b966e], [.86, -.296, .021, pine],
    [.692, -.225, .049, 0x1c7567], [.495, -.156, .063, 0x116657],
    [.387, -.116, .044, 0x155648], [.371, -.07, .043, pine],
    [.367, .097, .051, 0x216e5b], [.377, .238, .023, 0x458c69],
    [.365, .276, .018, 0xa0b56a], [.345, .283, .016, 0x397361], [.32, .253, .019, pine]
  ]
  const width = [-1, -.918, -.74, -.15, .52, .88, 1]
  const edges = [[], []]
  let last
  for (let i = 0; i < profile.length; i++) {
    const [y, z, sag, ink] = profile[i]
    const row = width.map(t => {
      const dip = sag * (1 - t * t)
      return [.274 * t, y - dip * (i < 8 ? .68 : 1), z - dip * (i < 9 ? 1 : .1)]
    })
    if (i) for (let j = 1; j < row.length; j++) {
      const shade = [0, 1.18, 1.24, 1.05, .91, .78, .61][j]
      cloth(g, ink, last[j - 1], last[j], row[j], row[j - 1], shade, (i + j) % 3 ? .98 : .84)
    }
    edges[0].push(row[0])
    edges[1].push(row.at(-1))
    if (i === 4 || i === 12) cord(g, 0xf4d578, row, .0036, 4)
    last = row
  }
  for (const points of edges) cord(g, 0x4b946d, points, .007, 5)
}

function blanket(g) {
  // Work over the armrest and down, carrying the woven bands and their
  // pleats all the way around the turn of the folded hem.
  // Cool folds keep the terracotta cup distinct on small screens.
  const indigo = 0x344977, navy = 0x1e264c, sand = 0xffdc8e
  const folds = [0, .105, .22, .345, .46, .644, .74, .864, 1]
  const rows = [[.203, .398, navy], [.24, .558, indigo], [.265, .586, 0x4c5891],
    [.327, .59, 0x7184aa], [.351, .569, 0x566899], [.372, .437, indigo],
    [.391, .369, 0x304574], [.395, .353, navy], [.398, .342, honey],
    [.401, .322, sand], [.405, .309, navy], [.409, .287, indigo],
    [.413, .272, navy], [.416, .251, sand], [.42, .232, navy]]
  let last
  for (let i = 0; i < rows.length; i++) {
    const [x, y, ink] = rows[i]
    const row = folds.map((t, j) => {
      const ridge = [0, .013, -.006, .02, -.004, .019, -.009, .012, -.007][j]
      return [x + ridge * (i < 4 ? .22 : 1),
        y + ridge * (i < 4 ? .82 : .35) - t * .025,
        -.184 + t * .303 + (i > 4 ? (.57 - y) * (.167 * t - .076) : 0)]
    })
    if (i) for (let j = 1; j < row.length; j++) {
      const shade = [0, .71, 1.05, .8, 1.13, .89, 1.21, .82, 1.28][j]
      cloth(g, ink, last[j - 1], last[j], row[j], row[j - 1], shade, .92)
    }
    if (i === 3 || i === 9 || i === 14) cord(g, i === 14 ? brass : sand, row, .003, 4)
    last = row
  }
  for (let j = 1; j < last.length; j++) {
    for (const t of [.24, .72]) {
      const [x, y, z] = along(last[j - 1], last[j], t)
      const length = .021 + .008 * Math.sin(j * 3 + t)
      g.rod(sand, [x, y, z], [x + .006, y - length, z + .009 * (t - .5)], .006, .009, 5)
    }
  }
}

function chair() {
  const g = craft()
  for (const s of sides) chairFrame(g, s)
  for (const [y, z, r] of [[.327, .25, .019], [.316, -.129, .02], [.88, -.345, .012],
    [.152, .146, .019], [.097, -.112, .019]]) {
    g.rod(wood, [-.294, y, z], [.294, y, z], r)
  }
  sling(g)
  blanket(g)
  const root = g.mesh()
  root.geometry.rotateY(-.985).rotateX(.085)
  return root
}

function bough(g, [x, y, z], a, length, breadth, drop, ink, sunlit) {
  const dx = Math.cos(a), dz = Math.sin(a)
  const point = (t, w, fall) => [x + dx * t * length - dz * w * breadth,
    y - drop * fall, z + dz * t * length + dx * w * breadth]
  const start = [x, y, z], ridge = point(.33, 0, .39), mid = point(.66, .022, .647)
  const tip = point(1.035, .048, .999)
  // Cut two notches in each side of the spray. Adjacent sprays overlap
  // near the trunk but the ends hang free of the tier below.
  for (const s of sides) {
    const edge = [point(.115, s * .44, .335), point(.492, s * .99, .81),
      point(.416, s * .51, .657), point(.775, s * .89, 1.039),
      point(.686, s * .377, .835), point(.931, s * .51, 1.11)]
    const light = .84 - .29 * dx + .31 * s * dz
    g.face(ink, [ridge, start, edge[0]], light * .9, light * .67)
    for (let j = 0; j < 5; j++) {
      const brightness = j % 2 ? light * .67 : light
      g.face(ink, [edge[j], edge[j + 1], j < 3 ? ridge : mid], brightness * .82, brightness * 1.23)
    }
    g.face(ink, [ridge, mid, edge[3]], light * 1.09, light * .81)
    g.face(ink, [mid, tip, edge[5]], light * 1.07, light * .78)
    const spur = point(.632, s * .875, 1.037 + .059 * s)
    g.face(ink, [edge[2], edge[3], spur], light * .93, light * .61)
    g.face(ink, [edge[4], edge[5], point(.73, s * .648, 1.092)], light, light * .7)
    if (sunlit && s * dz > -.15) {
      const crest = point(.33, 0, .375)
      g.face(0xd7b445, [start, crest, point(.328, s * .22, .402)], 1.27, .71)
      g.face(0xd9b749, [crest, point(.684, 0, .627), point(.505, s * .28, .563)], 1.16, .72)
      g.face(0xe7b640, [mid, tip, point(.843, s * .24, .802)], 1.22, .64)
    }
  }
}

function spruce(g, x, z, height, shift) {
  const trunk = t => [x + .011 * Math.sin(t * 6 + shift) * t, t * height, z + .008 * t]
  const radius = t => height * (.035 - .034 * t)
  let last
  for (const [t, flare] of [[-.059, 1.44], [.024, 1.22], [.087, 1.02],
    [.29, 1], [.573, .94], [.837, .83], [.994, .71]]) {
    const edge = Array.from({ length: 10 }, (_, i) => {
      const [u, y, v] = trunk(t)
      const r = radius(t) * flare * (i % 2 ? .88 : 1.07)
      const a = tau * i / 10 + .31 * t
      return [u + Math.cos(a) * r, y, v + Math.sin(a) * r]
    })
    if (last) for (let i = 0; i < 10; i++) {
      const j = (i + 1) % 10, side = 1 - .62 * Math.cos(tau * (i + .5) / 10)
      const ink = [0x6c322b, 0x984029, 0x81332a, 0x9c4829, 0xd57e36][i % 5]
      cloth(g, ink, last[i], last[j], edge[j], edge[i], side)
    }
    last = edge
  }
  for (const [u, y, v] of [[-.077, .183, .028], [.052, .131, .019], [.082, .24, -.056]]) {
    g.rod(wood, trunk(y - .049), [x + u * height, y * height, z + v * height], height * .011, height * .003, 5)
  }
  const needles = [0x1c624e, 0x235d46, 0x297557, 0x15483e, 0x467954, 0x16574f]
  const tiers = [[.32, .217, .129], [.442, .195, .146], [.559, .171, .146],
    [.686, .154, .158], [.78, .123, .166], [.864, .094, .169], [.94, .071, .14], [1, .055, .167]]
  for (let k = 0; k < tiers.length; k++) {
    const [y, reach, drop] = tiers[k]
    const count = k > 5 ? 6 : 8
    for (let j = 0; j < count; j++) {
      const a = tau * j / count + shift + k * .487 + .072 * Math.sin(4 * j + k)
      const r = height * reach * (.939 + .105 * Math.cos(j * 2.93 + k * 1.46))
      const fall = height * drop * (1 + .118 * Math.sin(k * 2.17 + j * 2.47))
      const origin = trunk(y - (k === 7 ? 0 : .029 * (1 + Math.sin(k - j))))
      const ink = needles[(k * 5 + j * 3 + Math.floor(j * .63)) % needles.length]
      bough(g, origin, a, r, r * (k > 5 ? .68 : .52), fall, ink, Math.cos(a) < -.42)
    }
  }
}

function cedars() {
  const g = craft()
  spruce(g, -.148, .021, .705, 1.29)
  spruce(g, .111, -.016, .946, .087)
  return g.mesh()
}

export function create(name) {
  switch (name) {
    case 'lights': return lights()
    case 'fire': return fire()
    case 'chair': return chair()
    case 'cedars': return cedars()
  }
}
