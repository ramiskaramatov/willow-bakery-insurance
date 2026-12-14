/**
 * The landing mosaic: Dosseman's photograph of the Soteria mosaic (CC BY-SA 4.0), cut into
 * thousands of small, uneven tesserae on a jittered lattice and drawn with WebGL.
 *
 * `draw(intro, assemble)`: intro (0 to 1, time on load) brings the pieces in from deep scatter;
 * assemble (0 to 1, scroll) lays them into the finished floor. Each piece has its own delay,
 * spin and depth, and catches a glassy sheen and bevel while it is in the air.
 */

const VS = `
attribute vec2 aPos;     // final position, 0..1 of the canvas
attribute vec2 aCenter;  // piece centre, 0..1
attribute vec4 aRand;    // delay, spin x, spin y, depth
attribute vec3 aMore;    // drift x, drift y, spin z
attribute vec2 aLocal;   // 0..1 inside the piece, for the bevel
uniform float uT;
uniform float uIntro;
uniform vec2 uSize;      // canvas in px
uniform vec4 uCover;     // uv = (pos - xy) * zw
varying vec2 vUv;
varying vec2 vLocal;
varying float vShade;
varying float vSheen;
varying float vAir;
varying float vAlpha;

mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rotZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }

void main() {
  float p = clamp((uT - aRand.x * 0.55) / 0.45, 0., 1.);
  p = 1. - pow(1. - p, 3.);              // ease-out: fast arrival, soft landing
  float s = 1. - p;                       // how much the piece is still in the air

  vec2 px = aPos * uSize, cpx = aCenter * uSize;
  float unit = max(uSize.x, uSize.y);
  mat3 R = rotZ(aMore.z * s) * rotY(aRand.z * s) * rotX(aRand.y * s);
  // A hairline of grout between pieces on the floor, wider while they fly.
  vec3 rel = R * vec3((px - cpx) * (0.982 - 0.09 * s), 0.);
  // On arrival they come from further out and nearer the viewer, then settle into the scatter.
  float far = 1. + (1. - uIntro) * 1.6;
  vec3 c = vec3(cpx + aMore.xy * unit * 0.55 * s * s * far, aRand.w * unit * 0.9 * s * min(far, 1.25));
  vec3 w = c + rel;
  float k = 1. / max(0.25, 1. - w.z / (unit * 1.2));   // simple perspective towards the viewer
  vec2 centre = uSize * 0.5;
  vec2 screen = centre + (w.xy - centre) * k;

  gl_Position = vec4(screen / uSize * 2. - 1., 0., 1.);
  gl_Position.y = -gl_Position.y;
  vUv = (aPos - uCover.xy) * uCover.zw;
  vLocal = aLocal;
  vec3 n = R * vec3(0., 0., 1.);
  vec3 l = normalize(vec3(-0.45, -0.55, 0.7));
  vShade = clamp(0.55 + 0.45 * dot(n, l) / 0.7, 0.35, 1.15);
  vec3 h = normalize(l + vec3(0., 0., 1.));
  vSheen = pow(max(dot(n, h), 0.), 40.) * s;
  vAir = s;
  vAlpha = clamp(uIntro * 2.6 - aRand.x * 1.4, 0., 1.);
}`;

const FS = `
precision mediump float;
uniform sampler2D uTex;
varying vec2 vUv;
varying vec2 vLocal;
varying float vShade;
varying float vSheen;
varying float vAir;
varying float vAlpha;
void main() {
  vec3 col = texture2D(uTex, clamp(vUv, 0.001, 0.999)).rgb;
  float e = min(min(vLocal.x, 1. - vLocal.x), min(vLocal.y, 1. - vLocal.y));
  float bevel = 1. - smoothstep(0., 0.16, e);
  // In the air: lit like cut glass, a bright rim on the bevel. On the floor: a faint chamfer.
  col *= mix(1., vShade, vAir);
  col += vec3(1., 0.96, 0.88) * (bevel * (0.06 + 0.32 * vAir) + vSheen * 0.6);
  col *= 1. - 0.07 * bevel * (1. - vAir);
  gl_FragColor = vec4(col * vAlpha, vAlpha);
}`;

export type Mosaic = { draw: (intro: number, assemble: number) => void; dispose: () => void };

/** Small deterministic random, so the floor is laid the same way on every visit. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createMosaic(canvas: HTMLCanvasElement, img: HTMLImageElement, focus: () => { ix: number; iy: number; x: number; y: number; zoom: number }): Mosaic | null {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: true, alpha: true });
  if (!gl) return null;

  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);

  const buf = gl.createBuffer();
  const attrs: [string, number][] = [['aPos', 2], ['aCenter', 2], ['aRand', 4], ['aMore', 3], ['aLocal', 2]];
  const STRIDE = attrs.reduce((n, [, k]) => n + k, 0);
  const uT = gl.getUniformLocation(prog, 'uT'), uIntro = gl.getUniformLocation(prog, 'uIntro'), uSize = gl.getUniformLocation(prog, 'uSize'), uCover = gl.getUniformLocation(prog, 'uCover');
  let count = 0, w = 0, h = 0;

  /** Lay the floor: a lattice with jittered corners, so every piece is a slightly different quad. */
  const build = () => {
    const cols = Math.round(Math.min(130, Math.max(48, w / 13)));
    const cell = w / cols, rows = Math.ceil(h / cell);
    const r = rng(977);
    const pts: number[][] = [];
    for (let j = 0; j <= rows; j++) {
      const row: number[] = [];
      // Courses drift a little sideways, like hand-set rows.
      const shift = (r() - 0.5) * 0.35;
      for (let i = 0; i <= cols; i++) {
        const edgeX = i === 0 || i === cols, edgeY = j === 0 || j === rows;
        const jx = edgeX ? 0 : (r() - 0.5) * 0.62 + shift, jy = edgeY ? 0 : (r() - 0.5) * 0.62;
        row.push((i + jx) * cell / w, Math.min(1, (j + jy) * cell / h));
      }
      pts.push(row);
    }
    // Pieces nearest the roundel land first, the border last.
    const f = focus(), fx = f.x, fy = f.y;
    const data = new Float32Array(cols * rows * 6 * STRIDE);
    const local = [[0, 0], [1, 0], [1, 1], [0, 1]];
    let o = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const q = [[pts[j][i * 2], pts[j][i * 2 + 1]], [pts[j][i * 2 + 2], pts[j][i * 2 + 3]], [pts[j + 1][i * 2 + 2], pts[j + 1][i * 2 + 3]], [pts[j + 1][i * 2], pts[j + 1][i * 2 + 1]]];
      const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
      const d = Math.hypot((cx - fx) * w / h, cy - fy) / 1.1;
      const delay = Math.min(1, d * 0.75 + r() * 0.3);
      const ang = r() * Math.PI * 2;
      const rand = [delay, (r() - 0.5) * 7, (r() - 0.5) * 7, 0.35 + r() * 0.65];
      const more = [Math.cos(ang) * (0.3 + r()), Math.sin(ang) * (0.3 + r()), (r() - 0.5) * 5];
      for (const v of [0, 1, 2, 0, 2, 3]) {
        data.set([q[v][0], q[v][1], cx, cy, ...rand, ...more, local[v][0], local[v][1]], o);
        o += STRIDE;
      }
    }
    count = cols * rows * 6;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    let off = 0;
    for (const [n, k] of attrs) { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, STRIDE * 4, off * 4); off += k; }

    // Cover the canvas with the photograph, enlarged by zoom, its point (ix, iy) placed at (x, y).
    const ia = img.naturalWidth / img.naturalHeight, ca = w / h;
    let sx = 1, sy = 1;                    // the image's size in canvas units
    if (ca > ia) sy = ca / ia; else sx = ia / ca;
    sx *= f.zoom; sy *= f.zoom;
    const ox = Math.min(0, Math.max(1 - sx, fx - f.ix * sx)), oy = Math.min(0, Math.max(1 - sy, fy - f.iy * sy));
    gl.uniform4f(uCover, ox, oy, 1 / sx, 1 / sy);
  };

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return false;
    if (cw !== w || ch !== h) {
      w = cw; h = ch;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      build();
    }
    return true;
  };

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST);

  return {
    draw(intro, assemble) {
      if (!resize()) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uT, 0.22 * intro + 0.78 * assemble);
      gl.uniform1f(uIntro, intro);
      gl.uniform2f(uSize, w, h);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
