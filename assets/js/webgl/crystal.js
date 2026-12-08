/* Kristal 3D: bipiramida segi lima. Tiap sila memiliki satu baji (2 sisi segitiga)
   yang bergeser keluar dan membesar sesuai porsi pilihanmu. */

const R = 1;      // jari-jari lingkar tengah
const H = 1.55;   // tinggi puncak

export async function createCrystal(canvas, opts) {
  const o = opts || {};
  const reduced = !!o.reducedMotion;

  let THREE;
  try {
    THREE = await import('three');
  } catch (e) {
    return null;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas, antialias: true, alpha: true, powerPreference: 'low-power'
    });
  } catch (e) {
    return null;
  }
  if (!renderer.getContext()) return null;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0, 0.9, 6);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.2);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.35);
  rim.position.set(-4, -2, -3);
  scene.add(rim);

  const group = new THREE.Group();
  group.rotation.x = 0.32;
  group.rotation.y = 0.4;
  scene.add(group);

  /* ---------- Geometri ---------- */
  const top = new THREE.Vector3(0, H, 0);
  const bottom = new THREE.Vector3(0, -H, 0);
  const ring = [];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
    ring.push(new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R));
  }

  const wedges = [];
  for (let i = 0; i < 5; i++) {
    const p0 = ring[i];
    const p1 = ring[(i + 1) % 5];
    const verts = [top, p0, p1, bottom, p1, p0];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(
      verts.flatMap(function (p) { return [p.x, p.y, p.z]; }), 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff, flatShading: true, roughness: 0.38, metalness: 0.12, side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0x000000 })
    );
    mesh.add(edges);
    group.add(mesh);

    wedges.push({
      mesh: mesh, mat: mat, edges: edges,
      dir: p0.clone().add(p1).normalize()
    });
  }

  /* ---------- Warna dari token CSS ---------- */
  function cssColor(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    try { return new THREE.Color(v || fallback); } catch (e) { return new THREE.Color(fallback); }
  }

  let needsRender = true;

  function refreshColors() {
    const ink = cssColor('--color-ink', 'black');
    wedges.forEach(function (w, i) {
      const c = cssColor('--sila-' + (i + 1), 'crimson');
      w.mat.color.copy(c);
      w.mat.emissive.copy(c);
      w.edges.material.color.copy(ink);
    });
    needsRender = true;
    kick();
  }

  /* ---------- Animasi ---------- */
  const target = [0.3, 0.3, 0.3, 0.3, 0.3];
  const current = [0.3, 0.3, 0.3, 0.3, 0.3];
  if (o.initialShares) {
    for (let i = 0; i < 5; i++) {
      const v = Number(o.initialShares[i]);
      target[i] = current[i] = isNaN(v) ? 0.3 : Math.max(0, Math.min(1, v));
    }
  }

  let raf = 0;
  let running = false;
  let visible = true;
  let size = 0;
  let last = 0;
  let rotY = 0.4;
  let px = 0, py = 0, tx = 0, ty = 0;

  function apply() {
    wedges.forEach(function (w, i) {
      const s = current[i];
      w.mesh.position.copy(w.dir).multiplyScalar(s * 0.3);
      w.mesh.scale.setScalar(0.8 + s * 0.32);
      w.mat.emissiveIntensity = 0.04 + s * 0.42;
    });
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;

    let moving = false;
    for (let i = 0; i < 5; i++) {
      const d = target[i] - current[i];
      if (Math.abs(d) > 0.002) {
        current[i] += d * Math.min(1, dt * 5);
        moving = true;
      } else {
        current[i] = target[i];
      }
    }
    apply();

    if (!reduced) {
      rotY += dt * 0.28;
      px += (tx - px) * Math.min(1, dt * 4);
      py += (ty - py) * Math.min(1, dt * 4);
      group.rotation.y = rotY + px;
      group.rotation.x = 0.32 + py;
    }

    renderer.render(scene, camera);
    needsRender = false;

    // Mode hemat gerak: berhenti setelah animasi perpindahan selesai
    if (reduced && !moving) stopLoop();
  }

  function startLoop() {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  function kick() {
    if (visible && size > 0 && !document.hidden) startLoop();
  }

  function setShares(arr) {
    for (let i = 0; i < 5; i++) {
      const v = Number(arr && arr[i]);
      target[i] = isNaN(v) ? 0 : Math.max(0, Math.min(1, v));
    }
    needsRender = true;
    kick();
  }

  /* ---------- Ukuran, visibilitas, input ---------- */
  const ro = new ResizeObserver(function (entries) {
    const r = entries[0].contentRect;
    if (!r.width || !r.height) {
      size = 0;
      stopLoop();
      return;
    }
    size = r.width;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    needsRender = true;
    kick();
  });
  ro.observe(canvas);

  const io = new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible) kick(); else stopLoop();
  });
  io.observe(canvas);

  function onVisibility() {
    if (document.hidden) stopLoop(); else kick();
  }
  document.addEventListener('visibilitychange', onVisibility);

  const stage = canvas.parentElement;
  function onPointer(e) {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    tx = ((e.clientX - r.left) / r.width - 0.5) * 0.6;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 0.4;
  }
  function onLeave() { tx = 0; ty = 0; }
  if (!reduced && stage) {
    stage.addEventListener('pointermove', onPointer, { passive: true });
    stage.addEventListener('pointerleave', onLeave);
  }

  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    stopLoop();
    if (o.onFail) o.onFail();
  });
  canvas.addEventListener('webglcontextrestored', function () {
    needsRender = true;
    kick();
    if (o.onRestore) o.onRestore();
  });

  refreshColors();
  apply();

  function destroy() {
    stopLoop();
    ro.disconnect();
    io.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    if (stage) {
      stage.removeEventListener('pointermove', onPointer);
      stage.removeEventListener('pointerleave', onLeave);
    }
    wedges.forEach(function (w) {
      w.mesh.geometry.dispose();
      w.mat.dispose();
      w.edges.geometry.dispose();
      w.edges.material.dispose();
    });
    renderer.dispose();
  }

  return { setShares: setShares, refreshColors: refreshColors, destroy: destroy };
                   }
