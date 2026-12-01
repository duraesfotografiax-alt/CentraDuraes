// Resultados por cliente (Instagram e Facebook): curtidas, comentários, visualizações, alcance e os posts que mais renderam.
// O app grava um pedido em "resultadosPedidos/{lojaId}" (botão "Atualizar números"); o robô busca na Meta e grava em "resultados/{lojaId}".
// Cada métrica é pedida separada: se a Meta não oferecer uma delas para a conta, as outras continuam e o motivo vai em "avisos".
const VERSAO = process.env.META_API_VERSION || 'v22.0';
const G = `https://graph.facebook.com/${VERSAO}`;
const DIA = 86400;

async function gget(caminho, token) {
  const r = await fetch(`${G}/${caminho}${caminho.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(token)}`);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) { const e = new Error((j.error && j.error.message) || ('Meta ' + r.status)); e.code = j.error && j.error.code; throw e; }
  return j;
}
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);
const soma = (o, k, v) => { o[k] = (o[k] || 0) + num(v); };
const rec = (m) => String(m || '').replace(/\s+/g, ' ').slice(0, 140);

// total de uma métrica da conta do Instagram nos últimos N dias
async function igMetrica(ig, token, metrica, dias, agora) {
  const j = await gget(`${ig}/insights?metric=${metrica}&period=day&metric_type=total_value&since=${agora - dias * DIA}&until=${agora}`, token);
  const d = (j.data || [])[0];
  return d && d.total_value ? num(d.total_value.value) : 0;
}
async function lote(itens, n, fn) {
  const out = [];
  for (let i = 0; i < itens.length; i += n) out.push(...(await Promise.all(itens.slice(i, i + n).map(fn))));
  return out;
}

async function instagram(p, avisos) {
  const agora = Math.floor(Date.now() / 1000), ig = p.ig, tk = p.token;
  const out = { user: p.igUser || '', seguidores: p.seguidores || 0, d7: {}, d30: {}, top: [] };
  try { const c = await gget(`${ig}?fields=followers_count,media_count,username`, tk); out.seguidores = c.followers_count || out.seguidores; out.user = c.username || out.user; } catch (e) { avisos.push('Instagram (seguidores): ' + rec(e.message)); }
  // números da conta (a Meta calcula; vale para posts, reels e stories)
  const metricas = [['alcance', 'reach'], ['visualizacoes', 'views'], ['perfil', 'profile_views'], ['engajaram', 'accounts_engaged'], ['interacoes', 'total_interactions']];
  const erros = new Set();
  for (const [dias, alvo] of [[7, out.d7], [30, out.d30]]) {
    for (const [chave, m] of metricas) {
      try { alvo['conta_' + chave] = await igMetrica(ig, tk, m, dias, agora); } catch (e) { erros.add(`${m}: ${rec(e.message)}`); }
    }
  }
  erros.forEach((x) => avisos.push('Instagram (conta) ' + x));
  // posts dos últimos 30 dias, com curtidas, comentários e (quando a Meta dá) visualizações, alcance, salvos e compartilhamentos
  let posts = [];
  try {
    const m = await gget(`${ig}/media?fields=id,caption,media_type,media_product_type,thumbnail_url,media_url,permalink,timestamp,like_count,comments_count&limit=50`, tk);
    posts = (m.data || []).filter((x) => Date.parse(x.timestamp) >= (agora - 30 * DIA) * 1000);
  } catch (e) { avisos.push('Instagram (posts): ' + rec(e.message)); }
  let semInsightsPost = 0;
  const comIns = await lote(posts.slice(0, 40), 5, async (x) => {
    const base = { id: x.id, tipo: x.media_product_type === 'REELS' ? 'reels' : x.media_type === 'CAROUSEL_ALBUM' ? 'carrossel' : x.media_type === 'VIDEO' ? 'video' : 'foto', img: x.thumbnail_url || x.media_url || '', link: x.permalink || '', quando: x.timestamp || '', legenda: rec(x.caption).slice(0, 90), curtidas: num(x.like_count), coment: num(x.comments_count), views: 0, alcance: 0, salvos: 0, compart: 0 };
    for (const lista of ['views,reach,saved,shares', 'reach,saved,shares', 'reach']) {
      try {
        const j = await gget(`${x.id}/insights?metric=${lista}`, tk);
        for (const d of j.data || []) { const v = num(d.values && d.values[0] && d.values[0].value); if (d.name === 'views') base.views = v; else if (d.name === 'reach') base.alcance = v; else if (d.name === 'saved') base.salvos = v; else if (d.name === 'shares') base.compart = v; }
        return base;
      } catch (_) { /* tenta a lista menor */ }
    }
    semInsightsPost++;
    return base;
  });
  if (semInsightsPost && posts.length) avisos.push(`Instagram: a Meta não devolveu visualizações/alcance de ${semInsightsPost} post(s) (a permissão instagram_manage_insights pode estar faltando no token).`);
  const lim7 = (agora - 7 * DIA) * 1000;
  for (const x of comIns) {
    for (const [alvo, ok] of [[out.d30, true], [out.d7, Date.parse(x.quando) >= lim7]]) {
      if (!ok) continue;
      soma(alvo, 'posts', 1); soma(alvo, 'curtidas', x.curtidas); soma(alvo, 'coment', x.coment); soma(alvo, 'views', x.views); soma(alvo, 'alcance', x.alcance); soma(alvo, 'salvos', x.salvos); soma(alvo, 'compart', x.compart);
    }
  }
  out.top = comIns.slice().sort((a, b) => (b.views - a.views) || ((b.curtidas + b.coment) - (a.curtidas + a.coment))).slice(0, 5);
  return out;
}

async function facebook(p, avisos) {
  const agora = Math.floor(Date.now() / 1000), tk = p.token;
  const out = { nome: p.nome || '', seguidores: 0, d7: {}, d30: {}, top: [] };
  try { const c = await gget(`${p.id}?fields=fan_count,followers_count`, tk); out.seguidores = c.followers_count || c.fan_count || 0; } catch (e) { avisos.push('Facebook (seguidores): ' + rec(e.message)); }
  const metricas = [['visualizacoes', 'page_media_view'], ['interacoes', 'page_post_engagements']];
  const erros = new Set();
  for (const [chave, m] of metricas) {
    try {
      const j = await gget(`${p.id}/insights?metric=${m}&period=day&since=${agora - 30 * DIA}&until=${agora}`, tk);
      const vs = ((j.data || [])[0] || {}).values || [];
      for (const v of vs) {
        const t = Date.parse(v.end_time) / 1000;
        soma(out.d30, 'pagina_' + chave, v.value);
        if (t >= agora - 7 * DIA) soma(out.d7, 'pagina_' + chave, v.value);
      }
    } catch (e) { erros.add(`${m}: ${rec(e.message)}`); }
  }
  erros.forEach((x) => avisos.push('Facebook (página) ' + x));
  try {
    const j = await gget(`${p.id}/posts?fields=id,message,created_time,permalink_url,full_picture,shares,reactions.summary(true).limit(0),comments.summary(true).limit(0)&limit=40`, tk);
    const lim30 = (agora - 30 * DIA) * 1000, lim7 = (agora - 7 * DIA) * 1000;
    const ps = (j.data || []).filter((x) => Date.parse(x.created_time) >= lim30).map((x) => ({ id: x.id, img: x.full_picture || '', link: x.permalink_url || '', quando: x.created_time || '', legenda: rec(x.message).slice(0, 90), curtidas: num(x.reactions && x.reactions.summary && x.reactions.summary.total_count), coment: num(x.comments && x.comments.summary && x.comments.summary.total_count), compart: num(x.shares && x.shares.count) }));
    for (const x of ps) {
      for (const [alvo, ok] of [[out.d30, true], [out.d7, Date.parse(x.quando) >= lim7]]) { if (!ok) continue; soma(alvo, 'posts', 1); soma(alvo, 'curtidas', x.curtidas); soma(alvo, 'coment', x.coment); soma(alvo, 'compart', x.compart); }
    }
    out.top = ps.slice().sort((a, b) => (b.curtidas + b.coment + b.compart) - (a.curtidas + a.coment + a.compart)).slice(0, 5);
  } catch (e) { avisos.push('Facebook (posts): ' + rec(e.message)); }
  return out;
}

const norm = (s) => String(s || '').replace(/^@/, '').toLowerCase();
async function processar({ db, agoraIso, pedidos }) {
  const token = process.env.META_TOKEN;
  const lista = pedidos || (await db.collection('resultadosPedidos').where('status', '==', 'pedido').get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  if (!lista.length) return 0;
  const { paginas } = require('./publicar');
  let ps = null, n = 0;
  for (const ped of lista.slice(0, 6)) {
    const ref = db.collection('resultadosPedidos').doc(ped.id);
    try {
      if (!token) throw new Error('Falta o segredo META_TOKEN no GitHub.');
      const l = (await db.collection('lojas').doc(ped.id).get()).data();
      if (!l) throw new Error('Loja não encontrada.');
      if (!ps) ps = await paginas(token);
      const p = ps.find((x) => l.fbPage && x.id === l.fbPage) || ps.find((x) => l.igId && x.ig === l.igId) || (l.instagram ? ps.find((x) => norm(x.igUser) === norm(l.instagram)) : null);
      if (!p) throw new Error('Esta loja ainda não está ligada a uma Página/Instagram da Meta (Editar cliente).');
      const avisos = [];
      const r = { loja: ped.id, nome: l.nome || '', atualizadoEm: agoraIso, avisos: [] };
      if (p.ig) r.ig = await instagram(p, avisos); else avisos.push('Esta página não tem Instagram comercial ligado.');
      r.fb = await facebook(p, avisos);
      r.avisos = [...new Set(avisos)].slice(0, 8);
      await db.collection('resultados').doc(ped.id).set(r);
      await ref.update({ status: 'pronto', prontoEm: agoraIso, erro: '' });
      n++;
    } catch (e) { try { await ref.update({ status: 'erro', erro: String(e.message || e).slice(0, 200) }); } catch (_) {} }
  }
  return n;
}
module.exports = { processar };
