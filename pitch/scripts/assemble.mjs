// node scripts/assemble.mjs <dir-with-split-wavs>
// Encodes the split takes to AAC and writes the text → file manifest used by the site.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const src = process.argv[2];
const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'public/audio/voice');
fs.mkdirSync(out, { recursive: true });
const batches = JSON.parse(fs.readFileSync(path.join(root, 'scripts/batches.json'), 'utf8'));
const manifest = {};
for (const [name, clips] of Object.entries(batches)) {
  clips.forEach((c, i) => {
    const wav = path.join(src, `${name}-${String(i).padStart(2, '0')}.wav`);
    if (!fs.existsSync(wav)) return;
    const file = `${name}-${String(i).padStart(2, '0')}.m4a`;
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '96000', wav, path.join(out, file)]);
    manifest[c.text] = `/audio/voice/${file}`;
  });
}
fs.writeFileSync(path.join(root, 'src/lib/clips.json'), JSON.stringify(manifest, null, 1));
console.log(Object.keys(manifest).length, 'clips in manifest');
