"""Relève la couleur de chaque voiture découpée (teinte OKLCH, 0 à 360) et l'ajoute à src/masques.json. Rien pour une voiture grise, noire ou blanche.

À lancer après detourer.py, avec le même Python.
"""
import json
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image

from detourer import CADRES, MASQUES, fiches, telecharger


def teinte(src: str, slug: str):
    m = Image.open(MASQUES / f'{slug}.webp').convert('L').resize((192, 128))
    p = np.asarray(Image.open(telecharger(src)).convert('RGB').resize((192, 128)), dtype=np.float64)[np.asarray(m) > 230] / 255
    if not len(p):
        return None
    lin = np.where(p <= 0.04045, p / 12.92, ((p + 0.055) / 1.055) ** 2.4)
    lms = np.cbrt(lin @ np.array([[0.4122214708, 0.2119034982, 0.0883024619], [0.5363325363, 0.6806995451, 0.2817188376], [0.0514459929, 0.1073969566, 0.6299787005]]))
    a = lms @ [1.9779984951, -2.428592205, 0.4505937099]
    b = lms @ [0.0259040371, 0.7827717662, -0.808675766]
    c = np.hypot(a, b)
    vif = c > 0.06
    if vif.mean() < 0.16:  # phares, plaque et reflets ne font pas la couleur d'une voiture
        return None
    h = np.degrees(np.arctan2(b, a)) % 360
    cases = np.bincount((h[vif] // 15).astype(int), weights=c[vif], minlength=24)
    k = int(cases.argmax())
    # La couleur est à cheval sur les cases voisines : on moyenne autour de la plus remplie.
    pres = vif & (np.abs((h - (k * 15 + 7.5) + 180) % 360 - 180) < 22.5)
    if pres.mean() < 0.12:
        return None
    return round(float(np.degrees(np.arctan2((b * pres).sum(), (a * pres).sum())) % 360)) % 360


def main():
    cadres = json.loads(CADRES.read_text('utf-8'))
    photos = dict(fiches())
    with ThreadPoolExecutor(8) as x:
        for slug, t in zip(cadres, x.map(lambda s: teinte(photos[s], s), cadres)):
            cadres[slug].pop('teinte', None)
            if t is not None:
                cadres[slug]['teinte'] = t
    CADRES.write_text(json.dumps(cadres, separators=(',', ':')).replace('},', '},\n') + '\n', 'utf-8')
    print(len(cadres), 'voitures,', sum('teinte' in c for c in cadres.values()), 'colorées')


if __name__ == '__main__':
    main()
