// Endereço público temporário para um vídeo, fora do Facebook (o Instagram baixa o arquivo por ele).
// Usa os "Releases" do próprio repositório da Central: sobe o arquivo com nome aleatório, entrega o link e apaga logo depois de publicar.
// Precisa de GH_TOKEN e "contents: write" no notificar.yml. Sem isso, disponivel() devolve false e o robô segue pelos outros caminhos.
const crypto = require('crypto');
const TAG = 'midia-temporaria';
const REPO = () => String(process.env.GITHUB_REPOSITORY || '').trim();
const TOK = () => String(process.env.GH_TOKEN || '').trim();
const API = () => `https://api.github.com/repos/${REPO()}`;
const cab = (o) => Object.assign({ Authorization: `Bearer ${TOK()}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'central-robo' }, o || {});
const disponivel = () => !!(REPO() && TOK());

async function gh(url, op) {
  const r = await fetch(url, Object.assign({}, op, { headers: cab(op && op.headers) }));
  if (r.status === 204) return {};
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(`GitHub ${r.status}: ${String(j.message || '').slice(0, 120)}`); e.status = r.status; throw e; }
  return j;
}

let pasta = null; // a mesma para todos os vídeos da rodada (até 3 posts rodam ao mesmo tempo)
function abrirPasta() {
  if (!pasta) pasta = (async () => {
    let rel;
    try { rel = await gh(`${API()}/releases/tags/${TAG}`); }
    catch (e) {
      if (e.status !== 404) throw e;
      rel = await gh(`${API()}/releases`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tag_name: TAG, name: 'Mídia temporária do robô', body: 'Usado pelo robô de postagens. Os arquivos são apagados sozinhos.', prerelease: true, make_latest: 'false' }) });
    }
    // sobras de uma rodada interrompida
    for (const x of rel.assets || []) if (Date.now() - new Date(x.created_at).getTime() > 2 * 3600e3) await apagar(x.id);
    return rel;
  })().catch((e) => { pasta = null; throw e; });
  return pasta;
}
async function apagar(id) { try { await gh(`${API()}/releases/assets/${id}`, { method: 'DELETE' }); } catch (e) { console.error('Hospedagem temporária (apagar):', e.message); } }

// Sobe e devolve { url, apagar }. O endereço é conferido antes, sem login, do mesmo jeito que o Instagram vai abrir.
async function subir(buf, mime) {
  const rel = await abrirPasta();
  const nome = `v-${crypto.randomBytes(12).toString('hex')}.mp4`;
  const a = await gh(`https://uploads.github.com/repos/${REPO()}/releases/${rel.id}/assets?name=${nome}`, { method: 'POST', headers: { 'Content-Type': mime || 'video/mp4' }, body: buf });
  try {
    // o link do GitHub redireciona para o arquivo: entrega já o endereço final
    const r = await fetch(a.browser_download_url, { redirect: 'manual' });
    const url = r.headers.get('location') || a.browser_download_url;
    const t = await fetch(url, { headers: { Range: 'bytes=0-1023' } });
    if (!t.ok) throw new Error(`o endereço público respondeu ${t.status}`);
    await t.arrayBuffer().catch(() => {});
    return { url, apagar: () => apagar(a.id) };
  } catch (e) { await apagar(a.id); throw e; }
}
module.exports = { disponivel, subir };
