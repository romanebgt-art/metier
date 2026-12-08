// Page « Transparence des annonces » : lit data/analyse/transparence_resultats.json (tests calculés sur la base figée).
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const COUL = { 'France Travail': () => css('--vert'), 'Welcome to the Jungle': () => css('--bleu'), 'Adzuna': () => css('--orange'), 'La bonne alternance': () => '#8e5bd6',
  'Employeur direct': () => css('--gris'), 'Cabinet ou intérim': () => css('--rouge') };
const NIV = { assistant: 'Assistant', charge: 'Chargé', responsable: 'Responsable', directeur: 'Directeur', tous: 'Tous niveaux' };
const nf = n => Math.round(n).toLocaleString('fr-FR');
const pc = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' %';
const fr = (n, d = 2) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pv = p => p < 0.0001 ? 'p < 0,0001' : `p = ${fr(p, 3)}`;
const $ = id => document.getElementById(id);
// Seuils de Cohen pour V selon min(lignes, colonnes) − 1.
const SEUILS = { 1: [0.1, 0.3, 0.5], 2: [0.07, 0.21, 0.35], 3: [0.06, 0.17, 0.29] };
function effetV(V, k) { const s = SEUILS[Math.min(k, 3)] || SEUILS[1]; return V >= s[2] ? 'fort' : V >= s[1] ? 'moyen' : V >= s[0] ? 'petit' : 'négligeable'; }
const effetEta = e => e >= 0.14 ? 'fort' : e >= 0.06 ? 'moyen' : e >= 0.01 ? 'petit' : 'négligeable';
const badge = (id, cls, txt) => { $(id).innerHTML = `<span class="verdict ${cls}">${txt}</span>`; };
const lab = g => NIV[g] || g;
const pctDe = (H, g) => (H.groupes.find(x => x.groupe === g) || {}).pct;

function barres(id, H, titre) {
  new Chart($(id), { type: 'bar',
    data: { labels: H.groupes.map(g => `${lab(g.groupe)} (n=${g.n})`), datasets: [{ data: H.groupes.map(g => g.pct), backgroundColor: H.groupes.map(g => (COUL[g.groupe] || (() => css('--bleu')))()) }] },
    options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${pc(c.raw)} (${H.groupes[c.dataIndex].oui} sur ${H.groupes[c.dataIndex].n})` } } },
      scales: { y: { beginAtZero: true, max: 100, title: { display: true, text: titre, color: css('--doux') }, ticks: { color: css('--doux') }, grid: { color: css('--trait') } },
                x: { ticks: { color: css('--encre') }, grid: { display: false } } } } });
}
// Boîtes à moustaches (TD 1 : le graphique d'une variable quantitative), dessinées en SVG.
function quartile(v, q) { const p = (v.length - 1) * q, b = Math.floor(p); return v[b + 1] !== undefined ? v[b] + (p - b) * (v[b + 1] - v[b]) : v[b]; }
function boites(id, niveaux) {
  const lignes = []; niveaux.forEach(h => { lignes.push({ titre: NIV[h.niveau] + ' (CDI)' }); h.groupes.forEach(g => lignes.push({ g })); });
  const tous = niveaux.flatMap(h => h.groupes.flatMap(g => g.valeurs)); const vmax = Math.ceil(Math.max(...tous) / 20000) * 20000;
  const W = 640, G = 150, D = 20, H = 26, T = 22, haut = lignes.reduce((s, l) => s + (l.titre ? T : H), 0) + 34;
  const x = v => G + (v / vmax) * (W - G - D);
  let s = `<svg viewBox="0 0 ${W} ${haut}" width="100%" role="img" aria-label="Boîtes à moustaches des salaires affichés par canal" style="font:12px system-ui,sans-serif;display:block">`;
  for (let v = 0; v <= vmax; v += 20000) s += `<line x1="${x(v)}" x2="${x(v)}" y1="0" y2="${haut - 28}" stroke="${css('--trait')}"/><text x="${x(v)}" y="${haut - 14}" text-anchor="middle" fill="${css('--doux')}">${v / 1000} k€</text>`;
  let y = 0;
  for (const l of lignes) {
    if (l.titre) { s += `<text x="0" y="${y + 16}" font-weight="700" fill="${css('--encre')}">${l.titre}</text>`; y += T; continue; }
    const g = l.g, v = g.valeurs, q1 = quartile(v, 0.25), me = quartile(v, 0.5), q3 = quartile(v, 0.75), e = 1.5 * (q3 - q1);
    const bas = v.find(a => a >= q1 - e), hautM = [...v].reverse().find(a => a <= q3 + e), c = COUL[g.groupe](), m = y + H / 2;
    s += `<text x="0" y="${m + 4}" fill="${css('--encre')}">${g.groupe === 'Welcome to the Jungle' ? 'WTTJ' : g.groupe} (n=${g.n})</text>`;
    s += `<line x1="${x(bas)}" x2="${x(hautM)}" y1="${m}" y2="${m}" stroke="${c}"/><line x1="${x(bas)}" x2="${x(bas)}" y1="${m - 6}" y2="${m + 6}" stroke="${c}"/><line x1="${x(hautM)}" x2="${x(hautM)}" y1="${m - 6}" y2="${m + 6}" stroke="${c}"/>`;
    s += `<rect x="${x(q1)}" y="${m - 8}" width="${Math.max(x(q3) - x(q1), 1)}" height="16" fill="${c}" fill-opacity="0.35" stroke="${c}"/><line x1="${x(me)}" x2="${x(me)}" y1="${m - 8}" y2="${m + 8}" stroke="${css('--encre')}" stroke-width="3"/>`;
    v.filter(a => a < bas || a > hautM).forEach(a => { s += `<circle cx="${x(a)}" cy="${m}" r="3" fill="none" stroke="${c}"><title>${nf(a)} €</title></circle>`; });
    s += `<title>${g.groupe} : médiane ${nf(me)} €, quartiles ${nf(q1)} € – ${nf(q3)} €, n = ${g.n}</title>`;
    y += H;
  }
  $(id).innerHTML = s + '</svg>';
}
const ligneTest = H => `Chi² = ${fr(H.chi2)} ; ddl = ${H.ddl} ; ${pv(H.p)} ; V de Cramer = ${fr(H.V, 2)} (effet ${effetV(H.V, H.k)}) ; N = ${nf(H.N)} annonces, base du 08/12/2026.`;

(async () => {
  let R;
  try { R = await (await fetch('../data/analyse/transparence_resultats.json', { cache: 'no-cache' })).json(); }
  catch (e) { $('erreur').innerHTML = `<p class="erreur">Résultats introuvables (${e.message}).</p>`; return; }
  const d = R.date_base.split('-').reverse().join('/');
  $('intro').innerHTML = `Base figée au <b>${d}</b> : <b>${nf(R.N)} annonces</b> marketing, une fois retirés les doublons, les offres hors marketing et les postes non salariés. Chaque hypothèse est testée au seuil de 5 %, avec sa taille d'effet.`;
  $('tuiles').innerHTML = R.par_canal.map(c => `<div class="chiffre"><b>${nf(c.n)}</b><span>${c.canal}</span></div>`).join('');

  // H1
  barres('g-h1', R.H1, '% des annonces qui précisent le contrat');
  $('t-h1').textContent = ligneTest(R.H1);
  const h1ok = R.H1.p < 0.05;
  badge('b-h1', h1ok ? 'v-oui' : 'v-nuance', h1ok ? 'confirmée' : 'non démontrée');
  $('l-h1').innerHTML = `Sur Adzuna, <b>${pc(100 - pctDe(R.H1, 'Adzuna'))}</b> des annonces ne disent pas s'il s'agit d'un CDI, d'un CDD, d'un stage ou d'une alternance, contre ${pc(100 - pctDe(R.H1, 'France Travail'))} sur France Travail et ${pc(100 - pctDe(R.H1, 'Welcome to the Jungle'))} sur Welcome to the Jungle. L'effet est <b>${effetV(R.H1.V, R.H1.k)}</b> (V = ${fr(R.H1.V)}).`;

  // H2
  barres('g-h2', R.H2, '% des annonces qui affichent un salaire');
  $('t-h2').textContent = 'Tous niveaux : ' + ligneTest(R.H2);
  const nivSig = R.H2_niveaux.filter(h => h.p < 0.05).length;
  badge('b-h2', nivSig ? 'v-oui' : 'v-nuance', nivSig ? 'confirmée' : 'non démontrée à niveau égal');
  const canauxH2 = R.H2.groupes.map(g => g.groupe);
  $('tab-h2').innerHTML = `<tr><th>Niveau</th>${canauxH2.map(c => `<th class="n">${c}</th>`).join('')}<th class="n">Test</th></tr>` +
    R.H2_niveaux.map(h => `<tr><td>${lab(h.niveau)}</td>${canauxH2.map(c => { const g = h.groupes.find(x => x.groupe === c); return `<td class="n">${g ? `${pc(g.pct)} <small>(${g.n})</small>` : '–'}</td>`; }).join('')}<td class="n">${pv(h.p)}<br><small>V = ${fr(h.V)}</small></td></tr>`).join('') +
    `<tr class="total"><td>Tous niveaux</td>${canauxH2.map(c => `<td class="n">${pc(pctDe(R.H2, c))}</td>`).join('')}<td class="n">${pv(R.H2.p)}<br><small>V = ${fr(R.H2.V)}</small></td></tr>`;
  $('l-h2').innerHTML = `Tous niveaux confondus, France Travail affiche plus souvent le salaire (${pc(pctDe(R.H2, 'France Travail'))}) qu'Adzuna (${pc(pctDe(R.H2, 'Adzuna'))}), mais l'effet est ${effetV(R.H2.V, R.H2.k)}. <b>À niveau égal, la différence n'est plus significative</b> : l'écart vient surtout du type de postes que publie chaque canal, pas du canal lui-même.`;

  // H3
  barres('g-h3a', R.H3a, '% des annonces qui nomment l\'employeur');
  $('t-h3a').textContent = ligneTest(R.H3a);
  badge('b-h3', R.H3a.p < 0.05 ? 'v-oui' : 'v-nuance', R.H3a.p < 0.05 ? 'H3a confirmée' : 'H3a non démontrée');
  $('l-h3a').innerHTML = `<b>${pc(100 - pctDe(R.H3a, 'France Travail'))}</b> des annonces France Travail ne nomment pas l'employeur (offres anonymes), contre moins de 5 % ailleurs. Effet ${effetV(R.H3a.V, R.H3a.k)} (V = ${fr(R.H3a.V)}).`;
  barres('g-h3b', R.H3b, '% des annonces qui affichent un salaire');
  $('t-h3b').textContent = ligneTest(R.H3b);
  const inv3b = pctDe(R.H3b, 'Cabinet ou intérim') > pctDe(R.H3b, 'Employeur direct');
  badge('b-h3b', R.H3b.p < 0.05 && !inv3b ? 'v-oui' : 'v-non', R.H3b.p < 0.05 && inv3b ? 'rejetée : c\'est l\'inverse' : R.H3b.p < 0.05 ? 'confirmée' : 'non démontrée');
  $('l-h3b').innerHTML = `Les cabinets et agences d'intérim affichent le salaire dans <b>${pc(pctDe(R.H3b, 'Cabinet ou intérim'))}</b> des cas, contre ${pc(pctDe(R.H3b, 'Employeur direct'))} pour les employeurs qui publient eux-mêmes. Effet ${effetV(R.H3b.V, R.H3b.k)} (V = ${fr(R.H3b.V)}).`;

  // H4
  barres('g-h4', R.H4, '% des annonces qui affichent un salaire');
  $('t-h4').textContent = ligneTest(R.H4);
  const inv4 = pctDe(R.H4, 'assistant') < pctDe(R.H4, 'responsable');
  badge('b-h4', R.H4.p < 0.05 && inv4 ? 'v-non' : R.H4.p < 0.05 ? 'v-oui' : 'v-nuance', R.H4.p < 0.05 && inv4 ? 'rejetée : c\'est l\'inverse' : R.H4.p < 0.05 ? 'confirmée' : 'non démontrée');
  $('l-h4').innerHTML = `Ce sont les <b>petits postes</b> qui cachent le plus la rémunération : ${pc(pctDe(R.H4, 'assistant'))} des annonces d'assistants (dont stages et alternances) l'affichent, contre ${pc(pctDe(R.H4, 'charge'))} pour les chargés, ${pc(pctDe(R.H4, 'responsable'))} pour les responsables et ${pc(pctDe(R.H4, 'directeur'))} pour les directeurs. Effet ${effetV(R.H4.V, R.H4.k)} (V = ${fr(R.H4.V)}).`;

  // H5
  const h5 = R.H5.filter(h => h.niveau !== 'tous'), tous = R.H5.find(h => h.niveau === 'tous');
  const canaux5 = [...new Set(R.H5.flatMap(h => h.groupes.map(g => g.groupe)))];
  boites('g-h5', R.H5);
  $('tab-h5').innerHTML = `<tr><th>Niveau (CDI)</th><th>Effectifs</th><th class="n">ANOVA</th><th class="n">Levene</th><th>Welch deux à deux</th></tr>` +
    R.H5.map(h => `<tr><td>${NIV[h.niveau]}</td><td>${h.groupes.map(g => `${g.groupe === 'Welcome to the Jungle' ? 'WTTJ' : g.groupe} ${g.n}`).join('<br>')}</td>` +
      `<td class="n">F = ${fr(h.F)}<br>${pv(h.p)}<br>η² = ${fr(h.eta2, 3)}</td><td class="n">${pv(h.levene_p)}</td>` +
      `<td>${h.comparaisons.map(c => `${c.a === 'Welcome to the Jungle' ? 'WTTJ' : c.a} / ${c.b === 'Welcome to the Jungle' ? 'WTTJ' : c.b} : ${pv(c.p)}, d = ${fr(c.d)}${c.p < h.seuil_bonferroni ? ' ✔' : ''}`).join('<br>')}<br><small>seuil de Bonferroni : ${fr(h.seuil_bonferroni, 4)}</small></td></tr>`).join('');
  const sig5 = R.H5.some(h => h.comparaisons.some(c => c.p < h.seuil_bonferroni));
  badge('b-h5', sig5 ? 'v-nuance' : 'v-oui', sig5 ? 'à nuancer' : 'plutôt confirmée');
  const resp = R.H5.find(h => h.niveau === 'responsable'), w = resp && resp.groupes.find(g => g.groupe === 'Welcome to the Jungle');
  $('l-h5').innerHTML = `Tous niveaux confondus, le canal n'explique presque rien du salaire affiché (η² = ${fr(tous.eta2, 3)}, effet ${effetEta(tous.eta2)}, ${pv(tous.p)}). ` +
    (w ? `Chez les responsables, l'ANOVA est significative (${pv(resp.p)}, η² = ${fr(resp.eta2, 3)}, effet ${effetEta(resp.eta2)}) : Welcome to the Jungle semble mieux payer (médiane ${nf(w.mediane)} €). Mais cela repose sur <b>${w.n} offres seulement</b>, et aucune comparaison deux à deux ne passe le seuil de Bonferroni : on ne peut pas conclure.` : '') +
    ` Les conditions de l'ANOVA sont vérifiées (test de Levene non significatif). Les 4 valeurs les plus extrêmes (moins de 20 000 € : sans doute des temps partiels ; plus de 120 000 €, dont une probable erreur de saisie à 228 000 €) ne changent pas la conclusion : sans elles, p = 0,12 et η² = 0,02.`;

  // Conclusion
  $('txt-conclusion').innerHTML = `
    <p><b>Avant de postuler, un candidat en marketing n'en sait pas autant d'un canal à l'autre, et aucun canal n'est transparent sur tout.</b></p>
    <p>• <b>France Travail</b> dit toujours le contrat et affiche plus souvent le salaire, mais <b>une annonce sur ${Math.round(100 / (100 - pctDe(R.H3a, 'France Travail')))} cache l'employeur</b>.<br>
       • <b>Adzuna</b> laisse le contrat flou dans <b>${pc(100 - pctDe(R.H1, 'Adzuna'))}</b> des annonces.<br>
       • <b>Welcome to the Jungle</b> est le plus complet (contrat et employeur toujours indiqués), mais il est tourné vers Paris.</p>
    <p>À niveau de poste égal, les écarts de salaire affiché entre canaux disparaissent, et quand le salaire est affiché, il est comparable d'un canal à l'autre. Ce qui pèse le plus, c'est <b>le niveau du poste</b> (les annonces d'assistants, de stages et d'alternances cachent le plus la rémunération) et <b>qui publie</b> (les cabinets et l'intérim affichent plus souvent le salaire que les entreprises).</p>
    <p><b>Recommandation</b> : pour un premier poste ou une alternance, ne pas se fier à un seul canal ; croiser Welcome to the Jungle (employeur et contrat clairs) et France Travail (salaire plus souvent affiché), et demander la rémunération dès le premier échange quand elle manque, ce qui sera la règle avec la directive européenne sur la transparence des salaires.</p>`;
})();
