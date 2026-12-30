// Gives every file of the site one new version, so a browser never mixes old and new files. Run it last, before a commit.
// usage: node tools/stamp.mjs
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const docs = new URL('../docs/', import.meta.url);
export const version = () => {
  const h = createHash('sha1');
  for (const f of fs.readdirSync(docs, { recursive: true }).map(String).sort()) if (f !== 'index.html' && fs.statSync(new URL(f, docs)).isFile()) h.update(f).update(fs.readFileSync(new URL(f, docs)));
  return h.digest('hex').slice(0, 8);
};
if (import.meta.filename === process.argv[1]) {
  const index = new URL('index.html', docs), v = version();
  fs.writeFileSync(index, fs.readFileSync(index, 'utf8').replace(/\?v=\w+/g, '?v=' + v));
  console.log(v);
}
