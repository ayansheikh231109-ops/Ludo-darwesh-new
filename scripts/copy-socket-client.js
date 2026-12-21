import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, 'node_modules/socket.io/client-dist/socket.io.js');
const target = resolve(root, 'public/socket.io.js');
mkdirSync(dirname(target), { recursive: true });
copyFileSync(source, target);
console.log('Copied Socket.IO browser client into public/.');
