/** Lecteur YouTube ouvert sous un bouton `data-lire`. Rien n'est chargé depuis YouTube avant ce clic. */
export function fermer(li: Element) {
  li.querySelector('[data-lecteur]')?.remove();
  li.querySelector('button')!.setAttribute('aria-expanded', 'false');
}

/** Ouvre la vidéo, ou la referme si elle est ouverte. Une seule joue à la fois parmi `toutes`. */
export function basculer(b: HTMLButtonElement, toutes: Iterable<Element>) {
  const li = b.closest('li')!;
  if (li.querySelector('[data-lecteur]')) return fermer(li);
  for (const x of toutes) fermer(x);
  b.setAttribute('aria-expanded', 'true');
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.lire}?autoplay=1&hl=fr`;
  f.title = b.dataset.titre!;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.className = 'aspect-video w-full rounded-xl bg-ink';
  const lien = document.createElement('a');
  lien.href = `https://www.youtube.com/watch?v=${b.dataset.lire}`;
  lien.rel = 'noopener';
  lien.textContent = 'Ouvrir sur YouTube';
  lien.className = 'inline-block py-2.5 text-sm font-semibold underline underline-offset-2';
  const lecteur = document.createElement('div');
  lecteur.dataset.lecteur = '';
  lecteur.className = 'mt-2.5';
  lecteur.append(f, lien);
  li.append(lecteur);
}
