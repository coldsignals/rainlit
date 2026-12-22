'use strict';

// Looks a homepage (lib/homepages.js) and a profile card (lib/cards.js) can have, by name:
// public/homepage.js draws them, and has the same lists.

const FONTS = ['rainlit', 'times', 'comic', 'pixel', 'terminal', 'tiny', 'hand', 'script', 'typewriter', 'gothic', 'neon', 'bubble', 'spooky', 'marker'];
const PATTERNS = ['dots', 'stripes', 'checks', 'gingham', 'grid', 'hearts', 'stars', 'flowers', 'zigzag', 'clouds', 'plaid', 'camo', 'hexes', 'circuit'];
const SKIES = ['none', 'rain', 'snow', 'sparkles', 'hearts', 'leaves', 'fog', 'stars'];
// Glow's.
const PERK_PATTERNS = ['starfield', 'bokeh', 'holo', 'waves']; // (they move)
const PERK_SKIES = ['fireflies', 'aurora', 'storm', 'blossoms', 'embers', 'meteors', 'lanterns'];
// A card's finish, over all of it (public/app.js CARD_FINISHES): everyone's, and Glow's.
const FINISHES = ['grain', 'brushed', 'glass'];
const PERK_FINISHES = ['foil', 'gilded'];
// Effects around someone's picture (public/homepage.js DECOS draws them): everyone's, and Glow's.
const DECOS = ['ring', 'orbit', 'halo', 'ears', 'headphones', 'moon', 'laurel', 'pixel', 'snow'];
const PERK_DECOS = ['raincloud', 'moons', 'flames', 'aurora', 'holo', 'neon', 'globe', 'fireflies', 'horizon', 'petals', 'storm'];
// Gifts (lib/gifts.js): free to claim till `until`, then kept by whoever did. (Christmas '26: till
// the 31st of December 2026 is over everywhere on Earth.)
const GIFT_DECOS = { xmas26: { until: Date.UTC(2027, 0, 1, 12) } };

module.exports = { FONTS, PATTERNS, SKIES, PERK_PATTERNS, PERK_SKIES, DECOS, PERK_DECOS, GIFT_DECOS, FINISHES, PERK_FINISHES };
