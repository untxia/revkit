import type { APIRoute } from 'astro';

export const prerender = true;
export const GET: APIRoute = ({ site }) =>
  new Response(['User-agent: *', 'Disallow: /api/', site && `Sitemap: ${new URL('sitemap-index.xml', site).href}`].filter(Boolean).join('\n') + '\n');
