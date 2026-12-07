// Vercel function: returns the visitor's country as seen by Vercel's edge network.
// Used by assets/app.js to enable operator links only for visitors located in France.
// Metropolitan France and the overseas departments (Guadeloupe, Martinique, Guyane, Réunion, Mayotte).
const ALLOWED = ['FR', 'GP', 'MQ', 'GF', 'RE', 'YT'];

export default function handler(req, res) {
  const country = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).json({ country: country || null, allowed: ALLOWED.includes(country) });
}
