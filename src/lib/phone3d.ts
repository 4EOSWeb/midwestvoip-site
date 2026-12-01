import {
  ACESFilmicToneMapping,
  BoxGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  DirectionalLight,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface Phone3DOptions {
  onFirstFrame: () => void;
  onLost: () => void;
}

export interface Phone3DController {
  rotate: (direction: -1 | 1) => void;
  reset: () => void;
  setPaused: (paused: boolean) => void;
  setLcd: (lines: [string, string]) => void;
  setKey: (key: number) => void;
  setProgress: (progress: number) => void;
  dispose: () => void;
}

const DEG = Math.PI / 180;
const YAW_LIMIT = 35 * DEG;
const PITCH_LIMIT = 10 * DEG;
const KEY_COUNT = 5;

function drawLcd(canvas: HTMLCanvasElement, lines: [string, string]) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const family = getComputedStyle(document.body).fontFamily;
  ctx.fillStyle = '#0d131d';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1b2433';
  ctx.fillRect(0, 0, w, 40);
  ctx.fillStyle = '#c9d1de';
  ctx.font = `600 20px ${family}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('Midwest VoIP', 16, 21);
  ctx.textAlign = 'right';
  ctx.fillText(
    new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    w - 16,
    21,
  );
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2f5fa';
  ctx.font = `700 40px ${family}`;
  ctx.fillText(lines[0], 24, 120, w - 48);
  ctx.fillStyle = '#35d07f';
  ctx.beginPath();
  ctx.arc(32, 188, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9d1de';
  ctx.font = `500 30px ${family}`;
  ctx.fillText(lines[1], 54, 188, w - 80);
}

function shadowTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
    g.addColorStop(0, 'rgba(6,10,18,0.55)');
    g.addColorStop(1, 'rgba(6,10,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new CanvasTexture(c);
}

export function createPhone3D(host: HTMLElement, opts: Phone3DOptions): Phone3DController {
  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'phone3d__canvas';
  host.appendChild(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envTarget = pmrem.fromScene(envScene, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.55;

  const camera = new PerspectiveCamera(28, 1, 0.1, 60);
  camera.position.set(0, 4.2, 15.5);
  camera.lookAt(0, -0.1, 0);

  const key = new DirectionalLight(0xfff4e6, 2.2);
  key.position.set(3.5, 7, 5);
  const rim = new DirectionalLight(0x9fc1ff, 1.3);
  rim.position.set(-5, 3, -4);
  scene.add(key, rim);

  const disposables: { dispose: () => void }[] = [envTarget, pmrem];
  const own = <T extends BufferGeometry | Material | Texture>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const body = own(new MeshStandardMaterial({ color: 0x2b3548, roughness: 0.52, metalness: 0.08 }));
  const dark = own(new MeshStandardMaterial({ color: 0x131a26, roughness: 0.35, metalness: 0.1 }));
  const keyCap = own(new MeshStandardMaterial({ color: 0x3a465c, roughness: 0.5 }));
  const strip = own(new MeshStandardMaterial({ color: 0xc9d1de, roughness: 0.7 }));
  const plinthMat = own(new MeshStandardMaterial({ color: 0x1a2231, roughness: 0.6 }));

  const root = new Group();
  scene.add(root);

  const plinth = new Mesh(own(new RoundedBoxGeometry(8.2, 0.3, 5.2, 3, 0.14)), plinthMat);
  plinth.position.y = -0.95;
  root.add(plinth);

  const shadow = new Mesh(
    own(new PlaneGeometry(10, 7)),
    own(new MeshBasicMaterial({ map: own(shadowTexture()), transparent: true, depthWrite: false })),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.79;
  root.add(shadow);

  const phone = new Group();
  phone.position.y = -0.3;
  root.add(phone);

  const foot = new Mesh(own(new RoundedBoxGeometry(5.6, 0.5, 3.2, 3, 0.12)), body);
  foot.position.set(0, -0.15, 0.2);
  phone.add(foot);

  const deck = new Group();
  deck.rotation.x = 0.34;
  deck.position.set(0, 0.25, 0);
  phone.add(deck);

  const deckBody = new Mesh(own(new RoundedBoxGeometry(6.2, 0.45, 3.9, 4, 0.16)), body);
  deck.add(deckBody);
  const top = 0.225;

  const bezel = new Mesh(own(new RoundedBoxGeometry(3.0, 0.06, 1.85, 2, 0.03)), dark);
  bezel.position.set(-0.7, top + 0.01, -0.62);
  deck.add(bezel);

  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 480;
  lcdCanvas.height = 272;
  let lcdLines: [string, string] = ['Midwest VoIP', 'Ready'];
  drawLcd(lcdCanvas, lcdLines);
  const lcdTexture = own(new CanvasTexture(lcdCanvas));
  lcdTexture.colorSpace = SRGBColorSpace;
  const screen = new Mesh(
    own(new PlaneGeometry(2.7, 1.53)),
    own(new MeshBasicMaterial({ map: lcdTexture, toneMapped: false })),
  );
  screen.rotation.x = -Math.PI / 2;
  screen.position.set(-0.7, top + 0.05, -0.62);
  deck.add(screen);

  const lamps: MeshStandardMaterial[] = [];
  const capGeo = own(new RoundedBoxGeometry(0.62, 0.08, 0.3, 2, 0.03));
  const stripGeo = own(new BoxGeometry(0.5, 0.02, 0.1));
  const lampGeo = own(new SphereGeometry(0.075, 16, 12));
  for (let i = 0; i < KEY_COUNT; i += 1) {
    const z = -1.35 + i * 0.4;
    const cap = new Mesh(capGeo, keyCap);
    cap.position.set(2.25, top + 0.04, z);
    deck.add(cap);
    const label = new Mesh(stripGeo, strip);
    label.position.set(2.25, top + 0.09, z);
    deck.add(label);
    const lamp = own(
      new MeshStandardMaterial({
        color: 0x2c3647,
        emissive: new Color(0x35d07f),
        emissiveIntensity: 0,
      }),
    );
    lamps.push(lamp);
    const bulb = new Mesh(lampGeo, lamp);
    bulb.scale.y = 0.5;
    bulb.position.set(1.7, top + 0.07, z);
    deck.add(bulb);
  }

  const pad = new InstancedMesh(own(new RoundedBoxGeometry(0.36, 0.08, 0.24, 2, 0.03)), keyCap, 12);
  const dummy = new Object3D();
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      dummy.position.set(-1.45 + c * 0.5, top + 0.04, 0.78 + r * 0.31);
      dummy.updateMatrix();
      pad.setMatrixAt(r * 3 + c, dummy.matrix);
    }
  }
  deck.add(pad);

  const grille = new InstancedMesh(own(new BoxGeometry(0.9, 0.02, 0.05)), dark, 4);
  for (let i = 0; i < 4; i += 1) {
    dummy.position.set(1.95, top + 0.012, 0.85 + i * 0.16);
    dummy.updateMatrix();
    grille.setMatrixAt(i, dummy.matrix);
  }
  deck.add(grille);

  const handset = new Group();
  handset.position.set(-2.55, top + 0.35, 0.1);
  const grip = new Mesh(own(new CapsuleGeometry(0.26, 2.2, 6, 16)), dark);
  grip.rotation.x = Math.PI / 2;
  handset.add(grip);
  const earGeo = own(new RoundedBoxGeometry(0.62, 0.52, 0.78, 3, 0.2));
  const ear = new Mesh(earGeo, dark);
  ear.position.set(0, 0.02, -1.45);
  const mouth = new Mesh(earGeo, dark);
  mouth.position.set(0, 0.02, 1.45);
  handset.add(ear, mouth);
  deck.add(handset);

  let width = 0;
  let height = 0;
  const resize = () => {
    const r = host.getBoundingClientRect();
    if (r.width === width && r.height === height) return;
    width = r.width;
    height = r.height;
    if (width < 1 || height < 1) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1.1 ? 28 * (1.1 / camera.aspect) ** 0.6 : 28;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const limit = (v: number, max: number) => MathUtils.clamp(v, -max, max);
  const clampYaw = (v: number) => limit(v, YAW_LIMIT);

  let yawOff = 0;
  let pitchOff = 0;
  let lastInteract = 0;
  let paused = false;
  let progress = 0;
  let visible = true;
  let raf = 0;
  let firstFrame = false;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let disposed = false;

  const onDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    lastInteract = performance.now();
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    yawOff = clampYaw(yawOff + (e.clientX - lastX) * 0.007);
    pitchOff = limit(pitchOff + (e.clientY - lastY) * 0.004, PITCH_LIMIT);
    lastX = e.clientX;
    lastY = e.clientY;
    lastInteract = performance.now();
  };
  const onUp = (e: PointerEvent) => {
    dragging = false;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  const onLost = (e: Event) => {
    e.preventDefault();
    opts.onLost();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  const frame = (now: number) => {
    raf = 0;
    if (disposed || !visible || document.visibilityState === 'hidden') return;
    if (!dragging && now - lastInteract > 2000) {
      yawOff += (0 - yawOff) * 0.06;
      pitchOff += (0 - pitchOff) * 0.06;
    }
    const sceneYaw = (-18 + 14 * progress) * DEG;
    const sway = paused ? 0 : Math.sin(now / 1700) * 1.5 * DEG;
    root.rotation.y = sceneYaw + yawOff + sway;
    root.rotation.x = 0.1 + pitchOff + (paused ? 0 : Math.sin(now / 2300) * 0.4 * DEG);
    root.position.y = -progress * 0.1;
    renderer.render(scene, camera);
    if (!firstFrame) {
      firstFrame = true;
      opts.onFirstFrame();
    }
    raf = requestAnimationFrame(frame);
  };
  const start = () => {
    if (!raf && !disposed) raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) start();
    else stop();
  });
  io.observe(host);
  const onVis = () => (document.visibilityState === 'visible' ? start() : stop());
  document.addEventListener('visibilitychange', onVis);
  const lcdTimer = window.setInterval(() => {
    drawLcd(lcdCanvas, lcdLines);
    lcdTexture.needsUpdate = true;
  }, 30_000);
  start();

  return {
    rotate: (direction) => {
      yawOff = clampYaw(yawOff + direction * 0.2);
      lastInteract = performance.now();
      start();
    },
    reset: () => {
      yawOff = 0;
      pitchOff = 0;
      start();
    },
    setPaused: (p) => {
      paused = p;
    },
    setLcd: (lines) => {
      lcdLines = lines;
      drawLcd(lcdCanvas, lines);
      lcdTexture.needsUpdate = true;
      start();
    },
    setKey: (n) => {
      lamps.forEach((lamp, i) => {
        lamp.emissiveIntensity = i + 1 === n ? 3 : i + 1 < n ? 1.1 : 0;
      });
      start();
    },
    setProgress: (p) => {
      progress = MathUtils.clamp(p, 0, 1);
      start();
    },
    dispose: () => {
      disposed = true;
      stop();
      io.disconnect();
      ro.disconnect();
      window.clearInterval(lcdTimer);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('webglcontextlost', onLost);
      disposables.forEach((d) => d.dispose());
      envScene.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
