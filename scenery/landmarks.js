import { Box3, Group } from 'three'
import { placements, requestModel } from '../art.js'
import { cameraBearing, campusAngle, length, lerp, path, slope, smooth, texas, trailScale } from '../route.js'
import { foundation } from './ground.js'

// Model fronts face +Z. Keep each prop fixed in the landscape as the
// camera turns so we see the eaves, backs, supports and side walls.
const yaw = {
  trail: .245, cedar: .25, squirrel: -.17, school: -.06, quad: .178,
  campus: .129, mill: .99, fox: -.32, journal: -.165, lights: .043,
  windmill: .11, lonestar: -.12, coffee: .13, latte: -.78, gull: -.16, cairn: .27
}

export function createLandmarks(scene, surfaceAt, repaint) {
  const landmarks = placements.map(([name, stop, lateral, advance, tall, phone = {}, lift = 0]) =>
    ({ name, stop, lateral, advance, tall, phone, lift }))
  let aspect

  function install(item, model) {
    const root = item.root = new Group()
    root.name = item.name
    root.light = model.userData.light
    root.matrixAutoUpdate = false
    root.add(model)
    item.parts = []
    model.traverse(part => {
      if (!model.userData.animate) {
        part.updateMatrix()
        part.matrixAutoUpdate = false
      }
      if (part.geometry) {
        part.style.model = true
        item.parts.push({ part, casts: !item.lift && part.style.cast !== false })
      }
    })
    item.contact = foundation(item.name, root)
    item.bounds = new Box3()
    item.extent = new Box3().setFromObject(model)
    if (model.userData.animate) item.extent.expandByScalar(.16)
    if (item.stop === 7) {
      // As the Bay opens up, the ridge drops through the frame. Let it
      // uncover the full-size flag and gull, tips first. Moving just the
      // model keeps the contact patch on the grass as its base clears.
      const contact = item.contact.style
      const opacity = contact.opacity
      item.extent.min.y -= 1
      item.reveal = position => {
        const rise = smooth(position, 6.4, 6.72)
        if (model.position.y !== rise - 1) {
          model.position.y = rise - 1
          model.updateMatrix()
          contact.opacity = opacity * smooth(rise, .5, 1)
        }
        return rise > 0
      }
    }
    root.visible = false
    scene.add(root)
  }

  function prepare(position) {
    for (const item of landmarks) {
      if (item.model) continue
      const delta = item.stop - position
      let nearby = delta < 2 && delta > -.75
      // Request the coastal props with the Bay when leaving camp.
      if (item.stop === 7 && position <= 6) nearby = false
      // The next bend is outside the field of view on a portrait phone.
      if (position === 0 && item.stop === 1 && (aspect < .7 || item.advance < 0)) nearby = false
      if (aspect < .58 && (position === 1 || position === 3) && delta > 0) nearby = false
      requestModel(item, nearby, install, repaint, Math.abs(delta) < .25)
    }
  }

  function resize(w, h, wide) {
    aspect = w / h
    const spacing = Math.max(.71, Math.min(1, aspect / 1.32))
    const railGap = .217 * smooth(aspect, .58, .96) * (1 - smooth(aspect, 1.035, 1.23))
    // Bring the outside edges of the scenery in on nearly square screens.
    const inset = smooth(aspect, .65, .9) * (1 - smooth(aspect, 1.27, 1.61))
    const balloonScale = smooth(aspect, .49, 1.32)
    const tablet = smooth(aspect, .49, .74) * (1 - smooth(aspect, .88, 1.2))
    const short = 1 - smooth(h, 310, 680)
    const tiny = 1 - smooth(h, 245, 360)
    for (const item of landmarks) {
      const { name, stop, phone, advance, lift } = item
      const campus = stop === 1
      const spread = lerp(phone.spread ?? (campus ? .44 : .49), spacing, wide)
      const scale = lerp(phone.scale ?? (campus ? .63 : .72),
        name === 'coffee' || name === 'lights' ? spacing : 1, lift ? balloonScale : wide)
      // In a nearly square crop the near railing can cover the drake
      // and the outer cherry can hide the windows of the school.
      const shift = name === 'ducks' ? .024 : name === 'sakura' && item.lateral < 0 ? .073 : 0
      item.layout = {
        spread: spread + shift * tablet,
        scale: name === 'ducks' ? scale * (1 - .19 * tablet) : scale,
        forward: lerp(phone.depth ?? advance, advance, wide),
        clearance: lerp(phone.lift ?? lift, lift, wide) + (phone.tablet ?? 0) * tablet
      }
      if (name === 'squirrel') {
        item.layout.spread -= railGap
        item.layout.scale *= 1 - .085 * inset
      }
      if (name === 'school') item.layout.scale *= 1 - .075 * tablet
      if (name === 'sakura' && item.lateral < 0) {
        item.layout.forward -= .1 + .9 * wide
        item.layout.spread += .044 * inset * wide
      }
      // Preserve a strip of sky below the copy on short displays. Scale
      // the cart and its strand of bulbs together so the roof stays clear.
      if (name === 'liveoak') item.layout.scale *= 1 - .16 * short - .27 * tiny
      if (name === 'windmill') item.layout.scale *= 1 - .055 * short - .29 * tiny
      if (name === 'coffee' || name === 'lights') item.layout.scale *= 1 - .038 * short - .35 * tiny
      // Keep the folding table within reach of the chair and inside the route markers.
      if (name === 'chair' || name === 'latte') {
        item.layout.spread -= .077 * inset
        item.layout.scale *= 1 - .117 * inset
      }
      if (name === 'boathouse') item.layout.spread -= .12 * inset
      if (name === 'fire') {
        item.layout.spread += .045 * inset
        item.layout.forward += .6 * inset
      }
      // Leave room for the bottom control on narrow windows and for the
      // camp text above the tree line on short or nearly square screens.
      if (name === 'quad' || name === 'irises') {
        item.layout.spread += .095 * (1 - smooth(w, 278, 315))
      }
      if (name === 'cedars') {
        item.layout.scale *= 1 - Math.max(.52 * (1 - smooth(h, 320, 402)), .21 * tablet)
      }
      if (name === 'mill') {
        const compact = (1 - smooth(h, 568, 730)) * smooth(aspect, .465, .54) * (1 - wide)
        item.layout.scale += .129 * compact
        // The steps face the trail. Leave a grassy verge in front of them
        // and set the mill back on narrow screens to fit the far eave.
        const steps = .54 * item.tall * item.layout.scale
        item.layout.spread = Math.max(spread, (1.15 + steps) / item.lateral)
        item.layout.forward += 1.85 * (1 - smooth(aspect, .96, 1.42))
      }
      // The trail curves towards this bank as it leaves the bridge.
      if (name === 'swordfern') {
        item.layout.spread += .09 * inset
        item.layout.forward += 1.15 * inset
      }
      if (name === 'hemp' || name === 'pine') {
        item.layout.spread *= 1 - (name === 'hemp' ? .135 : .285) * inset
        if (name === 'hemp') item.layout.spread -= .08 * wide * (1 - inset)
        item.layout.scale *= 1 - (name === 'hemp' ? .46 : .35) * inset
      }
    }
  }

  const patch = new Box3()
  function placeModel(item, position) {
    if (item.reveal && !item.reveal(position)) return false
    const { name, root, stop, lateral, tall, lift, layout } = item
    const { spread, scale, forward, clearance } = layout
    const angle = stop === 1 ? campusAngle : stop === texas ? cameraBearing(texas) : 0
    const swim = name === 'ducks' ? .38 * Math.sin((5 - position) * Math.PI) : 0
    const breeze = lift ? smooth(position, 5, 5.54) : 0
    const across = lateral * (spread + breeze * .92) + swim
    const offset = path(stop * length) * trailScale + across * Math.cos(angle) + forward * Math.sin(angle)
    const depth = stop * length * trailScale + forward * Math.cos(angle) - across * Math.sin(angle)
    const size = tall * scale * (1 - smooth(stop - position, 1.26, 1.88))
    if (size < .001) return false
    if (!lift && root.scale.x === size && root.position.x === -offset && root.position.z === -depth) return true

    const turn = angle + (yaw[name] || 0)
    const cos = Math.cos(turn), sin = Math.sin(turn)
    const ground = (x, z) => surfaceAt(
      (offset - (x * cos + z * sin) * size) / trailScale,
      (depth + (x * sin - z * cos) * size) / trailScale
    )
    const afloat = name === 'boathouse' || name === 'ducks' || name === 'cascade'
    const base = afloat ? slope(depth / trailScale) + .104
      : lift ? slope(depth / trailScale) : ground(name === 'sakura' ? -.256 : 0, 0)
    const drift = lift ? .085 * Math.sin(position * 6 + lateral) + breeze * 2.4 : 0
    root.position.set(-offset, base + clearance + drift, -depth)
    root.rotation.y = turn
    root.scale.setScalar(size)
    root.updateMatrix()
    item.bounds.copy(item.extent)
    if (item.contact) {
      item.contact.follow((x, z) => (ground(x, z) - base) / size, size, forward)
      // The reach of the channel or paving can exceed the house itself.
      for (let i = 1; i < root.children.length; i++) {
        const part = root.children[i]
        part.updateMatrix()
        item.bounds.union(patch.copy(part.geometry.boundingBox).applyMatrix4(part.matrix))
      }
    }
    item.bounds.applyMatrix4(root.matrix).expandByScalar(.008)
    return true
  }

  function place(position, view, sun, animate) {
    for (const item of landmarks) {
      if (!item.model) continue
      const { model, root, stop, bounds } = item
      const delta = stop - position
      root.visible = delta > -.72 && delta < 1.88 && placeModel(item, position)
      if (!root.visible) continue
      const visible = view.intersectsBox(bounds)
      const shadow = sun.castsShadow(bounds)
      root.visible = visible || shadow || !!root.light
      if (!root.visible) continue
      for (const { part, casts } of item.parts) {
        part.style.hidden = !visible
        part.style.cast = casts && shadow
      }
      if (model.userData.animate && (visible || shadow)) {
        // Give the wildlife its full visit after the walker arrives.
        if (model.userData.duration && delta !== 0) model.userData.animate(0)
        // The rotor can still be in view right up to either adjacent stop.
        else if (Math.abs(delta) < (stop === texas ? .5 : .54)) animate(model)
      }
    }
  }
  return { prepare, resize, place }
}
