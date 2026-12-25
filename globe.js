// The world, the red airplane, and the pictures pinned where they were taken.
import * as THREE from './vendor/three.module.min.js';

const RAD = Math.PI / 180, FOV = 30;
const RED = 0xe3342f, WHITE = 0xffffff, PETROL = 0x12343b, YELLOW = 0xffc21a;
const place = ([lat, lon], r = 1) => new THREE.Vector3(Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD)).multiplyScalar(r);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** A rounded box. (The canvas has one of its own, but not on an iPhone that stops at iOS 15.) */
const box = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const between = (a, b, t) => { const w = a.angleTo(b); if (w < 1e-4) return b.clone(); return a.clone().multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w)).addScaledVector(b, Math.sin(t * w) / Math.sin(w)); };

// How each scene frames the world: height of its centre on the screen (0 top, 1 bottom) and its radius in pixels.
// `top` and `foot` are where the words above it end and the buttons below it begin, so it stays clear of both on a short screen.
const within = (h, y, r, top, foot) => { const fits = Math.min(r, (foot - top) / 2 - 8); return [clamp(y * h, top + 8 + fits, foot - 8 - fits) / h, fits]; };
const FRAMES = {
  home: (w, h, top) => { const r = Math.min(w * 0.82, h * 0.46); return [Math.max(0.76, (top + 14 + r) / h), r]; },
  ask: (w, h, top, foot) => within(h, 0.45, Math.min(w * 0.47, h * 0.265), top, foot),
  fly: (w, h) => [0.5, Math.min(w, h) * 0.86],
  land: (w, h) => [0.5, Math.min(w, h) * 1.9],
  party: (w, h, top, foot) => within(h, 0.55, Math.min(w * 0.47, h * 0.3), top, foot),
};

export function makeGlobe(canvas, mapImage, { calm = false, room = () => [0, canvas.clientHeight] } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.autoClear = false;
  // Two layers: the world with its pins, then the airplane, which is always in front.
  const scene = new THREE.Scene(), sky = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 30), suns = [];
  for (const layer of [scene, sky]) { const sun = new THREE.DirectionalLight(0xffffff, 1.9); suns.push(sun); layer.add(new THREE.HemisphereLight(0xffffff, 0xb9d3d6, 2.1), sun); }

  // ---- the world: the map, a soft light from the upper left, a paler edge like air, and a gloss like a real globe
  const map = new THREE.Texture(mapImage); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); map.needsUpdate = true;
  const world = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
    uniforms: { map: { value: map } },
    vertexShader: 'varying vec2 u; varying vec3 n, v; void main(){ u = uv; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform sampler2D map; varying vec2 u; varying vec3 n, v;
      void main(){ vec3 N = normalize(n), V = normalize(v), L = normalize(vec3(-.55, .75, .75));
        float lit = max(dot(N, L), 0.), edge = pow(1. - max(dot(N, V), 0.), 2.6), gloss = pow(max(dot(reflect(-L, N), V), 0.), 18.);
        vec3 c = texture2D(map, u).rgb * (.58 + .62 * lit);
        c = mix(c, vec3(.62, .86, .93), edge * .62) + gloss * .10;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(world);

  const matte = (color) => new THREE.MeshLambertMaterial({ color });

  // ---- clouds: a few soft clumps drifting over everything
  const puff = new THREE.IcosahedronGeometry(1, 3), clouds = new THREE.Group();
  const heaps = [[8, -30], [-28, -20], [38, -45], [-8, 75], [30, 175], [-42, 95], [52, 30], [12, 120], [-18, -115], [44, -130], [-52, -80], [2, 22]];
  const puffs = new THREE.InstancedMesh(puff, new THREE.MeshLambertMaterial({ color: WHITE, emissive: 0x8fb3bb, emissiveIntensity: 0.35 }), heaps.length * 5), one = new THREE.Object3D();
  heaps.forEach((at, i) => { for (let j = 0; j < 5; j++) {
    const out = place(at), side = new THREE.Vector3(0, 1, 0).cross(out).normalize(), x = (j - 2) * 0.034;
    one.position.copy(out).multiplyScalar(1.1 + (j % 2) * 0.006).addScaledVector(side, x).addScaledVector(new THREE.Vector3(0, 1, 0), ((i + j) % 3 - 1) * 0.009);
    one.scale.setScalar([0.02, 0.031, 0.04, 0.033, 0.022][j]); one.updateMatrix(); puffs.setMatrixAt(i * 5 + j, one.matrix); } });
  clouds.add(puffs); scene.add(clouds);

  // ---- the airplane: nose along +z, wings along x
  const plane = new THREE.Group(), body = new THREE.Group(); plane.add(body); sky.add(plane);
  const add = (geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); body.add(m); return m; };
  const red = matte(RED), white = matte(WHITE), dark = matte(PETROL), gold = matte(YELLOW);
  const profile = [[0.012, -0.56], [0.045, -0.5], [0.075, -0.3], [0.118, -0.02], [0.13, 0.16], [0.128, 0.3], [0.112, 0.37]].map(([r, y]) => new THREE.Vector2(r, y));
  add(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(28), 24), red).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.115, 0.122, 0.09, 24), white, 0, 0, 0.4).rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(0.052, 16, 12), gold, 0, 0, 0.46);
  const glass = add(new THREE.SphereGeometry(0.088, 20, 14), dark, 0, 0.1, 0.06); glass.scale.set(0.85, 0.85, 1.5);
  const slab = (span, chord, thick) => {
    const s = new THREE.Shape(), a = span / 2, b = chord / 2, r = Math.min(b, a) * 0.95;
    s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, 0, b, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, 0, b, Math.PI / 2, Math.PI * 1.5, false);
    return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -thick / 2).rotateX(Math.PI / 2);
  };
  add(slab(1.16, 0.25, 0.03), red, 0, -0.015, 0.12);
  for (const x of [-0.4, 0.4]) add(new THREE.BoxGeometry(0.075, 0.05, 0.27), white, x, -0.015, 0.12);
  add(slab(0.46, 0.14, 0.02), red, 0, 0.02, -0.46);
  const fin = add(slab(0.26, 0.15, 0.02), white, 0, 0.1, -0.47); fin.rotation.z = Math.PI / 2;
  const spin = new THREE.Group(); spin.position.z = 0.475; body.add(spin);
  const blade = new THREE.Mesh(slab(0.44, 0.05, 0.008), dark); blade.rotation.x = Math.PI / 2; spin.add(blade);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })); disc.position.z = 0.48; body.add(disc);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x062028, transparent: true, opacity: 0.26, depthWrite: false })); scene.add(shadow);

  // ---- the dotted line behind the airplane
  const DOTS = 90, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: WHITE }), DOTS); dots.count = 0; dots.frustumCulled = false; scene.add(dots);
  const drawDots = (a, b, height) => {
    const n = clamp(Math.round(a.angleTo(b) / 0.045), 2, DOTS);
    for (let i = 0; i < n; i++) { const t = i / (n - 1); one.position.copy(between(a, b, t)).multiplyScalar(1.012 + height * Math.sin(Math.PI * t) * 0.35); one.scale.setScalar(0.0072); one.updateMatrix(); dots.setMatrixAt(i, one.matrix); }
    dots.instanceMatrix.needsUpdate = true; dots.count = 0; return n;
  };

  // ---- the pins: each is a small slide in a white mount, standing at its real spot
  const pins = new Map(), pinGroup = new THREE.Group(); scene.add(pinGroup);
  const S = 160;
  function drawPin(pin) {
    const c = pin.canvas.getContext('2d'), w = 14, tip = 20, B = S - tip - 4;
    c.clearRect(0, 0, S, S); c.fillStyle = '#fff'; box(c, (S - B) / 2, 2, B, B, 16); c.fill();
    c.beginPath(); c.moveTo(S / 2 - 16, B - 2); c.lineTo(S / 2, S - 2); c.lineTo(S / 2 + 16, B - 2); c.fill();
    const x = (S - B) / 2 + w, y = 2 + w, s = B - w * 2;
    if (pin.photo) { c.save(); box(c, x, y, s, s, 6); c.clip(); c.drawImage(pin.photo, x, y, s, s); c.restore(); }
    else { c.fillStyle = '#12343B'; c.font = "900 92px 'Frank Ruhl Libre', serif"; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = 'rtl'; const m = c.measureText(pin.ch); c.fillText(pin.ch, S / 2, y + s / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
    pin.texture.needsUpdate = true;
  }
  function pin(id, at, ch, photo) {
    let p = pins.get(id);
    if (!p) {
      const canvas2 = document.createElement('canvas'); canvas2.width = canvas2.height = S;
      const texture = new THREE.CanvasTexture(canvas2); texture.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
      sprite.center.set(0.5, 0); sprite.renderOrder = 2; sprite.position.copy(place(at, 1.004)); pinGroup.add(sprite);
      p = { canvas: canvas2, texture, sprite, grow: 1, out: place(at) }; pins.set(id, p);
    }
    p.ch = ch; p.photo = photo ?? null; drawPin(p);
    return p;
  }

  // ---- where everything is
  const eye = place([28, 20]), eyeGoal = eye.clone();       // the point of the world that faces us
  let frame = 'home', from = null, mix = 1, mixTime = 0.9;  // how it is framed, and the change under way
  let shown = [0.76, 300], turning = true, pinsWanted = 'all';
  const planeAt = place([30, -8]), heading = new THREE.Vector3(0, 0, -1);
  let trip = null, circle = 0, planeShown = true, hover = 0;

  function show(name, { time = 0.9, spin: turn = false, pins: which = 'photos' } = {}) {
    if (name !== 'fly' && name !== 'land') trip = null; // a trip left half way ends where it is
    if (frame !== name) { from = [...shown]; mix = 0; mixTime = calm ? 0.01 : time; frame = name; }
    turning = turn && !calm; pinsWanted = which;
    if (name === 'ask') { eyeGoal.copy(planeAt).normalize(); eyeGoal.y *= 0.55; eyeGoal.normalize(); } // turn to where the airplane is waiting
  }

  /** Flies there along the shortest way round the world. Resolves on landing. */
  function fly(at, secs) {
    const a = planeAt.clone().normalize(), b = place(at), far = a.angleTo(b), height = clamp(far * 0.16, 0.03, 0.24);
    const n = drawDots(a, b, height);
    let land; const done = new Promise((r) => { land = r; });
    trip = { a, b, eye: eye.clone(), t: 0, secs: calm ? 0.9 : secs, n, height, land, far };
    show('fly', { time: Math.min(1.4, secs * 0.4) });
    return done;
  }

  const up = new THREE.Vector3(), side = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  function setPlane(out, height, along, bank, size, dt) {
    up.copy(out).normalize(); heading.lerp(along, 1 - Math.exp(-dt * 9)).addScaledVector(up, -heading.dot(up)).normalize();
    side.crossVectors(up, heading).normalize(); m4.makeBasis(side, up, heading); q.setFromRotationMatrix(m4);
    plane.position.copy(up).multiplyScalar(1 + height); plane.quaternion.copy(q); plane.scale.setScalar(size); body.rotation.z = bank;
    shadow.position.copy(up).multiplyScalar(1.003); shadow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up); shadow.scale.setScalar(size * (0.42 - Math.min(0.2, height)));
  }

  let last = 0, running = false, raf = 0, W = 0, H = 0, clock = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === W && h === H)) return;
    W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h;
  }
  function tick(now) { // `real` is true time, so a trip keeps pace with the voice even on a slow phone; `dt` is capped, for gentle motion
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const real = Math.min(1, (now - last) / 1000 || 0.016), dt = Math.min(0.05, real); last = now; clock += dt; resize(); if (!W) return;

    // the airplane, on a trip or just circling
    if (trip) {
      trip.t += real; const t = clamp(trip.t / trip.secs, 0, 1), k = ease(t), here = between(trip.a, trip.b, k), next = between(trip.a, trip.b, Math.min(1, k + 0.004));
      const along = next.clone().sub(here); if (along.lengthSq() < 1e-10) along.copy(heading); else along.normalize();
      planeAt.copy(here); const lift = Math.sin(Math.PI * k);
      setPlane(here, 0.05 + trip.height * lift, along, calm ? 0 : Math.sin(clock * 2.1) * 0.09, 0.2 + 0.05 * lift, dt);
      dots.count = Math.floor(trip.n * k);
      eyeGoal.copy(between(trip.eye, trip.b, ease(clamp(t * 1.08, 0, 1)))); eye.copy(eyeGoal);
      if (t > 0.74 && frame === 'fly') show('land', { time: trip.secs * 0.26 + 0.2 });
      if (t >= 1) { const l = trip.land; trip = null; l(); }
    } else if (turning) { // a slow lap around the side of the world that faces us
      circle += dt * 0.42; const right = new THREE.Vector3().crossVectors(UP, eye).normalize(), top = new THREE.Vector3().crossVectors(eye, right);
      const spot = (c) => eye.clone().multiplyScalar(0.66).addScaledVector(right, Math.sin(c) * 0.52).addScaledVector(top, 0.3 + Math.cos(c) * 0.27).normalize();
      const here = spot(circle), along = spot(circle + 0.05).sub(here).normalize(); planeAt.copy(here); setPlane(here, 0.13, along, -0.32, 0.27, dt);
    } else { hover += dt; setPlane(planeAt, 0.07 + (calm ? 0 : Math.sin(hover * 1.7) * 0.012), heading.clone(), calm ? 0 : Math.sin(hover * 1.1) * 0.06, 0.24, dt); }
    plane.visible = shadow.visible = planeShown; spin.rotation.z += dt * 34;

    // the view
    if (turning) eyeGoal.applyAxisAngle(UP, dt * 0.09);
    if (!trip) { const near = between(eye, eyeGoal, 1 - Math.exp(-dt * 3.2)); eye.copy(near.normalize()); }
    mix = Math.min(1, mix + real / mixTime); const goal = FRAMES[frame](W, H, ...room(frame)), k = ease(mix); shown = from ? [from[0] + (goal[0] - from[0]) * k, from[1] * (goal[1] / from[1]) ** k] : goal;
    const focal = H / 2 / Math.tan((FOV / 2) * RAD), dist = Math.sqrt(1 + (focal / shown[1]) ** 2);
    const safe = eye.clone(); safe.y = clamp(safe.y, -0.93, 0.93); safe.normalize();
    camera.position.copy(safe).multiplyScalar(dist); camera.up.copy(UP); camera.lookAt(0, 0, 0); camera.setViewOffset(W, H, 0, (0.5 - shown[0]) * H, W, H);
    clouds.rotation.y += dt * 0.006; clouds.visible = frame !== 'land' || mix < 0.6;

    // pins keep one size on the screen, and tuck away as they go round the edge
    const px = (dist - 1) / focal, unit = Math.min(W / 375, H / 720); // the size of one pixel out at the surface; and how big this screen is, next to a phone
    for (const p of pins.values()) {
      p.grow = Math.min(1, p.grow + dt * 2.6); const facing = clamp((p.out.dot(safe) - 1 / dist - 0.02) * 7, 0, 1), on = pinsWanted === 'all' || p.landing || (pinsWanted === 'photos' && p.photo);
      p.size = (p.size ?? 0) + ((on ? 1 : 0) - (p.size ?? 0)) * (1 - Math.exp(-dt * 8)); const pop = p.grow < 1 ? 1 + Math.sin(p.grow * Math.PI) * 0.35 : 1;
      const s = px * (frame === 'home' ? 68 : 52) * unit * facing * p.size * pop * p.grow; p.sprite.visible = s > 0.002; p.sprite.scale.setScalar(Math.max(s, 1e-4));
    }
    camera.updateMatrixWorld(); for (const sun of suns) sun.position.set(-1.6, 2.4, 1.5).applyQuaternion(camera.quaternion);
    renderer.clear(); renderer.render(scene, camera); renderer.clearDepth(); renderer.render(sky, camera);
  }

  return {
    show, fly, pin,
    /** Stands the pin up at the spot just reached. */
    drop(id) { for (const [k, p] of pins) { p.landing = k === id; if (p.landing) { p.grow = 0; p.size = 1; } } },
    clearTrail: () => { dots.count = 0; },
    get planeAt() { return planeAt; },
    run(on) { if (on && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(tick); } else if (!on) { running = false; cancelAnimationFrame(raf); } },
  };
}
