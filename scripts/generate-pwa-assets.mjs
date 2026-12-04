// Gera os PNGs do PWA (ícones e imagens de abertura do iOS) a partir de src/app/icon.svg.
// O iOS ignora ícone SVG do manifest e mostra tela branca ao abrir sem imagem de abertura.
// Uso: npm run pwa:assets   (os arquivos gerados são versionados; só rode ao mudar o ícone)
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile("src/app/icon.svg", "utf8");
const devices = JSON.parse(await readFile("src/lib/splash-devices.json", "utf8"));
const rounded = Buffer.from(svg);
const square = Buffer.from(svg.replace('rx="112"', 'rx="0"')); // iOS e Android aplicam a própria máscara

const png = (input, size) => sharp(input, { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

await mkdir("public/icons", { recursive: true });
await mkdir("public/splash", { recursive: true });

await writeFile("public/icons/icon-192.png", await png(rounded, 192));
await writeFile("public/icons/icon-512.png", await png(rounded, 512));
await writeFile("public/icons/icon-maskable-512.png", await png(square, 512));
await writeFile("src/app/apple-icon.png", await png(square, 180)); // convenção do Next: vira <link rel="apple-touch-icon">

const themes = { light: "#f5f2ec", dark: "#121714" };
for (const { w, h, dpr } of devices) {
  const W = w * dpr;
  const H = h * dpr;
  const icon = await png(rounded, Math.round(Math.min(W, H) * 0.24));
  for (const [theme, background] of Object.entries(themes)) {
    const file = `public/splash/${W}x${H}-${theme}.png`;
    await sharp({ create: { width: W, height: H, channels: 3, background } })
      .composite([{ input: icon, gravity: "centre" }])
      .png({ compressionLevel: 9, palette: true })
      .toFile(file);
  }
}
console.log(`ok: 3 ícones, apple-icon e ${devices.length * 2} imagens de abertura`);
