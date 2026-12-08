// Figures du dossier : lues dans data/analyse/transparence_resultats.json (base figée du 08/12/2026).
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const COUL = { 'France Travail': () => css('--vert'), 'Welcome to the Jungle': () => css('--bleu'), 'Adzuna': () => css('--orange'), 'La bonne alternance': () => '#8e5bd6',
  'Employeur direct': () => css('--gris'), 'Cabinet ou intérim': () => css('--rouge') };
const NIV = { assistant: 'Assistant', charge: 'Chargé', responsable: 'Responsable', directeur: 'Directeur', tous: 'Tous niveaux' };
const nf = n => Math.round(n).toLocaleString('fr-FR');
const pc = n => Math.round(n) + ' %';
const $ = id => document.getElementById(id);
const court = c => c === 'Welcome to the Jungle' ? 'WTTJ' : c;
const axe = (titre, max) => ({ beginAtZero: true, max, title: { display: true, text: titre, color: css('--doux') }, ticks: { color: css('--doux') }, grid: { color: css('--trait') } });
const axeX = () => ({ ticks: { color: css('--encre') }, grid: { display: false } });
const base = extra => Object.assign({ responsive: true, maintainAspectRatio: false, animation: false }, extra);
// Affiche la valeur au bout de chaque barre (« chaque graphique lu avec un chiffre »).
const etiquettes = { id: 'etiquettes', afterDatasetsDraw(ch, _, o) {
  const ctx = ch.ctx; ctx.save(); ctx.font = '600 12px system-ui, sans-serif'; ctx.fillStyle = css('--encre'); ctx.textAlign = 'center';
  ch.data.datasets.forEach((ds, i) => ch.getDatasetMeta(i).data.forEach((b, j) => { const v = ds.data[j]; if (v == null) return;
    const txt = (o && o.format) ? o.format(v) : String(v); if (ch.options.indexAxis === 'y') { ctx.textAlign = 'left'; ctx.fillText(txt, b.x + 4, b.y + 4); } else ctx.fillText(txt, b.x, b.y - 4); }));
  ctx.restore(); } };

function barres(id, H, titre) {
  new Chart($(id), { type: 'bar', plugins: [etiquettes],
    data: { labels: H.groupes.map(g => `${NIV[g.groupe] || court(g.groupe)} (n=${g.n})`), datasets: [{ data: H.groupes.map(g => g.pct), backgroundColor: H.groupes.map(g => (COUL[g.groupe] || (() => css('--bleu')))()) }] },
    options: base({ layout: { padding: { top: 18 } }, plugins: { legend: { display: false }, etiquettes: { format: pc } }, scales: { y: axe(titre, 100), x: axeX() } }) });
}
function quartile(v, q) { const p = (v.length - 1) * q, b = Math.floor(p); return v[b + 1] !== undefined ? v[b] + (p - b) * (v[b + 1] - v[b]) : v[b]; }
function boites(id, niveaux) {
  const lignes = []; niveaux.forEach(h => { lignes.push({ titre: NIV[h.niveau] + ' (CDI)' }); h.groupes.forEach(g => lignes.push({ g })); });
  const vmax = Math.ceil(Math.max(...niveaux.flatMap(h => h.groupes.flatMap(g => g.valeurs))) / 20000) * 20000;
  const W = 640, G = 150, D = 20, H = 26, T = 22, haut = lignes.reduce((s, l) => s + (l.titre ? T : H), 0) + 34, x = v => G + (v / vmax) * (W - G - D);
  let s = `<svg viewBox="0 0 ${W} ${haut}" width="100%" role="img" aria-label="Boîtes à moustaches des salaires affichés" style="font:12px system-ui,sans-serif;display:block">`;
  for (let v = 0; v <= vmax; v += 20000) s += `<line x1="${x(v)}" x2="${x(v)}" y1="0" y2="${haut - 28}" stroke="${css('--trait')}"/><text x="${x(v)}" y="${haut - 14}" text-anchor="middle" fill="${css('--doux')}">${v / 1000} k€</text>`;
  let y = 0;
  for (const l of lignes) {
    if (l.titre) { s += `<text x="0" y="${y + 16}" font-weight="700" fill="${css('--encre')}">${l.titre}</text>`; y += T; continue; }
    const g = l.g, v = g.valeurs, q1 = quartile(v, 0.25), me = quartile(v, 0.5), q3 = quartile(v, 0.75), e = 1.5 * (q3 - q1);
    const bas = v.find(a => a >= q1 - e), hm = [...v].reverse().find(a => a <= q3 + e), c = COUL[g.groupe](), m = y + H / 2;
    s += `<text x="0" y="${m + 4}" fill="${css('--encre')}">${court(g.groupe)} (n=${g.n})</text>`;
    s += `<line x1="${x(bas)}" x2="${x(hm)}" y1="${m}" y2="${m}" stroke="${c}"/><line x1="${x(bas)}" x2="${x(bas)}" y1="${m - 6}" y2="${m + 6}" stroke="${c}"/><line x1="${x(hm)}" x2="${x(hm)}" y1="${m - 6}" y2="${m + 6}" stroke="${c}"/>`;
    s += `<rect x="${x(q1)}" y="${m - 8}" width="${Math.max(x(q3) - x(q1), 1)}" height="16" fill="${c}" fill-opacity="0.35" stroke="${c}"/><line x1="${x(me)}" x2="${x(me)}" y1="${m - 8}" y2="${m + 8}" stroke="${css('--encre')}" stroke-width="3"/>`;
    s += `<text x="${x(me)}" y="${m - 10}" text-anchor="middle" font-size="11" fill="${css('--encre')}">${nf(me / 1000)} k€</text>`;
    v.filter(a => a < bas || a > hm).forEach(a => { s += `<circle cx="${x(a)}" cy="${m}" r="3" fill="none" stroke="${c}"><title>${nf(a)} €</title></circle>`; });
    y += H;
  }
  $(id).innerHTML = s + '</svg>';
}

(async () => {
  const R = await (await fetch('../data/analyse/transparence_resultats.json', { cache: 'no-cache' })).json();

  // Figure 1 : BMO 2026, bassin de Clermont-Ferrand (data/bmo_2026_marketing.csv)
  const bmo = [['Attachés commerciaux', 122, 'vente'], ['Assistants de la communication', 74, 'com'], ['Technico-commerciaux', 27, 'vente'], ['Graphistes, créateurs de supports', 21, 'com'],
    ['Cadres commerciaux et de la mercatique', 17, 'mkt'], ['Professions intermédiaires du marketing', 14, 'mkt'], ['Employés des services commerciaux', 10, 'vente']];
  new Chart($('f1'), { type: 'bar', plugins: [etiquettes], data: { labels: bmo.map(b => b[0]), datasets: [{ data: bmo.map(b => b[1]), backgroundColor: bmo.map(b => b[2] === 'vente' ? css('--gris') : css('--bleu')) }] },
    options: base({ indexAxis: 'y', layout: { padding: { right: 30 } }, plugins: { legend: { display: false } }, scales: { x: axe('Projets de recrutement prévus en 2026', undefined), y: { ticks: { color: css('--encre'), autoSkip: false }, grid: { display: false } } } }) });

  // Figure 2 : trace du nettoyage par canal (annonces relevées, retirées, gardées)
  const tr = { c: ['France Travail', 'Adzuna', 'La bonne alternance', 'WTTJ'], base: [746, 498, 108, 102], hors: [949, 82, 31, 4], ns: [172, 0, 0, 0], dbl: [37, 18, 2, 9] };
  new Chart($('f2'), { type: 'bar', data: { labels: tr.c, datasets: [
      { label: 'Gardées pour l\'analyse', data: tr.base, backgroundColor: css('--vert') }, { label: 'Hors marketing', data: tr.hors, backgroundColor: css('--gris') },
      { label: 'Non salariées', data: tr.ns, backgroundColor: css('--rouge') }, { label: 'Doublons', data: tr.dbl, backgroundColor: css('--orange') }] },
    options: base({ plugins: { legend: { position: 'bottom', labels: { color: css('--encre') } } }, scales: { x: Object.assign(axeX(), { stacked: true }), y: Object.assign(axe('Annonces relevées', undefined), { stacked: true }) } }) });

  // Figures 3 à 7 : les hypothèses
  barres('f3', R.H1, '% des annonces qui précisent le contrat');
  const can = R.H2.groupes.map(g => g.groupe);
  new Chart($('f4'), { type: 'bar', plugins: [etiquettes], data: { labels: R.H2_niveaux.map(h => NIV[h.niveau]).concat('Tous niveaux'),
      datasets: can.map(c => ({ label: court(c), backgroundColor: COUL[c](), data: R.H2_niveaux.map(h => (h.groupes.find(g => g.groupe === c) || {}).pct ?? null).concat(R.H2.groupes.find(g => g.groupe === c).pct) })) },
    options: base({ layout: { padding: { top: 18 } }, plugins: { legend: { position: 'bottom', labels: { color: css('--encre') } }, etiquettes: { format: pc } }, scales: { y: axe('% des annonces qui affichent un salaire', 100), x: axeX() } }) });
  barres('f5', R.H3a, '% des annonces qui nomment l\'employeur');
  barres('f6', R.H3b, '% des annonces qui affichent un salaire');
  barres('f7', R.H4, '% des annonces qui affichent un salaire');
  boites('f8', R.H5);
})();
