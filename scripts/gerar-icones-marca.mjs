// Gera os PNGs derivados da marca (favicon, apple-touch-icon, PWA e imagem Open Graph)
// a partir dos SVGs oficiais em public/assets/brand. Nao altera os SVGs.
// Uso: node scripts/gerar-icones-marca.mjs   (requer Playwright/Chromium instalado na maquina)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const marca = join(raiz, 'public/assets/brand');
const saida = join(raiz, 'public/assets/icons');
mkdirSync(saida, { recursive: true });

const svg = (nome) =>
  'data:image/svg+xml;base64,' + readFileSync(join(marca, nome)).toString('base64');
const icone = svg('nexordem-icone-app.svg');
const avatar = svg('nexordem-avatar-redes.svg');

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

async function render(arquivo, largura, altura, html) {
  await page.setViewportSize({ width: largura, height: altura });
  await page.setContent(`<html><body style="margin:0">${html}</body></html>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.screenshot({ path: join(saida, arquivo), omitBackground: true });
}

for (const tam of [16, 32, 180, 192, 512]) {
  const nome = tam === 180 ? 'apple-touch-icon.png' : `icon-${tam}.png`;
  // apple-touch-icon nao aceita transparencia: usa o avatar (fundo navy inteiro)
  const src = tam === 180 ? avatar : icone;
  await render(
    nome,
    tam,
    tam,
    `<img src="${src}" width="${tam}" height="${tam}" style="display:block">`,
  );
}
// maskable: simbolo dentro da zona segura (80%) sobre navy
await render(
  'icon-maskable-512.png',
  512,
  512,
  `<img src="${avatar}" width="512" height="512" style="display:block">`,
);
// Open Graph 1200x630: fundo navy com o simbolo centralizado
await render(
  'og-nexordem.png',
  1200,
  630,
  `<div style="width:1200px;height:630px;background:#0B1B3F;display:flex;align-items:center;justify-content:center">
     <img src="${avatar}" width="630" height="630"></div>`,
);
await browser.close();

// favicon.ico (16 + 32) montado a partir dos PNGs
const pngs = [16, 32].map((t) => [t, readFileSync(join(saida, `icon-${t}.png`))]);
const cab = Buffer.alloc(6 + 16 * pngs.length);
cab.writeUInt16LE(0, 0);
cab.writeUInt16LE(1, 2);
cab.writeUInt16LE(pngs.length, 4);
let offset = cab.length;
pngs.forEach(([t, buf], i) => {
  const b = 6 + 16 * i;
  cab.writeUInt8(t, b);
  cab.writeUInt8(t, b + 1);
  cab.writeUInt8(0, b + 2);
  cab.writeUInt8(0, b + 3);
  cab.writeUInt16LE(1, b + 4);
  cab.writeUInt16LE(32, b + 6);
  cab.writeUInt32LE(buf.length, b + 8);
  cab.writeUInt32LE(offset, b + 12);
  offset += buf.length;
});
writeFileSync(join(raiz, 'public/favicon.ico'), Buffer.concat([cab, ...pngs.map(([, b]) => b)]));
console.log('Icones gerados em public/assets/icons e public/favicon.ico');
