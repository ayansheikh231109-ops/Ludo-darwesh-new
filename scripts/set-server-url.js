import { writeFileSync } from 'node:fs';
const value = (process.env.LUDO_SERVER_URL || '').trim();
if (!value) {
  console.error('LUDO_SERVER_URL is required for an Android build. Set it to the deployed HTTPS server URL.');
  process.exit(1);
}
let url;
try { url = new URL(value); } catch { throw new Error('LUDO_SERVER_URL must be a valid URL.'); }
if (url.protocol !== 'https:') throw new Error('Use an HTTPS server URL for the Android app.');
writeFileSync(new URL('../public/config.js', import.meta.url), `window.LUDO_SERVER_URL = ${JSON.stringify(url.origin)};\n`);
console.log(`Android app configured for ${url.origin}`);
