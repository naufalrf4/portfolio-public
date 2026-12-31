// Encoded resource bodies, excluding headers, cold cache. No external tools.
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const source = new URL('../../prototype/', import.meta.url);
const media = (...names) => names.map((name) => 'assets/' + name);
const core = ['app.js', 'assets.js', 'projects.js', 'pages.js', 'roles.js', 'scene.js','guide.js','api.js','content.js','interactions.js','paths.js','presence.js','reader-art.js'];
core.push('metrics.js','portfolio-snapshot.js');
const features = readdirSync(new URL('features/',source), {recursive:true}).map(n=>'features/'+n);
core.push(...features.filter(n=>n.endsWith('.js') && !n.endsWith('/edge.js')));
const base = ['index.html', 'style.css', 'hud.css', 'multiverse.css','reader-art.css','flows.css', ...features.filter(n=>n.endsWith('.css')), ...core, ...media('display.ttf','pilots.webp')];
const scene = readdirSync(source).filter((name) => name.endsWith('.js') && !core.includes(name));
const libraries = media('three.module.min.js', 'three.core.min.js', 'addons.js');
const textures = media('face.webp', 'avatar.webp');
const lighting = media('rooftop.hdr', 'asphalt.webp', 'asphalt-normal.webp', 'asphalt-rough.webp');
function bytes(files, gzip = true) {
  return files.reduce((sum, file) => {
    const data = readFileSync(new URL(file, source));
    return (
      sum +
      (gzip && /\.(?:html|js|css)$/.test(file) && data.length > 1024
        ? gzipSync(data).length
        : data.length)
    );
  }, 0);
}
const initial = [...base, ...media('studio.webp')];
const mobile = [...base, ...media('studio-touch.webp')];
const common = [...scene, ...libraries, ...textures];
const desktopScene = [...common, ...lighting];
const result = {
  unit: 'bytes',
  shellJsGzip: bytes(core),
  desktopShell: bytes(initial),
  mobileShell: bytes(mobile),
  desktopScene: bytes(desktopScene),
  compactScene: bytes(common),
  desktopTotal: bytes([...initial, ...desktopScene]),
  compactTotal: bytes([...mobile, ...common]),
  optionalRadio: bytes(media('night-shift.mp3')),
  optionalCues: bytes(readdirSync(new URL('assets/sounds/',source)).map(n=>'assets/sounds/'+n)),
  allProjectCovers: bytes(
    readdirSync(new URL('assets/work/', source)).map((n) => 'assets/work/' + n)
  ),
  standalone: bytes(['../docs/p1/nauatdev.html'], false),
};
console.log(JSON.stringify(result, null, 2));
assert.ok(result.shellJsGzip < 100 * 1024);
assert.ok(result.desktopShell < 1024 ** 2);
assert.ok(result.desktopScene < 2 * 1024 ** 2);
assert.ok(result.compactTotal < result.desktopTotal);
