"""Découpe la voiture de chaque photo : public/masques/<fiche>.webp (blanc = voiture) et src/masques.json (cadre de la voiture).

Installation, une seule fois, hors du projet :
  py -3.12 -m venv %LOCALAPPDATA%/revkit-detourage
  %LOCALAPPDATA%/revkit-detourage/Scripts/pip install rembg "onnxruntime-gpu[cuda,cudnn]" pillow scipy
Lancement, depuis la racine : %LOCALAPPDATA%/revkit-detourage/Scripts/python scripts/catalogue/detourer.py [fiche…]
Reprend où il s'est arrêté. Une découpe douteuse est écartée : la fiche garde alors sa photo entière, avec le nom devant.
Modèle BiRefNet (licence MIT), rembg (licence MIT).
"""
import hashlib
import json
import queue
import sys
import threading
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
import onnxruntime
from rembg import new_session
from scipy import ndimage

RACINE = Path(__file__).resolve().parents[2]
CACHE = RACINE / '.cache' / 'photos'
MASQUES = RACINE / 'public' / 'masques'
CADRES = RACINE / 'src' / 'masques.json'
# Découpes jugées à l'œil : { fiche: raison du refus }, ou { fiche: [[x, y]…] } pour effacer une zone (parts de la photo).
REFUSES = RACINE / 'scripts/catalogue/masques_refuses.json'
ECARTES = RACINE / '.cache' / 'masques-ecartes.json'
LARGEUR = 960


def fiches():
    """Voitures de l'accueil, puis de la plus récente à la plus ancienne."""
    accueil = (RACINE / 'src/lib/vitrine.ts').read_text('utf-8')
    liste = sorted(_fiches(), key=lambda x: (f"'{x[0]}'" not in accueil, -x[2]))
    return [x[:2] for x in liste]


def _fiches():
    for f in sorted((RACINE / 'src/catalogue').glob('*.json')):
        for m in json.loads(f.read_text('utf-8'))['modeles']:
            if m.get('photo'):
                yield m['slug'], m['photo']['src'], m['debut']
    for f in sorted((RACINE / 'src/content/modeles').glob('*.json')):
        m = json.loads(f.read_text('utf-8'))
        if m.get('photo'):
            yield f.stem, m['photo']['src'], 9999


def telecharger(src: str) -> Path:
    cible = CACHE / hashlib.sha1(src.encode()).hexdigest()
    if cible.exists():
        return cible
    for essai in range(5):
        try:
            r = urllib.request.Request(src, headers={'User-Agent': 'vehicle-catalogue-script/1.0'})
            cible.write_bytes(urllib.request.urlopen(r, timeout=40).read())
            time.sleep(0.5)  # Wikimedia limite les demandes trop rapprochées.
            return cible
        except urllib.error.HTTPError as e:
            if e.code != 429 and e.code < 500:
                raise
            time.sleep(max(int(e.headers.get('Retry-After') or 0), 10 * (essai + 1)))
        except OSError:
            time.sleep(5 * (essai + 1))
    raise RuntimeError('photo impossible à télécharger')


def controler(alpha: np.ndarray):
    """Garde la plus grande forme. Renvoie (masque, cadre, défaut)."""
    h, l = alpha.shape
    zones, n = ndimage.label(alpha > 0.5)
    if not n:
        return None, None, 'rien trouvé'
    tailles = np.bincount(zones.ravel())[1:]
    k = int(tailles.argmax()) + 1
    forme = zones == k
    ys, xs = np.nonzero(forme)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    cadre = [round(float(v), 4) for v in (x0 / l, y0 / h, x1 / l, y1 / h)]
    defaut = None
    if tailles.sum() - tailles[k - 1] > 0.12 * tailles[k - 1]:
        defaut = 'plusieurs formes'
    elif (x1 - x0) < 0.45 * l:
        defaut = 'trop petite'
    elif not 1.15 < (x1 - x0) / (y1 - y0) < 4.2:
        defaut = 'forme inhabituelle'
    elif forme.sum() < 0.5 * (x1 - x0) * (y1 - y0):
        defaut = 'forme trouée'
    elif max(forme[:, :2].any(1).mean(), forme[:, -2:].any(1).mean()) > 0.06 or max(forme[:2].any(0).mean(), forme[-2:].any(0).mean()) > 0.08:
        defaut = 'voiture coupée par le bord'
    elif ((alpha > 0.15) & (alpha < 0.85) & ndimage.binary_dilation(forme, iterations=3)).sum() > 0.09 * forme.sum():
        defaut = 'contour flou'
    propre = np.where(ndimage.binary_dilation(forme, iterations=4), alpha, 0)
    # Une vitre ou une calandre prise pour du fond laisserait voir le décor à travers la voiture.
    trous = ndimage.binary_fill_holes(forme) & ~forme
    zt, nt = ndimage.label(trous)
    for t in range(1, nt + 1):
        z = zt == t
        if z.sum() < 0.02 * forme.sum():
            propre[ndimage.binary_dilation(z, iterations=2) & ndimage.binary_fill_holes(forme)] = 1
    return propre, cadre, defaut


def main():
    from teintes import teinte
    choix = set(sys.argv[1:])
    retouches = json.loads(REFUSES.read_text('utf-8'))
    refuses = [s for s, r in retouches.items() if isinstance(r, str)]
    for d in (CACHE, MASQUES):
        d.mkdir(parents=True, exist_ok=True)
    cadres = json.loads(CADRES.read_text('utf-8')) if CADRES.exists() else {}
    ecartes = json.loads(ECARTES.read_text('utf-8')) if ECARTES.exists() else {}
    signer = lambda src: hashlib.sha1(src.encode()).hexdigest()[:8]
    for s in refuses:
        cadres.pop(s, None)
        (MASQUES / f'{s}.webp').unlink(missing_ok=True)
    a_faire = [(s, u) for s, u in fiches() if s not in refuses and (s in choix if choix else (cadres.get(s) or ecartes.get(s) or {}).get('photo') != signer(u))]
    print(len(a_faire), 'photos à découper', flush=True)
    if not a_faire:
        CADRES.write_text(json.dumps(dict(sorted(cadres.items())), separators=(',', ':')).replace('},', '},\n') + '\n', 'utf-8')
        return
    onnxruntime.preload_dlls()  # bibliothèques NVIDIA installées avec pip
    session = new_session('birefnet-general', providers=['CUDAExecutionProvider', 'CPUExecutionProvider'])
    file = queue.Queue(maxsize=200)

    def charger():
        for s, u in a_faire:
            try:
                file.put((s, u, telecharger(u)))
            except Exception as e:
                print('ERREUR', s, e, flush=True)
        file.put(None)

    def enregistrer():
        CADRES.write_text(json.dumps(dict(sorted(cadres.items())), separators=(',', ':')).replace('},', '},\n') + '\n', 'utf-8')
        ECARTES.write_text(json.dumps(ecartes, ensure_ascii=False, indent=0), 'utf-8')

    threading.Thread(target=charger, daemon=True).start()
    debut, n = time.time(), 0
    while (x := file.get()) is not None:
        slug, src, chemin = x
        try:
            image = Image.open(chemin).convert('RGB')
            if image.width > LARGEUR:
                image = image.resize((LARGEUR, round(image.height * LARGEUR / image.width)), Image.LANCZOS)
            brut = np.array(session.predict(image)[0].convert('L'), dtype=np.float32) / 255
            if slug in retouches:
                zone = Image.new('L', image.size)
                ImageDraw.Draw(zone).polygon([(x * image.width, y * image.height) for x, y in retouches[slug]], fill=1)
                brut[np.asarray(zone.resize((brut.shape[1], brut.shape[0]))) > 0] = 0
            alpha, cadre, defaut = controler(brut)
        except Exception as e:
            print('ERREUR', slug, repr(e)[:200], flush=True)
            continue
        cadres.pop(slug, None)
        ecartes.pop(slug, None)
        if defaut:
            ecartes[slug] = {'photo': signer(src), 'defaut': defaut}
            (MASQUES / f'{slug}.webp').unlink(missing_ok=True)
        else:
            Image.fromarray((np.clip(alpha, 0, 1) * 255).astype(np.uint8)).save(MASQUES / f'{slug}.webp', quality=70, method=6)
            cadres[slug] = {'photo': signer(src), 'cadre': cadre}
            if (t := teinte(src, slug)) is not None:
                cadres[slug]['teinte'] = t
        n += 1
        if n % 100 == 0:  # chaque écriture recharge le site ouvert en local
            enregistrer()
            print(n, len(cadres), 'gardées', len(ecartes), 'écartées', round((time.time() - debut) / n, 2), 's/photo', flush=True)
    enregistrer()
    print('FIN', len(cadres), 'gardées', len(ecartes), 'écartées', flush=True)


if __name__ == '__main__':
    main()
