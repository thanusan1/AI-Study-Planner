import fs from 'fs';

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

for (const size of sizes) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 724 724"><image href="/favicon.svg" width="724" height="724"/></svg>`;
  fs.writeFileSync(`public/icons/icon-${size}x${size}.svg`, svg);
  console.log(`Generated icon-${size}x${size}.svg`);
}

fs.writeFileSync(
  'public/icons/maskable-icon-512x512.svg',
  '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 724 724"><image href="/favicon.svg" x="51" y="51" width="622" height="622"/></svg>',
);
console.log('Generated maskable-icon-512x512.svg');
