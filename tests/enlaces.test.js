// Revisa que los enlaces internos del sitio apunten a páginas o archivos que existen,
// y que todas las páginas estén en el sitemap.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
// Carpetas que viven solo en el servidor (listadas en .gitignore): los enlaces a ellas no se revisan acá.
const soloServidor = fs.readFileSync(path.join(raiz, '.gitignore'), 'utf8').split(/\r?\n/)
  .map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => '/' + l.replace(/^\//, ''));
const paginas = fs.readdirSync(raiz, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !soloServidor.includes(`/${d.name}/`) && fs.existsSync(path.join(raiz, d.name, 'index.html')))
  .map((d) => d.name);
const archivos = ['index.html', '404.html', ...paginas.map((p) => `${p}/index.html`)];

test('los enlaces internos existen', () => {
  const rotos = [];
  for (const archivo of archivos) {
    const html = fs.readFileSync(path.join(raiz, archivo), 'utf8');
    for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"?#]*)/g)) {
      if (soloServidor.some((p) => href.startsWith(p))) continue;
      const destino = path.join(raiz, href);
      const existe = href.endsWith('/') ? fs.existsSync(path.join(destino, 'index.html')) : fs.existsSync(destino);
      if (!existe) rotos.push(`${archivo} → ${href}`);
    }
  }
  assert.deepEqual(rotos, []);
});

test('cada página está en el sitemap', () => {
  const sitemap = fs.readFileSync(path.join(raiz, 'sitemap.xml'), 'utf8');
  const faltan = paginas.filter((p) => !sitemap.includes(`https://calculadoraspyme.com/${p}/`));
  assert.deepEqual(faltan, []);
});
