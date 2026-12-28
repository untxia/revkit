import {
  NeutralToneMapping, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, Mesh,
  MeshStandardMaterial, Path, PerspectiveCamera, PMREMGenerator, Scene, Shape, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function anneau(rExt: number, rInt: number): Shape {
  const s = new Shape();
  s.absarc(0, 0, rExt, 0, Math.PI * 2, false);
  const centre = new Path();
  centre.absarc(0, 0, rInt, 0, Math.PI * 2, true);
  s.holes.push(centre);
  return s;
}

function percer(s: Shape, rayon: number, angle: number, r: number) {
  const trou = new Path();
  trou.absarc(Math.cos(angle) * rayon, Math.sin(angle) * rayon, r, 0, Math.PI * 2, true);
  s.holes.push(trou);
}

export function monter(hote: HTMLElement) {
  const rendu = new WebGLRenderer({ antialias: true, alpha: true });
  const css = getComputedStyle(document.documentElement);
  const teinte = (n: string) => css.getPropertyValue(`--rk-${n}`).trim();

  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  rendu.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const soleil = new DirectionalLight('#ffffff', 1.5);
  soleil.position.set(-3, 4, 5);
  scene.add(soleil);
  const camera = new PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.z = 9.2;

  const acier = new MeshStandardMaterial({ color: '#aeb7c4', metalness: 0.95, roughness: 0.3 });
  const fonte = new MeshStandardMaterial({ color: '#20242c', metalness: 0.7, roughness: 0.5 });
  const peinture = new MeshStandardMaterial({ color: teinte('accent'), metalness: 0, roughness: 0.4, envMapIntensity: 0.55 });

  const ensemble = new Group();
  const rotor = new Group();
  ensemble.add(rotor);
  scene.add(ensemble);

  // Deux pistes percées, séparées par les ailettes de ventilation.
  const piste = anneau(2, 1.12);
  for (let i = 0; i < 48; i++) percer(piste, 1.3 + (i % 4) * 0.17, (i / 48) * Math.PI * 2, 0.042);
  const geoPiste = new ExtrudeGeometry(piste, { depth: 0.09, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 72 });
  for (const z of [0.1, -0.19]) {
    const m = new Mesh(geoPiste, acier);
    m.position.z = z;
    rotor.add(m);
  }
  const ailette = new ExtrudeGeometry(new Shape().moveTo(1.16, -0.02).lineTo(1.95, -0.02).lineTo(1.95, 0.02).lineTo(1.16, 0.02), { depth: 0.2, bevelEnabled: false });
  for (let i = 0; i < 40; i++) {
    const m = new Mesh(ailette, fonte);
    m.position.z = -0.1;
    m.rotation.z = (i / 40) * Math.PI * 2;
    rotor.add(m);
  }

  // Bol central, avec cinq trous de goujon.
  const bol = anneau(1.14, 0.36);
  for (let i = 0; i < 5; i++) percer(bol, 0.7, (i / 5) * Math.PI * 2, 0.085);
  const mBol = new Mesh(new ExtrudeGeometry(bol, { depth: 0.36, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 64 }), fonte);
  mBol.position.z = 0.06;
  rotor.add(mBol);
  const vis = new CylinderGeometry(0.05, 0.05, 0.06, 6).rotateX(Math.PI / 2);
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * Math.PI * 2;
    const m = new Mesh(vis, acier);
    m.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0.48);
    rotor.add(m);
  }

  // Étrier : deux flasques et un pont, à cheval sur le bord du disque.
  const etrier = new Group();
  const arc = (r1: number, r2: number, demi: number) => {
    const s = new Shape();
    s.absarc(0, 0, r2, -demi, demi, false);
    s.absarc(0, 0, r1, demi, -demi, true);
    s.closePath();
    return s;
  };
  const biseau = { bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 32 };
  const flasque = new ExtrudeGeometry(arc(1.28, 2.16, 0.46), { depth: 0.24, ...biseau });
  for (const z of [0.3, -0.54]) {
    const m = new Mesh(flasque, peinture);
    m.position.z = z;
    etrier.add(m);
  }
  const pont = new Mesh(new ExtrudeGeometry(arc(2.07, 2.24, 0.4), { depth: 0.8, ...biseau }), peinture);
  pont.position.z = -0.4;
  etrier.add(pont);
  const piston = new CylinderGeometry(0.17, 0.17, 0.08, 32).rotateX(Math.PI / 2);
  for (const a of [-0.25, 0, 0.25]) {
    const m = new Mesh(piston, fonte);
    m.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0.6);
    etrier.add(m);
  }
  etrier.rotation.z = 0.62;
  ensemble.add(etrier);
  ensemble.rotation.set(-0.2, -0.6, 0);

  const toile = rendu.domElement;
  toile.className = 'absolute inset-0 size-full cursor-grab active:cursor-grabbing';
  hote.append(toile);
  hote.querySelector('svg')?.classList.add('opacity-0');

  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const dessiner = () => rendu.render(scene, camera);
  new ResizeObserver(() => {
    rendu.setSize(hote.clientWidth, hote.clientHeight, false);
    dessiner();
  }).observe(hote);

  // On tourne la pièce au doigt ; le disque continue sur son élan.
  let elan = 0;
  let dernierX: number | null = null;
  toile.addEventListener('pointerdown', (e) => { dernierX = e.clientX; toile.setPointerCapture(e.pointerId); });
  toile.addEventListener('pointermove', (e) => {
    if (dernierX === null) return;
    const dx = e.clientX - dernierX;
    dernierX = e.clientX;
    ensemble.rotation.y = Math.max(-1.1, Math.min(1.1, ensemble.rotation.y + dx * 0.006));
    elan = dx * 0.25;
    if (calme.matches) dessiner();
  });
  const lacher = () => { dernierX = null; };
  toile.addEventListener('pointerup', lacher);
  toile.addEventListener('pointercancel', lacher);

  let visible = true;
  let avant = 0;
  const boucle = (t: number) => {
    const dt = Math.min((t - avant) / 1000, 0.05);
    avant = t;
    elan *= Math.exp(-1.5 * dt);
    rotor.rotation.z -= (0.35 + elan) * dt;
    dessiner();
  };
  const regler = () => {
    const tourne = visible && !document.hidden && !calme.matches;
    rendu.setAnimationLoop(tourne ? boucle : null);
    if (!tourne) dessiner();
  };
  new IntersectionObserver(([v]) => { visible = v.isIntersecting; regler(); }).observe(hote);
  document.addEventListener('visibilitychange', regler);
  calme.addEventListener('change', regler);
}
