// Hız ekranındaki kit, ürün fotoğrafı gibi: açık renk stüdyo zemini, yumuşak ışık kutuları, kartın altında gölge.
// three.js yalnızca bu ekrana yaklaşınca yüklenir. Model kit2.ts içinde, Doruk'un kitinin fotoğraflarına göre kuruldu.
import * as THREE from 'three';
import { buildKit2 } from './kit2';

export function kitSahne(cv: HTMLCanvasElement, still: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.96;
  // gerçek gölge yalnızca geniş ekranda: telefonda ikinci bir çizim turu demek, orada alttaki yumuşak koyuluk yeter
  const golgeli = matchMedia('(min-width: 900px)').matches;
  renderer.shadowMap.enabled = golgeli;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);

  // yansımalar için aydınlık stüdyo: açık duvarlar ve birkaç ışık kutusu. Siyah parçalar bu sayede biçim kazanır.
  {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(30, 18, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(0.55), side: THREE.BackSide })));
    // koyu masa ve iki koyu perde: metal yüzeylerde açık koyu geçişi olsun, dümdüz beyaz durmasın
    const koyu = new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(0.06), side: THREE.DoubleSide });
    const masa = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(0.16), side: THREE.DoubleSide }));
    masa.rotation.x = -Math.PI / 2;
    masa.position.y = -1.2;
    s.add(masa);
    for (const [x, z] of [[9, -9], [-5, 12]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(5, 9), koyu);
      p.position.set(x, 3, z);
      p.lookAt(0, 1, 0);
      s.add(p);
    }
    for (const [w, h, x, y, z, v] of [[14, 14, 0, 8.6, 0, 3.0], [8, 10, -11, 3.5, 5, 7.2], [8, 8, 11, 3, 3, 2.8], [16, 4, 0, 5, -12, 4.2], [10, 5, 0, 2.5, 12, 2.2]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    }
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(s, 0.035).texture;
    pm.dispose();
  }
  const kit = buildKit2(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  if (golgeli) kit.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  scene.add(kit.root);

  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -1.4;
  key.shadow.camera.right = key.shadow.camera.top = 1.4;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.radius = 5;
  key.shadow.blurSamples = 14;
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.004;
  scene.add(key, key.target);

  // zemin: görünmez, yalnızca gölgeyi taşır. Altında kartı zemine oturtan yumuşak bir koyuluk var.
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.3 }));
  zemin.rotation.x = -Math.PI / 2;
  zemin.position.y = kit.floorY;
  zemin.receiveShadow = true;
  scene.add(zemin);
  {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.75)');
    gr.addColorStop(0.5, 'rgba(0,0,0,.38)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const temas = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: golgeli ? 0.55 : 0.8 }));
    temas.rotation.x = -Math.PI / 2;
    temas.position.set(0, kit.floorY + 0.002, 0.095);
    scene.add(temas);
  }

  const TH0 = -2.62; // duruş: girişler öne ve sola bakar, ürün fotoğrafındaki gibi
  let sapma = 0; // elle çevirme
  let vth = 0;
  let last = 0;
  let touched = false;
  let W = 0;
  let H = 0;
  // yatay sürükleme çevirir. Dikey sürükleme kartı eğer, ama yalnızca farede:
  // dokunmatik ekranda dikey hareket sayfanın kendi kaydırmasıdır, ele geçirilmez.
  const PHI0 = 0.86; // duruş: kameranın düşeyle açısı
  const PHI_AZ = 0.22; // neredeyse tam üstten
  const PHI_COK = 1.4; // neredeyse yandan, zeminin altına inmez
  let egim = 0; // elle eğme
  let vph = 0;
  let px = 0;
  let py = 0;
  let down = false;
  const sinir = (x: number) => THREE.MathUtils.clamp(x, PHI_AZ - PHI0, PHI_COK - PHI0);
  cv.addEventListener('pointerdown', (e) => {
    down = true;
    px = e.clientX;
    py = e.clientY;
    touched = true;
    vth = 0;
    vph = 0;
  });
  cv.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - px;
    px = e.clientX;
    sapma -= dx * 0.008;
    vth = -dx * 0.008 * 60;
    if (e.pointerType === 'mouse') {
      const dy = e.clientY - py;
      py = e.clientY;
      egim = sinir(egim - dy * 0.006);
      vph = -dy * 0.006 * 60;
    }
  });
  const up = () => (down = false);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', up);
  const tgt = new THREE.Vector3(0, kit.floorY + 0.16, 0.06);

  return {
    draw(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      if (w !== W || h !== H) {
        W = w;
        H = h;
        renderer.setSize(W, H, false);
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
      }
      if (!down) {
        sapma += vth * dt;
        vth *= Math.exp(-dt * 4);
        egim = sinir(egim + vph * dt);
        vph *= Math.exp(-dt * 4);
      }
      // dokunulmadıkça kart duruş açısının çevresinde çok yavaş salınır
      const sal = touched || still ? 0 : Math.sin(now / 4200) * 0.2;
      const theta = TH0 + sapma + sal;
      if (!still) kit.rotor.rotation.y -= 14 * dt;
      const vf = THREE.MathUtils.degToRad(camera.fov);
      const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      const dist = (0.74 / Math.sin(Math.min(vf * 0.8, hf * 0.9) / 2)) * 0.9;
      const phi = PHI0 + egim;
      camera.position.set(tgt.x + dist * Math.sin(phi) * Math.sin(theta), tgt.y + dist * Math.cos(phi), tgt.z + dist * Math.sin(phi) * Math.cos(theta));
      camera.lookAt(tgt);
      // ışık kamerayla birlikte döner: parlak yansımalar ve gölge hep aynı yanda kalır
      const turn = theta - TH0;
      scene.environmentRotation.y = turn;
      const cs = Math.cos(turn);
      const sn = Math.sin(turn);
      key.position.set(tgt.x + 2.6 * cs + -2.2 * sn, tgt.y + 5.2, tgt.z - 2.6 * sn + -2.2 * cs);
      key.target.position.copy(tgt);
      renderer.render(scene, camera);
    },
  };
}
