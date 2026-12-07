// Synchronisation avec la liste noire de l'ANJ (sites de jeux interdits en France).
// Source : https://anj.fr/liste-noire-des-sites-de-jeux-dargent-et-de-hasard-interdits-en-france
export const BLOCKLIST_PAGE = 'https://anj.fr/liste-noire-des-sites-de-jeux-dargent-et-de-hasard-interdits-en-france';
const BLOCKLIST_CSV = 'https://ressources.anj.fr/blocage_sites_illegaux/blocage_sites_illegaux.csv';

const host = (s) => {
  let h = String(s || '').trim().toLowerCase();
  try { h = new URL(h.includes('://') ? h : 'https://' + h).hostname; } catch { return ''; }
  return h.replace(/^www\./, '');
};

// CSV de l'ANJ : "SITE;URL;DATE DE LA DECISION", UTF-8 avec BOM, fins de ligne CRLF.
export function parseBlocklist(csv) {
  const lines = csv.replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
  if (!/^SITE;URL;/i.test(lines[0] || '')) throw new Error('format inattendu (en-tête)');
  const hosts = new Set(lines.slice(1).map((l) => host(l.split(';')[1])).filter(Boolean));
  if (hosts.size < 100) throw new Error(`liste anormalement courte (${hosts.size} entrées)`);
  return hosts;
}

// Correspondance exacte sur le nom d'hôte ou l'un de ses domaines parents
// (bwinslots.net ne doit pas faire retirer bwin.fr).
export function isBlocked(operator, hosts) {
  return [operator.domain, operator.url, operator.affiliateUrl].map(host).filter(Boolean).some((h) => {
    const parts = h.split('.');
    return parts.some((_, i) => i < parts.length - 1 && hosts.has(parts.slice(i).join('.')));
  });
}

export async function fetchBlocklist() {
  const res = await fetch(BLOCKLIST_CSV, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseBlocklist(await res.text());
}
