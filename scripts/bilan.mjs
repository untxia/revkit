// Ce que les gens demandent et ce que l'assistant a retenu. Lancer : npm run memoire:bilan
import pg from 'pg';
if (!process.env.DATABASE_URL) { console.error('DATABASE_URL manque dans .env'); process.exit(1); }
const base = new pg.Client({ connectionString: process.env.DATABASE_URL });
await base.connect();
const montrer = async (titre, sql) => { console.log(`\n${titre}`); console.table((await base.query(sql)).rows); };
await montrer('Demandes des 30 derniers jours', `SELECT count(*)::int AS demandes, count(*) FILTER (WHERE utile)::int AS utiles, count(*) FILTER (WHERE NOT utile)::int AS inutiles, count(*) FILTER (WHERE liens = '{}')::int AS sans_lien FROM demandes WHERE le > now() - interval '30 days'`);
await montrer('Questions sans lien trouvé ou jugées inutiles', `SELECT le::date::text AS le, left(question, 100) AS question FROM demandes WHERE liens = '{}' OR NOT utile ORDER BY demandes.le DESC LIMIT 20`);
await montrer('Ce qui sert le plus', 'SELECT left(titre, 70) AS titre, type, fois, utiles, inutiles FROM savoirs ORDER BY fois DESC LIMIT 20');
await base.end();
