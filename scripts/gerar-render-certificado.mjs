// Empacota a funcao de render do certificado (a mesma do editor) para o Chromium do backend.
// Uso: node scripts/gerar-render-certificado.mjs [pasta-do-backend]   (padrao: ../nexordem_back)
//      node scripts/gerar-render-certificado.mjs --verificar [pasta]  (falha se o pacote do backend estiver velho)
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pasta = join(raiz, 'src/app/features/certificados/render');
const fontes = ['design-certificado.ts', 'render-certificado.ts', 'entrada-chromium.ts'];
const args = process.argv.slice(2);
const verificar = args.includes('--verificar');
const back = resolve(args.find((a) => !a.startsWith('--')) ?? join(raiz, '../nexordem_back'));
const destino = join(back, 'src/main/resources/certificados/render/render-certificado.js');

const hash = createHash('sha256');
for (const f of fontes) {
  hash.update(readFileSync(join(pasta, f)));
}
const sha = hash.digest('hex');

if (verificar) {
  const atual = existsSync(destino) ? readFileSync(destino, 'utf8') : '';
  if (!atual.includes(`sha256-fontes: ${sha}`)) {
    console.error(
      `Pacote do render desatualizado em ${destino}. Rode: node scripts/gerar-render-certificado.mjs`,
    );
    process.exit(1);
  }
  console.log('Pacote do render em dia.');
  process.exit(0);
}

const r = await build({
  entryPoints: [join(pasta, 'entrada-chromium.ts')],
  bundle: true,
  format: 'iife',
  target: 'chrome120',
  minify: false,
  legalComments: 'none',
  write: false,
});
const cabecalho =
  '/* Gerado por nexordem_front/scripts/gerar-render-certificado.mjs: nao edite aqui. Fonte: ' +
  'src/app/features/certificados/render. sha256-fontes: ' +
  sha +
  ' */\n';
mkdirSync(dirname(destino), { recursive: true });
writeFileSync(destino, cabecalho + r.outputFiles[0].text);
console.log(`Gerado ${destino} (${sha.slice(0, 12)})`);
