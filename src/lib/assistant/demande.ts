import { z } from 'zod';
import { MAX_CARACTERES, MAX_MESSAGES } from './limites';

/** Une conversation : elle commence et finit par la personne, en alternance. */
export const Demande = z.object({
  messages: z
    .array(z.discriminatedUnion('role', [
      z.object({ role: z.literal('user'), content: z.string().trim().min(1).max(MAX_CARACTERES) }),
      z.object({ role: z.literal('assistant'), content: z.string().trim().min(1).max(12_000) }),
    ]))
    .min(1)
    .max(MAX_MESSAGES)
    .refine((ms) => ms.length % 2 === 1 && ms.every((m, i) => m.role === (i % 2 ? 'assistant' : 'user')), 'Ordre des messages invalide'),
});

/** Compteur en mémoire : freine les abus sur un serveur, mais repart de zéro à chaque redémarrage. */
export function creerLimite(max: number, dureeMs: number) {
  const passages = new Map<string, { n: number; fin: number }>();
  return (cle: string, maintenant = Date.now()) => {
    if (passages.size > 5000) for (const [k, p] of passages) if (p.fin <= maintenant) passages.delete(k);
    const p = passages.get(cle);
    if (!p || p.fin <= maintenant) {
      passages.set(cle, { n: 1, fin: maintenant + dureeMs });
      return true;
    }
    return ++p.n <= max;
  };
}
