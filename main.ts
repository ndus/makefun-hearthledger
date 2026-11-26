// HearthLedger — a little more clarity for the place you call home.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-frontend.ts';

const beside = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const contains = (parent, child) => child === parent || child.startsWith(parent.endsWith('/') ? parent : parent + '/');
if (contains(output, beside) || ['app', 'screenshots', 'vendor'].some(name => contains(join(beside, name), output))) {
  throw new Error('Choose an output directory separate from the source app.');
}
mkdirSync(output, { recursive: true });
cpSync(join(beside, 'app'), join(output, 'app'), { recursive: true });
const hasScreenshots = existsSync(join(beside, 'screenshots'));
if (hasScreenshots) {
  cpSync(join(beside, 'screenshots'), join(output, 'screenshots'), { recursive: true });
}
let dossier;
try {
  dossier = buildDossier(output, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  });
} catch (error) {
  // The supplied helper requires images. Keep preview packaging useful before capture.
  if (hasScreenshots || !(error instanceof DossierError) || !error.message.includes('no screenshots/ directory')) throw error;
  dossier = JSON.stringify({ schema: 'makefun/dossier/v1', cover: 0, images: [], text: 'HearthLedger preview: app copied successfully. Screenshots are not captured yet. Add screenshots/ beside main.ts and rerun to generate the complete competition dossier.' });
}
writeFileSync(join(output, 'dossier.json'), dossier);
console.log(`HearthLedger packaged in ${output}`);
