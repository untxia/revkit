/*
 * Voiture transparente, entièrement dessinée par le code (reprise de la démo « Radio »).
 * C'est une forme générique : les emplacements sont indicatifs, pas ceux du modèle choisi.
 */
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide,
  EdgesGeometry, Float32BufferAttribute, Group, HemisphereLight, LineBasicMaterial, LineSegments, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Raycaster, Scene, TorusGeometry, TubeGeometry,
  Vector2, Vector3, WebGLRenderer,
} from 'three';
import { PIECES, ZONES, type Piece, type Zone } from '../lib/zones';

type Point2 = [number, number];
type Surface = (u: number, v: number) => [number, number, number];

/* ---------- Carrosserie ---------- */

/** Lit un profil à l'abscisse x, en lissant les angles. */
function lire(profil: Point2[], x: number): number {
  let somme = 0;
  for (let k = -3; k <= 3; k++) {
    const q = Math.max(profil[0][0], Math.min(profil[profil.length - 1][0], x + k * 0.035));
    let i = 1;
    while (i < profil.length - 1 && profil[i][0] < q) i++;
    const [a, b] = [profil[i - 1], profil[i]];
    somme += a[1] + ((b[1] - a[1]) * (q - a[0])) / (b[0] - a[0]);
  }
  return somme / 7;
}
const puissance = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;

const HAUT: Point2[] = [[-2, 0.86], [-1.8, 0.97], [0.7, 0.97], [1.2, 0.92], [1.7, 0.82], [2, 0.68]];
const BAS: Point2[] = [[-2, 0.3], [-1.8, 0.22], [1.7, 0.2], [2, 0.24]];
const LARGEUR: Point2[] = [[-2, 0.76], [-1.7, 0.84], [-1, 0.87], [1, 0.87], [1.6, 0.83], [2, 0.7]];
const TOIT: Point2[] = [[-1.88, 0.9], [-1.8, 1.2], [-1.6, 1.4], [-1.25, 1.48], [-0.4, 1.51], [0.2, 1.42], [1.12, 0.9]];

const caisse: Surface = (u, v) => {
  const x = -2 * Math.cos(u * Math.PI);
  const h = lire(HAUT, x);
  const b = lire(BAS, x);
  const f = Math.sqrt(1 - (1 - Math.min(1, (2 - Math.abs(x)) / 0.2)) ** 2);
  const t = v * Math.PI * 2;
  return [
    x,
    (h + b) / 2 + ((h - b) / 2) * f ** 0.6 * puissance(Math.sin(t), 0.5),
    lire(LARGEUR, x) * f ** 0.6 * puissance(Math.cos(t), 0.42),
  ];
};
const habitacle: Surface = (u, v) => {
  const x = -1.88 + 3 * u;
  const t = v * Math.PI;
  const y = 0.88 + Math.max(0, lire(TOIT, x) - 0.88) * puissance(Math.sin(t), 0.6);
  return [x, y, (0.76 - 0.3 * Math.max(0, y - 0.9) - 0.07 * Math.max(0, x)) * puissance(Math.cos(t), 0.42)];
};

function coque(f: Surface, nu: number, nv: number, pasU: number, pasV: number) {
  const points: number[] = [];
  const faces: number[] = [];
  const lignes: number[] = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) points.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j;
      const b = a + nv + 1;
      faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      if (i % pasU === 0 && j < nv) lignes.push(...f(i / nu, j / nv), ...f(i / nu, (j + 1) / nv));
      if (j % pasV === 0 && i < nu) lignes.push(...f(i / nu, j / nv), ...f((i + 1) / nu, j / nv));
    }
  const surface = new BufferGeometry();
  surface.setAttribute('position', new Float32BufferAttribute(points, 3));
  surface.setIndex(faces);
  surface.computeVertexNormals();
  const traits = new BufferGeometry();
  traits.setAttribute('position', new Float32BufferAttribute(lignes, 3));
  return { surface, traits };
}

/* ---------- Pièces ---------- */

type Ajout = (g: BufferGeometry, x: number, y: number, z: number, rx?: number, ry?: number, rz?: number) => void;
const boite = (x: number, y: number, z: number) => new BoxGeometry(x, y, z);
const cylindre = (r: number, h: number, n = 28) => new CylinderGeometry(r, r, h, n);
const Q = Math.PI / 2;
const ROUES = [[1.25, 1], [1.25, -1], [-1.25, 1], [-1.25, -1]];

const DESSINS: Record<Piece, (a: Ajout) => void> = {
  moteur(a) {
    a(boite(0.42, 0.34, 0.62), 1.22, 0.52, -0.06);
    a(boite(0.32, 0.1, 0.56), 1.22, 0.73, -0.06);
    a(boite(0.34, 0.26, 0.3), 1.18, 0.44, -0.46);
    for (let i = 0; i < 4; i++) {
      a(cylindre(0.045, 0.08, 14), 1.22, 0.8, -0.27 + i * 0.14);
      a(cylindre(0.035, 0.3, 10), 1.5, 0.64, -0.27 + i * 0.14, 0, 0, Q * 0.8);
    }
    a(cylindre(0.12, 0.05), 1.22, 0.46, 0.29, Q);
    a(cylindre(0.07, 0.05), 1.3, 0.68, 0.29, Q);
    a(boite(0.05, 0.36, 0.95), 1.74, 0.5, 0);
    a(cylindre(0.045, 2.6, 12), -0.4, 0.3, 0.12, 0, 0, Q);
    a(cylindre(0.12, 0.55, 20), -1.45, 0.34, 0.12, 0, 0, Q);
  },
  freins(a) {
    for (const [x, s] of ROUES) {
      a(cylindre(0.19, 0.03, 36), x, 0.33, s * 0.68, Q);
      a(cylindre(0.07, 0.08, 20), x, 0.33, s * 0.7, Q);
      a(boite(0.1, 0.17, 0.1), x - 0.16, 0.4, s * 0.68);
    }
    a(cylindre(0.13, 0.18, 20), 0.92, 0.8, 0.42, 0, 0, Q);
  },
  pneus(a) {
    for (const [x, s] of ROUES) {
      a(new TorusGeometry(0.26, 0.075, 14, 44), x, 0.33, s * 0.79);
      a(new TorusGeometry(0.26, 0.07, 14, 44), x, 0.33, s * 0.72);
      for (let i = 0; i < 5; i++) {
        const t = i * Math.PI * 0.4;
        a(boite(0.17, 0.035, 0.02), x + Math.cos(t) * 0.105, 0.33 + Math.sin(t) * 0.105, s * 0.84, 0, 0, t);
      }
    }
  },
  batterie(a) {
    a(boite(0.24, 0.22, 0.3), 1.38, 0.68, 0.48);
    a(cylindre(0.025, 0.06, 12), 1.38, 0.82, 0.4);
    a(cylindre(0.025, 0.06, 12), 1.38, 0.82, 0.56);
  },
  clim(a) {
    a(boite(0.3, 0.28, 0.5), 0.66, 0.74, 0);
    a(cylindre(0.11, 0.16, 24), 0.66, 0.72, -0.36, Q);
    for (const z of [-0.6, -0.12, 0.12, 0.6]) {
      const courbe = new CatmullRomCurve3([new Vector3(0.6, 0.86, z * 0.3), new Vector3(0.5, 0.94, z * 0.8), new Vector3(0.36, 0.93, z)]);
      a(new TubeGeometry(courbe, 16, 0.04, 10), 0, 0, 0);
      a(boite(0.02, 0.07, 0.13), 0.34, 0.93, z);
    }
  },
};

/* ---------- Scène ---------- */

interface Options {
  hote: HTMLElement;
  toile: HTMLCanvasElement;
  points: HTMLElement[];
  carrosserie: HTMLInputElement;
  choisir: (z: Zone) => void;
  panne: (enPanne: boolean) => void;
}

export function monter({ hote, toile, points, carrosserie, choisir, panne }: Options) {
  const rendu = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  const encre = getComputedStyle(document.documentElement).getPropertyValue('--rk-ink').trim();
  const calme = matchMedia('(prefers-reduced-motion: reduce)');

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 60);
  scene.add(new HemisphereLight('white', '#b8b8c4', 2.2));
  const soleil = new DirectionalLight('white', 2.4);
  soleil.position.set(3, 6, 4);
  scene.add(soleil);

  const verre = { transparent: true, side: DoubleSide, depthWrite: false } as const;
  const peau = new MeshStandardMaterial({ color: 'white', roughness: 0.35, metalness: 0.05, ...verre });
  const vitre = new MeshStandardMaterial({ color: '#33343c', roughness: 0.15, ...verre });
  const trait = new LineBasicMaterial({ color: encre, transparent: true });
  for (const [c, matiere] of [[coque(caisse, 96, 64, 8, 8), peau], [coque(habitacle, 80, 48, 10, 8), vitre]] as const) {
    const surface = new Mesh(c.surface, matiere);
    surface.renderOrder = 3;
    const traits = new LineSegments(c.traits, trait);
    traits.renderOrder = 4;
    scene.add(surface, traits);
  }

  const lots = PIECES.map((piece) => {
    const matiere = new MeshStandardMaterial({ color: 'white', roughness: 0.5 });
    const aretes = new LineBasicMaterial({ color: encre, transparent: true });
    const groupe = new Group();
    scene.add(groupe);
    DESSINS[piece]((geo, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new Mesh(geo, matiere);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.userData.piece = piece;
      m.add(new LineSegments(new EdgesGeometry(geo, 28), aretes));
      groupe.add(m);
    });
    return { piece, matiere, aretes, groupe };
  });

  const ombre = new Mesh(new CircleGeometry(1, 48), new MeshBasicMaterial({ color: encre, transparent: true, opacity: 0.1, depthWrite: false }));
  ombre.rotation.x = -Q;
  ombre.scale.set(2.25, 1.05, 1);
  scene.add(ombre);

  // La vue courante glisse vers la vue voulue ; rien n'est redessiné une fois arrivé.
  const cible = new Vector3(...ZONES.voiture.vue.cible);
  const vue = { tour: -0.4, hauteur: 0.26, distance: 1.1, opacite: 1, cible: cible.clone() };
  const but = { ...ZONES.voiture.vue, opacite: Number(carrosserie.value) / 100, cible: cible.clone() };
  let zone: Zone = 'voiture';
  let largeur = 1;
  let hauteur = 1;
  let image = 0;
  const v = new Vector3();

  function dessiner() {
    const demi = Math.tan((camera.fov * Math.PI) / 360);
    const d = Math.max(2.3 / (demi * camera.aspect), 1.35 / demi) * vue.distance;
    camera.position.set(
      vue.cible.x + Math.sin(vue.tour) * Math.cos(vue.hauteur) * d,
      vue.cible.y + Math.sin(vue.hauteur) * d,
      vue.cible.z + Math.cos(vue.tour) * Math.cos(vue.hauteur) * d,
    );
    camera.lookAt(vue.cible);
    peau.opacity = 0.06 + 0.94 * vue.opacite;
    vitre.opacity = 0.1 + 0.88 * vue.opacite;
    peau.depthWrite = vitre.depthWrite = vue.opacite > 0.9;
    trait.opacity = 0.42 - 0.24 * vue.opacite;
    rendu.render(scene, camera);
    for (const b of points) {
      v.set(...ZONES[b.dataset.zone as Piece].point!).project(camera);
      b.style.transform = `translate(${((v.x + 1) / 2) * largeur}px, ${((1 - v.y) / 2) * hauteur}px)`;
      b.style.visibility = zone === 'voiture' && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98 ? 'visible' : 'hidden';
    }
  }

  function avancer() {
    image = 0;
    const f = calme.matches ? 1 : 0.12;
    let reste = vue.cible.distanceTo(but.cible);
    for (const k of ['tour', 'hauteur', 'distance', 'opacite'] as const) {
      const ecart = but[k] - vue[k];
      vue[k] += ecart * f;
      reste += Math.abs(ecart);
    }
    vue.cible.lerp(but.cible, f);
    dessiner();
    if (reste > 0.002) relancer();
  }
  function relancer() {
    image ||= requestAnimationFrame(avancer);
  }

  function montrer(z: Zone) {
    zone = z;
    const { tour, hauteur: h, distance, cible: c } = ZONES[z].vue;
    // Prend le chemin le plus court autour de la voiture.
    but.tour = tour + Math.round((vue.tour - tour) / (2 * Math.PI)) * 2 * Math.PI;
    but.hauteur = h;
    but.distance = distance;
    but.cible.set(...c);
    const tout = z === 'voiture';
    for (const { piece, matiere, aretes } of lots) {
      const active = piece === z;
      matiere.color.set(active ? encre : piece === 'pneus' && tout ? '#3c3c44' : 'white');
      matiere.transparent = !active && !tout;
      matiere.opacity = active || tout ? 1 : 0.22;
      matiere.depthWrite = active || tout;
      matiere.needsUpdate = true;
      aretes.color.set(active ? 'white' : encre);
      aretes.opacity = active ? 0.55 : tout ? 0.75 : 0.18;
    }
    relancer();
  }

  new ResizeObserver(() => {
    const r = hote.getBoundingClientRect();
    if (!r.width || !r.height) return;
    largeur = r.width;
    hauteur = r.height;
    rendu.setSize(largeur, hauteur, false);
    camera.aspect = largeur / hauteur;
    // Décale la voiture vers le bas, sous son nom.
    camera.setViewOffset(largeur, hauteur, 0, -Math.round(hauteur * (largeur < 700 ? 0.1 : 0.06)), largeur, hauteur);
    dessiner();
  }).observe(hote);

  carrosserie.addEventListener('input', () => {
    but.opacite = Number(carrosserie.value) / 100;
    relancer();
  });

  let prise: { x: number; y: number; tour: number; hauteur: number; trajet: number } | null = null;
  const rayon = new Raycaster();
  toile.addEventListener('pointerdown', (e) => {
    prise = { x: e.clientX, y: e.clientY, tour: but.tour, hauteur: but.hauteur, trajet: 0 };
    toile.setPointerCapture(e.pointerId);
  });
  toile.addEventListener('pointermove', (e) => {
    if (!prise) return;
    const dx = e.clientX - prise.x;
    const dy = e.clientY - prise.y;
    prise.trajet = Math.max(prise.trajet, Math.hypot(dx, dy));
    but.tour = prise.tour - dx * 0.01;
    but.hauteur = Math.max(0.02, Math.min(1.35, prise.hauteur + dy * 0.006));
    relancer();
  });
  toile.addEventListener('pointerup', (e) => {
    // Un geste très court est un toucher, pas une rotation.
    if (prise && prise.trajet < 7) {
      const r = toile.getBoundingClientRect();
      rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
      const touche = rayon.intersectObjects(lots.map((l) => l.groupe), true).find((o) => o.object.userData.piece);
      choisir(touche ? (touche.object.userData.piece as Piece) : 'voiture');
    }
    prise = null;
  });
  toile.addEventListener('pointercancel', () => { prise = null; });
  toile.addEventListener('keydown', (e) => {
    const pas = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key];
    if (!pas) return;
    but.tour += pas;
    relancer();
    e.preventDefault();
  });
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); panne(true); });
  toile.addEventListener('webglcontextrestored', () => { panne(false); relancer(); });

  return { montrer };
}
