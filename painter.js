import { smooth, nightfall } from './route.js'

// Every visible surface carries linear vertex pigments. Only Lucas's shadow
// needs a texture, sampled from his illustrated poses in the depth pass.
const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec4 paper;
uniform mat4 modelView;
uniform mat4 projection;
uniform vec4 paint;
uniform vec4 light;
uniform mat4 shadow;
out vec3 shade;
out vec4 color;
out vec3 eye;
void main() {
  vec4 camera = modelView * vec4(position, 1.);
  gl_Position = projection * camera;
  eye = camera.xyz;
  shade = (shadow * camera).xyz * .5 + .5;
  // Skylight keeps the shaded grass blue as the ground loses direct light.
  vec3 scattered = vec3(.002, .009, .036) * light.w;
  color = paint * vec4(paper.rgb * light.rgb + scattered, paper.a);
}`

const fragment = `#version 300 es
precision highp float;
in vec4 color;
in vec3 eye;
uniform vec4 fire;
uniform vec4 lantern;
uniform float density;
uniform vec3 hazeColor;
uniform float quick;
uniform float contrast;
in vec3 shade;
uniform highp sampler2DShadow shadeMap;
out vec4 pixel;

float shadow() {
  vec2 delta = .5 - abs(shade.xy - .5);
  // A vertical face almost parallel to the light ray has almost no
  // footprint on the paper shadow map. Keep the painted fold shading here.
  vec3 slope = cross(dFdx(shade), dFdy(shade));
  float face = smoothstep(.34, .76, abs(slope.z) / max(length(slope), 1.e-14));
  float fade = smoothstep(.0, .1, min(delta.x, delta.y)) * face;
  if (fade <= .0) return .0;
  // Compare at the receiver's depth under each texel centre. A slope
  // offset on the caster lifts thin stems and railings off the ground.
  vec2 size = vec2(textureSize(shadeMap, 0));
  vec2 gradient = -slope.xy / (slope.z * size);
  vec2 texel = shade.xy * size - .5;
  float z = shade.z - .000055;
  if (quick > .5) {
    z += dot(gradient, floor(texel + .5) - texel);
    return fade * (1. - texture(shadeMap, vec3(shade.xy, z)));
  }
  // Interpolate the four comparisons explicitly. Hardware filtering of a
  // depth comparison varies between GPUs and can leave a jagged edge.
  vec2 f = fract(texel);
  vec2 stepUV = 1. / size;
  vec2 uv = (floor(texel) + .5) * stepUV;
  z -= dot(gradient, f);
  float a = texture(shadeMap, vec3(uv, z));
  float b = texture(shadeMap, vec3(uv + vec2(stepUV.x, 0.), z + gradient.x));
  float c = texture(shadeMap, vec3(uv + vec2(0., stepUV.y), z + gradient.y));
  float d = texture(shadeMap, vec3(uv + stepUV, z + gradient.x + gradient.y));
  return fade * (1. - mix(mix(a, b, f.x), mix(c, d, f.x), f.y));
}

float pool(vec4 bulb, vec3 surface) {
  vec3 delta = surface - bulb.xyz;
  float gain = max(0., 1. - dot(delta, delta) * bulb.w);
  return gain * gain;
}

vec3 sRGB(vec3 c) {
  return mix(1.055 * pow(c, vec3(1. / 2.4)) - 0.055,
    c * 12.92, lessThanEqual(c, vec3(0.0031308)));
}

void main() {
  vec4 ink = color;
  // Pools of light are part of the grass, so the logs can occlude them.
  if (fire.w > 0.) ink.rgb += vec3(.36,.118,.018) * pool(fire, eye);
  if (lantern.w > 0.) ink.rgb += vec3(.106,.039,.008) * pool(lantern, eye);
  float fog = density * eye.z;
  vec3 paper = sRGB(ink.rgb);
  float depth = shadow() * contrast;
  paper = mix(paper, paper * vec3(.64,.73,.89) + vec3(.012,.012,.03), depth);
  pixel = vec4(mix(hazeColor, paper, exp(-fog * fog)), ink.a);
}`

// The skylines and close foliage have their own perspective and painted
// lighting. Draw into the same canvas with independent depth ranges. Write
// premultiplied colour directly so a fading skyline still occludes itself.
const framingVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 paper;
uniform mat4 modelView;
uniform mat4 projection;
out vec3 color;
void main() {
  gl_Position = projection * (modelView * vec4(position, 1.));
  color = paper;
}`
const framingFragment = `#version 300 es
precision highp float;
in vec3 color;
uniform float opacity;
out vec4 pixel;
void main() {
  vec3 ink = mix(1.055 * pow(color, vec3(1. / 2.4)) - .055,
    color * 12.92, lessThanEqual(color, vec3(.0031308)));
  pixel = vec4(ink * opacity, opacity);
}`

const caster = `#version 300 es
layout(location=0) in vec3 position;
layout(location=2) in vec2 uv;
uniform mat4 modelView;
uniform mat4 projection;
uniform vec4 frame;
out vec2 coord;
void main() {
  gl_Position = projection * (modelView * vec4(position, 1.));
  coord = frame.xy + frame.zw * vec2(uv.x, 1. - uv.y);
}`

const silhouette = `#version 300 es
precision highp float;
uniform float cut;
uniform sampler2D art;
in vec2 coord;
void main() {
  if (cut > 0. && texture(art, coord).a < .47) discard;
}`

function shadowBuffer(gl, size) {
  const map = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, map)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL)
  gl.bindTexture(gl.TEXTURE_2D, null)
  const buffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0)
  gl.drawBuffers([gl.NONE])
  gl.readBuffer(gl.NONE)
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error('The sun depth buffer could not be allocated.')
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return { map, buffer, size }
}

function linkProgram(gl, vertex, fragment) {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  return program
}

function linkPrograms(gl) {
  return [
    linkProgram(gl, framingVertex, framingFragment),
    linkProgram(gl, caster, silhouette),
    linkProgram(gl, vertex, fragment)
  ]
}

// Start all three links while the terrain and opening models load. Asking
// for LINK_STATUS too early can block scrolling and the reading shortcut.
export async function prepareGraphics(context, signal) {
  if (signal.aborted) return
  const parallel = context.getExtension('KHR_parallel_shader_compile')
  const programs = linkPrograms(context)
  if (parallel) {
    const ready = program => context.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
    while (!context.isContextLost() && !programs.every(ready)) {
      await new Promise(requestAnimationFrame)
      // A different opening asset may have failed and shown the article.
      if (signal.aborted) return
    }
  }
  if (context.isContextLost()) throw new Error('Graphics interrupted during startup.')
  return { context, programs }
}

function uniforms(gl, program) {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const location = name => gl.getUniformLocation(program, name)
  return {
    program, frame: location('frame'), light: location('light'), hazeColor: location('hazeColor'),
    fire: location('fire'), lantern: location('lantern'),
    quick: location('quick'), shadow: location('shadow'), shadeMap: location('shadeMap'),
    modelView: location('modelView'), projection: location('projection'),
    paint: location('paint'), density: location('density'), cut: location('cut'),
    contrast: location('contrast'), opacity: location('opacity')
  }
}

export function createPainter({ context: gl, programs }, repaint) {
  const { canvas } = gl
  const opaque = []
  const models = []
  const transparent = []
  const casters = []
  let paper, sun, framing, depth, draft, meshes, portrait, currentScale, width, height

  function init() {
    meshes = new WeakMap()
    portrait = null
    depth = shadowBuffer(gl, 1536)
    draft = null
    // Restoring a lost context requires fresh programs.
    const linked = programs ?? linkPrograms(gl)
    programs = null
    framing = uniforms(gl, linked[0])
    sun = uniforms(gl, linked[1])
    paper = uniforms(gl, linked[2])
    gl.uniform1i(paper.shadeMap, 1)
    gl.vertexAttrib3f(1, 1, 1, 1)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    currentScale = 0
    setScale(1)
  }

  function upload(geometry) {
    const { attributes, index } = geometry
    const { position, color, uv } = attributes
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    function attribute(data, slot, type) {
      const buffer = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, data.array, gl.STATIC_DRAW)
      gl.enableVertexAttribArray(slot)
      gl.vertexAttribPointer(slot, data.itemSize, type, data.normalized, 0, 0)
      return buffer
    }
    const buffer = attribute(position, 0, position.array instanceof Int16Array ? gl.SHORT : gl.FLOAT)
    if (color) attribute(color, 1, gl.UNSIGNED_BYTE)
    if (uv) attribute(uv, 2, gl.FLOAT)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index.array, gl.STATIC_DRAW)
    const type = index.array instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT
    const data = { vao, buffer, type, version: position.version }
    meshes.set(geometry, data)
    return data
  }

  function illustration(image) {
    if (!portrait) {
      portrait = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, portrait)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.generateMipmap(gl.TEXTURE_2D)
    } else gl.bindTexture(gl.TEXTURE_2D, portrait)
  }

  const transform = new Float32Array(16)
  const white = { r: 1, g: 1, b: 1 }
  function draw({ geometry, style, modelViewMatrix }, uniforms) {
    const { color = white, opacity = 1, image, alphaTest = 0 } = style
    const data = meshes.get(geometry) || upload(geometry)
    gl.bindVertexArray(data.vao)
    const { position } = geometry.attributes
    if (position.version !== data.version) {
      gl.bindBuffer(gl.ARRAY_BUFFER, data.buffer)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, position.array)
      data.version = position.version
    }
    if (image) {
      illustration(image)
      const { cell } = style
      gl.uniform4f(sun.frame, cell % 13 / 13, Math.floor(cell / 13) / 3, 1 / 13, 1 / 3)
    }
    transform.set(modelViewMatrix.elements)
    gl.uniformMatrix4fv(uniforms.modelView, false, transform)
    if (uniforms === paper && (color !== paper.color || opacity !== paper.opacity)) {
      gl.uniform4f(paper.paint, color.r, color.g, color.b, opacity)
      if (paper.opacity !== opacity) gl.depthMask(opacity === 1)
      paper.color = color
      paper.opacity = opacity
    }
    if (uniforms === sun && alphaTest !== sun.alphaTest) {
      gl.uniform1f(uniforms.cut, alphaTest)
      uniforms.alphaTest = alphaTest
    }
    const runs = uniforms === sun ? style.castRanges : style.drawRanges
    if (!runs) {
      gl.drawElements(gl.TRIANGLES, geometry.index.count, data.type, 0)
      return
    }
    const bytes = geometry.index.array.BYTES_PER_ELEMENT
    for (let i = 0; i < runs.length; i += 2) {
      const start = runs[i]
      gl.drawElements(gl.TRIANGLES, runs[i + 1] - start, data.type, start * bytes)
    }
  }

  function cast(matrix) {
    // Keep the boots and their shadows in step on slower devices too.
    // Reduce the map detail during travel instead of skipping exposures.
    const { map, buffer, size } = currentScale < 1 ? (draft ??= shadowBuffer(gl, 768)) : depth
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
    gl.viewport(0, 0, size, size)
    gl.depthMask(true)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.useProgram(sun.program)
    gl.uniformMatrix4fv(sun.projection, false, matrix.elements)
    for (const mesh of casters) draw(mesh, sun)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, canvas.height - height, width, height)
    gl.useProgram(paper.program)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, map)
    gl.activeTexture(gl.TEXTURE0)
  }

  function illuminate(slot, lamp, radius) {
    if (!lamp || lamp.scale.y < .01) return
    const [x, y, z] = lamp.light
    const m = lamp.modelViewMatrix.elements
    gl.uniform4f(slot,
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14],
      1 / (radius * lamp.scale.y) ** 2)
  }

  function layer({ scene, camera, opacity }) {
    gl.useProgram(framing.program)
    gl.uniformMatrix4fv(framing.projection, false, camera.projectionMatrix.elements)
    gl.uniform1f(framing.opacity, opacity)
    scene.updateMatrixWorld()
    scene.traverseVisible(mesh => {
      if (!mesh.geometry) return
      mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld)
      draw(mesh, framing)
    })
  }

  function render(scene, camera, position, haze, matrix, { foreground, distant }) {
    if (gl.isContextLost()) return
    // Rebuild inside the normal render boundary. If restoration fails, the
    // reader can recover just as it would on a failed first draw.
    if (!paper) init()
    scene.updateMatrixWorld()
    let fire, lantern
    casters.length = opaque.length = models.length = transparent.length = 0
    scene.traverseVisible(mesh => {
      if (mesh.light) {
        mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld)
        if (mesh.name === 'fire') fire = mesh
        else lantern = mesh
      }
      if (!mesh.geometry) return
      mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld)
      const { cast, opacity, hidden, model } = mesh.style
      if (cast !== false && !(opacity < 1)) casters.push(mesh)
      if (hidden) return
      const list = opacity < 1 ? transparent : model ? models : opaque
      list.push(mesh)
    })
    cast(matrix)
    gl.uniformMatrix4fv(paper.shadow, false, matrix.elements)
    // Casters and opaque surfaces all write depth. Only the sorted
    // transparent pass needs to switch it for contact patches and fades.
    paper.color = null
    paper.opacity = 1
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    if (distant.opacity) {
      layer(distant)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.useProgram(paper.program)
    }
    // Linear RGB paper gains, display RGB for distant haze.
    const morning = 1 - smooth(position, .15, 1.9)
    const evening = smooth(position, 4.14, 6)
    const sunset = smooth(position, 4.98, 6.04)
    const dark = nightfall(position)
    gl.uniform4f(paper.light, 1 + .1 * morning + .12 * evening - .178 * sunset - .867 * dark,
      1 - .023 * morning - .13 * evening - .22 * sunset - .529 * dark,
      1 - .1 * morning - .16 * evening + .025 * sunset - .283 * dark, dark)
    gl.uniform3f(paper.hazeColor, .8 + .09 * morning + .15 * evening - .73 * dark,
      .882 - .016 * morning - .138 * evening - .48 * dark,
      .784 - .015 * morning - .17 * evening - .15 * dark)
    gl.uniform1f(paper.density, haze)
    gl.uniform1f(paper.quick, currentScale < 1 ? 1 : 0)
    gl.uniformMatrix4fv(paper.projection, false, camera.projectionMatrix.elements)
    illuminate(paper.fire, fire, 1.34)
    illuminate(paper.lantern, lantern, .95)
    gl.uniform1f(paper.contrast, 1)
    for (const mesh of opaque) draw(mesh, paper)
    if (models.length) {
      // Preserve the local colour of the folded details on the shady
      // sides of buildings, with warm reflected light at the campsite.
      gl.uniform1f(paper.contrast, .56)
      gl.uniform4f(paper.light, 1.03 + .08 * evening - .69 * dark,
        1 - .11 * sunset - .44 * dark, .97 - .09 * evening - .22 * dark, dark)
      for (const mesh of models) draw(mesh, paper)
      gl.uniform1f(paper.contrast, 1)
    }
    if (fire) gl.uniform4f(paper.fire, 0, 0, 0, 0)
    if (lantern) gl.uniform4f(paper.lantern, 0, 0, 0, 0)
    gl.uniform4f(paper.light, 1 - .62 * dark, 1 - .56 * dark, 1 - .23 * dark, 0)
    gl.enable(gl.BLEND)
    transparent.sort((a, b) => a.modelViewMatrix.elements[14] - b.modelViewMatrix.elements[14])
    for (const mesh of transparent) draw(mesh, paper)
    if (foreground.opacity) {
      gl.disable(gl.BLEND)
      gl.depthMask(true)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      layer(foreground)
    }
  }

  // Keep the drawing buffer allocated when scaling the moving scene. A
  // smaller viewport is cheaper than resizing the canvas on every arrival.
  function setScale(scale) {
    if (scale === currentScale) return
    currentScale = scale
    width = Math.round(canvas.width * scale)
    height = Math.round(canvas.height * scale)
    gl.viewport(0, canvas.height - height, width, height)
    canvas.style.transform = scale === 1 ? '' : `scale(${canvas.width / width},${canvas.height / height})`
  }

  function resize(w, h, ratio) {
    canvas.width = Math.floor(w * ratio)
    canvas.height = Math.floor(h * ratio)
    currentScale = 0
    setScale(1)
  }

  init()
  canvas.style.transformOrigin = 'top left'
  canvas.addEventListener('webglcontextrestored', () => {
    paper = null
    repaint()
  })
  return { resize, setScale, render }
}
