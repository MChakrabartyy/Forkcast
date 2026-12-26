// Draws the app icons from the mark in src/client/mark.tsx. Run it again after changing the mark.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

const mark = '<path d="M8 3h16a6 6 0 0 1 3 11.200V26a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V14.200A6 6 0 0 1 8 3z" fill="#fff"/><circle cx="16" cy="17.500" r="6" fill="#f0761a"/>';
const square = (inset: number, round = 0) => {
  const scale = (512 - inset * 2) / 32;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" rx="${round}" fill="#15181a"/><g transform="translate(${inset} ${inset}) scale(${scale})">${mark}</g></svg>`);
};
const save = (source: Buffer, size: number, path: string) => sharp(source).resize(size).png().toFile(path);
await Promise.all([
  save(square(84, 112), 192, 'public/icons/192.png'), save(square(84, 112), 512, 'public/icons/512.png'),
  save(square(116), 512, 'public/icons/maskable.png'), save(square(84), 180, 'src/app/apple-icon.png'),
]);
writeFileSync('src/app/icon.svg', square(84, 112));
