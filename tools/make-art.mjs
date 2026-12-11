// Generates every PNG in public/assets from the pixel definitions in tools/art.
// Run: npm run art   (the PNGs are committed, so this is only needed after edits)
import { car, cat, hazards, crow, fx, items } from './art/characters.mjs';
import { font } from './art/font.mjs';
import { backgrounds, ground, houseDetails, props, roofs, trees, walls, windowsAndDoors } from './art/world.mjs';

crow(); items(); cat(); car(); hazards(); fx();
walls(); windowsAndDoors(); houseDetails(); roofs(); trees(); props(); ground(); backgrounds();
font();
console.log('art written to public/assets');
