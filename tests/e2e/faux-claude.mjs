// Imite l'API Claude pour tester le parcours sans clé ni dépense : un appel d'outil, puis une réponse.
import { createServer } from 'node:http';
createServer((req, res) => {
  let corps = '';
  req.on('data', (d) => (corps += d));
  req.on('end', () => {
    if (req.method !== 'POST') return res.end('ok');
    const q = JSON.parse(corps);
    const evts = [];
    const ev = (type, d = {}) => evts.push(`event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`);
    const dernier = q.messages.at(-1).content;
    const question = q.messages.findLast((m) => m.role === 'user' && JSON.stringify(m.content).includes('?'));
    if (JSON.stringify(question ?? '').includes('panne')) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'panne' } }));
    }
    const resultat = Array.isArray(dernier) && dernier.find((b) => b.type === 'tool_result');
    ev('message_start', { message: { id: 'msg_1', type: 'message', role: 'assistant', model: q.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } });
    if (!resultat) {
      ev('content_block_start', { index: 0, content_block: { type: 'tool_use', id: 'toolu_1', name: 'chercher_modele', input: {} } });
      ev('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: '{"recherche":"Renault Clio"}' } });
    } else {
      const ok = JSON.stringify(resultat).includes('/modeles/renault-clio-5');
      ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
      for (const text of ok ? ['Voici la **fiche** : [Clio V](/modeles/renault-clio-5)\n\n- [Vidange](https://www.youtube.com/watch?v=5Hqz2_DW1qE)\n', '- [Lien inventé](https://exemple.invalid/x)'] : ['outil sans résultat'])
        ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text } });
    }
    ev('content_block_stop', { index: 0 });
    ev('message_delta', { delta: { stop_reason: resultat ? 'end_turn' : 'tool_use', stop_sequence: null }, usage: { output_tokens: 5 } });
    ev('message_stop');
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    res.end(evts.join(''));
  });
}).listen(4399);
