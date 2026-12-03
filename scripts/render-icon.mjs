import { readFileSync, writeFileSync } from 'fs';
import { Resvg } from '@resvg/resvg-js';

const ICON_SIZE_PX = 128;

const svg = readFileSync('images/icon.svg', 'utf8');
const png = new Resvg(svg, { fitTo: { mode: 'width', value: ICON_SIZE_PX } }).render().asPng();
writeFileSync('images/icon.png', png);
console.log(`images/icon.png written (${ICON_SIZE_PX}px)`);
