// Générateur statique sans dépendance : node build.mjs  ->  dist/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchBlocklist, isBlocked, BLOCKLIST_PAGE } from './blocklist.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const cfg = JSON.parse(read('site.config.json'));
const allOperators = JSON.parse(read('data/operators.json'));

// Synchronisation avec la liste noire de l'ANJ : tout opérateur dont le domaine y figure est retiré.
// Le build échoue si la liste est inaccessible, pour ne jamais publier une version non vérifiée
// (SKIP_BLOCKLIST=1 uniquement pour un aperçu local hors ligne).
let blocklist = null;
if (process.env.SKIP_BLOCKLIST === '1') {
  console.warn('⚠ Liste noire ANJ non vérifiée (SKIP_BLOCKLIST=1) – ne pas publier ce build.');
} else {
  try { blocklist = await fetchBlocklist(); } catch (e) {
    console.error('✖ Liste noire ANJ inaccessible : ' + e.message + '. Build interrompu.');
    process.exit(1);
  }
}
const removed = blocklist ? allOperators.filter((o) => isBlocked(o, blocklist)) : [];
const operators = allOperators.filter((o) => !removed.includes(o));
const today = new Date().toISOString().slice(0, 10);
const dist = path.join(root, 'dist');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const frDate = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

const WARNING = `Les jeux d’argent et de hasard peuvent être dangereux : pertes d’argent, conflits familiaux, addiction… Retrouvez nos conseils sur <a href="https://www.joueurs-info-service.fr/" target="_blank" rel="noopener">joueurs-info-service.fr</a> (09&nbsp;74&nbsp;75&nbsp;13&nbsp;13 – appel non surtaxé).`;
const ANJ_LIST = 'https://anj.fr/offre-de-jeu-et-marche/operateurs-agrees';

const NAV = [
  ['/', 'Comparatif'],
  ['/guides/', 'Guides'],
  ['/methodologie.html', 'Notre méthode'],
  ['/jeu-responsable.html', 'Jeu responsable'],
  ['/a-propos.html', 'À propos'],
];

const licenceLine = (o) => `${esc(o.name)} – ${esc(o.company)}, ${o.licence ? 'agrément ANJ n° ' + esc(o.licence) : 'opérateur agréé ANJ'}`;

function layout({ title, description, url, body }) {
  const nav = NAV.map(([href, label]) => `<a href="${href}"${href === url ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | ${esc(cfg.brand)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${cfg.domain}${url}">
<link rel="stylesheet" href="/assets/style.css">
<script>window.SITE=${JSON.stringify({ ga: cfg.googleAnalyticsId, ads: cfg.googleAdsId })};</script>
<script src="/assets/app.js" defer></script>
</head>
<body>
<div class="topbar"><strong>18+</strong> Site d’information réservé aux personnes majeures. Les jeux d’argent comportent des risques. <a href="/jeu-responsable.html">En savoir plus</a></div>
<header class="header">
  <div class="wrap header-in">
    <a class="logo" href="/">${esc(cfg.brand)}</a>
    <button class="nav-toggle" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav id="nav" class="nav" aria-label="Navigation principale">${nav}</nav>
  </div>
</header>
<main class="wrap">
${body}
</main>
<aside class="warning" role="note" aria-label="Message de prévention">
  <div class="wrap"><span class="badge18">18+</span><p>${WARNING}</p></div>
</aside>
<footer class="footer">
  <div class="wrap">
    <p><strong>${esc(cfg.brand)}</strong> est un site indépendant d’information et de comparaison. Nous ne proposons aucun jeu d’argent et n’acceptons aucune mise. Nous référençons uniquement des opérateurs agréés par l’<a href="${ANJ_LIST}" target="_blank" rel="noopener">Autorité nationale des jeux (ANJ)</a>. Certains liens sont des liens partenaires : nous pouvons percevoir une commission si vous ouvrez un compte, sans coût pour vous.</p>
    <p><strong>Opérateurs référencés et agréments :</strong> ${operators.map(licenceLine).join(' · ')}. <a href="${ANJ_LIST}" target="_blank" rel="noopener">Liste officielle de l’ANJ</a></p>
    <p>Éditeur et responsable du traitement des données : ${esc(cfg.publisher.name)}.</p>
    <p class="footer-links">
      <a href="/conditions-utilisation.html">Conditions d’utilisation</a>
      <a href="/mentions-legales.html">Mentions légales</a>
      <a href="/confidentialite.html">Politique de confidentialité</a>
      <a href="/cookies.html">Cookies</a>
      <a href="#" data-cookie-settings>Gérer mes cookies</a>
      <a href="/contact.html">Contact</a>
    </p>
    <p class="muted">Interdiction volontaire de jeux : <a href="https://anj.fr/interdiction" target="_blank" rel="noopener">anj.fr</a> · Aide : <a href="https://www.joueurs-info-service.fr/" target="_blank" rel="noopener">Joueurs Info Service</a> – 09 74 75 13 13</p>
    <p class="muted">© ${new Date().getFullYear()} ${esc(cfg.brand)}</p>
  </div>
</footer>
</body>
</html>`;
}

// --- Blocs opérateurs -------------------------------------------------------
const cta = (o, label = `Voir le site ${o.name}`) => {
  const partner = Boolean(o.affiliateUrl);
  return `<span class="btn geo-cta" role="link" aria-disabled="true" data-href="${esc(o.affiliateUrl || o.url)}" data-rel="${partner ? 'sponsored ' : ''}nofollow noopener">${esc(label)}</span>
<small class="geo-note">Lien réservé aux personnes situées en France (vérification de la localisation requise).</small>
<small class="cta-note">${partner ? 'Lien partenaire · ' : ''}18+ · ${esc(o.domain)}</small>`;
};

const offerText = (o) => o.offer && o.offerVerifiedOn
  ? `${esc(o.offer)} <small>Offre vérifiée le ${frDate(o.offerVerifiedOn)}. Conditions sur le site de l’opérateur.</small>`
  : `Offre en cours et conditions à consulter sur le site de l’opérateur.`;

function operatorsTable() {
  const sorted = [...operators].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return `<div class="cards">${sorted.map((o) => `
<article class="card">
  <div class="card-head">
    <span class="mono" aria-hidden="true">${esc(o.name.slice(0, 2).toUpperCase())}</span>
    <div><h3><a href="/bookmakers/${o.slug}.html">${esc(o.name)}</a></h3><span class="tag">Agréé ANJ</span></div>
    ${o.rating ? `<span class="rating" title="Note de la rédaction">${esc(o.rating)}/10</span>` : ''}
  </div>
  <p>${esc(o.summary)}</p>
  <ul class="chips">${o.products.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
  <p class="offer"><strong>Offre de bienvenue :</strong> ${offerText(o)}</p>
  <div class="card-foot"><a href="/bookmakers/${o.slug}.html">Lire la fiche</a><div class="cta">${cta(o)}</div></div>
</article>`).join('')}</div>`;
}

function operatorPage(o) {
  const others = operators.filter((x) => x.slug !== o.slug).map((x) => `<a href="/bookmakers/${x.slug}.html">${esc(x.name)}</a>`).join(' · ');
  return `<nav class="crumbs"><a href="/">Comparatif</a> › ${esc(o.name)}</nav>
<h1>${esc(o.name)} : fiche de l’opérateur</h1>
<p class="lead">${esc(o.summary)}</p>
<p class="muted">Fiche mise à jour le ${frDate(cfg.lastReviewed)}</p>
<table class="facts">
  <tr><th>Société exploitante</th><td>${esc(o.company)}</td></tr>
  <tr><th>Site officiel</th><td>${esc(o.domain)}</td></tr>
  <tr><th>Agrément</th><td>${o.licence ? 'Agrément ANJ n° ' + esc(o.licence) + ' (paris sportifs)' : 'Opérateur agréé par l’ANJ'} – <a href="${ANJ_LIST}" target="_blank" rel="noopener">vérifier sur anj.fr</a></td></tr>
  <tr><th>Activités en France</th><td>${o.products.map(esc).join(', ')}</td></tr>
  <tr><th>Âge minimum</th><td>18 ans</td></tr>
</table>
<h2>Présentation</h2>
${o.body.map((p) => `<p>${esc(p)}</p>`).join('\n')}
<h2>Offre de bienvenue</h2>
<p>${offerText(o)}</p>
<p>Une offre de bienvenue n’est jamais de l’argent « gratuit » : elle est soumise à des conditions (montant du premier pari, forme du remboursement, délai d’utilisation). Lisez-les intégralement avant de vous inscrire, et ne déposez jamais plus que ce que vous pouvez vous permettre de perdre.</p>
<h2>Outils de jeu responsable</h2>
<p>Comme tout opérateur agréé en France, ${esc(o.name)} doit vous demander de fixer des limites de dépôt et de mise à l’ouverture du compte, et vous permettre de vous auto-exclure temporairement ou définitivement. Vous pouvez aussi demander une <a href="https://anj.fr/interdiction" target="_blank" rel="noopener">interdiction volontaire de jeux</a> auprès de l’ANJ, valable chez tous les opérateurs. Voir notre page <a href="/jeu-responsable.html">Jeu responsable</a>.</p>
<div class="cta-box">${cta(o)}</div>
<h2>Autres opérateurs agréés</h2>
<p>${others}</p>`;
}

// --- Pages ------------------------------------------------------------------
const tokens = {
  brand: esc(cfg.brand), email: esc(cfg.contactEmail), domain: esc(cfg.domain),
  warning: WARNING, anj_list: ANJ_LIST, reviewed: frDate(cfg.lastReviewed),
  operators_table: operatorsTable(), operators_count: String(operators.length),
  blocklist_page: BLOCKLIST_PAGE,
  blocklist_status: blocklist
    ? `Dernière vérification automatique : ${frDate(today)} (${blocklist.size.toLocaleString('fr-FR')} adresses dans la liste noire, aucune ne correspond aux opérateurs présentés).`
    : 'Vérification automatique non effectuée pour cette version.',
  ...Object.fromEntries(Object.entries(cfg.publisher).map(([k, v]) => [`publisher_${k}`, esc(v)])),
};
const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in tokens ? tokens[k] : m));

fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });

const urls = [];
function emit(rel, page) {
  const url = '/' + rel.replace(/index\.html$/, '');
  const out = path.join(dist, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, layout({ ...page, url }));
  if (rel !== '404.html') urls.push(url);
}

const pagesDir = path.join(root, 'pages');
for (const rel of fs.readdirSync(pagesDir, { recursive: true }).filter((f) => f.endsWith('.html'))) {
  const src = fs.readFileSync(path.join(pagesDir, rel), 'utf8');
  const m = src.match(/^<!--\s*title:\s*(.*?)\s*\|\s*description:\s*(.*?)\s*-->/);
  if (!m) throw new Error(`En-tête manquant dans pages/${rel}`);
  emit(rel.split(path.sep).join('/'), { title: m[1], description: m[2], body: fill(src.slice(m[0].length)) });
}
for (const o of operators) {
  emit(`bookmakers/${o.slug}.html`, {
    title: `${o.name} : fiche et informations`,
    description: `${o.name}, opérateur agréé par l’ANJ : société exploitante, activités proposées, offre de bienvenue et outils de jeu responsable.`,
    body: operatorPage(o),
  });
}

fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${cfg.domain}${u}</loc></url>`).join('\n')}
</urlset>\n`);
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${cfg.domain}/sitemap.xml\n`);

// --- Contrôles avant mise en ligne -----------------------------------------
const warn = [];
if (JSON.stringify(cfg.publisher).includes('À COMPLÉTER')) warn.push('site.config.json : informations éditeur incomplètes (mentions légales).');
if (cfg.domain.includes('example')) warn.push('site.config.json : domaine et e-mail de contact à remplacer.');
const noAff = operators.filter((o) => !o.affiliateUrl).map((o) => o.name);
if (noAff.length) warn.push(`Liens partenaires manquants (lien officiel utilisé) : ${noAff.join(', ')}.`);
console.log(`${urls.length} pages générées dans dist/`);
if (blocklist) console.log(`Liste noire ANJ vérifiée : ${blocklist.size} adresses, ${removed.length} opérateur(s) retiré(s).`);
removed.forEach((o) => console.warn(`⚠ ${o.name} retiré : domaine présent dans la liste noire ANJ.`));
warn.forEach((w) => console.warn('⚠ ' + w));
