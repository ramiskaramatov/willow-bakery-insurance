import {
  NeutralToneMapping, Color, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, PerspectiveCamera,
  Plane, PMREMGenerator, Raycaster, Scene, Shape, SRGBColorSpace, Texture, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * The landing mosaic as glass. Dosseman's photograph of the Soteria mosaic (CC BY-SA 4.0) is
 * printed on 30 thick, rounded glass pieces cut on a Voronoi pattern. The slab tilts towards the
 * cursor, the piece under it lifts and tips, quick movements shake the pieces near the pointer,
 * and a soft gold glow follows the cursor across the glass. `shatter()` throws every piece at the
 * viewer; the page arrives with the same flight in reverse.
 *
 * Camera: fov 30, placed so 1 world unit = 1 CSS px at z = 0.
 */

export type GlassMosaic = { shatter: () => Promise<void>; dispose: () => void };

const PIECES = 30;
const GOLD = new Color('#A77A45');

/** Small deterministic random, so the cut is the same on every visit. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

type P = [number, number];
/** A vertex plus the id of the edge that starts at it: the neighbouring seed, or -1 for the block's border. */
type V = [number, number, number];

/** Clip a convex polygon by the half-plane n·p <= c; the new edge along the line takes the id `id`. */
function clip(poly: V[], nx: number, ny: number, c: number, id: number): V[] {
  const out: V[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c;
    if (da <= 0) out.push(a);
    if ((da < 0) !== (db < 0)) {
      const t = da / (da - db);
      // Leaving the half-plane starts the cut edge; entering it continues the old edge.
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, da <= 0 ? id : a[2]]);
    }
  }
  return out;
}

/** The same value for both cells that share an edge, so a break bends the same way on both sides. */
const pairHash = (i: number, k: number) => { const a = Math.min(i, k), b = Math.max(i, k); const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * 30 Voronoi cells over the block (w × h, centred on 0), each inset by half the gap, and every
 * shared edge broken once at an uneven point, so no two pieces are alike.
 * `face` (block coordinates) is kept inside one piece: no break crosses it.
 */
function cells(w: number, h: number, gap: number, face: P, faceR: number): P[][] {
  const r = rng(977);
  const cols = w >= h ? 6 : 5, rows = Math.ceil(PIECES / cols);
  const seeds: P[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (seeds.length >= PIECES) break;
    seeds.push([((i + 0.5 + (r() - 0.5) * 0.95) / cols - 0.5) * w, ((j + 0.5 + (r() - 0.5) * 0.95) / rows - 0.5) * h]);
  }
  // One seed on her face; every other seed at least 2.6 face-radii away, so the face cell is wide enough.
  let ci = 0;
  seeds.forEach((p, k) => { if (Math.hypot(p[0] - face[0], p[1] - face[1]) < Math.hypot(seeds[ci][0] - face[0], seeds[ci][1] - face[1])) ci = k; });
  seeds[ci] = [face[0], face[1]];
  const R = faceR * 2.6;
  seeds.forEach((p, k) => {
    const dx = p[0] - face[0], dy = p[1] - face[1], d = Math.hypot(dx, dy);
    if (k !== ci && d < R) { const f = R / Math.max(d, 1); p[0] = face[0] + dx * f; p[1] = face[1] + dy * f; }
  });
  const box: V[] = [[-w / 2, -h / 2, -1], [w / 2, -h / 2, -1], [w / 2, h / 2, -1], [-w / 2, h / 2, -1]];
  const out: P[][] = [];
  seeds.forEach((s, i) => {
    let poly = box;
    seeds.forEach((o, k) => {
      if (k === i) return;
      const nx = o[0] - s[0], ny = o[1] - s[1], len = Math.hypot(nx, ny);
      const mx = (s[0] + o[0]) / 2, my = (s[1] + o[1]) / 2;
      poly = clip(poly, nx / len, ny / len, (nx * mx + ny * my) / len - gap / 2, k);
    });
    poly = clip(poly, 1, 0, w / 2 - gap / 2, -1); poly = clip(poly, -1, 0, w / 2 - gap / 2, -1);
    poly = clip(poly, 0, 1, h / 2 - gap / 2, -1); poly = clip(poly, 0, -1, h / 2 - gap / 2, -1);
    if (poly.length < 3) return;
    // Break each shared edge once: a point along it, pushed sideways the same way for both cells.
    const broken: P[] = [];
    poly.forEach((a, n) => {
      const b = poly[(n + 1) % poly.length];
      broken.push([a[0], a[1]]);
      const k = a[2], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (k < 0) {
        // The mosaic's outer edge: no ruler line, but the worn, uneven end of a real floor.
        // The edge wanders inward along a slow, smooth wave (two soft swells of different lengths),
        // easing back to the frame at each corner, so it reads as worn stone, not sharp teeth.
        const n = Math.max(3, Math.round(len / (gap * 5)));
        const ix = -(b[1] - a[1]) / len, iy = (b[0] - a[0]) / len; // inward (cells wind anticlockwise)
        const f1 = Math.max(0.5, len / (gap * 70)), f2 = f1 * 2.3, p1 = r(), p2 = r(), amp = 1.6 + r() * 1.6;
        for (let m = 1; m < n; m++) {
          const t = m / n;
          const wave = 1 + 0.55 * Math.sin(2 * Math.PI * (f1 * t + p1)) + 0.25 * Math.sin(2 * Math.PI * (f2 * t + p2));
          const d = gap * amp * wave * Math.sin(Math.PI * t) ** 0.6;
          broken.push([a[0] + (b[0] - a[0]) * t + ix * d, a[1] + (b[1] - a[1]) * t + iy * d]);
        }
        return;
      }
      if (len < gap * 6 || i === ci || k === ci) return;
      const h1 = pairHash(i, k), h2 = pairHash(k + 101, i + 101);
      const lo = Math.min(i, k), hi = Math.max(i, k);
      const ax = seeds[hi][0] - seeds[lo][0], ay = seeds[hi][1] - seeds[lo][1], al = Math.hypot(ax, ay);
      const t = 0.3 + h1 * 0.4, push = (h2 - 0.5) * 0.3 * len;
      // Along the edge, measured from the end nearer the lower seed's left, so both sides agree.
      const tx = -ay / al, ty = ax / al;
      const along = (b[0] - a[0]) * tx + (b[1] - a[1]) * ty >= 0 ? t : 1 - t;
      broken.push([a[0] + (b[0] - a[0]) * along + ax / al * push, a[1] + (b[1] - a[1]) * along + ay / al * push]);
    });
    out.push(broken);
  });
  return out;
}

function roundedShape(poly: P[], cx: number, cy: number, radius: number) {
  const s = new Shape();
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const prev = poly[(i + n - 1) % n], cur = poly[i], next = poly[(i + 1) % n];
    const l1 = Math.hypot(prev[0] - cur[0], prev[1] - cur[1]), l2 = Math.hypot(next[0] - cur[0], next[1] - cur[1]);
    const rr = Math.min(radius, l1 * 0.45, l2 * 0.45);
    const a: P = [cur[0] + (prev[0] - cur[0]) / l1 * rr, cur[1] + (prev[1] - cur[1]) / l1 * rr];
    const b: P = [cur[0] + (next[0] - cur[0]) / l2 * rr, cur[1] + (next[1] - cur[1]) / l2 * rr];
    if (i === 0) s.moveTo(a[0] - cx, a[1] - cy); else s.lineTo(a[0] - cx, a[1] - cy);
    s.quadraticCurveTo(cur[0] - cx, cur[1] - cy, b[0] - cx, b[1] - cy);
  }
  s.closePath();
  return s;
}

type Piece = {
  mesh: Mesh; cap: MeshPhysicalMaterial; c: Vector2;
  lift: number; liftV: number; tx: number; txV: number; ty: number; tyV: number;
  fly: { v: Vector3; axis: Vector3; spin: number; delay: number };
};

/** The colour of the pieces' sides: limestone, so the seams read as plaster around set tiles. Dark was '#29251F'. */
const SEAM = '#BFAE8C';

export function createGlassMosaic(host: HTMLElement, slabEl: HTMLElement, img: HTMLImageElement, focus: () => { ix: number; iy: number; x: number; y: number; faceIy: number; zoom: number }, reduce: boolean): GlassMosaic | null {
  let renderer: WebGLRenderer;
  try { renderer = new WebGLRenderer({ antialias: true, alpha: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.284; // Neutral keeps the tesserae's own colour, where ACES washed them pale
  renderer.outputColorSpace = SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.34;
  const key = new DirectionalLight(new Color('#f3efe6'), 1.4);
  key.position.set(-1, 1.2, 1.4);
  scene.add(key);

  const camera = new PerspectiveCamera(30, 1, 10, 20000);
  const tex = new Texture(img);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const slab = new Group();
  scene.add(slab);

  // The pointer, in world units on the slab plane; and the glow strength that follows it in and out.
  const glow = { pos: new Vector3(1e5, 1e5, 0), k: 0, want: 0, S: 1 };
  const injectGlow = (m: MeshPhysicalMaterial, print = false) => {
    m.customProgramCacheKey = () => (print ? 'glass-print' : 'glass-side');
    m.onBeforeCompile = sh => {
      // The old photograph is dusty: lift its colour a little so the ochres and terracottas read.
      if (print) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\ndiffuseColor.rgb = max(mix(vec3(lum), diffuseColor.rgb, 1.1), 0.0) * vec3(1.02, 0.99, 1.0);');
      sh.uniforms.uGlowPos = { value: glow.pos };
      sh.uniforms.uGlow = { value: 0 };
      sh.uniforms.uGlowR = { value: 300 };
      sh.uniforms.uGlowColor = { value: GOLD };
      (m.userData as { sh?: typeof sh }).sh = sh;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGlowWorld;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGlowWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGlowWorld;\nuniform vec3 uGlowPos;\nuniform float uGlow;\nuniform float uGlowR;\nuniform vec3 uGlowColor;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat gd = distance(vGlowWorld.xy, uGlowPos.xy) / uGlowR;\ntotalEmissiveRadiance += uGlowColor * 0.22 * uGlow * exp(-1.6 * gd * gd);');
    };
  };
  const side = new MeshPhysicalMaterial({ color: SEAM, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.12, specularIntensity: 0.7, iridescence: 0.4, iridescenceIOR: 1.3, iridescenceThicknessRange: [250, 650] });
  injectGlow(side);

  let pieces: Piece[] = [];
  let W = 0, H = 0, block = { x: 0, y: 0, w: 0, h: 0 };

  const build = () => {
    for (const p of pieces) { p.mesh.geometry.dispose(); p.cap.dispose(); slab.remove(p.mesh); }
    const S = block.w / 1100;
    glow.S = S;
    const gap = Math.max(3, 4.2 * S), depth = 14 * S;
    // Cover the block with the photograph, the roundel at its centre.
    const ia = img.naturalWidth / img.naturalHeight, ba = block.w / block.h;
    let sx = 1, sy = 1;
    if (ba > ia) sy = ba / ia; else sx = ia / ba;
    const f = focus();
    sx *= f.zoom; sy *= f.zoom;
    const ox = Math.min(0, Math.max(1 - sx, f.x - f.ix * sx)), oy = Math.min(0, Math.max(1 - sy, f.y - f.iy * sy));
    // Her face in block coordinates (y up), and its radius from the photograph's scale.
    const face: P = [((ox + f.ix * sx) - 0.5) * block.w, (0.5 - (oy + f.faceIy * sy)) * block.h];
    const faceR = 0.075 * sy * block.h;
    const r = rng(31);
    pieces = cells(block.w, block.h, gap, face, faceR).map((poly, i) => {
      const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
      const geo = new ExtrudeGeometry(roundedShape(poly, cx, cy, 12 * S), { depth, bevelEnabled: true, bevelThickness: 2.2 * S, bevelSize: 1.6 * S, bevelSegments: 3, curveSegments: 4 });
      geo.translate(0, 0, -depth);
      // Print the photograph by position: u, v from where the vertex sits in the block.
      const pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let k = 0; k < pos.count; k++) {
        const ub = (pos.getX(k) + cx) / block.w + 0.5, vb = 0.5 - (pos.getY(k) + cy) / block.h;
        uv.setXY(k, (ub - ox) / sx, 1 - (vb - oy) / sy);
      }
      uv.needsUpdate = true;
      const cap = new MeshPhysicalMaterial({ map: tex, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, specularIntensity: 0.8, iridescence: 0.3, iridescenceIOR: 1.3, iridescenceThicknessRange: [250, 650], envMapIntensity: 1, transparent: true });
      injectGlow(cap, true);
      const mesh = new Mesh(geo, [cap, side]);
      mesh.position.set(cx, cy, 0);
      mesh.userData.i = i;
      slab.add(mesh);
      const out = new Vector2(cx, cy).normalize();
      return {
        mesh, cap, c: new Vector2(cx, cy), lift: 0, liftV: 0, tx: 0, txV: 0, ty: 0, tyV: 0,
        fly: {
          v: new Vector3(out.x * (160 + r() * 260) * S, out.y * (160 + r() * 260) * S - 120 * S, (420 + r() * 380) * S),
          axis: new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), spin: 2 + r() * 1.6, delay: r() * 0.12,
        },
      };
    });
  };

  const layout = () => {
    const hr = host.getBoundingClientRect(), sr = slabEl.getBoundingClientRect();
    if (!hr.width || !hr.height || !sr.width) return false;
    const nb = { x: sr.left - hr.left, y: sr.top - hr.top, w: sr.width, h: sr.height };
    if (hr.width === W && hr.height === H && nb.w === block.w && nb.h === block.h && nb.x === block.x && nb.y === block.y) return true;
    W = hr.width; H = hr.height; block = nb;
    renderer.setSize(W, H, false);
    canvas.style.width = '100%'; canvas.style.height = '100%';
    camera.aspect = W / H;
    camera.position.set(0, 0, (H / 2) / Math.tan((15 * Math.PI) / 180));
    camera.updateProjectionMatrix();
    // World origin = page centre; the slab sits at the block's centre.
    slab.position.set(block.x + block.w / 2 - W / 2, H / 2 - (block.y + block.h / 2), 0);
    build();
    return true;
  };

  // ---- pointer: tilt, hover, shake, glow ----
  const ray = new Raycaster(), ndc = new Vector2(), plane = new Plane(new Vector3(0, 0, 1), 0), hit = new Vector3();
  let px = 0, py = 0, inside = false, hovered: Piece | null = null, lastX = 0, lastY = 0, lastT = 0;
  const tilt = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    const hr = host.getBoundingClientRect();
    px = e.clientX - hr.left; py = e.clientY - hr.top;
    inside = px >= 0 && py >= 0 && px <= hr.width && py <= hr.height;
    const now = performance.now(), dt = Math.max(8, now - lastT) / 1000;
    const vx = (e.clientX - lastX) / dt, vy = (e.clientY - lastY) / dt;
    lastX = e.clientX; lastY = e.clientY; lastT = now;
    // Shake: a quick pass nudges the pieces near the pointer; springs bring them home.
    if (!reduce && Math.hypot(vx, vy) > 300 && pieces.length) {
      const lx = px - W / 2 - slab.position.x, ly = H / 2 - py - slab.position.y;
      for (const p of pieces) {
        const d = Math.hypot(p.c.x - lx, p.c.y - ly) / (260 * glow.S);
        if (d > 1.6) continue;
        const f = Math.exp(-d * d) * 0.0009;
        p.tyV += vx * f; p.txV += vy * f; p.liftV += Math.hypot(vx, vy) * f * 40 * glow.S;
      }
    }
  };
  const onLeave = () => { inside = false; };
  window.addEventListener('pointermove', onMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);

  // ---- flight (arrive / shatter) ----
  let mode: 'arrive' | 'still' | 'shatter' = reduce ? 'still' : 'arrive', t0 = performance.now(), done: (() => void) | null = null;
  const FLY = 0.72;
  const easeInCubic = (x: number) => x * x * x;
  const easeOutBack = (x: number) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  let raf = 0, last = performance.now();
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!layout()) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const S = glow.S;

    // Global tilt, as if pressed where the pointer is; eases back when it leaves.
    const nx = inside ? px / W * 2 - 1 : 0, ny = inside ? py / H * 2 - 1 : 0;
    const a = 1 - Math.exp(-dt / 0.3);
    tilt.y += ((inside ? nx * 7 - 1.2 : 0) * Math.PI / 180 - tilt.y) * a;
    tilt.x += ((inside ? ny * 5.5 + 0.8 : 0) * Math.PI / 180 - tilt.x) * a;
    slab.rotation.set(tilt.x, tilt.y, 0);
    slab.updateMatrixWorld();

    // Pointer on the slab: what it is over, and where the glow sits.
    hovered = null;
    if (inside && mode !== 'shatter') {
      ndc.set(px / W * 2 - 1, -(py / H * 2 - 1));
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(slab.children, false);
      if (hits.length) hovered = pieces[hits[0].object.userData.i as number] ?? null;
      if (ray.ray.intersectPlane(plane, hit)) glow.pos.copy(hit);
    }
    glow.want = inside && mode !== 'shatter' ? 1 : 0;
    glow.k += (glow.want - glow.k) * (1 - Math.exp(-dt / 0.25));

    const local = slab.worldToLocal(glow.pos.clone());
    const tf = mode === 'still' ? 0 : (now - t0) / 1000;
    for (const p of pieces) {
      // Hover: lift towards the viewer and tip, the edge nearest the pointer dipping away.
      const isH = p === hovered;
      const dx = isH ? (local.x - p.c.x) / (180 * S) : 0, dy = isH ? (local.y - p.c.y) / (180 * S) : 0;
      const wantL = isH ? 50 * S : 0, wantX = isH ? Math.max(-0.24, Math.min(0.24, dy * 0.24)) : 0, wantY = isH ? Math.max(-0.24, Math.min(0.24, -dx * 0.24)) : 0;
      const k = 170, c = 19;
      p.liftV += (k * (wantL - p.lift) - c * p.liftV) * dt; p.lift += p.liftV * dt;
      p.txV += (k * (wantX - p.tx) - c * p.txV) * dt; p.tx += p.txV * dt;
      p.tyV += (k * (wantY - p.ty) - c * p.tyV) * dt; p.ty += p.tyV * dt;
      p.cap.envMapIntensity += ((isH ? 1.9 : 1) - p.cap.envMapIntensity) * Math.min(1, dt * 10);
      p.cap.iridescence += ((isH ? 0.8 : 0.3) - p.cap.iridescence) * Math.min(1, dt * 10);

      // Flight: shatter runs forward with ease-in; arrival runs the same path backwards with a soft overshoot.
      let f = 0;
      if (mode === 'shatter') f = easeInCubic(Math.min(1, Math.max(0, (tf - p.fly.delay) / FLY)));
      else if (mode === 'arrive') f = 1 - easeOutBack(Math.min(1, Math.max(0, (tf - p.fly.delay * 2) / (FLY * 1.4))));
      const ft = f * FLY;
      p.mesh.position.set(p.c.x + p.fly.v.x * ft, p.c.y + p.fly.v.y * ft - 0.5 * 900 * S * ft * ft, p.lift + p.fly.v.z * ft);
      p.mesh.rotation.set(p.tx, p.ty, 0);
      if (f !== 0) p.mesh.rotateOnAxis(p.fly.axis, p.fly.spin * f);
      p.cap.opacity = mode === 'shatter' ? 1 - Math.max(0, f - 0.6) / 0.4 : Math.min(1, 1.2 - f);
      const sh = (p.cap.userData as { sh?: { uniforms: Record<string, { value: unknown }> } }).sh;
      if (sh) { sh.uniforms.uGlow.value = glow.k; sh.uniforms.uGlowR.value = 300 * S; }
    }
    const ssh = (side.userData as { sh?: { uniforms: Record<string, { value: unknown }> } }).sh;
    if (ssh) { ssh.uniforms.uGlow.value = glow.k; ssh.uniforms.uGlowR.value = 300 * S; }

    if (mode === 'arrive' && tf > FLY * 1.4 + 0.3) mode = 'still';
    if (mode === 'shatter' && tf > FLY + 0.15 && done) { const d = done; done = null; d(); }
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return {
    shatter() {
      if (reduce) return Promise.resolve();
      mode = 'shatter'; t0 = performance.now();
      return new Promise<void>(res => { done = res; });
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      for (const p of pieces) { p.mesh.geometry.dispose(); p.cap.dispose(); }
      side.dispose(); tex.dispose(); pmrem.dispose(); renderer.dispose();
      canvas.remove();
    },
  };
}
