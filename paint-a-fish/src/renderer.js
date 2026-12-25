import { CEILING, FLOOR } from './view.js';

const SCREEN = `#version 300 es
void main() { gl_Position = vec4(ivec2(gl_VertexID & 1, gl_VertexID >> 1) * 4 - 1, 0, 1); }`;

const LIGHT = `
// The waves above bend the sunlight into bright lines.
float caustic(vec2 p, float time) {
  float light = 0.0;
  for (float i = 1.0; i < 4.0; i++) {
    p += 0.45 * vec2(sin(p.y * 1.7 + time * 0.6 + i), cos(p.x * 1.5 - time * 0.5 + i * 2.0));
    light += abs(sin(p.x + p.y * 0.6 + i));
  }
  return pow(1.0 - light / 3.0, 3.0);
}`;

const WATER = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec2 camera;
uniform float zoom, time;
uniform vec3 low, middle, high;
out vec4 color;
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - size) / size.y / zoom + vec2(0, camera.y);
  float up = p.y * 0.5 + 0.5;
  color = vec4(mix(low, middle, smoothstep(0.0, 0.6, up)), 1);
  color.rgb = mix(color.rgb, high, smoothstep(0.55, 1.15, up));
  float slant = (p.x + camera.x * 0.2 + (1.4 - p.y) * 0.35) * 2.4;
  float rays = sin(slant * 2.0 + time * 0.11) * sin(slant * 3.7 - time * 0.17) + 0.5 * sin(slant * 7.0 + time * 0.23);
  color.rgb += vec3(0.16, 0.17, 0.12) * smoothstep(0.1, 1.4, rays) * smoothstep(-0.6, 1.0, p.y);
}`;

const DUNE = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec2 camera;
uniform float zoom, time, height, seed;
uniform vec3 tint;
out vec4 color;
${LIGHT}
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - size) / size.y / zoom + camera;
  float down = height + sin(p.x * 1.1 + seed) * 0.06 + sin(p.x * 2.3 + seed * 2.7) * 0.025 - p.y;
  if (down < -0.01) discard;
  vec3 sand = tint * (1.0 - 0.35 * smoothstep(0.0, 0.5, down));
  sand += 0.3 * caustic(vec2(p.x, down * -2.6) * 5.0, time) * vec3(1.0, 1.0, 0.85);
  color = vec4(sand, 1) * smoothstep(-0.004, 0.004, down);
}`;

// The main tank is in a dark hall that it lights, and the studio is in a bright room on the other side of a wall.
const ROOM = `#version 300 es
precision highp float;
uniform vec2 size, camera, frames, wall;
uniform float zoom;
uniform vec4 tank, studio;
out vec4 color;
const float FLOOR = ${FLOOR.toFixed(3)};
const float CEILING = ${CEILING.toFixed(3)};
float outside(vec2 p, vec4 glass, float border, float rounding) {
  vec2 q = abs(p - glass.xy) - glass.zw - border + rounding;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rounding;
}
void stand(vec2 p, vec4 glass, float frame, vec3 tint, float pixel) {
  float d = outside(p, glass, 0.0, frame * 1.3);
  vec3 rim = tint * (1.0 + 0.35 * smoothstep(0.5, 0.0, abs(d / frame - 0.35)));
  color.rgb = mix(rim, color.rgb, smoothstep(-pixel, pixel, outside(p, glass, frame, frame * 1.3)));
  color *= smoothstep(-pixel, pixel, d);
}
vec3 hall(vec2 p) {
  float glow = exp(-2.6 * max(0.0, outside(p, tank, 0.0, 0.05)));
  if (p.y < FLOOR) return mix(vec3(0.12, 0.16, 0.34), vec3(0.24, 0.62, 0.82), glow * smoothstep(0.7, 0.0, FLOOR - p.y));
  if (p.y > CEILING) return vec3(0.05, 0.07, 0.17);
  return mix(vec3(0.09, 0.12, 0.28), vec3(0.20, 0.44, 0.68), glow * 0.7);
}
vec3 paintRoom(vec2 p) {
  if (p.y < FLOOR) return vec3(0.80, 0.55, 0.36) * (1.0 - 0.12 * step(0.94, fract((p.x - camera.x) / (1.6 - p.y) * 9.0 + camera.x)) - 0.2 * smoothstep(0.0, 1.2, FLOOR - p.y));
  if (p.y > CEILING) return vec3(0.93, 0.83, 0.70);
  vec3 paper = mix(vec3(1.0, 0.93, 0.80), vec3(1.0, 0.89, 0.73), step(0.5, fract(p.x * 5.0)));
  return p.y < FLOOR + 0.05 ? vec3(1.0, 0.98, 0.93) : paper;
}
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - size) / size.y / zoom + camera;
  float pixel = 1.5 / size.y / zoom;
  if (p.x > wall.x && p.x < wall.y) color = vec4(vec3(0.97, 0.94, 0.90) - 0.12 * step(wall.y - 0.012, p.x), 1);
  else if (p.x < wall.x) {
    color = vec4(hall(p), 1);
    stand(p, tank, frames.x, vec3(0.16, 0.24, 0.46), pixel);
  } else {
    color = vec4(paintRoom(p), 1);
    color.rgb *= 1.0 - 0.2 * smoothstep(0.1, 0.0, outside(p + vec2(0, 0.02), studio, 0.0, 0.03));
    stand(p, studio, frames.y, vec3(0.10, 0.70, 0.62), pixel);
  }
}`;

const RIBBON_VERTEX = `#version 300 es
in vec4 place;
in vec2 look;
uniform vec2 camera;
uniform float width, zoom;
out vec2 at, spot;
out float shade, fog;
void main() {
  vec2 p = (place.xy - camera) * zoom;
  gl_Position = vec4(p.x / width, p.y, 0, 1);
  spot = place.xy;
  at = place.zw;
  shade = look.x;
  fog = look.y;
}`;

const RIBBON = `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform float time;
uniform vec3 haze;
in vec2 at, spot;
in float shade, fog;
out vec4 color;
${LIGHT}
void main() {
  color = texture(picture, at);
  float light = shade * (0.97 + 0.35 * caustic(spot * 4.0, time) * smoothstep(-1.0, 1.0, spot.y));
  color.rgb = min(color.rgb * light, color.a);
  color.rgb = mix(color.rgb, haze * color.a, fog);
}`;

const FLOATS = 6;
const MAX_POINTS = 48;

// Draws the sea and the ribbons in it. Positions are in halves of the canvas's height, from its middle.
export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true });
  const vertices = new Float32Array(MAX_POINTS * 2 * FLOATS);
  let water;
  let dune;
  let room;
  let ribbon;
  let textures;

  function program(vertex, fragment) {
    const linked = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(linked, shader);
    }
    gl.linkProgram(linked);
    if (!gl.getProgramParameter(linked, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(linked));
    const uniforms = new Map();
    return {
      linked,
      set(name, ...values) {
        if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(linked, name));
        gl[`uniform${values.length}f`](uniforms.get(name), ...values);
      },
    };
  }

  function start() {
    textures = new Map();
    water = program(SCREEN, WATER);
    dune = program(SCREEN, DUNE);
    room = program(SCREEN, ROOM);
    ribbon = program(RIBBON_VERTEX, RIBBON);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW);
    const attribute = (name, size, offset) => {
      const location = gl.getAttribLocation(ribbon.linked, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, FLOATS * 4, offset * 4);
    };
    attribute('place', 4, 0);
    attribute('look', 2, 4);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  function bind(picture, repeats) {
    if (textures.has(picture)) return gl.bindTexture(gl.TEXTURE_2D, textures.get(picture));
    const texture = gl.createTexture();
    textures.set(picture, texture);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeats ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  }

  function drawScreen({ linked, set }, values) {
    gl.useProgram(linked);
    set('size', canvas.width, canvas.height);
    for (const [name, value] of Object.entries(values)) set(name, ...[value].flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // An `upright` picture has its top at the end of the ribbon. Others have it at the side.
  function drawRibbon({ picture, points, camera, upright, repeats, fog = 0 }) {
    let i = 0;
    for (const { x, y, nx, ny, u, shade } of points) {
      for (const side of [1, -1]) {
        const v = (1 - side) / 2;
        vertices.set([x + nx * side, y + ny * side, upright ? v : u, upright ? u : v, shade, fog], i);
        i += FLOATS;
      }
    }
    gl.useProgram(ribbon.linked);
    ribbon.set('camera', ...camera);
    bind(picture, repeats);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices, 0, i);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, points.length * 2);
  }

  start();
  // iPads take the graphics away from pages in the background.
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', start);

  function drawLayers(layers, { width, zoom, time, haze }) {
    gl.useProgram(ribbon.linked);
    for (const [name, value] of Object.entries({ width, zoom, time, haze })) ribbon.set(name, ...[value].flat());
    for (const { dune: hills, ...layer } of layers) {
      if (hills) drawScreen(dune, { ...hills, camera: layer.camera, zoom, time });
      else drawRibbon(layer);
    }
  }

  return {
    // Draws each scene, `{ from, to, camera, zoom, water, layers }`, between two sides of the canvas, from -1 to 1.
    // A layer is a ribbon or a `dune` of sand. The room covers the scenes, but not behind the glass.
    draw({ width, time, scenes, room: around }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.enable(gl.SCISSOR_TEST);
      for (const { from, to, camera, zoom, water: { haze, ...colors }, layers } of scenes) {
        const [left, right] = [from, to].map((side) => Math.round(((side + 1) / 2) * canvas.width));
        gl.scissor(left, 0, right - left, canvas.height);
        drawScreen(water, { camera, zoom, time, ...colors });
        drawLayers(layers, { width, zoom, time, haze });
      }
      gl.disable(gl.SCISSOR_TEST);
      if (!around) return;
      const { layers, ...values } = around;
      drawScreen(room, values);
      drawLayers(layers, { width, zoom: values.zoom, time, haze: [0, 0, 0] });
    },
    // Frees the memory of a picture that is not shown any more.
    forget(picture) {
      gl.deleteTexture(textures.get(picture));
      textures.delete(picture);
    },
  };
}
