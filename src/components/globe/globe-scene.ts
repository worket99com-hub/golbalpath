import {
  AdditiveBlending, AmbientLight, BackSide, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, Group, Line,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshPhongMaterial, PerspectiveCamera, Raycaster, RingGeometry,
  Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, Vector2, WebGLRenderer, DoubleSide,
} from 'three';
import geo from '../../data/geo.json';
import { arcPoints, latLonToVec3, type LatLon } from '../../lib/globe-math';

export const GLOBE_DATA = {
  origins: geo.origins as Record<string, LatLon>,
  destinations: geo.destinations as Record<string, LatLon>,
};

type Options = typeof GLOBE_DATA & { onPick: (slug: string) => void; textureUrl?: string; bordersUrl?: string };
type LonLat = [number, number];
type Borders = { borders: LonLat[][]; covered: Record<string, LonLat[][]> };

const JADE = new Color('#3DDC97');
const SAFFRON = new Color('#F4B740');
const RAD = Math.PI / 180;
const ARC_POINTS = 64;
const TRAIL = 14;

const facing = (lat: number, lon: number) => ({ x: lat * RAD, y: -lon * RAD });

/** Border lines ([lon, lat] points) as one set of segments just above the surface. */
function lines(list: LonLat[][], r: number, mat: LineBasicMaterial) {
  const pos: number[] = [];
  for (const line of list) {
    for (let i = 1; i < line.length; i++) {
      const [lon0, lat0] = line[i - 1];
      const [lon1, lat1] = line[i];
      pos.push(...latLonToVec3(lat0, lon0, r), ...latLonToVec3(lat1, lon1, r));
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  return new LineSegments(g, mat);
}

export function mountGlobe(canvas: HTMLCanvasElement, opts: Options) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 20);
  camera.position.set(0, 0, 3.75);
  const world = new Group();
  scene.add(world);

  // The Earth: NASA Blue Marble on a lit sphere. Until (or if never) the picture loads, a plain ocean blue.
  const earthMat = new MeshPhongMaterial({ color: '#123F66', shininess: 14, specular: new Color('#1d2b3a') });
  const earth = new Mesh(new SphereGeometry(1, 96, 64), earthMat);
  earth.rotation.y = -Math.PI / 2; // three's sphere UVs start at -90° longitude relative to latLonToVec3
  world.add(earth);
  scene.add(new AmbientLight(0xffffff, 0.75));
  const sun = new DirectionalLight(0xffffff, 2.4);
  sun.position.set(-2.2, 1.8, 2.8);
  scene.add(sun);
  if (opts.textureUrl) {
    new TextureLoader().load(opts.textureUrl, (tex) => {
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      earthMat.map = tex;
      earthMat.color.set('#ffffff');
      earthMat.needsUpdate = true;
    }, undefined, () => {});
  }
  if (opts.bordersUrl) {
    fetch(opts.bordersUrl).then((r) => (r.ok ? r.json() : Promise.reject())).then((b: Borders) => {
      world.add(lines(b.borders, 1.0025, new LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, depthWrite: false })));
      world.add(lines(Object.values(b.covered).flat(), 1.004, new LineBasicMaterial({ color: JADE, transparent: true, opacity: 0.95, depthWrite: false })));
    }).catch(() => {});
  }

  const atmosphere = new Mesh(
    new SphereGeometry(1.16, 64, 48),
    new ShaderMaterial({
      side: BackSide, blending: AdditiveBlending, transparent: true, depthWrite: false,
      uniforms: { tint: { value: new Color('#7DB8FF') } },
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // back faces of a larger sphere: strongest at the globe's rim, fading to nothing at the outer edge
      fragmentShader: 'uniform vec3 tint; varying vec3 vN; void main(){ float i = pow(clamp(-vN.z * 2.1, 0.0, 1.0), 2.2) * 0.85; gl_FragColor = vec4(tint, i); }',
    }),
  );
  scene.add(atmosphere);


  const arcs: { trail: BufferGeometry; offset: number; speed: number }[] = [];
  Object.values(opts.destinations).forEach((d, i) => {
    const from = opts.origins[i % 2 ? 'KHI' : 'LHE'];
    const pts = arcPoints(from, d, ARC_POINTS).flat();
    const base = new BufferGeometry();
    base.setAttribute('position', new Float32BufferAttribute(pts, 3));
    world.add(new Line(base, new LineBasicMaterial({ color: SAFFRON, transparent: true, opacity: 0.22 })));
    const trail = new BufferGeometry();
    trail.setAttribute('position', new Float32BufferAttribute(pts, 3));
    trail.setDrawRange(0, TRAIL);
    world.add(new Line(trail, new LineBasicMaterial({ color: SAFFRON, transparent: true, opacity: 0.95 })));
    arcs.push({ trail, offset: (i * 17) % ARC_POINTS, speed: 18 + (i % 3) * 5 });
  });

  for (const o of Object.values(opts.origins)) {
    const m = new Mesh(new SphereGeometry(0.016, 12, 8), new MeshBasicMaterial({ color: JADE }));
    m.position.set(...latLonToVec3(o[0], o[1], 1.004));
    world.add(m);
  }

  const hits: Mesh[] = [];
  const rings: Mesh[] = [];
  for (const [slug, d] of Object.entries(opts.destinations)) {
    const p = latLonToVec3(d[0], d[1], 1.006);
    const pin = new Mesh(new SphereGeometry(0.02, 12, 8), new MeshBasicMaterial({ color: SAFFRON }));
    pin.position.set(...p);
    world.add(pin);
    const ring = new Mesh(new RingGeometry(0.026, 0.034, 32), new MeshBasicMaterial({ color: SAFFRON, transparent: true, side: DoubleSide }));
    ring.position.set(...p);
    ring.lookAt(p[0] * 2, p[1] * 2, p[2] * 2);
    world.add(ring);
    rings.push(ring);
    const hit = new Mesh(new SphereGeometry(0.085, 8, 6), new MeshBasicMaterial({ visible: false }));
    hit.position.set(...p);
    hit.userData.slug = slug;
    world.add(hit);
    hits.push(hit);
  }

  const start = facing(28, 62);
  const target = { ...start };
  world.rotation.set(start.x, start.y, 0);
  let spin = true;

  const resize = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let dragging = false, moved = 0, lastX = 0, lastY = 0;
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; spin = false;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    lastX = e.clientX; lastY = e.clientY;
    target.y += dx * 0.006;
    target.x = Math.max(-1.1, Math.min(1.1, target.x + dy * 0.006));
  });
  canvas.addEventListener('pointerup', (e) => {
    dragging = false;
    if (moved > 6) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(hits, false)[0];
    if (hit) opts.onPick(hit.object.userData.slug as string);
  });

  let visible = true;
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) loop(); });
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });

  let raf = 0, last = performance.now(), t = 0, readySent = false;
  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    if (spin) target.y += dt * 0.12;
    world.rotation.x += (target.x - world.rotation.x) * Math.min(1, dt * 4);
    world.rotation.y += (target.y - world.rotation.y) * Math.min(1, dt * 4);
    for (const a of arcs) {
      const head = Math.floor(a.offset + t * a.speed) % (ARC_POINTS + TRAIL);
      const from = Math.max(0, head - TRAIL);
      a.trail.setDrawRange(from, Math.max(0, Math.min(head, ARC_POINTS) - from));
    }
    const pulse = 1 + 0.6 * ((t * 0.8) % 1);
    for (const ring of rings) {
      ring.scale.setScalar(pulse);
      (ring.material as MeshBasicMaterial).opacity = 1.6 - pulse;
    }
    renderer.render(scene, camera);
    if (!readySent) {
      readySent = true;
      canvas.dataset.ready = '1';
      canvas.dispatchEvent(new Event('globe:ready'));
    }
    loop();
  }
  function loop() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  loop();

  return {
    focus(slug: string) {
      const d = opts.destinations[slug];
      if (!d) return;
      const f = facing(d[0], d[1]);
      spin = false;
      target.x = f.x;
      // turn the short way round
      const turns = Math.round((world.rotation.y - f.y) / (Math.PI * 2));
      target.y = f.y + turns * Math.PI * 2;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      renderer.dispose();
    },
  };
}
