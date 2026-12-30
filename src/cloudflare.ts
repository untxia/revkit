import { handle } from '@astrojs/cloudflare/handler';

/** Entrée du site chez Cloudflare. Le ménage quotidien passe par la même adresse que chez Vercel. */
export default {
  fetch: handle,
  async scheduled(_: unknown, env: Parameters<typeof handle>[1] & { CRON_SECRET?: string }, ctx: Parameters<typeof handle>[2]) {
    const r = await handle(new Request('https://revkit/api/menage', { headers: { authorization: `Bearer ${env.CRON_SECRET}` } }), env, ctx);
    if (!r.ok) throw new Error(`Ménage : ${r.status}`);
  },
};
