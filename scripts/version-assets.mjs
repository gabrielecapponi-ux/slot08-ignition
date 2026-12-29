import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Exact URL mappings invalidate the entire ES-module graph after a release.
// A version on the entry point alone would leave cached dependency files stale.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const {version} = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
const imports = {three: './vendor/three.module.js', 'three/addons/': './vendor/addons/'};
async function walk(dir) {
  for (const entry of await fs.readdir(path.join(root, dir), {withFileTypes:true})) {
    // macOS writes ._ companions on external disks: they are not modules.
    if (entry.name.startsWith('._')) continue;
    const relative = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) await walk(relative);
    else if (relative.endsWith('.js')) imports['./'+relative] = './'+relative+'?v='+version;
  }
}
await walk('src');
// A browser discovers an ES module only after reading the file that asks for it:
// two hundred files in a chain cost a phone many round trips before the first
// picture. The whole graph is announced in the page and arrives together.
const seen = new Set();
async function graph(name) {
  if (seen.has(name)) return;
  seen.add(name);
  const source = await fs.readFile(path.join(root, name), 'utf8');
  for (const [, , wanted] of source.matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[^'"();]*?\bfrom\s*)?(['"])([^'"]+)\1/g)) {
    const target = wanted === 'three' ? 'vendor/three.module.js'
      : wanted.startsWith('three/addons/') ? wanted.replace('three/addons/', 'vendor/addons/')
      : wanted.startsWith('.') ? path.posix.join(path.posix.dirname(name), wanted) : null;
    if (target) await graph(target);
  }
}
for (const entry of ['src/boot.js', 'src/main.js', 'src/render/scene3d.js']) await graph(entry);
// Large libraries first: they are the ones worth waiting for.
const early = [...seen].sort((a, b) => Number(b.startsWith('vendor/')) - Number(a.startsWith('vendor/')));
const preload = early.map(name => `<link rel="modulepreload" href="${(imports['./' + name] ?? './' + name).slice(2)}">`).join('');
// Read by src/ui/fresh57.js, so an app left open on a phone can find out it is old.
await fs.writeFile(path.join(root, 'version.json'), JSON.stringify({version})+'\n');
const file = path.join(root, 'index.html');
let html = await fs.readFile(file, 'utf8');
html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, `<script type="importmap">${JSON.stringify({imports})}</script>`)
  .replace(/href="style\.css(?:\?v=[^"]*)?"/, `href="style.css?v=${version}"`)
  .replace(/src="src\/(?:main|boot)\.js(?:\?v=[^"]*)?"/, `src="src/boot.js?v=${version}"`);
html=html.replace(/href="(src\/ui\/[^"?]+\.css)(?:\?v=[^"]*)?"/g,(_,file)=>`href="${file}?v=${version}"`);
html=html.replace(/<!--modules-->[\s\S]*?<!--\/modules-->\n?/,'').replace(/(<script type="importmap">[\s\S]*?<\/script>)/,(_,map)=>`${map}\n<!--modules-->${preload}<!--/modules-->`);
await fs.writeFile(file, html);
