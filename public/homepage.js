'use strict';

// Homepages (see lib/homepages.js): drawing one. The app uses this (and edits pages with
// homepage-edit.js), and so does the page at rainlit.app/@name (homepage.html).
//
// A page is data: a background, and pieces in the order they're stacked. This turns each piece
// into elements, only ever setting text as text and styles from checked values (the server
// checks them too), so nothing on a page can run or load anything from anywhere else.

(() => {
  const WIDTH = 800; // (a page is this wide, and scales down to fit smaller screens)

  // Everything a piece can be. lib/homepages.js has the same lists.
  const FONTS = {
    rainlit: { label: 'Rainlit', css: '"Bricolage Grotesque", var(--emoji-font, "Twemoji Rainlit"), system-ui, sans-serif' },
    times: { label: 'Old web', css: '"Times New Roman", var(--emoji-font, "Twemoji Rainlit"), Times, "Liberation Serif", "Noto Serif", serif' },
    comic: { label: 'Comic', css: '"Comic Neue", var(--emoji-font, "Twemoji Rainlit"), "Comic Sans MS", cursive' },
    pixel: { label: 'Pixel', css: '"Pixelify Sans", var(--emoji-font, "Twemoji Rainlit"), monospace' },
    terminal: { label: 'Terminal', css: 'VT323, var(--emoji-font, "Twemoji Rainlit"), monospace', scale: 1.3 },
    tiny: { label: 'Tiny pixel', css: 'Silkscreen, var(--emoji-font, "Twemoji Rainlit"), monospace' },
    hand: { label: 'Handwriting', css: 'Caveat, var(--emoji-font, "Twemoji Rainlit"), cursive', scale: 1.25 },
    script: { label: 'Script', css: 'Pacifico, var(--emoji-font, "Twemoji Rainlit"), cursive' },
    typewriter: { label: 'Typewriter', css: '"Special Elite", var(--emoji-font, "Twemoji Rainlit"), monospace' },
    gothic: { label: 'Gothic', css: 'UnifrakturMaguntia, var(--emoji-font, "Twemoji Rainlit"), serif', scale: 1.1 },
    neon: { label: 'Neon', css: 'Monoton, var(--emoji-font, "Twemoji Rainlit"), sans-serif' },
    bubble: { label: 'Bubble', css: '"Rubik Bubbles", var(--emoji-font, "Twemoji Rainlit"), sans-serif' },
    spooky: { label: 'Spooky', css: 'Creepster, var(--emoji-font, "Twemoji Rainlit"), sans-serif', scale: 1.1 },
    marker: { label: 'Marker', css: '"Permanent Marker", var(--emoji-font, "Twemoji Rainlit"), sans-serif' },
  };
  const EFFECTS = { none: 'Plain', shadow: 'Shadow', outline: 'Outline', glow: 'Glow', rainbow: 'Rainbow', blink: 'Blink', marquee: 'Scrolling', wave: 'Wavy', shimmer: 'Shimmer', lamplight: 'Lamplight' };
  const BOXES = { none: 'None', note: 'Sticky note', label: 'Label', box: 'Box', highlight: 'Highlighter', hazard: 'Caution', bubble: 'Speech bubble' };
  const FRAMES = { none: 'None', photo: 'Photo', rounded: 'Rounded', circle: 'Circle', heart: 'Heart', stamp: 'Stamp', window: 'Rain95', xp: 'RainXP', mac: 'Raintosh', browser: 'Rainscape', sticker: 'Sticker', gilded: 'Gilded', neon: 'Neon' };
  const TAPES = { plain: 'Plain', stripes: 'Stripes', dots: 'Dots', checks: 'Checks' };
  const PAPERS = { lined: 'Lined', grid: 'Grid', dotted: 'Dotted', plain: 'Plain', sticky: 'Sticky note', kraft: 'Kraft', torn: 'Torn' };
  const ME_STYLES = { card: 'Card', sticker: 'Sticker', plain: 'Plain' };
  const COUNTERS = { odometer: 'Odometer', led: 'LED', plain: 'Plain' };
  const GUESTBOOKS = { paper: 'Paper', retro: '1999', dark: 'Dark' };
  const ASKS = { paper: 'Paper', retro: '1999', dark: 'Dark' };
  const MUSICS = { tunebox: 'Tunebox', cassette: 'Cassette', plain: 'Plain' };
  const SHELVES = { wood: 'Wood', glass: 'Glass', pixel: 'Pixel', white: 'White' };
  const BUTTONS = { bevel: 'Classic', shiny: 'Shiny', stripes: 'Stripes', dark: 'Dark' };
  // Old desktops' windows: what a video pops up in (and the frames that are windows).
  const WINDOWS = { window: 'Rain95', xp: 'RainXP', mac: 'Raintosh', browser: 'Rainscape', plain: 'Plain' };
  const TASKBARS = { window: 'Rain95', xp: 'RainXP' };
  // What each kind of piece is called (in the editor, and Admin's count of what pages use).
  const PIECE_NAMES = {
    text: 'Words', image: 'Picture', sticker: 'Sticker', tape: 'Tape', paper: 'Paper', me: 'Profile card', counter: 'Visitor counter',
    guestbook: 'Guestbook', music: 'Music player', shelf: 'Shelf', button: 'Friend button', ask: 'Ask me anything', fortune: 'Fortune ball',
    video: 'Video', taskbar: 'Taskbar',
  };
  const PATTERNS = {
    dots: 'Polka dots', stripes: 'Stripes', checks: 'Checks', gingham: 'Gingham', grid: 'Grid', hearts: 'Hearts', stars: 'Stars', flowers: 'Flowers', zigzag: 'Zigzag', clouds: 'Clouds',
    plaid: 'Plaid', camo: 'Camo', hexes: 'Hexagons', circuit: 'Circuit board',
    starfield: 'Starfield', bokeh: 'Bokeh', holo: 'Holo', waves: 'Waves',
  };
  // (Backgrounds that are alive: public/homepage-scenes.js. Each with what its two colours are,
  // and the colours it starts with.)
  const SCENES = {
    warp: { label: 'Starfield flight', colors: ['Space', 'Stars'], c1: '#04050c', c2: '#ffffff' },
    bubbles: { label: 'Bubbles', colors: ['Top', 'Bottom'], c1: '#8fd3ff', c2: '#f3c8ff' },
    pipes: { label: 'Pipes', colors: ['Background', 'First pipe'], c1: '#000000', c2: '#3c78f5' },
    pond: { label: 'Pond', colors: ['Deep water', 'Shallow water'], c1: '#0b3a46', c2: '#3f9a8e' },
    lava: { label: 'Lava lamp', colors: ['Liquid', 'Wax'], c1: '#4a1a7a', c2: '#ff7a2f' },
    bounce: { label: 'Bouncing logo', colors: ['Background', 'Logo'], c1: '#000000', c2: '#5ad1ff' },
    rainglass: { label: 'Rain on glass', colors: ['Night', 'Lights'], c1: '#0c1424', c2: '#ffb85c' },
    browser95: { label: 'Rain95 browser', colors: ['Page', 'Title bar'], c1: '#ffffff', c2: '#000080' },
    browserxp: { label: 'RainXP browser', colors: ['Page', 'Title bar'], c1: '#ffffff', c2: '#0a5ce8' },
    mystify: { label: 'Mystify', colors: ['Background', 'Lines'], c1: '#000000', c2: '#4ff0ff' },
    globe: { label: 'Snow globe', colors: ['Sky', 'Snow'], c1: '#2a4a7f', c2: '#ffffff' },
    constellations: { label: 'Constellations', colors: ['Sky', 'Stars'], c1: '#0b1230', c2: '#d6e4ff' },
    city: { label: 'City at night', colors: ['Sky', 'Windows'], c1: '#151b3d', c2: '#ffd27a' },
    fireplace: { label: 'Fireplace', colors: ['Stone', 'Fire'], c1: '#6a5a52', c2: '#ff8a2a' },
  };
  // ---------- Effects around a picture ----------
  // Picked in Your card (app.js), and seen wherever someone's picture is shown big enough. Each is
  // a few elements over the picture, drawn by homepage.css (.fx-*), sized by the box round the
  // picture (container units), so they look the same at any size. lib/looks.js has the same lists.
  const DECOS = {
    ring: { label: 'Gold ring' }, orbit: { label: 'Orbit' }, halo: { label: 'Halo' }, ears: { label: 'Cat ears' },
    headphones: { label: 'Headphones' }, moon: { label: 'Moon and stars' }, laurel: { label: 'Laurel' }, pixel: { label: 'Pixel frame' }, snow: { label: 'Snowfall' },
    // (A gift: claimed while it's offered (lib/looks.js GIFT_DECOS has till when), then kept.)
    xmas26: { label: "Christmas '26", gift: true, until: Date.UTC(2027, 0, 1, 12), ends: 'the end of December', about: 'String lights that change color, snow, and a couple of presents, around your picture.' },
    raincloud: { label: 'Raincloud', glow: true }, moons: { label: 'Orbiting moons', glow: true }, flames: { label: 'Ring of fire', glow: true },
    aurora: { label: 'Aurora', glow: true }, holo: { label: 'Holographic', glow: true }, neon: { label: 'Neon', glow: true },
    globe: { label: 'Snow globe', glow: true }, fireflies: { label: 'Fireflies', glow: true }, horizon: { label: 'Event horizon', glow: true },
    petals: { label: 'Falling petals', glow: true }, storm: { label: 'Thunderstorm', glow: true },
  };
  const svg = (box, inner, extra = '') => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true"${extra}>${inner}</svg>`;
  // (A laurel: a leafy branch up each side, drawn once.)
  function laurelSvg() {
    let stems = '';
    let leaves = '';
    for (const side of [-1, 1]) {
      const nodes = [];
      for (let k = 0; k < 7; k++) {
        const deg = side < 0 ? 104 + k * 19 : 76 - k * 19;
        const a = (deg * Math.PI) / 180;
        nodes.push([50 + Math.cos(a) * 40.5, 50 + Math.sin(a) * 40.5, deg + side * -90]);
      }
      stems += `<polyline points="${nodes.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" />`;
      nodes.forEach(([x, y, dir], k) => {
        const size = 1 - k * 0.06;
        for (const turn of [-32, 32]) {
          const r = ((dir + turn) * Math.PI) / 180;
          const rx = 5.4 * size;
          const cx = x + Math.cos(r) * rx;
          const cy = y + Math.sin(r) * rx;
          leaves += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${(2.3 * size).toFixed(1)}" transform="rotate(${(dir + turn).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})" fill="${(k + (turn > 0 ? 1 : 0)) % 2 ? '#6aa84f' : '#93cb6f'}" />`;
        }
      });
    }
    return svg(100, `<g fill="none" stroke="#577f3f" stroke-width="1.2" stroke-linecap="round">${stems}</g>${leaves}`);
  }
  // (A pixel frame: a ring of squares round the picture, lit from the top left.)
  function pixelSvg() {
    const N = 36;
    let rects = '';
    for (let y = 0; y < N; y++) {
      let run = null;
      const flush = (x) => {
        if (run) rects += `<rect x="${run.x}" y="${y}" width="${x - run.x}" height="1" fill="${run.c}" />`;
        run = null;
      };
      for (let x = 0; x <= N; x++) {
        const d = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2);
        const lit = x + y < N - 4;
        const c = x === N ? null : d >= 12.3 && d < 14 ? (lit ? '#cfeaff' : '#7cc2ff') : d >= 14 && d < 15.6 ? (lit ? '#5aa9ff' : '#2f6fd1') : d >= 15.6 && d < 16.8 ? '#1b2142' : null;
        if (run && run.c !== c) flush(x);
        if (c && !run) run = { x, c };
      }
    }
    return svg(36, rects, ' shape-rendering="crispEdges"');
  }
  // (Snow resting on top of a picture, lumpy, a few drips hanging over its edge: drawn once. Round
  // the picture's middle; its edge is 34.7 from it.)
  function snowCapSvg() {
    const at = (r, deg) => {
      const a = (deg * Math.PI) / 180;
      return `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`;
    };
    const FROM = 204;
    const TO = 336;
    const N = 60;
    const top = [];
    const under = [];
    for (let k = 0; k <= N; k++) {
      const f = k / N;
      const deg = FROM + (TO - FROM) * f;
      const t = Math.sin(Math.PI * f); // (thickest on top, nothing at its ends)
      top.push(at(34.2 + 4.6 * t ** 0.6 + 0.7 * Math.sin(f * 23) * t, deg));
      const drip = [[0.26, 2.4], [0.45, 3.8], [0.66, 2.9], [0.82, 1.9]].reduce((d, [c, deep]) => d + deep * Math.max(0, 1 - ((f - c) * 20) ** 2), 0);
      under.push(at(33.4 - drip * Math.min(1, t * 1.6), deg));
    }
    return svg(100, `<polygon points="${[...top, ...under.reverse()].join(' ')}" fill="#f8fbff" stroke="#b6cde4" stroke-width="0.6" stroke-linejoin="round"/>`);
  }
  // (Christmas '26: a string of lights round the top two thirds of a picture, each bulb changing
  // color in turn (homepage.css); snow drifted along its bottom, two presents nestled in it at one
  // side. Round the picture's middle; its edge is 34.7 from it.)
  function xmasSvg() {
    const at = (r, deg) => {
      const a = (deg * Math.PI) / 180;
      return `${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
    };
    const FROM = 161;
    const TO = 379;
    const N = 11;
    let wire = `M${at(35.6, FROM)}`;
    let bulbs = '';
    for (let k = 0; k < N; k++) {
      const mid = FROM + ((TO - FROM) * (k + 0.5)) / N;
      wire += ` Q${at(38.8, mid)} ${at(35.6, FROM + ((TO - FROM) * (k + 1)) / N)}`;
      bulbs += `<g transform="translate(${at(36.9, mid)}) rotate(${(mid - 90).toFixed(1)})"><rect x="-1.2" y="-0.4" width="2.4" height="2" rx="0.5" fill="#27303d"/><ellipse class="l" style="animation-delay:-${(k * 3) % 4}s" cx="0" cy="4.1" rx="2.2" ry="2.9"/><ellipse cx="-0.7" cy="3.2" rx="0.6" ry="1" fill="#fff" opacity="0.55"/></g>`;
    }
    // (The drift: its top lumpy, deepest in the middle; its bottom round the picture's.)
    const top = [];
    const under = [];
    for (let k = 0; k <= 40; k++) {
      const f = k / 40;
      const t = Math.sin(Math.PI * f);
      top.push(`${(15.3 + 69.4 * f).toFixed(1)},${(64 + 9.5 * t ** 0.7 + 0.9 * Math.sin(f * 19) * t).toFixed(1)}`);
      under.push(at(37.4, 22 + 136 * f).replace(' ', ','));
    }
    const snow = 'fill="#f8fbff" stroke="#b6cde4" stroke-width="0.6" stroke-linejoin="round"';
    const present = (x, y, w, h, turn, box, shade, ribbon) => `<g transform="rotate(${turn} ${x + w / 2} ${y + h})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="0.8" fill="${box}"/><rect x="${x}" y="${y}" width="${w}" height="${(h * 0.26).toFixed(1)}" rx="0.8" fill="${shade}"/><rect x="${x + w / 2 - 1}" y="${y}" width="2" height="${h}" fill="${ribbon}"/><path d="M${x + w / 2} ${y} q-3.4 -4.2 -4.4 -1.2 q-0.4 1.6 4.4 1.2 q3.4 -4.2 4.4 -1.2 q0.4 1.6 -4.4 1.2Z" fill="${ribbon}" stroke="${ribbon}" stroke-width="0.5" stroke-linejoin="round"/></g>`;
    return svg(100, `<path d="${wire}" fill="none" stroke="#27303d" stroke-width="0.9" stroke-linecap="round"/>${bulbs}`
      + `<polygon points="${[...top, ...under].join(' ')}" ${snow}/>`
      + present(69, 64, 8.5, 7.5, 9, '#3fae6a', '#2f8f55', '#ff5468')
      + present(57, 66, 11.5, 10.5, -5, '#e0424f', '#c2323f', '#ffd65a')
      // (Snow banked up in front of them: part of the drift, just its top edge drawn.)
      + `<path d="M52 78 q3 -3.2 6.5 -1.4 q3.5 -2.8 7 -0.8 q3.4 -3 7.2 -1.6 q3.6 -3.4 6.5 -2.6 q1.6 -0.2 2.3 -1.6 Q70 82 52 83Z" fill="#f8fbff"/><path d="M52 78 q3 -3.2 6.5 -1.4 q3.5 -2.8 7 -0.8 q3.4 -3 7.2 -1.6 q3.6 -3.4 6.5 -2.6 q1.6 -0.2 2.3 -1.6" fill="none" stroke="#b6cde4" stroke-width="0.6" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  // (Somewhere between, the same each time for the same i: so a picture's petals or snow are where
  // they were when it's drawn again.)
  const fxAt = (i, k, lo, hi) => (lo + ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1 * (hi - lo)).toFixed(1);
  // (The i-th of n, spread across from lo to hi: in its own slice, somewhere in it. A few placed by fxAt
  // alone can all land on one side: Snowfall's did, 2026-12-20.)
  const fxSpread = (i, n, k, lo, hi) => (lo + ((i + 0.15 + 0.7 * (((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1)) / n) * (hi - lo)).toFixed(1);
  const orbit = (moons) => `<i class="orbit">${moons}</i>`;
  const DECO_PARTS = {
    ring: () => '<i class="rg"></i>',
    orbit: () => '<i class="rg"></i><i class="rg"></i>',
    halo: () => '<i></i>',
    ears: () => '<i></i><i></i>',
    // (The band over the top of the picture, the cups at its ears: raised after a first look, when the
    // band crossed the top of the picture.)
    headphones: () => svg(100, '<path d="M13 41 A38 38 0 0 1 87 41" fill="none" stroke="#2e3340" stroke-width="5" stroke-linecap="round"/><path d="M17 34 A34 34 0 0 1 83 34" fill="none" stroke="#4d5568" stroke-width="1.2" stroke-linecap="round"/><rect x="3" y="32" width="15" height="29" rx="6.5" fill="#2e3340"/><rect x="14" y="35" width="5.5" height="23" rx="2.7" fill="#4c8dff"/><rect x="82" y="32" width="15" height="29" rx="6.5" fill="#2e3340"/><rect x="80.5" y="35" width="5.5" height="23" rx="2.7" fill="#4c8dff"/><rect x="5" y="35" width="3" height="12" rx="1.5" fill="#4d5568"/>'),
    moon: () => '<i class="crescent"></i><b></b><b></b><b></b>',
    laurel: laurelSvg,
    pixel: pixelSvg,
    raincloud: () => `<i class="cloud"></i>${each(5, (i) => `<b style="left:${58 + i * 6}cqw;animation-delay:-${fxAt(i, 1, 0, 1.1)}s"></b>`)}`,
    moons: () => {
      const moons = '<i class="arm"><b></b></i><i class="arm small"><b></b></i>';
      return `<i class="back">${orbit(moons)}</i><i class="front">${orbit(moons)}</i>`;
    },
    flames: () => `<i class="glow"></i>${each(14, (i) => `<b style="--a:${(i * 360) / 14}deg;animation-delay:-${fxAt(i, 2, 0, 0.9)}s"></b>`)}`,
    aurora: () => '<i class="soft"><i class="rg"></i></i><i class="rg"></i>',
    holo: () => '<i class="rg"></i><i class="glint"></i>',
    neon: () => '<i class="n1"></i><i class="n2"></i>',
    globe: () => `<i class="snow">${each(11, (i) => `<b style="left:${fxAt(i, 3, 2, 92)}%;--s:${fxAt(i, 4, 1.2, 2.6)}cqw;animation-duration:${fxAt(i, 5, 3.5, 6.5)}s;animation-delay:-${fxAt(i, 6, 0, 6)}s"></b>`)}</i><i class="glass"></i><i class="base"></i>`,
    fireflies: () => each(6, (i) => `<i style="--r:${fxAt(i, 7, 30, 46)}cqw;animation-duration:${fxAt(i, 8, 7, 14)}s;animation-delay:-${fxAt(i, 9, 0, 14)}s;animation-direction:${i % 2 ? 'reverse' : 'normal'}"><b style="animation-delay:-${fxAt(i, 10, 0, 2.6)}s"></b></i>`),
    horizon: () => '<i class="back"><i class="disk"></i></i><i class="photon"></i><i class="front"><i class="disk"></i></i>',
    petals: () => each(7, (i) => `<b style="left:${fxAt(i, 11, 4, 88)}%;animation-duration:${fxAt(i, 12, 4.5, 8)}s;animation-delay:-${fxAt(i, 13, 0, 8)}s"></b>`),
    snow: () => {
      // (Far ones behind the picture: smaller, slower. Near ones in front: bigger, quicker.)
      const flakes = (n, k, near) => each(n, (i) => `<b style="left:${fxSpread(i, n, k, 2, 94)}%;--s:${fxAt(i, k + 1, near ? 2.8 : 1.8, near ? 4 : 2.8)}cqw;animation-duration:${fxAt(i, k + 2, near ? 5.5 : 8, near ? 8.5 : 12)}s;animation-delay:-${fxAt(i, k + 3, 0, 12)}s"></b>`);
      return `<i class="back">${flakes(9, 20, false)}</i>${snowCapSvg()}<i class="front">${flakes(6, 30, true)}</i>`;
    },
    storm: () => '<i class="rg"></i><i class="flash"></i><i class="bolt"></i>',
    xmas26: xmasSvg,
  };
  // An effect's elements, to put over a picture (its parent: position relative, and round).
  function decoEl(key) {
    const fx = document.createElement('span');
    fx.className = `fx fx-${key}`;
    fx.dataset.fx = key;
    fx.setAttribute('aria-hidden', 'true');
    fx.innerHTML = DECO_PARTS[key] ? DECO_PARTS[key]() : '';
    fxInStep(fx);
    return fx;
  }
  // Something that moves (an effect round a picture, a card's finish), in step with the page's
  // clock: once it's on the page, each of its animations (its pseudo-elements' too) is put where
  // it'd be had it started with the page, so one made again (a list drawn again) carries on where
  // the last was rather than starting over. (Hidden till then: a frame, or a few if it's not on the
  // page yet. Setting the time leaves a paused one paused.)
  function fxInStep(node) {
    node.style.visibility = 'hidden';
    let tries = 0;
    const go = () => {
      if (!node.isConnected && ++tries < 30) return void requestAnimationFrame(go);
      const now = document.timeline && document.timeline.currentTime != null ? document.timeline.currentTime : performance.now();
      if (node.getAnimations) {
        for (const a of node.getAnimations({ subtree: true })) {
          try {
            a.currentTime = now;
          } catch {}
        }
      }
      node.style.visibility = '';
    };
    requestAnimationFrame(go);
  }

  const SKIES = { none: 'Nothing', rain: 'Rain', snow: 'Snow', sparkles: 'Sparkles', hearts: 'Floating hearts', leaves: 'Autumn leaves', fog: 'Fog', stars: 'Twinkling stars', fireflies: 'Fireflies', aurora: 'Aurora', storm: 'Thunderstorm', blossoms: 'Cherry blossoms', embers: 'Embers', meteors: 'Shooting stars', lanterns: 'Floating lanterns' };
  const TRAILS = { none: 'Nothing', sparkles: 'Sparkles', hearts: 'Hearts', stars: 'Stars', bubbles: 'Bubbles', raindrops: 'Raindrops', pixels: 'Pixels', paws: 'Paw prints', torch: 'Torchlight' };
  // (Stamps for a guestbook entry: lib/homepages.js STAMPS.)
  const STAMPS = ['heart', 'star', 'sparkle', 'moon', 'flame', 'raindrop', 'umbrella', 'flower', 'leaf', 'mushroom', 'ghost', 'crown',
    'bolt', 'gem', 'rainbow', 'smiley', 'music', 'controller', 'rocket', 'planet', 'coffee', 'skull', 'sword'];
  const CLICKS = { none: 'Nothing', confetti: 'Confetti', hearts: 'Hearts', stars: 'Stars', ripples: 'Ripples', fireworks: 'Fireworks' };
  // Glow's extras (lib/homepages.js): anyone can see them on a page, people with Glow can use them.
  const PERKS = {
    fx: ['shimmer', 'lamplight'], frame: ['gilded', 'neon'], sky: ['fireflies', 'aurora', 'storm', 'blossoms', 'embers', 'meteors', 'lanterns'],
    pattern: ['starfield', 'bokeh', 'holo', 'waves'], scene: ['pipes', 'pond', 'lava', 'mystify', 'globe', 'constellations', 'city', 'fireplace'], trail: ['sparkles', 'hearts', 'stars', 'bubbles', 'raindrops', 'pixels', 'paws', 'torch'],
    click: ['confetti', 'hearts', 'stars', 'ripples', 'fireworks'], pet: ['drop', 'dragon', 'fox'], piece: ['fortune'],
  };

  // ---------- Pixel stickers ----------
  // Drawn a letter per pixel (these colors), with their outline. (Made with a little script:
  // each is drawn in its colors, and outlined automatically.)
  const PAL = {
    k: '#2a1f33', w: '#ffffff', W: '#e6e1f2', r: '#ef4d5e', R: '#b3263e', p: '#ff8cc6', P: '#ffd0e6', q: '#e2559a',
    o: '#ff9f43', O: '#d9661f', y: '#ffd84d', Y: '#fff3a8', g: '#6ad07a', G: '#2f9150', c: '#8ae4ff', b: '#4c8dff',
    B: '#2c55c9', v: '#a57bff', V: '#6a45c9', n: '#a86a3d', N: '#6b3f22', s: '#bdb8cc', S: '#7a7590',
  };
  const PIXEL = {
    'heart': ["...kkk....kkk...", "..krrrk..krrrk..", ".krrrrrkkrrrrrk.", "krrwwrrrrrrrrrrk", "krrwrrrrrrrrrrrk", "krrrrrrrrrrrrrrk", "krrrrrrrrrrrrRRk", ".krrrrrrrrrrrRk.", "..krrrrrrrrrRk..", "...krrrrrrrRk...", "....krrrrrRk....", ".....krrrRk.....", "......krRk......", ".......kk......."],
    'heart-pink': ["...kkk....kkk...", "..kpppk..kpppk..", ".kpppppkkpppppk.", "kppwwppppppppppk", "kppwpppppppppppk", "kppppppppppppppk", "kppppppppppppqqk", ".kpppppppppppqk.", "..kpppppppppqk..", "...kpppppppqk...", "....kpppppqk....", ".....kpppqk.....", "......kpqk......", ".......kk......."],
    'star': [".......kk.......", "......kyyk......", "......kyyk......", ".....kyyyyk.....", ".kkkkkyYyykkkkk.", "kyyyyyyYyyyyyyyk", ".kyyyyyyyyyyyyk.", "..kyyyyyyyyyyk..", "...kyyyyyyyyk...", "...kyyyyyyyok...", "..kyyyyyyyyyok..", "..kyyyokkyyyok..", ".kyyokk..kkyyok.", ".kyok......kyok.", "..kk........kk.."],
    'sparkle': [".......k.......", "......kyk......", "......kyk......", ".....kyYyk.....", ".....kyYyk.....", ".kkkkyYwYykkkk.", "kyyyyYwwwYyyyyk", ".kkkkyYwYykkkk.", ".....kyYyk.....", ".....kyYyk.....", "......kyk......", "......kyk......", ".......k......."],
    'moon': ["......kkkk.", "....kkyyyyk", "...kyYyyyk.", "..kyYyyyk..", ".kyYyyyk...", ".kyYyyk....", "kyYyyyk....", "kyYyyk.....", "kyYyyk.....", "kyYyyyk....", ".kyYyyk....", ".kyyyyyk...", "..kyyyyok..", "...kyyyyok.", "....kkyyyok", "......kkkk."],
    'flame': ["......k......", ".....kok.....", "....kook.....", "....koook....", "...koyook....", "...koyyook...", "..kooyyyook..", ".kooyyyyyook.", ".koyyYYyyyok.", "kooyYYYYyyook", "koyyYkYYkyyok", "koyyYYYYYyyok", "kooyyYYYyyook", ".kooyyyyyook.", "..koooooook..", "...kkkkkkk..."],
    'raindrop': [".....k.....", "....kbk....", "....kbk....", "...kbbbk...", "...kbbbk...", "..kbbbbbk..", "..kbcbbbk..", ".kbcbbbbbk.", "kbbcbbbbbbk", "kbcbbbbbbbk", "kbbbbbbbbBk", "kbbbbbbbBBk", ".kbbbbbBBk.", "..kbBBBBk..", "...kkkkk..."],
    'cloud': [".....kkk........", "....kwwwk.kkk...", "...kwwwwwkwwwk..", "..kwwwwwwwwwwwk.", ".kwwwwwwwwwwwwwk", "kwwwwwwwwwwwwwwk", "kwwwwwwwwwwwwwwk", ".kWWwwwwwwwwWWk.", "..kWWWWWWWWWWk..", "...kkkkkkkkkk..."],
    'umbrella': [".......kk.......", ".....kkrrkk.....", "...kkrrrrrrkk...", "..krrrrrrrrrrk..", ".krrwrrrrrrrrrk.", "krrwrrrrrrrrrrrk", "krrrrrrrrrrrrrrk", "krkrrrkrrkrrrkrk", ".k.kkk.knkkkk.k.", ".......knk......", ".......knk......", ".....k.knk......", "....knkknk......", ".....knnk.......", "......kk........"],
    'flower': ["......kk......", "...kkkppkkk...", "..kppkppkppk..", "..kpPppppppk..", ".kkkppyyppkkk.", "kpPppyyyyppppk", "kppppyyoyppppk", ".kkkppyoppkkk.", "..kppppppppk..", "..kppkppkppk..", "...kkkppkkk...", "......kk......"],
    'leaf': ["...........kkk.", "........kkkgggk", "......kkggggggk", ".....kggggggGgk", "....kgggggGgggk", "...kggggGgggggk", "..kgggGggggggk.", "..kggGgggggggk.", ".kggGgggggggk..", ".kgGgggggGgk...", ".kGgggggggk....", "kGkggggkkk.....", "kGkkkkk........", ".k............."],
    'mushroom': ["......kkkk......", "....kkrrrrkk....", "...krrrrrrrrk...", "..krrwwrrrrrrk..", ".krrrwwrrrwwrrk.", ".krrrrrrrrwwrrk.", "krrwwrrrrrrrrrrk", "krrwwrrrwwrrrrrk", "kRRRRRRRRRRRRRRk", ".kkkkwwwwwwkkkk.", "....kwwwwwwk....", "....kwwwwwWk....", "....kWwwwWWk....", ".....kkkkkk....."],
    'cherry': ["...........kk...", "..........kGgk..", ".........kgGk...", "........kgkgk...", ".......kgk.kgk..", "......kgk..kgk..", "...kkkgk...kkgk.", "..krrgk...krrgk.", ".krrrrrk.krrrrrk", "krrwrrrrkrrwrrrk", "krwrrrrrkrwrrrrk", "krrrrrRrkrrrrRrk", ".krrrRRk.krrRRk.", "..kRRRk...kRRk..", "...kkk.....kk..."],
    'ghost': [".....kkkkkk.....", "...kkwwwwwwkk...", "..kwwwwwwwwwwk..", ".kwwwwwwwwwwwwk.", ".kwwwwwwwwwwwwk.", "kwwwkkwwwwkkwwwk", "kwwwkkwwwwkkwwwk", "kwwwwwwwwwwwwwwk", "kwwwwwwkkwwwwwwk", "kwwwwwwwwwwwwwwk", "kwwwwwwwwwwwwwwk", "kwwwwwwwwwwwwWWk", "kwWwwwWWwwwWWwWk", ".kWkkWWkWWWWkWk.", "..k..kk.kkkk.k.."],
    'crown': [".k.....k.....k.", "kyk...kyk...kyk", "kyyk.kyyyk.kyyk", "kyyykkyrykkyyyk", "kyyyykyyykyyyyk", "kyyyyyyyyyyyyyk", "kyyryyybyyyryyk", "kyyyyyyyyyyyyyk", "koooooooooooook", ".kkkkkkkkkkkkk."],
    'bolt': [".......kkkk.", "......kyyyyk", ".....kyyyyk.", "....kyyyyk..", "...kyyyykkk.", "..kyyyyyyyyk", ".kyyyyyyyyk.", "..kkkkyyyk..", "....kyyyk...", "...kyyyk....", "..kyyok.....", ".kyokk......", "kokk........", ".k.........."],
    'gem': ["....kkkkkkk....", "...kccccccck...", "..kcwcccccbck..", ".kcwwcccccbbck.", "kcccccccccbbbck", ".kbbbbbbbbbbbk.", "..kbbcbbbbbBk..", "...kbbcbbbBk...", "....kbbbbBk....", ".....kbbBk.....", "......kBk......", ".......k......."],
    'rainbow': ["......kkkkkk......", "....kkrrrrrrkk....", "...krroooooorrk...", "..krooyyyyyyoork..", ".krooyyggggyyoork.", ".kroyggbbbbggyork.", "kroyygbvvvvbgyyork", "kroygbvvkkvvbgyork", "kroygbvk..kvbgyork", ".kkkkkk....kkkkkk."],
    'eye': ["......kkkkkk......", "....kkwwwwwwkk....", "..kkwwwwwwwwwwkk..", ".kwwwwwbbbbwwwwwk.", "kwwwwwbbkkbbwwwwwk", "kwwwwbbkkkkbbwwwwk", "kwwwwbbkkwkbbwwwwk", ".kwwwwbbkkbbwwwwk.", "..kkwwwbbbbwwwkk..", "....kkwwwwwwkk....", "......kkkkkk......"],
    'smiley': ["......kkkk......", "....kkyyyykk....", "...kyyyyyyyyk...", "..kyyyyyyyyyyk..", ".kyyyyyyyyyyyyk.", ".kyyykyyyykyyyk.", "kyyyykyyyykyyyyk", "kyyyyyyyyyyyyyyk", "kyyyyyyyyyyyyyyk", "kyyykyyyyyykyyyk", ".kypykyyyykypyk.", ".kyyyykkkkyyyyk.", "..kyyyyyyyyyyk..", "...kyyyyyyyyk...", "....kkyyyykk....", "......kkkk......"],
    'bow': ["..kk..........kk..", ".kppk........kppk.", "kppppk......kppppk", "kppPppk.kk.kppPppk", "kppPPppkppkppPPppk", "kpppPPppqqppPPpppk", "kppppPpqqqqpPppppk", "kpppppppqqpppppppk", "kpppppkkppkkpppppk", ".kpppkkppkppkkpppk", "..kkk.kppkkppkkkk.", ".....kppk..kppk...", ".....kpk....kpk...", "......k......k...."],
    'music': ["....kkkkkkk", "....kkkkkkk", "....k.....k", "....k.....k", "....k.....k", "....k.....k", "....k.....k", "....k.....k", ".kkkk..kkkk", "kkkkk.kkkkk", "kkkk..kkkk."],
    'cursor': ["k..........", "kk.........", "kwk........", "kwwk.......", "kwwwk......", "kwwwwk.....", "kwwwwwk....", "kwwwwwwk...", "kwwwwwwwk..", "kwwwwwwwwk.", "kwwwwwkkkkk", "kwwkwwk....", "kwk.kwwk...", "kk..kwwk...", "k....kwwk..", ".....kwwk..", "......kk..."],
    'floppy': [".kkkkkkkkkkkk..", "kbbbbbbbbbbbbk.", "kbbbssssssbbbbk", "kbbbssssSsbbbbk", "kbbbssssSsbbbbk", "kbbbssssssbbbbk", "kbbbbbbbbbbbbbk", "kbbwwwwwwwwwbbk", "kbbwwkkkkkwwbbk", "kbbwwwwwwwwwbbk", "kbbwwkkkkwwwbbk", "kbbwwwwwwwwwbbk", "kbbwwwwwwwwwbbk", ".kkkkkkkkkkkkk."],
    'controller': ["...kkkkkkkkkk...", "..kssssssssssk..", ".kSSSSSSSSSSSSk.", "kSSSwSSSSSSySSSk", "kSSwwwSSSSbSrSSk", "kSSSwSSkkSSgSSSk", "kSSSSSSSSSSSSSSk", "kSSSSSkkkkSSSSSk", ".kSSSk....kSSSk.", "..kkk......kkk.."],
    'headphones': [".....kkkkkk.....", "...kkSSSSSSkk...", "..kSSssssssSSk..", ".kSSskkkkkksSSk.", ".kSsk......ksSk.", "kSSk........kSSk", "kSSk........kSSk", "kSSSk......kSSSk", "krrSSk....kSSrrk", "krrSSk....kSSrrk", "krrSSk....kSSrrk", "krRSSk....kSSRrk", ".kRSSk....kSSRk.", "..kkk......kkk.."],
    'skull': ["....kkkkkk....", "..kkwwwwwwkk..", ".kwwwwwwwwwwk.", "kwwwwwwwwwwwWk", "kwwwwwwwwwwwWk", "kwkkkwwwwkkkWk", "kwkkkkwwkkkkWk", "kwwkkwwwwkkwWk", ".kwwwwkkwwwWk.", "..kwwwwwwwWk..", "..kwkwkwkwWk..", "...kwwwwWWk...", "....kkkkkk...."],
    'sword': ["....k....", "...kwk...", "..kwsSk..", "..kwsSk..", "..kwsSk..", "..kwsSk..", "..kwsSk..", "..kwsSk..", "..kwsSk..", ".kkwsSkk.", "kOyyyyyOk", ".kkknkkk.", "...kNk...", "...knk...", "..kyYyk..", "...kkk..."],
    'rocket': ["....kk....", "...krrk...", "..krrrrk..", "..kwwwWk..", ".kwwbbwWk.", ".kwbccbWk.", ".kwbccbWk.", ".kwwbbwWk.", ".kwwwwwWk.", "krwwwwwWrk", "krrwwwWrrk", "krrkSSkrrk", ".kkoyyokk.", "...kook...", "....kk...."],
    'planet': [".......kkkk.......", ".....kkooOOkk.....", "....kooooooOOk....", ".kkkoooooooooOkkk.", "kYYkooooooooOOkYYk", "kYYYYYYYYYYYYYYYYk", ".kyyyyyyyyyyyyyyk.", "..kkoooooooooOkk..", "....kooooooOOk....", ".....kkooOOkk.....", ".......kkkk......."],
    'basketball': [".....kkkkk.....", "....kookook....", "...koookoook...", "..kkoookoookk..", ".kokoookoookok.", "koookookookoook", "koookookookoook", "kkkkkkkkkkkkkkk", "koookookookoOOk", "koookookookOOOk", ".kokoookooOkOk.", "..kkoookoOOkk..", "...koookOOOk...", "....kookOOk....", ".....kkkkk....."],
    'coffee': ["...k..k.....", "..kWkkWk....", "...kWkkWk...", ".kkWkkWkk...", "kwwwwwwwwkk.", "kwNNNNNNwwwk", "kwwwwwwwWkwk", "krrrrrrrRkwk", "kwwwwwwwWwwk", "kwwwwwwwWkk.", ".kwwwwwwWk..", "..kWWWWWk...", "...kkkkk...."],
    // An old desktop's (drawn in a script too, not outlined: they come that way).
    'computer': ["..kkkkkkkkkkkk..", ".kWWWWWWWWWWWWk.", ".kWkkkkkkkkkkWk.", ".kWkbbbbbbbbkWk.", ".kWkbcbbbbbbkWk.", ".kWkbbcbbbbbkWk.", ".kWkbbbbbbbbkWk.", ".kWkkkkkkkkkkWk.", ".kWWWWWWWWWgWWk.", ".kkkkkkkkkkkkkk.", "......kSSk......", "....kkkkkkkk....", "..kWWWWWWWWWWk..", ".kWsWsWsWsWsWWk.", "kkkkkkkkkkkkkkkk"],
    'folder': [".kkkkkk.........", "kooooook........", "koooooookkkkkkk.", "kooooooooooooook", "kokkkkkkkkkkkkkk", "kkYyyyyyyyyyyyyk", "kkyyyyyyyyyyyyyk", "kkyyyyyyyyyyyyyk", "kkyyyyyyyyyyyyyk", "kkyyyyyyyyyyyyOk", "kkyyyyyyyyyyyOOk", ".kkkkkkkkkkkkkkk"],
    'trash': ["......kkkk......", "..kkkkWWWWkkkk..", ".kWWWWWWWWWWWWk.", ".kkkkkkkkkkkkkk.", "..kWsWsWsWsWsk..", "..kWsWsWsWsWsk..", "..kWsWsWsWsWsk..", "..kWsWsWsWsWsk..", "...kWsWsWsWsk...", "...kWsWsWsWsk...", "...kWsWsWsWsk...", "....kkkkkkkk...."],
    'globe': [".....kkkkkk.....", "...kkbbggbbbkk..", "..kbbgggbbbbbbk.", ".kbbbggggbbgbbbk", ".kbbbbggbbgggbbk", "kbbbbbgbbbggggbk", "kbbbbbbbbbgggbbk", "kbggbbbbbbbgbbbk", "kbgggbbbbbbbbbBk", "kbbgggbbbbbbbbBk", ".kbbggbbbbbbbBk.", ".kbbbgbbbbbbBBk.", "..kbbbbbbbbBBk..", "...kkBBBBBBkk...", ".....kkkkkk....."],
    'mail': ["kkkkkkkkkkkkkkkk", "kWkwwwwwwwwwwkWk", "kwWkwwwwwwwwkWwk", "kwwWkwwwwwwkWwwk", "kwwwWkwwwwkWwwwk", "kwwwwWkkkkWwwwwk", "kwwwwwWWWWwwwwwk", "kwwwwwwwwwwwwwwk", "kwwwwwwwwwwrrwwk", "kWWWWWWWWWWrrWWk", "kkkkkkkkkkkkkkkk"],
    'notepad': ["..kkkkkkkkkkk...", ".kbBkbBkbBkbBk..", ".kwwwwwwwwwwwk..", ".kwkkkkkkkwwwk..", ".kwwwwwwwwwwwk..", ".kwkkkkkkkkkwk..", ".kwwwwwwwwwwwk..", ".kwkkkkkkwwwwk..", ".kwwwwwwwwwwwk..", ".kwkkkkkkkkwwk..", ".kwwwwwwwwwwwk..", ".kWWWWWWWWWWWk..", "..kkkkkkkkkkk..."],
    'hourglass': ["kkkkkkkkkkkk", "kNNNNNNNNNNk", ".kkkkkkkkkk.", ".kwYyyyyywk.", "..kwYyyywk..", "...kwyywk...", "....kwyk....", "....kwyk....", "...kwwywk...", "..kwwwywwk..", ".kwwwyyywwk.", ".kwyyyyyyyk.", ".kkkkkkkkkk.", "kNNNNNNNNNNk", "kkkkkkkkkkkk"],
    'warning': [".......kk.......", "......kyyk......", "......kyyk......", ".....kyyyyk.....", ".....kykkyk.....", "....kyykkyyk....", "....kyykkyyk....", "...kyyykkyyyk...", "...kyyykkyyyk...", "..kyyyyyyyyyyk..", "..kyyyykkyyyyk..", ".kyyyyykkyyyyyk.", ".kyyyyyyyyyyyOk.", "kkkkkkkkkkkkkkkk"],
    'error': [".....kkkkkk.....", "...kkrrrrrrkk...", "..krrrrrrrrrrk..", ".krrwwrrrrwwrrk.", ".krrwwwrrwwwrrk.", "krrrrwwwwwwrrrRk", "krrrrrwwwwrrrrRk", "krrrrrwwwwrrrrRk", "krrrrwwwwwwrrrRk", ".krrwwwrrwwwrRk.", ".krrwwrrrrwwRRk.", "..krrrrrrrRRRk..", "...kkRRRRRRkk...", ".....kkkkkk....."],
    'cd': [".....kkkkkk.....", "...kkWWWWccWkk..", "..kWWWWWccvvWWk.", ".kWWWWWWcvvWWWWk", ".kWWWWWWvvWWWWWk", "kWWWWWkkkkWWWWWk", "kWWWWkwwwwkWWWWk", "kWWWWkwkkwkWWWWk", "kppWWkwkkwkWWWWk", "kWppWkwwwwkWWWWk", ".kWyyWkkkkWWWWk.", ".kWWyyWWWWWWWSk.", "..kWWWWWWWWWSk..", "...kkWWWWWSkk...", ".....kkkkkk....."],
  };
  const PIXEL_NAMES = {
    heart: 'Heart', 'heart-pink': 'Pink heart', star: 'Star', sparkle: 'Sparkle', moon: 'Moon', flame: 'Little flame',
    raindrop: 'Raindrop', cloud: 'Cloud', umbrella: 'Umbrella', flower: 'Flower', leaf: 'Leaf', mushroom: 'Mushroom',
    cherry: 'Cherries', ghost: 'Ghost', crown: 'Crown', bolt: 'Lightning', gem: 'Gem', rainbow: 'Rainbow', eye: 'Eye',
    smiley: 'Smiley', bow: 'Bow', music: 'Music', cursor: 'Cursor', floppy: 'Floppy disk',
    controller: 'Controller', headphones: 'Headphones', skull: 'Skull', sword: 'Sword', rocket: 'Rocket', planet: 'Planet',
    basketball: 'Basketball', coffee: 'Coffee',
    computer: 'Computer', folder: 'Folder', trash: 'Bin', globe: 'The Internet', mail: 'Mail', notepad: 'Notepad',
    hourglass: 'Hourglass', warning: 'Warning', error: 'Error', cd: 'CD',
  };
  // (The old desktop's, in a row of their own in the editor.)
  const DESKTOP = ['computer', 'folder', 'trash', 'globe', 'mail', 'notepad', 'hourglass', 'warning', 'error', 'cd', 'cursor', 'floppy'];

  const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  // Pixels (rows of letters, each a colour) as rectangles, a run of one colour at a time (`dx`
  // along), and as a picture.
  function rectsOf(rows, colors, dx = 0) {
    let rects = '';
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        const c = row[x];
        let n = 1;
        while (x + n < row.length && row[x + n] === c) n++;
        if (c !== '.' && colors[c]) rects += `<rect x="${x + dx}" y="${y}" width="${n}" height="1" fill="${colors[c]}"/>`;
        x += n;
      }
    });
    return rects;
  }
  function pixelsSrc(rows, colors) {
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${rectsOf(rows, colors)}</svg>`)}`;
  }
  const pixelCache = new Map();
  // A pixel sticker as a picture.
  function pixelSrc(name) {
    if (!PIXEL[name]) return null;
    if (!pixelCache.has(name)) pixelCache.set(name, pixelsSrc(PIXEL[name], PAL));
    return pixelCache.get(name);
  }
  const pixelRatio = (name) => (PIXEL[name] ? PIXEL[name].length / PIXEL[name][0].length : 1);

  // ---------- Colors and backgrounds ----------

  const HEX = /^#[0-9a-f]{6}$/i;
  const hex = (v, dflt) => (HEX.test(v || '') ? v : dflt);
  function rgba(h, a) {
    const n = parseInt(hex(h, '#000000').slice(1), 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }
  // Light or dark? (For text that sits on a color.)
  function light(h) {
    const n = parseInt(hex(h, '#000000').slice(1), 16);
    return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150;
  }

  const TILES = {
    hearts: (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" fill="${a}"/><g fill="${b}"><path d="M14 22 7.5 15.6a4 4 0 0 1 6.5-4.6 4 4 0 0 1 6.5 4.6Z"/><path d="M42 50 35.5 43.6a4 4 0 0 1 6.5-4.6 4 4 0 0 1 6.5 4.6Z"/></g></svg>`,
    stars: (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="${a}"/><g fill="${b}"><path d="M24 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M84 70l1.5 4.5 4.5 1.5-4.5 1.5L84 82l-1.5-4.5L78 76l4.5-1.5z"/><circle cx="60" cy="30" r="1.6"/><circle cx="100" cy="18" r="1.1"/><circle cx="14" cy="80" r="1.4"/><circle cx="46" cy="100" r="1"/><circle cx="108" cy="104" r="1.6"/><circle cx="70" cy="52" r="0.9"/><circle cx="36" cy="58" r="1.1" opacity=".7"/><circle cx="94" cy="44" r="0.8" opacity=".7"/></g></svg>`,
    flowers: (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${a}"/><g fill="${b}">${[[16, 16], [48, 48]].map(([x, y]) => [0, 72, 144, 216, 288].map((d) => `<circle cx="${x + 5 * Math.cos((d * Math.PI) / 180)}" cy="${y + 5 * Math.sin((d * Math.PI) / 180)}" r="3.6"/>`).join('')).join('')}</g><g fill="${a}" opacity=".85"><circle cx="16" cy="16" r="2.2"/><circle cx="48" cy="48" r="2.2"/></g></svg>`,
    clouds: (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="110"><rect width="160" height="110" fill="${a}"/><g fill="${b}"><path d="M20 40a10 10 0 0 1 9-10 13 13 0 0 1 24-3 9 9 0 0 1 13 8 8 8 0 0 1-1 16H28a9 9 0 0 1-8-11z"/><path d="M96 92a8 8 0 0 1 7-8 10 10 0 0 1 19-2 7 7 0 0 1 10 6 6 6 0 0 1-1 12h-29a7 7 0 0 1-6-8z"/></g></svg>`,
    // (Tartan: wide bands each way, darker where they cross, and thin lines.)
    plaid: (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${a}"/><g fill="${b}" opacity=".32"><rect y="8" width="64" height="16"/><rect x="8" width="16" height="64"/></g><g fill="${b}" opacity=".7"><rect y="44" width="64" height="3"/><rect x="44" width="3" height="64"/></g><g fill="#ffffff" opacity=".12"><rect y="36" width="64" height="1.5"/><rect x="36" width="1.5" height="64"/></g></svg>`,
    // (Blotches in three shades, carrying on from one tile to the next.)
    camo: (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><defs><g id="c"><g fill="${b}" opacity=".55"><path d="M10 40C30 12 70 20 84 36s36 10 44 26-16 30-36 22-32 8-52 2-26-24-20-46Z"/><path d="M100 120c18-16 50-10 68 4s8 36-14 36-26 16-46 10-24-34-8-50Z"/></g><g fill="${b}"><path d="M60 100c14-12 32-4 34 10s-12 22-24 30-30 4-32-10 10-20 22-30Z"/><path d="M130 10c16-10 38-4 42 12s-14 22-26 32-30 4-30-12 2-24 14-32Z"/><path d="M20 130c10-6 20 0 18 10s-16 16-24 10-4-14 6-20Z"/></g><g fill="#000000" opacity=".25"><path d="M90 50c10-6 22 0 20 10s-16 12-22 4-4-10 2-14Z"/><path d="M150 80c10-6 22 2 18 12s-18 8-22 2-2-10 4-14Z"/><path d="M40 10c8-6 20-2 18 8s-14 10-20 4-4-8 2-12Z"/></g></g></defs><rect width="160" height="160" fill="${a}"/><use href="#c"/><use href="#c" x="-160"/><use href="#c" y="-160"/><use href="#c" x="-160" y="-160"/></svg>`,
    // (A honeycomb, in lines.)
    hexes: (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" width="45" height="26"><rect width="45" height="26" fill="${a}"/><path d="M0 13 7.5 0h15L30 13l-7.5 13h-15ZM30 13h15" fill="none" stroke="${b}" stroke-width="1.6"/></svg>`,
    // (Traces and pads, carrying on from one tile to the next.)
    circuit: (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="${a}"/><g fill="none" stroke="${b}" stroke-width="2" opacity=".85"><path d="M0 24h30l12 12v24h54M60 24h36M0 60h18M72 0v14M72 82v14M24 96V78l12-12h10M24 0v8"/></g><g fill="${b}"><circle cx="60" cy="24" r="3.5"/><circle cx="18" cy="60" r="3.5"/><circle cx="72" cy="14" r="3.5"/><circle cx="72" cy="82" r="3.5"/><circle cx="46" cy="66" r="3.5"/><circle cx="24" cy="8" r="3.5"/></g><g fill="${a}"><circle cx="60" cy="24" r="1.4"/><circle cx="18" cy="60" r="1.4"/><circle cx="72" cy="14" r="1.4"/><circle cx="72" cy="82" r="1.4"/><circle cx="46" cy="66" r="1.4"/><circle cx="24" cy="8" r="1.4"/></g></svg>`,
  };

  // Glow's patterns move, in the page's two colours: stars drifting past (the brightest
  // twinkling), soft lights rising, a sheen like a hologram's, and waves. Each is a few layers
  // (these), that slide over each other behind the page (patternLayer, and homepage.css).
  const tile = (w, h, inner) => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${inner}</svg>`);
  const soft = (id, c, a = 1) => `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".45" stop-color="${c}" stop-opacity="${a * 0.55}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>`;
  const spark = (x, y, r) => `<path d="M${x} ${y - r}Q${x + r * 0.14} ${y - r * 0.14} ${x + r} ${y}Q${x + r * 0.14} ${y + r * 0.14} ${x} ${y + r}Q${x - r * 0.14} ${y + r * 0.14} ${x - r} ${y}Q${x - r * 0.14} ${y - r * 0.14} ${x} ${y - r}Z"/>`;
  // (A colour some of the way to white, for the brightest lights.)
  function whiter(h, k) {
    const n = parseInt(hex(h, '#000000').slice(1), 16);
    const m = (v) => Math.round(v + (255 - v) * k);
    return `rgb(${m(n >> 16)}, ${m((n >> 8) & 255)}, ${m(n & 255)})`;
  }
  const MOVING = {
    starfield: (a, b) => [
      tile(240, 240, `<g fill="${b}">${[[18, 30, 1.3, 1], [64, 12, 0.8, 0.7], [110, 52, 1.1, 0.9], [168, 20, 1.5, 1], [214, 66, 0.9, 0.6], [36, 96, 0.8, 0.8], [92, 130, 1.6, 1], [150, 104, 0.9, 0.7], [200, 150, 1.2, 0.9], [20, 170, 1.4, 1], [70, 208, 0.9, 0.6], [128, 188, 1.1, 0.8], [182, 222, 0.8, 0.7], [226, 200, 1.3, 1]].map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity="${o}"/>`).join('')}</g>`),
      tile(330, 330, `${soft('g', whiter(b, 0.45))}${[[40, 50, 7], [146, 214, 8], [262, 92, 6], [300, 286, 7], [96, 312, 5], [210, 20, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g)"/><circle cx="${x}" cy="${y}" r="${r / 5}" fill="${whiter(b, 0.8)}"/>`).join('')}`),
      tile(380, 380, `<g fill="${whiter(b, 0.4)}">${spark(60, 80, 7)}${spark(250, 300, 9)}${spark(314, 64, 5)}${spark(120, 250, 5)}</g>`),
    ],
    bokeh: (a, b) => [
      tile(320, 320, `${soft('a', b, 0.42)}<g fill="url(#a)"><circle cx="60" cy="70" r="48"/><circle cx="222" cy="40" r="32"/><circle cx="250" cy="222" r="60"/><circle cx="108" cy="252" r="36"/></g>`),
      tile(240, 240, `${soft('b', whiter(b, 0.35), 0.38)}<g fill="url(#b)"><circle cx="40" cy="190" r="24"/><circle cx="150" cy="80" r="30"/><circle cx="204" cy="172" r="17"/><circle cx="88" cy="30" r="15"/></g>`),
      tile(200, 200, `${soft('c', whiter(b, 0.7), 0.9)}<g fill="url(#c)"><circle cx="30" cy="60" r="8"/><circle cx="142" cy="30" r="6"/><circle cx="170" cy="150" r="9"/><circle cx="80" cy="172" r="6"/></g>`),
    ],
    holo: (a, b) => [
      `linear-gradient(115deg, ${a} 0%, ${b} 12%, #ffc7ef 24%, #b9f2ff 36%, #fff3c4 48%, ${b} 60%, #d3bdff 72%, #b9f2ff 84%, ${a} 100%)`,
      'repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0 1px, transparent 1px 7px)',
      tile(200, 200, `<g fill="#ffffff">${spark(40, 60, 7)}${spark(150, 30, 5)}${spark(122, 152, 9)}</g>`),
    ],
    waves: (a, b) => [
      tile(240, 64, `<path d="M0 32Q30 14 60 32T120 32T180 32T240 32" fill="none" stroke="${b}" stroke-width="3" opacity=".75"/>`),
      tile(320, 64, `<path d="M0 32Q40 20 80 32T160 32T240 32T320 32" fill="none" stroke="${whiter(b, 0.3)}" stroke-width="2" opacity=".45"/>`),
    ],
  };

  // A moving pattern's layers, to go behind a page (or in a swatch of it). Null for the rest.
  // (A loop that moves, in step with the page's clock: one made again, as a list's rows are when
  // anything changes, carries on where the last one was, not from its start. homepage.css: --phase.)
  const inStep = (node) => node.style.setProperty('--phase', `${(-performance.now() / 1000).toFixed(3)}s`);

  function patternLayer(bg) {
    if (!bg || bg.kind !== 'pattern' || !MOVING[bg.pattern]) return null;
    const layer = document.createElement('div');
    layer.className = `hp-backdrop hp-bd-${bg.pattern}`;
    layer.setAttribute('aria-hidden', 'true');
    inStep(layer);
    for (const image of MOVING[bg.pattern](hex(bg.c1, '#1d2440'), hex(bg.c2, '#2b3560'))) {
      const i = document.createElement('i');
      i.style.backgroundImage = image;
      layer.append(i);
    }
    return layer;
  }

  // A pattern as a swatch (moving, if it's one of those).
  function patternSwatch(pattern, c1, c2) {
    const bg = { kind: 'pattern', pattern, c1, c2 };
    const s = document.createElement('span');
    s.className = 'hp-pattern-swatch';
    Object.assign(s.style, backgroundStyle(bg));
    const layer = patternLayer(bg);
    if (layer) {
      s.style.backgroundImage = 'none';
      s.append(layer);
    }
    return s;
  }

  // The background of a whole page, as styles.
  function backgroundStyle(bg, fileUrl) {
    bg = bg || {};
    const a = hex(bg.c1, '#1d2440');
    const b = hex(bg.c2, '#2b3560');
    const s = { backgroundColor: a, backgroundImage: 'none', backgroundSize: 'auto', backgroundPosition: '0 0', backgroundRepeat: 'repeat' };
    if (bg.kind === 'image' && bg.file) {
      s.backgroundImage = `url("${fileUrl(bg.file)}")`;
      if (bg.fit === 'cover') Object.assign(s, { backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' });
      return s;
    }
    if (bg.kind !== 'pattern') return s;
    switch (bg.pattern) {
      case 'dots':
        return { ...s, backgroundImage: `radial-gradient(${b} 22%, transparent 23%), radial-gradient(${b} 22%, transparent 23%)`, backgroundSize: '48px 48px', backgroundPosition: '0 0, 24px 24px' };
      case 'stripes':
        return { ...s, backgroundImage: `repeating-linear-gradient(90deg, ${a} 0 28px, ${b} 28px 56px)` };
      case 'checks':
        return { ...s, backgroundImage: `conic-gradient(${b} 25%, ${a} 0 50%, ${b} 0 75%, ${a} 0)`, backgroundSize: '56px 56px' };
      case 'gingham':
        return { ...s, backgroundImage: `linear-gradient(90deg, ${rgba(b, 0.5)} 50%, transparent 50%), linear-gradient(${rgba(b, 0.5)} 50%, transparent 50%)`, backgroundSize: '36px 36px' };
      case 'grid':
        return { ...s, backgroundImage: `linear-gradient(${b} 1.5px, transparent 1.5px), linear-gradient(90deg, ${b} 1.5px, transparent 1.5px)`, backgroundSize: '28px 28px' };
      case 'zigzag':
        return {
          ...s,
          backgroundImage: `linear-gradient(135deg, ${b} 25%, transparent 25%), linear-gradient(225deg, ${b} 25%, transparent 25%), linear-gradient(315deg, ${b} 25%, transparent 25%), linear-gradient(45deg, ${b} 25%, transparent 25%)`,
          backgroundSize: '40px 40px', backgroundPosition: '-20px 0, -20px 0, 0 0, 0 0',
        };
      default:
        // (A moving one, standing still: its first layer.)
        if (MOVING[bg.pattern]) return { ...s, backgroundImage: MOVING[bg.pattern](a, b)[0] };
        return TILES[bg.pattern] ? { ...s, backgroundImage: uri(TILES[bg.pattern](a, b)) } : s;
    }
  }

  // Where the pointer is over something, in its own pixels from its corner. (The app's Size
  // setting zooms everything: on the screen, a pixel of it can be more than one.)
  function spotIn(node, e) {
    const r = node.getBoundingClientRect();
    const kx = r.width && node.offsetWidth ? node.offsetWidth / r.width : 1;
    const ky = r.height && node.offsetHeight ? node.offsetHeight / r.height : 1;
    return { x: (e.clientX - r.left) * kx, y: (e.clientY - r.top) * ky };
  }
  // (How much bigger than its own pixels it is on the screen: the Size setting's zoom.)
  const zoomOf = (node) => {
    const r = node.getBoundingClientRect();
    return r.width && node.offsetWidth ? r.width / node.offsetWidth : 1;
  };

  // ---------- Scenes ----------
  // A background that's alive (public/homepage-scenes.js has them, loaded the first time a page
  // has one): drawn in view, behind the weather and the pieces. It moves, and answers the pointer,
  // and a click anywhere on the page (on a piece too: what it does happens behind the piece, and
  // the piece does what it does), or a tap (a touch that doesn't move: not one that scrolls). It only runs
  // while it's to be seen (not with the page closed, or Rainlit in the background), up to 60
  // times a second (30 on a phone, and for the ones that take the most drawing); for someone
  // who'd rather things didn't move, it's one still picture.
  let scenesFrom = null;
  let scenesHere = null; // (once they've come: a page drawn again has its scene at once)
  const loadScenes = () => (scenesFrom ||= import('/homepage-scenes.js').then((m) => (scenesHere = m)).catch((err) => {
    scenesFrom = null;
    throw err;
  }));
  const EDGES = ['top', 'bottom', 'left', 'right'];
  const calmMedia = () => (window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false });

  function sceneOn(page, room, bg, opts = {}) {
    const cv = document.createElement('canvas');
    cv.className = 'hp-scene';
    cv.setAttribute('aria-hidden', 'true');
    room.prepend(cv);
    const g = cv.getContext('2d');
    const calm = calmMedia();
    const phone = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    let gap = 0;
    let scene = null;
    let stopped = false;
    let running = false;
    let raf = 0;
    let last = 0;
    let w = 0;
    let h = 0;
    let dpr = 0;
    let frames = 0;
    let pokes = 0;
    let pressed = null;
    let spent = 0;
    const size = () => {
      const nw = page.clientWidth;
      const nh = page.clientHeight;
      // (Sharp on the screen: its pixels, times the zoom; but not more of them than it needs.)
      const nd = scene && Math.min(scene.dpr || 1.5, (window.devicePixelRatio || 1) * zoomOf(page));
      if (!scene || !nw || !nh || (nw === w && nh === h && Math.abs(nd - dpr) < 0.01)) return;
      w = nw;
      h = nh;
      dpr = nd;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (bars) {
        const c = scene.chrome;
        const tall = Math.max(1, h - c.top - c.bottom);
        const sizes = { top: [w, c.top], bottom: [w, c.bottom], left: [c.left, tall], right: [c.right, tall] };
        for (const edge of EDGES) {
          const [bw, bh] = sizes[edge];
          const n = bars[edge];
          n.width = Math.max(1, Math.round(bw * dpr));
          n.height = Math.max(1, Math.round(bh * dpr));
          n.style.width = `${bw}px`;
          n.style.height = `${bh}px`;
          n.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
      scene.resize(w, h);
      if (calm.matches) scene.still();
    };
    // (A frame when one's due: on a screen that draws faster, every other one or so, evened out.)
    let at = 0;
    let owed = 0;
    const tick = (now) => {
      raf = 0;
      if (!running) return;
      owed += now - at;
      at = now;
      if (owed >= gap - 1) {
        owed = Math.min(gap, Math.max(0, owed - gap));
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const t0 = performance.now();
        scene.frame(dt);
        spent += performance.now() - t0;
        frames++;
      }
      raf = requestAnimationFrame(tick);
    };
    const go = () => {
      if (running || stopped || !scene || calm.matches || document.hidden || !page.isConnected) return;
      running = true;
      last = at = performance.now();
      owed = gap;
      raf = requestAnimationFrame(tick);
    };
    const halt = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const shown = () => (document.hidden ? halt() : go());
    const ro = window.ResizeObserver ? new ResizeObserver(size) : null;
    const where = (e) => {
      const p = spotIn(page, e);
      return [p.x, p.y];
    };
    const poke = (e) => {
      pokes++;
      pressed = where(e);
      scene.poke(...pressed);
    };
    let touch = null; // (where a touch began, and when: a tap's one that ends there, soon)
    const down = (e) => {
      if (!running || e.button !== 0) return;
      if (e.pointerType === 'touch') touch = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
      else poke(e);
    };
    const up = (e) => {
      const t = touch;
      touch = null;
      if (running && t && t.id === e.pointerId && performance.now() - t.at < 600 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 12) poke(e);
    };
    const cancel = () => { touch = null; };
    const move = (e) => {
      if (running && e.pointerType !== 'touch') scene.point(...where(e));
    };
    const leave = () => scene && scene.point(null, null);
    page.addEventListener('pointerdown', down, { passive: true });
    page.addEventListener('pointerup', up, { passive: true });
    page.addEventListener('pointercancel', cancel);
    page.addEventListener('pointermove', move, { passive: true });
    page.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', shown);
    // (A scene with a window round the page (an old browser's): its top, its sides and its status
    // bar on layers of their own, in front of what's on the page (a video popped up is still over
    // them), held there in the view as the page scrolls under them; and the page starting under
    // its top and ending over its status bar, as a page in a browser does.)
    let bars = null;
    const begin = (m) => {
      if (stopped) return;
      scene = (m.SCENES[bg.scene] || m.SCENES.warp)(g, hex(bg.c1, '#04050c'), hex(bg.c2, '#ffffff'), opts);
      if (scene.chrome && scene.layers) {
        bars = {};
        const on = {};
        for (const edge of EDGES) {
          const n = document.createElement('canvas');
          n.className = `hp-chrome hp-chrome-${edge}`;
          n.setAttribute('aria-hidden', 'true');
          room.append(n);
          bars[edge] = n;
          on[edge] = n.getContext('2d');
          page.style.setProperty(`--hp-chrome-${edge}`, `${scene.chrome[edge]}px`);
        }
        page.classList.add('hp-chromed');
        scene.layers(on);
      }
      gap = 1000 / Math.min(phone ? 30 : 60, scene.fps || 60);
      size();
      if (ro) ro.observe(page);
      go();
    };
    // (Drawn again, as the editor does after each change: at once, so the page is as tall as it
    // was, under its bars, for it to be scrolled back to where it was.)
    if (scenesHere) {
      try {
        begin(scenesHere);
      } catch {
        // (as when it comes later: the page without it)
      }
    } else loadScenes().then(begin).catch(() => {});
    return {
      stop() {
        stopped = true;
        halt();
        if (ro) ro.disconnect();
        page.removeEventListener('pointerdown', down);
        page.removeEventListener('pointerup', up);
        page.removeEventListener('pointercancel', cancel);
        page.removeEventListener('pointermove', move);
        page.removeEventListener('pointerleave', leave);
        document.removeEventListener('visibilitychange', shown);
        cv.remove();
        if (bars) {
          for (const edge of EDGES) {
            bars[edge].remove();
            page.style.removeProperty(`--hp-chrome-${edge}`);
          }
          page.classList.remove('hp-chromed');
          bars = null;
        }
      },
      // (For tests: whether it's running, how many frames it's drawn (and how long each took, on
      // average), how many presses it's had and where the last was (in its own pixels), and what's
      // in it, for a scene that says.)
      state: () => ({
        ready: Boolean(scene), running, frames, pokes, pressed, ms: frames ? +(spent / frames).toFixed(2) : 0,
        size: [w, h, +dpr.toFixed(2)], things: scene && scene.things ? scene.things() : null,
      }),
      poke: (x, y) => scene && scene.poke(x, y),
    };
  }

  // A scene as a swatch: its still picture, as on a page (a small one), made smaller (once the
  // scenes have come). (opts: { name }, the page's owner's, for the Bouncing logo.)
  function sceneSwatch(key, c1, c2, opts = {}) {
    const s = document.createElement('span');
    s.className = 'hp-pattern-swatch hp-scene-swatch';
    s.style.background = hex(c1, '#04050c');
    const cv = document.createElement('canvas');
    cv.width = 192;
    cv.height = 128;
    s.append(cv);
    loadScenes().then((m) => {
      const make = m.SCENES[key];
      if (!make) return;
      const big = document.createElement('canvas');
      big.width = 480;
      big.height = 320;
      const scene = make(big.getContext('2d'), hex(c1, '#04050c'), hex(c2, '#ffffff'), opts);
      scene.resize(480, 320);
      scene.still();
      cv.getContext('2d').drawImage(big, 0, 0, 192, 128);
    }).catch(() => {});
    return s;
  }

  // ---------- Dial-up ----------
  // An old browser's page (the Rain95 and RainXP backgrounds) comes in as one did over a modem
  // (2026-11-30; slower, and with its stalls, 2026-12-01). A pretend line brings so much a second,
  // unevenly, and every few seconds stalls: everything on it waits a moment, then carries on. The
  // page's words come first, one after another, each from its top a line at a time; its pictures
  // (pictures, stickers, buttons, videos) two at a time down the page, each asked for (a moment,
  // nothing back yet), then from its top a few rows at a time as its share of the line brings them,
  // over the box an old browser drew for one still to come. A big one takes longer; a page with a
  // lot on it gets a faster line, so it's in in about 8 seconds, stalls aside. A picture comes in
  // once it's here (fetched): one slow to come lets the next go first, and one further down comes
  // when it's scrolled to and fetched. As the page is arrived at (mount's arrive), and again when its
  // Reload's pressed (homepage-scenes.js: its status bar follows this, how far it's got, and says Done
  // when it's in). Not while it's being made, nor for anyone who'd rather things didn't move. Each
  // piece is clipped from below while it comes in (an animation, held where the line's got to, so a
  // piece's own clip, tape's torn edge, say, is back after): clipped away, it can't be clicked yet
  // either, as a picture that hadn't come couldn't be. Returns { progress, done, stop }, or null.
  const DIAL_UP = { browser95: '95', browserxp: 'xp' };
  const PICTURES = new Set(['image', 'sticker', 'button', 'video']);
  const LINE = 36000; // (what the line brings a second, in a picture's pixels: a 320 by 200 one alone, in about 2 s)
  function dialUp(canvas, pieces, style) {
    if (canvas.hpDial) canvas.hpDial.stop();
    canvas.hpDial = null;
    for (const b of canvas.querySelectorAll(':scope > .hp-dialup-box')) b.remove();
    if (calmMedia().matches || typeof canvas.animate !== 'function') return null;
    let timer = 0;
    let stopped = false;
    const wake = () => {
      if (stopped || timer) return;
      timer = setTimeout(tick, 30);
    };
    const byId = new Map((pieces || []).map((p) => [p.id, p]));
    const items = [...canvas.querySelectorAll(':scope > .hp-piece')]
      .map((n) => ({ n, p: byId.get(n.dataset.id) }))
      .filter((x) => x.p)
      .sort((a, b) => a.p.y - b.p.y || a.p.x - b.p.x)
      .map(({ n, p }) => {
        const pic = PICTURES.has(p.t);
        const h = Math.max(1, (p.t === 'text' ? n.offsetHeight : p.h) || 40);
        const x = { n, pic, h, work: pic ? Math.max(1, p.w || 40) * h : 0, got: 0, shown: 0, state: 'waiting', here: !pic, asked: 0, box: null };
        // (A picture keeps its top row while it waits: one clipped away altogether isn't fetched at
        // all, by a browser putting off pictures till they're in view. Not fetched, it's nothing there.)
        const from = pic ? 'inset(0 0 calc(100% - 1px) 0)' : 'inset(0 0 100% 0)';
        x.anim = n.animate([{ clipPath: from }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 1000, fill: 'both' });
        x.anim.pause();
        x.anim.currentTime = 0;
        if (pic) {
          // (The box a picture still to come had: where it goes, its size, turned as it is.)
          const box = document.createElement('div');
          box.className = `hp-dialup-box hp-dialup-${style}`;
          box.setAttribute('aria-hidden', 'true');
          const st = n.style;
          Object.assign(box.style, { left: st.left, top: st.top, width: st.width, height: st.height || `${n.offsetHeight}px`, transform: st.transform });
          n.before(box);
          x.box = box;
          const img = n.querySelector('img');
          (img && img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => {
            x.here = true;
            wake();
          });
        }
        return x;
      });
    if (!items.length) return null;
    const words = items.filter((x) => !x.pic);
    const pics = items.filter((x) => x.pic);
    const line = Math.max(LINE, pics.reduce((sum, x) => sum + x.work, 0) / 8);
    const t0 = performance.now();
    let last = t0;
    let stallTill = 0;
    let nextStall = 1 + Math.random() * 2; // (seconds of coming in till the line stalls)
    const seconds = () => (performance.now() - t0) / 1000;
    // (Shown as far as the line's got: a few rows at a time, held there.)
    const show = (x, row) => {
      const q = Math.min(1, (Math.floor((x.got * x.h) / row) * row) / x.h);
      if (q === x.shown) return;
      x.shown = q;
      x.anim.currentTime = q * 999;
    };
    const finish = (x) => {
      x.state = 'done';
      x.got = 1;
      x.anim.cancel(); // (all of it, and its own clip back)
      if (x.box) x.box.remove();
    };
    function stop() {
      stopped = true;
      clearTimeout(timer);
      timer = 0;
      for (const x of items) {
        x.anim.cancel();
        if (x.box) x.box.remove();
      }
    }
    function tick() {
      timer = 0;
      if (stopped) return;
      if (!canvas.isConnected) return stop();
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      const t = seconds();
      if (t >= stallTill) {
        nextStall -= dt;
        if (nextStall <= 0) {
          // (The line stalls: everything on it waits a moment.)
          stallTill = t + 0.35 + Math.random() * 0.85;
          nextStall = 1.4 + Math.random() * 2.6;
        } else {
          const got = dt * (0.3 + Math.random() * 1.4); // (so many seconds' worth: it comes unevenly)
          // The words: one after another, each from its top, a line at a time.
          const word = t > 0.3 && words.find((x) => x.state !== 'done');
          if (word) {
            word.state = 'coming';
            word.got = Math.min(1, word.got + got / (0.45 + word.h / 500));
            if (word.got >= 1) finish(word);
            else show(word, 8);
          }
          // The pictures: two at a time, down the page, each once it's here (and the page's first
          // words have started); asked for, a moment with nothing back, then its share of the line.
          const coming = pics.filter((x) => x.state === 'coming');
          for (const x of pics) {
            if (coming.length >= 2 || t < 0.8) break;
            if (x.state !== 'waiting' || !x.here) continue;
            x.state = 'coming';
            x.asked = 0.3 + Math.random() * 0.6;
            coming.push(x);
          }
          const share = coming.length ? (line * got) / coming.length : 0;
          for (const x of coming) {
            if (x.asked > 0) {
              x.asked -= dt;
              continue;
            }
            x.got = Math.min(1, x.got + share / x.work);
            if (x.got >= 1) finish(x);
            else show(x, 4);
          }
        }
      }
      // (On, while there's something to bring; a picture still on its way wakes it when it's here.)
      if (items.some((x) => x.state === 'coming' || (x.state === 'waiting' && x.here))) timer = setTimeout(tick, 60 + Math.random() * 110);
    }
    const handle = {
      // (How far it's got, for the status bar: every piece alike.)
      progress: () => items.reduce((sum, x) => sum + (x.state === 'done' ? 1 : x.shown), 0) / items.length,
      // (In: all of it that's here (a picture still on its way after 8 s isn't waited for).)
      done: () => items.every((x) => x.state === 'done' || (!x.here && seconds() > 8)),
      stop,
    };
    canvas.hpDial = handle;
    timer = setTimeout(tick, 60);
    return handle;
  }

  // ---------- Pieces ----------

  // A ragged edge (for tape and torn paper): points along one side, as a clip path.
  function zigzag(w, h, sides) {
    const pts = [];
    const step = 5;
    if (sides.includes('left') || sides.includes('right')) {
      const n = Math.max(2, Math.round(h / step));
      const edge = (x0, dir) => Array.from({ length: n + 1 }, (_, i) => `${x0 + (i % 2 ? dir * 4 : 0)}px ${(h * i) / n}px`);
      pts.push(...edge(0, 1));
      pts.push(...edge(w, -1).reverse());
      return `polygon(${pts.join(', ')})`;
    }
    // (top and bottom, torn)
    const n = Math.max(4, Math.round(w / 9));
    const jag = (i, seed) => ((Math.sin(i * 12.9898 + seed) * 43758.5453) % 1 + 1) % 1;
    for (let i = 0; i <= n; i++) pts.push(`${(w * i) / n}px ${jag(i, 1) * 7}px`);
    for (let i = n; i >= 0; i--) pts.push(`${(w * i) / n}px ${h - jag(i, 7) * 7}px`);
    return `polygon(${pts.join(', ')})`;
  }

  const initial = (name) => (Array.from(String(name || '?').trim())[0] || '?').toUpperCase();
  function faceColor(id) {
    let h = 0;
    for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return `hsl(${h % 360} 45% 45%)`;
  }

  function avatarEl(owner) {
    const face = document.createElement('span');
    face.className = 'hp-avatar';
    face.style.background = faceColor(owner.id || '');
    if (owner.avatar) {
      const img = document.createElement('img');
      img.alt = '';
      img.src = owner.avatar;
      img.draggable = false;
      img.onerror = () => { face.textContent = initial(owner.displayName); };
      face.append(img);
    } else {
      face.textContent = initial(owner.displayName);
    }
    return face;
  }

  // Text: its words in a span (so a label or a highlighter hugs them), in a box that can be a
  // sticky note, a speech bubble... `c2` is the box's color, `c3` the effect's (shadow, glow).
  function textPiece(node, p) {
    const f = FONTS[p.font] || FONTS.rainlit;
    const color = hex(p.color, '#2b2233');
    const c3 = hex(p.c3, '#ff7eb6');
    const inner = document.createElement('div');
    inner.className = `hp-words hp-box-${BOXES[p.box] ? p.box : 'none'} hp-fx-${EFFECTS[p.fx] ? p.fx : 'none'}`;
    Object.assign(inner.style, {
      fontFamily: f.css, fontSize: `${(p.size || 24) * (f.scale || 1)}px`, color, textAlign: p.align || 'left',
      fontWeight: p.bold ? '700' : '400', fontStyle: p.italic ? 'italic' : 'normal',
    });
    inner.style.setProperty('--c2', hex(p.c2, '#fff59d'));
    inner.style.setProperty('--c3', c3);
    inner.style.setProperty('--ink', color);
    const ink = document.createElement('span');
    ink.className = 'hp-ink';
    const shadow = {
      shadow: `0.08em 0.08em 0 ${c3}`,
      outline: [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.4], [0, 1.4], [-1.4, 0], [1.4, 0]].map(([x, y]) => `${(x * 0.06).toFixed(3)}em ${(y * 0.06).toFixed(3)}em 0 ${c3}`).join(', '),
      glow: `0 0 0.15em ${c3}, 0 0 0.4em ${c3}, 0 0 0.8em ${c3}`,
    }[p.fx];
    if (shadow) ink.style.textShadow = shadow;
    const text = String(p.text || '');
    if (p.fx === 'wave' && text.length <= 300) {
      // Each letter bobs a moment after the one before it.
      let i = 0;
      for (const ch of Array.from(text)) {
        if (ch === '\n') {
          ink.append(document.createElement('br'));
          continue;
        }
        const s = document.createElement('span');
        s.textContent = ch;
        s.style.animationDelay = `${((i++ % 24) * -0.08).toFixed(2)}s`;
        ink.append(s);
      }
    } else {
      ink.textContent = text;
    }
    inner.append(ink);
    node.append(inner);
  }

  // ---------- Old desktops' windows ----------
  // A window: Rain95's (grey and bevelled, like 1998's), RainXP's (blue and glossy, like 2001's),
  // Raintosh's (a 1997 Mac's: pinstriped, its close box on the left), Rainscape's (an old browser,
  // with an address bar) or a plain one, with a
  // title, around a pane: a picture's or a video's frame, or what a video pops up in. Only a
  // popup's close button does anything (`closable`); a frame's buttons are for show.
  const isWindow = (frame) => Boolean(WINDOWS[frame]) && frame !== 'plain';
  function windowEl(root, theme, title, { closable = false, folder = 'My Pictures' } = {}) {
    const kind = WINDOWS[theme] ? theme : 'window';
    root.classList.add('hp-win', `hp-win-${kind}`);
    const bar = document.createElement('div');
    bar.className = 'hp-win-bar';
    const name = document.createElement('span');
    name.className = 'hp-win-title';
    name.textContent = kind === 'browser' ? `${title} - Rainscape` : title;
    bar.append(name);
    let close = null;
    for (const [k, glyph] of [['min', '_'], ['max', '□'], ['close', '×']]) {
      const b = document.createElement(k === 'close' && closable ? 'button' : 'b');
      b.className = `hp-win-knob hp-win-${k}`;
      b.textContent = glyph;
      if (k === 'close' && closable) {
        b.type = 'button';
        b.title = 'Close';
        b.setAttribute('aria-label', 'Close');
        close = b;
      } else {
        b.setAttribute('aria-hidden', 'true');
      }
      bar.append(b);
    }
    root.append(bar);
    if (kind === 'browser') {
      const tools = document.createElement('div');
      tools.className = 'hp-win-tools';
      tools.setAttribute('aria-hidden', 'true');
      const address = document.createElement('span');
      address.className = 'hp-win-address';
      address.textContent = `file:///C:/${folder}/${title}`;
      for (const glyph of ['◀', '▶']) tools.append(Object.assign(document.createElement('b'), { textContent: glyph }));
      tools.append(address);
      root.append(tools);
    }
    const pane = document.createElement('div');
    pane.className = 'hp-win-pane';
    root.append(pane);
    return { pane, close, bar };
  }
  // A window as a swatch (the editor's, for what a video pops up in): one drawn as it'd be, made
  // small, a video's ▶ in it.
  function windowSwatch(theme, title = 'video.mp4') {
    const s = document.createElement('span');
    s.className = 'hp-win-swatch';
    const win = document.createElement('span');
    s.append(win);
    windowEl(win, theme, title, { folder: 'My Videos' }).pane.append(Object.assign(document.createElement('i'), { textContent: '▶' }));
    return s;
  }

  function imagePiece(node, p, ctx) {
    const img = document.createElement('img');
    img.alt = p.caption || '';
    img.draggable = false;
    img.src = ctx.fileUrl(p.file);
    img.loading = 'lazy';
    img.decoding = 'async';
    node.classList.add(`hp-frame-${p.frame || 'none'}`);
    if (isWindow(p.frame)) {
      windowEl(node, p.frame, p.caption || 'untitled.gif').pane.append(img);
      return;
    }
    node.append(img);
    if (p.frame === 'photo' && p.caption) {
      const cap = document.createElement('span');
      cap.className = 'hp-caption';
      cap.textContent = p.caption;
      node.append(cap);
    }
  }

  // ---------- Loud sound, kept down ----------
  // Sound on a homepage (a video that pops up, a video's sound turned on, a song) goes through a
  // limiter, so something made to be as loud as it can be (an "earrape") comes out about as loud
  // as anything else, and quieter sound is left as it is. It fades in, too. For that the page has
  // to be let read the file: from this server it always can; from R2, once its bucket allows it
  // (a CORS rule: SELF-HOSTING.md, step 13). Until then (or in a browser without Web Audio), it
  // fades in to half volume instead.
  let soundCtx = null;
  let readable = (() => {
    try {
      return sessionStorage.getItem('hpMediaCors') !== 'no';
    } catch {
      return true;
    }
  })();

  // A video's or a song's file, loaded so the page can read it if it's let (and as it is if not).
  function loadSound(media, url) {
    if (!readable) {
      media.hpPlain = true;
      media.src = url;
      return;
    }
    media.crossOrigin = 'anonymous';
    media.addEventListener('error', () => {
      if (media.hpPlain) return;
      // (The bucket won't let this page read it: it's played as it is.)
      const wanted = !media.paused;
      media.hpPlain = true;
      readable = false;
      try {
        sessionStorage.setItem('hpMediaCors', 'no');
      } catch {}
      media.removeAttribute('crossorigin');
      media.src = url;
      if (wanted) media.play().catch(() => {});
    }, { once: true });
    media.src = url;
  }

  // Its sound, about to be heard: through the limiter (once it's known the page can read it).
  // A compressor with a hard ceiling about 14 dB under full (about where most videos and songs
  // play): the browser makes up for what it takes (about twice as loud, measured), which the gain
  // after it takes back, so anything quieter than the ceiling comes out as it went in.
  const LIMIT = { threshold: -14, knee: 0, ratio: 20, attack: 0.003, release: 0.25 };
  const AFTER = 0.51;
  // (level: how loud it's turned, 0 to 1 of as loud as the limiter lets it be: a song's slider.)
  function soundOn(media, fade = 0.8, level = 1) {
    if (media.hpSound) return void levelOf(media, level);
    media.hpLevel = level;
    if (media.hpWaiting) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    // (Made now, in the click that asked for the sound: browsers let it start then.)
    if (Ctx && !media.hpPlain) {
      try {
        soundCtx ||= new Ctx();
        if (soundCtx.state === 'suspended') soundCtx.resume().catch(() => {});
      } catch {}
    }
    const limit = () => {
      media.hpWaiting = false;
      if (media.hpSound) return;
      if (!soundCtx || media.hpPlain) return softly(media, fade);
      try {
        const source = soundCtx.createMediaElementSource(media);
        const limiter = soundCtx.createDynamicsCompressor();
        for (const [k, v] of Object.entries(LIMIT)) limiter[k].value = v;
        const gain = soundCtx.createGain();
        // (What a song's visualizer looks at: the sound as the limiter lets it out, before it's
        // turned up or down, so a song turned down low still shows.)
        const analyser = soundCtx.createAnalyser();
        // (Fine enough for the lowest bars at any rate: about 23 Hz a step, at 48 kHz as at 192.)
        analyser.fftSize = 2 ** Math.min(13, Math.max(9, Math.round(Math.log2(soundCtx.sampleRate / 23))));
        analyser.smoothingTimeConstant = 0.75;
        const t = soundCtx.currentTime;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, AFTER * media.hpLevel), t + fade);
        source.connect(limiter).connect(gain).connect(soundCtx.destination);
        limiter.connect(analyser);
        media.hpSound = { ctx: soundCtx, source, limiter, gain, analyser };
        media.volume = 1;
      } catch {
        softly(media, fade);
      }
    };
    if (media.hpPlain || media.readyState >= 1) return limit();
    // (Silent till then: nothing gets out before the limiter's in place.)
    media.volume = 0;
    media.hpWaiting = true;
    media.addEventListener('loadedmetadata', limit, { once: true });
  }

  // Without the limiter: half volume (of its level), faded in.
  function softly(media, fade = 0.8) {
    if (media.hpSound) return;
    const s = (media.hpSound = { soft: true, fading: true });
    const start = performance.now();
    media.volume = 0;
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / (fade * 1500));
      media.volume = 0.5 * k * (media.hpLevel ?? 1);
      if (k < 1) requestAnimationFrame(step);
      else s.fading = false;
    };
    requestAnimationFrame(step);
  }

  // Turned up or down, now (level: as for soundOn). (Not one fading out: it's going.)
  function levelOf(media, level) {
    media.hpLevel = level;
    const s = media.hpSound;
    if (!s || media.hpLeaving) return;
    if (s.gain) {
      const t = s.ctx.currentTime;
      hold(s.gain.gain, t);
      s.gain.gain.setTargetAtTime(Math.max(0.0001, AFTER * level), t, 0.05);
    } else if (s.soft && !s.fading) {
      media.volume = 0.5 * level;
    }
  }

  // (A gain held where it is now, so whatever's next starts from there.)
  function hold(g, t) {
    if (g.cancelAndHoldAtTime) return g.cancelAndHoldAtTime(t);
    const now = g.value;
    g.cancelScheduledValues(t);
    g.setValueAtTime(now, t);
  }

  // A song fading, over `seconds`: in to its level as it plays again (from silence, if it was
  // paused), or out as it's paused. With the limiter, its gain; without it, its volume. Then
  // `then`.
  function fadeSong(media, to, seconds, then = null, fromSilence = false) {
    clearTimeout(media.hpFadeEnd);
    cancelAnimationFrame(media.hpFadeStep);
    const s = media.hpSound;
    if (s && s.gain) {
      const g = s.gain.gain;
      const t = s.ctx.currentTime;
      hold(g, t);
      if (fromSilence) g.setValueAtTime(0.0001, t);
      g.linearRampToValueAtTime(Math.max(0.0001, AFTER * to), t + seconds);
    } else if (s && s.soft) {
      s.fading = true;
      const from = fromSilence ? 0 : media.volume;
      const begun = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - begun) / (seconds * 1000));
        media.volume = from + (0.5 * to - from) * k;
        if (k < 1) media.hpFadeStep = requestAnimationFrame(step);
        else s.fading = false;
      };
      media.volume = from;
      media.hpFadeStep = requestAnimationFrame(step);
    }
    if (then) media.hpFadeEnd = setTimeout(then, seconds * 1000);
  }

  // A song faded out, then paused (its player shows it's stopping at once: 'hp-leaving').
  function fadeOut(media, seconds = 0.5) {
    if (media.paused || media.hpLeaving) return;
    if (!media.hpSound) return media.pause();
    media.hpLeaving = true;
    media.dispatchEvent(new Event('hp-leaving'));
    fadeSong(media, 0, seconds, () => {
      media.hpLeaving = false;
      media.pause();
    });
  }

  // ---------- Songs: how loud, and whether one starts by itself ----------
  // The listener's, on this device (kept as the app keeps its settings: app.js, store). A song's as
  // loud as a player's slider was last set, on any page: a tenth, to start with. The app's
  // Settings can stop songs starting by themselves.
  const pref = (k, fallback) => {
    try {
      return localStorage.getItem(`rainlit.${k}`) ?? fallback;
    } catch {
      return fallback;
    }
  };
  function songVolume() {
    const v = Number(pref('hpVolume', '10'));
    return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) / 100 : 0.1;
  }
  function setSongVolume(v) {
    try {
      localStorage.setItem('rainlit.hpVolume', String(Math.round(v * 100)));
    } catch {}
    for (const a of document.querySelectorAll('.hp-music audio')) levelOf(a, v);
    for (const r of document.querySelectorAll('.hp-vol')) showVolume(r, v);
  }
  // Every song fades out and stops (a video's sound is starting, or a call).
  function songsOff() {
    for (const a of document.querySelectorAll('.hp-music audio')) fadeOut(a, 0.35);
  }

  function showVolume(range, v) {
    const pct = Math.round(v * 100);
    if (Number(range.value) !== pct) range.value = String(pct);
    range.style.setProperty('--vol', `${pct}%`);
    range.title = `Volume: ${pct}%`;
  }

  // A video of the owner's. On the page it plays without its sound, over and over like a GIF,
  // while it's on the screen; for someone who'd rather things didn't move, only once they press
  // its button. Its button turns the sound on (and plays it), or off.
  const NO_POSTER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; // (not Android's grey play button)
  const calmMotion = () => Boolean(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function videoPiece(node, p, ctx) {
    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.poster = NO_POSTER;
    loadSound(video, ctx.fileUrl(p.file));
    video.setAttribute('aria-label', p.caption || 'A video');
    node.classList.add(`hp-frame-${p.frame || 'none'}`);
    let box = node;
    if (isWindow(p.frame)) {
      box = windowEl(node, p.frame, p.caption || 'untitled.mpg', { folder: 'My Videos' }).pane;
      box.append(video);
    } else {
      node.append(video);
      if (p.frame === 'photo' && p.caption) {
        const cap = document.createElement('span');
        cap.className = 'hp-caption';
        cap.textContent = p.caption;
        node.append(cap);
      }
    }
    if (ctx.edit) {
      video.autoplay = true; // (in the editor it just plays)
      return;
    }
    const calm = calmMotion();
    video.hpStopped = calm;
    const sound = document.createElement('button');
    sound.type = 'button';
    const sync = () => {
      const state = video.paused && video.hpStopped ? 'play' : video.muted ? 'off' : 'on';
      sound.className = `hp-video-sound hp-sound-${state}`;
      const label = { play: 'Play it', off: 'Turn its sound on', on: 'Turn its sound off' }[state];
      sound.title = label;
      sound.setAttribute('aria-label', label);
    };
    sound.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (video.muted || video.paused) {
        video.hpStopped = false;
        songsOff(); // (one sound at a time: a song playing stops)
        soundOn(video);
        video.muted = false;
        video.play().catch(() => {});
      } else {
        video.muted = true;
        if (calm) {
          video.hpStopped = true;
          video.pause();
        }
      }
      sync();
    });
    for (const e of ['play', 'pause', 'volumechange']) video.addEventListener(e, sync);
    sync();
    box.append(sound);
    watchVideo(video);
  }

  // Videos play only while they're on the screen.
  let videoWatch = null;
  function watchVideo(video) {
    if (!('IntersectionObserver' in window)) {
      if (!video.hpStopped) video.play().catch(() => {});
      return;
    }
    videoWatch ||= new IntersectionObserver((seen) => {
      for (const e of seen) {
        if (e.isIntersecting && !e.target.hpStopped) e.target.play().catch(() => {});
        else if (!e.isIntersecting) e.target.pause();
      }
    }, { threshold: 0.2 });
    videoWatch.observe(video);
  }

  // An old desktop's taskbar: its start button (the owner's words on it, beside Rainlit's drop),
  // and a clock with the visitor's own time.
  function taskbarPiece(node, p) {
    node.classList.add(`hp-taskbar-${TASKBARS[p.style] ? p.style : 'window'}`);
    const start = document.createElement('span');
    start.className = 'hp-taskbar-start';
    const drop = document.createElement('img');
    drop.src = '/icons/drop-clean.svg';
    drop.alt = '';
    drop.draggable = false;
    const label = document.createElement('span');
    label.textContent = p.label || 'start';
    start.append(drop, label);
    const clock = document.createElement('span');
    clock.className = 'hp-taskbar-clock';
    const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
    tick();
    const timer = setInterval(() => (clock.isConnected ? tick() : clearInterval(timer)), 10_000);
    node.append(start, clock);
  }

  // ---------- Sounds that play ----------
  // A click on a piece that plays one of its owner's sounds: from the start each time, through
  // the limiter (faded in for only a moment, so a short one isn't lost), and the piece bounces.
  // Loaded with the page, to play at once. (`holder`: the piece, or the editor's Try it.)
  function clickSound(holder, p, ctx) {
    if (holder.hpAudio && holder.hpAudio.hpFile === p.sound) return holder.hpAudio;
    const audio = document.createElement('audio');
    audio.hpFile = p.sound;
    audio.preload = 'auto';
    loadSound(audio, ctx.fileUrl(p.sound));
    if (holder.classList.contains('hp-piece')) holder.append(audio); // (so leaving the page stops it)
    holder.hpAudio = audio;
    return audio;
  }

  function playSound(holder, p, ctx) {
    const audio = clickSound(holder, p, ctx);
    soundOn(audio, 0.03);
    audio.currentTime = 0;
    audio.play().catch(() => {});
    if (holder.classList.contains('hp-piece')) {
      holder.classList.remove('hp-boop');
      void holder.offsetWidth; // (again from the start)
      holder.classList.add('hp-boop');
    }
  }

  // ---------- Videos that pop up ----------
  // A click on a piece that pops one up (its owner picked the video, and the window): it opens
  // somewhere on the screen over the page, playing, with its sound (someone clicked for it), and
  // stays till it's closed with its ×. Its title drags it about, and a click on the video stops
  // it or plays it again. A few can be up at once (a new one closes the oldest).
  const POPS_MAX = 5;
  let popsOver = 20;
  function popVideo(p, ctx, from) {
    const host = (from && from.closest('.hp-frame')) || document.body;
    const up = host.querySelectorAll(':scope > .hp-popup');
    if (up.length >= POPS_MAX) closePopup(up[0]);
    const title = p.popName || 'video.mp4';
    const win = document.createElement('div');
    win.className = 'hp-popup';
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', title);
    const { pane, close, bar } = windowEl(win, p.popWin, title, { closable: true, folder: 'My Videos' });
    const video = document.createElement('video');
    video.playsInline = true;
    video.poster = NO_POSTER;
    loadSound(video, ctx.fileUrl(p.pop));
    songsOff(); // (one sound at a time: a song playing stops)
    soundOn(video);
    const paused = () => win.classList.toggle('hp-popup-paused', video.paused);
    video.addEventListener('click', () => (video.paused ? video.play().catch(() => {}) : video.pause()));
    for (const e of ['play', 'pause', 'ended']) video.addEventListener(e, paused);
    pane.append(video);
    close.addEventListener('click', (e) => {
      e.stopPropagation();
      closePopup(win);
    });
    win.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      e.preventDefault();
      closePopup(win);
    });
    win.addEventListener('pointerdown', () => { win.style.zIndex = String(++popsOver); });
    win.style.zIndex = String(++popsOver);
    host.append(win);
    // Its size: the video's shape, up to 420 wide (less on a phone), and never taller than most of
    // the screen. Then somewhere random, all of it showing.
    const size = (ratio) => {
      const extraW = win.offsetWidth - pane.clientWidth, extraH = win.offsetHeight - pane.clientHeight;
      let w = Math.min(420, host.clientWidth * 0.86 - extraW);
      let h = w / ratio;
      const tall = host.clientHeight * 0.78 - extraH;
      if (h > tall) {
        h = tall;
        w = h * ratio;
      }
      pane.style.width = `${Math.max(80, Math.round(w))}px`;
      pane.style.height = `${Math.max(60, Math.round(h))}px`;
    };
    const keepIn = () => {
      const x = Math.min(Math.max(0, host.clientWidth - win.offsetWidth), Math.max(0, parseFloat(win.style.left) || 0));
      const y = Math.min(Math.max(0, host.clientHeight - win.offsetHeight), Math.max(0, parseFloat(win.style.top) || 0));
      win.style.left = `${Math.round(x)}px`;
      win.style.top = `${Math.round(y)}px`;
    };
    size(4 / 3);
    win.style.left = `${Math.random() * Math.max(0, host.clientWidth - win.offsetWidth)}px`;
    win.style.top = `${Math.random() * Math.max(0, host.clientHeight - win.offsetHeight)}px`;
    keepIn();
    video.addEventListener('loadedmetadata', () => {
      if (video.videoWidth && video.videoHeight) size(video.videoWidth / video.videoHeight);
      keepIn();
    }, { once: true });
    video.play().catch(paused);
    dragBy(bar, win, keepIn);
    close.focus({ preventScroll: true });
    return win;
  }

  function closePopup(win) {
    const video = win.querySelector('video');
    if (video) {
      if (video.hpSound && video.hpSound.source) video.hpSound.source.disconnect();
      video.pause();
      video.removeAttribute('src');
      video.load(); // (stops it downloading)
    }
    win.remove();
  }

  // The topmost popup over a page, closed (Escape, one at a time). Whether there was one.
  function closeTopPopup(page) {
    const host = page && page.closest('.hp-frame');
    const up = host ? [...host.querySelectorAll(':scope > .hp-popup')] : [];
    if (!up.length) return false;
    closePopup(up.reduce((a, b) => (Number(b.style.zIndex) > Number(a.style.zIndex) ? b : a)));
    return true;
  }

  // Dragging a popup about by its title bar (not its buttons), inside what it's over. (The
  // pointer's moves, scaled to the page's own pixels, for an app that's zoomed.)
  function dragBy(bar, win, keepIn) {
    bar.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || e.target.closest('button')) return;
      e.preventDefault();
      const k = win.getBoundingClientRect().width / (win.offsetWidth || 1) || 1;
      const x0 = e.clientX, y0 = e.clientY, left = win.offsetLeft, top = win.offsetTop;
      try {
        bar.setPointerCapture(e.pointerId);
      } catch {}
      const move = (m) => {
        win.style.left = `${left + (m.clientX - x0) / k}px`;
        win.style.top = `${top + (m.clientY - y0) / k}px`;
        keepIn();
      };
      const done = () => {
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('pointerup', done);
        bar.removeEventListener('pointercancel', done);
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', done);
      bar.addEventListener('pointercancel', done);
    });
  }

  function stickerPiece(node, p) {
    node.classList.toggle('hp-cut', p.outline !== false);
    if (p.set === 'emoji') {
      const e = document.createElement('span');
      e.className = 'hp-emoji';
      e.textContent = p.emoji;
      e.style.fontSize = `${Math.min(p.w, p.h) * 0.84}px`;
      node.append(e);
      return;
    }
    const img = document.createElement('img');
    img.draggable = false;
    img.alt = p.set === 'custom' ? `:${p.name}:` : PIXEL_NAMES[p.name] || '';
    img.src = p.set === 'custom' ? `/emoji/${p.emoji}` : pixelSrc(p.name) || '';
    if (p.set === 'pixel') img.className = 'hp-pixel';
    img.onerror = () => { node.classList.add('hp-gone'); };
    node.append(img);
  }

  function tapePiece(node, p) {
    const c = hex(p.color, '#f4a9c8');
    node.style.clipPath = zigzag(p.w, p.h, ['left', 'right']);
    const base = rgba(c, 0.6); // (see-through, like washi tape)
    const hi = rgba('#ffffff', 0.35);
    node.style.backgroundColor = base;
    node.style.backgroundImage = {
      plain: `linear-gradient(${rgba('#ffffff', 0.18)}, transparent 40%, ${rgba('#000000', 0.05)})`,
      stripes: `repeating-linear-gradient(135deg, ${hi} 0 6px, transparent 6px 12px)`,
      dots: `radial-gradient(${hi} 28%, transparent 30%)`,
      checks: `conic-gradient(${hi} 25%, transparent 0 50%, ${hi} 0 75%, transparent 0)`,
    }[p.style] || 'none';
    if (p.style === 'dots') node.style.backgroundSize = '12px 12px';
    if (p.style === 'checks') node.style.backgroundSize = '14px 14px';
  }

  function paperPiece(node, p) {
    const c = hex(p.color, '#fffdf6');
    node.classList.add(`hp-paper-${p.style || 'lined'}`);
    node.style.backgroundColor = c;
    const line = light(c) ? rgba('#4a78b5', 0.28) : rgba('#ffffff', 0.25);
    node.style.backgroundImage = {
      lined: `linear-gradient(90deg, transparent 38px, ${rgba('#e2555f', 0.45)} 38px 40px, transparent 40px), repeating-linear-gradient(transparent 0 25px, ${line} 25px 26px)`,
      grid: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
      dotted: `radial-gradient(${light(c) ? rgba('#3b3030', 0.28) : rgba('#ffffff', 0.3)} 1.2px, transparent 1.6px)`,
      sticky: `linear-gradient(${rgba('#000000', 0.06)}, transparent 22px)`,
      kraft: `radial-gradient(${rgba('#000000', 0.06)} 1px, transparent 1.5px), radial-gradient(${rgba('#ffffff', 0.08)} 1px, transparent 1.5px)`,
    }[p.style] || 'none';
    node.style.backgroundSize = { grid: '22px 22px', dotted: '18px 18px', kraft: '7px 7px, 11px 11px' }[p.style] || 'auto';
    if (p.style === 'torn') node.style.clipPath = zigzag(p.w, p.h, ['top', 'bottom']);
  }

  function mePiece(node, p, ctx) {
    const owner = ctx.owner || {};
    const f = FONTS[p.font] || FONTS.rainlit;
    node.classList.add(`hp-me-${p.style || 'card'}`);
    const c = hex(p.color, '#ffffff');
    node.style.setProperty('--card', c);
    node.style.setProperty('--card-ink', light(c) ? '#2b2233' : '#f6f2fb');
    const name = document.createElement('strong');
    name.className = 'hp-me-name';
    name.style.fontFamily = f.css;
    name.textContent = owner.displayName || '';
    const handle = document.createElement('span');
    handle.className = 'hp-me-handle';
    handle.textContent = owner.username ? `@${owner.username}` : '';
    const words = document.createElement('div');
    words.className = 'hp-me-words';
    words.append(name, handle);
    if (owner.statusText) {
      const status = document.createElement('span');
      status.className = 'hp-me-status';
      status.textContent = owner.statusText;
      words.append(status);
    }
    // (Inside the piece, so it can size everything by the piece: see .hp-me in homepage.css.)
    const card = document.createElement('div');
    card.className = 'hp-me-in';
    const face = avatarEl(owner);
    if (owner.deco && DECOS[owner.deco]) {
      face.classList.add('hp-avatar-fx');
      face.append(decoEl(owner.deco));
    }
    card.append(face, words);
    node.append(card);
  }

  // ---------- Old-web touches ----------

  // The visitor counter: how many visits the page has had, like the hit counters of old.
  function counterPiece(node, p, ctx) {
    node.classList.add(`hp-counter-${COUNTERS[p.style] ? p.style : 'odometer'}`);
    node.style.setProperty('--tint', hex(p.color, '#39ff6a'));
    const views = Math.max(0, Number(ctx.views) || 0);
    const digits = document.createElement('span');
    digits.className = 'hp-digits';
    for (const d of String(views).padStart(6, '0')) {
      const s = document.createElement('span');
      s.textContent = d;
      digits.append(s);
    }
    const label = document.createElement('span');
    label.className = 'hp-count-label';
    label.textContent = p.label || '';
    node.append(inside(digits, label));
  }

  // What's in a piece that sizes itself by the piece (see "container" in homepage.css): in a
  // box of its own, since a piece can't size its own spacing that way.
  function inside(...kids) {
    const box = document.createElement('div');
    box.className = 'hp-in';
    box.append(...kids);
    return box;
  }

  // The guestbook: what visitors wrote, newest first, and a way to sign it. (The entries come
  // from the server when the page is shown; see lib/homepages.js.)
  function guestbookPiece(node, p, ctx) {
    node.classList.add(`hp-guestbook-${GUESTBOOKS[p.style] ? p.style : 'paper'}`);
    const c = hex(p.color, '#fffdf6');
    node.style.setProperty('--gb', c);
    node.style.setProperty('--gb-ink', light(c) ? '#2b2233' : '#f6f2fb');
    const f = FONTS[p.font] || FONTS.hand;
    const title = document.createElement('div');
    title.className = 'hp-gb-title';
    title.style.fontFamily = f.css;
    title.textContent = p.title || '';
    const list = document.createElement('ol');
    list.className = 'hp-gb-list';
    const foot = document.createElement('div');
    foot.className = 'hp-gb-foot';
    node.append(title, list, foot);
    if (ctx.edit) {
      const li = document.createElement('li');
      li.className = 'hp-gb-empty';
      li.textContent = 'What visitors write shows up here.';
      list.append(li);
      return;
    }
    loadGuestbook(node, ctx);
  }

  const shortDate = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });

  // The page owner's guestbook or question box, on the server.
  async function ownerCall(ctx, what, method = 'GET', path = '', body) {
    const res = await fetch(`/api/homepages/${encodeURIComponent(ctx.owner.id)}/${what}${path}`, {
      method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
    return data;
  }
  const guestbookCall = (ctx, ...rest) => ownerCall(ctx, 'guestbook', ...rest);
  const questionsCall = (ctx, ...rest) => ownerCall(ctx, 'questions', ...rest);

  async function loadGuestbook(node, ctx, data = null) {
    const list = node.querySelector('.hp-gb-list');
    const foot = node.querySelector('.hp-gb-foot');
    try {
      data = data || (await guestbookCall(ctx));
    } catch {
      return;
    }
    list.replaceChildren(...data.entries.map((e) => {
      const li = document.createElement('li');
      const who = document.createElement('span');
      who.className = 'hp-gb-who';
      who.append(avatarEl(e.author), document.createTextNode(e.author.displayName));
      const when = document.createElement('time');
      when.dateTime = new Date(e.at).toISOString();
      when.textContent = shortDate(e.at);
      const words = document.createElement('p');
      words.textContent = e.text;
      li.append(who, when, words);
      if (e.stamp && PIXEL[e.stamp]) {
        const stamp = document.createElement('span');
        stamp.className = 'hp-gb-stamp';
        stamp.title = PIXEL_NAMES[e.stamp] || '';
        const paper = document.createElement('i');
        const pic = document.createElement('img');
        pic.alt = PIXEL_NAMES[e.stamp] || '';
        pic.src = pixelSrc(e.stamp);
        pic.draggable = false;
        paper.append(pic);
        stamp.append(paper);
        li.classList.add('stamped');
        li.append(stamp);
      }
      if (e.canDelete) {
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'hp-gb-delete';
        x.textContent = '×';
        x.title = 'Delete this';
        x.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          if (!x.dataset.sure) {
            x.dataset.sure = '1';
            x.textContent = 'Delete?';
            return;
          }
          try {
            loadGuestbook(node, ctx, await guestbookCall(ctx, 'DELETE', `/${e.id}`));
          } catch (err) {
            x.textContent = '×';
          }
        });
        li.append(x);
      }
      return li;
    }));
    if (!data.entries.length) {
      const li = document.createElement('li');
      li.className = 'hp-gb-empty';
      li.textContent = 'Nobody has signed it yet.';
      list.append(li);
    }
    foot.replaceChildren();
    if (data.canSign) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hp-gb-sign';
      b.textContent = 'Sign it';
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openSign(node, ctx);
      });
      foot.append(b);
    } else if (!data.signedIn) {
      const a = document.createElement('a');
      a.className = 'hp-gb-sign';
      a.href = `/?homepage=${encodeURIComponent(`@${ctx.owner.username}`)}`;
      a.textContent = 'Sign in to sign it';
      foot.append(a);
    }
  }

  // Writing in someone's guestbook.
  function openSign(node, ctx) {
    let d = document.getElementById('hp-sign');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'hp-sign';
      d.className = 'hp-sign';
      const form = document.createElement('form');
      const h = document.createElement('h2');
      const box = document.createElement('textarea');
      box.maxLength = 300;
      box.rows = 4;
      box.required = true;
      box.placeholder = 'say hi!';
      const error = document.createElement('p');
      error.className = 'hp-sign-error';
      error.hidden = true;
      // (A stamp to put on it, if they like.)
      const stamps = document.createElement('div');
      stamps.className = 'hp-sign-stamps';
      stamps.setAttribute('role', 'group');
      stamps.setAttribute('aria-label', 'A stamp on it');
      for (const key of ['', ...STAMPS]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hp-sign-stamp';
        b.dataset.stamp = key;
        b.title = key ? PIXEL_NAMES[key] : 'No stamp';
        b.setAttribute('aria-label', b.title);
        if (key) {
          const pic = document.createElement('img');
          pic.alt = '';
          pic.src = pixelSrc(key);
          b.append(pic);
        } else {
          b.textContent = 'None';
        }
        b.addEventListener('click', () => {
          d.stamp = key;
          for (const o of stamps.children) o.setAttribute('aria-pressed', String(o === b));
        });
        stamps.append(b);
      }
      const stampLabel = document.createElement('p');
      stampLabel.className = 'hp-sign-label';
      stampLabel.textContent = 'Add a stamp';
      const row = document.createElement('div');
      row.className = 'hp-sign-row';
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'hp-sign-cancel';
      cancel.textContent = 'Cancel';
      cancel.addEventListener('click', () => d.close());
      const send = document.createElement('button');
      send.type = 'submit';
      send.className = 'hp-sign-send';
      send.textContent = 'Sign it';
      row.append(cancel, send);
      form.append(h, box, stampLabel, stamps, error, row);
      d.append(form);
      document.body.append(d);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const { node: target, ctx: c } = d.for;
        send.disabled = true;
        try {
          const data = await guestbookCall(c, 'POST', '', { text: box.value, ...(d.stamp ? { stamp: d.stamp } : {}) });
          d.close();
          loadGuestbook(target, c, data);
        } catch (err) {
          error.textContent = err.message;
          error.hidden = false;
        } finally {
          send.disabled = false;
        }
      });
    }
    d.for = { node, ctx };
    d.querySelector('h2').textContent = `Sign ${ctx.owner.displayName}'s guestbook`;
    d.querySelector('textarea').value = '';
    d.querySelector('.hp-sign-error').hidden = true;
    d.stamp = '';
    for (const o of d.querySelectorAll('.hp-sign-stamp')) o.setAttribute('aria-pressed', String(!o.dataset.stamp));
    d.showModal();
    d.querySelector('textarea').focus();
  }

  // The "ask me anything" box: questions visitors asked and the owner's answers, the newest
  // answers first, and a way to ask one. Its owner also sees the questions waiting for an answer
  // (first), to answer, delete or report; whoever asked one sees their own until it's answered.
  // (They come from the server when the page is shown; see lib/homepages.js.)
  function askPiece(node, p, ctx) {
    node.classList.add(`hp-ask-${ASKS[p.style] ? p.style : 'paper'}`);
    const c = hex(p.color, '#fffdf6');
    node.style.setProperty('--gb', c);
    node.style.setProperty('--gb-ink', light(c) ? '#2b2233' : '#f6f2fb');
    const title = document.createElement('div');
    title.className = 'hp-gb-title';
    title.style.fontFamily = (FONTS[p.font] || FONTS.hand).css;
    title.textContent = p.title || '';
    const list = document.createElement('ol');
    list.className = 'hp-gb-list hp-ask-list';
    const foot = document.createElement('div');
    foot.className = 'hp-gb-foot';
    node.append(title, list, foot);
    if (ctx.edit) {
      const li = document.createElement('li');
      li.className = 'hp-gb-empty';
      li.textContent = 'Questions you answer show up here.';
      list.append(li);
      return;
    }
    loadQuestions(node, ctx);
  }

  async function loadQuestions(node, ctx, data = null) {
    const list = node.querySelector('.hp-ask-list');
    const foot = node.querySelector('.hp-gb-foot');
    try {
      data = data || (await questionsCall(ctx));
    } catch {
      return;
    }
    list.replaceChildren(...data.questions.map((q) => questionItem(q, node, ctx, data)));
    if (!data.questions.length) {
      const li = document.createElement('li');
      li.className = 'hp-gb-empty';
      li.textContent = data.mine ? 'No questions yet. When someone asks you one, it shows up here for you to answer.' : 'Nothing answered yet.';
      list.append(li);
    }
    foot.replaceChildren();
    if (data.canAsk) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hp-gb-sign';
      b.textContent = 'Ask something';
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openAsk(node, ctx, data);
      });
      foot.append(b);
    } else if (!data.signedIn) {
      const a = document.createElement('a');
      a.className = 'hp-gb-sign';
      a.href = `/?homepage=${encodeURIComponent(`@${ctx.owner.username}`)}`;
      a.textContent = 'Sign in to ask';
      foot.append(a);
    }
  }

  // One question: who asked (or "anonymous"), when, what, and the answer. What you can do with it
  // under it (its owner: answer or change the answer, or report it; whoever asked: see that it's
  // waiting), and a × to delete it.
  function questionItem(q, node, ctx, data) {
    const li = document.createElement('li');
    li.className = `hp-ask-item${q.answeredAt ? '' : ' hp-ask-waiting'}`;
    const who = document.createElement('span');
    who.className = 'hp-gb-who';
    if (q.asker) {
      who.append(avatarEl(q.asker), document.createTextNode(q.yours ? `${q.asker.displayName} (you)` : q.asker.displayName));
    } else {
      const face = document.createElement('span');
      face.className = 'hp-avatar hp-anon';
      face.textContent = '?';
      who.append(face, document.createTextNode(q.yours ? 'you, anonymously' : 'anonymous'));
    }
    const when = document.createElement('time');
    when.dateTime = new Date(q.at).toISOString();
    when.textContent = shortDate(q.at);
    const text = document.createElement('p');
    text.className = 'hp-ask-q';
    text.textContent = q.text;
    li.append(who, when, text);
    if (q.answeredAt) {
      const answer = document.createElement('p');
      answer.className = 'hp-ask-a';
      answer.textContent = q.answer;
      li.append(answer);
    }
    const tools = document.createElement('div');
    tools.className = 'hp-ask-tools';
    const tool = (label, onClick, main = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `hp-ask-tool${main ? ' main' : ''}`;
      b.textContent = label;
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onClick();
      });
      return b;
    };
    if (data.mine) {
      tools.append(tool(q.answeredAt ? 'Change answer' : 'Answer', () => openAnswer(node, ctx, q), !q.answeredAt));
      // (In the app: see "Reporting" in public/app.js.)
      if (!q.answeredAt && ctx.report) {
        tools.append(tool('Report', () => ctx.report({
          questionId: q.id, anonymous: q.anonymous, userId: q.asker ? q.asker.id : null, name: q.asker ? q.asker.displayName : 'whoever asked it',
        })));
      }
    } else if (q.yours && !q.answeredAt) {
      const wait = document.createElement('span');
      wait.className = 'hp-ask-wait';
      wait.textContent = 'Waiting for an answer';
      tools.append(wait);
    }
    if (tools.childNodes.length) li.append(tools);
    if (q.canDelete) li.append(deleteButton(async () => loadQuestions(node, ctx, await questionsCall(ctx, 'DELETE', `/${q.id}`))));
    return li;
  }

  // A × that asks "Delete?" first.
  function deleteButton(onSure) {
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'hp-gb-delete';
    x.textContent = '×';
    x.title = 'Delete this';
    x.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      if (!x.dataset.sure) {
        x.dataset.sure = '1';
        x.textContent = 'Delete?';
        return;
      }
      try {
        await onSure();
      } catch {
        x.textContent = '×';
        delete x.dataset.sure;
      }
    });
    return x;
  }

  function openAsk(node, ctx, data) {
    const name = ctx.owner.displayName;
    openWrite({
      title: `Ask ${name} something`,
      placeholder: 'what do you want to know?',
      max: 300,
      button: 'Ask',
      check: data.anon ? {
        label: 'Ask anonymously',
        on: `${name} won't find out it was you (if it's reported, whoever runs the server can). It shows on their page if they answer it.`,
        off: `${name} will see it's from you. It shows on their page, with your name, if they answer it.`,
      } : null,
      note: `${name} will see it's from you (they don't take anonymous questions). It shows on their page, with your name, if they answer it.`,
      send: async (text, anonymous) => loadQuestions(node, ctx, await questionsCall(ctx, 'POST', '', { text, anonymous: Boolean(data.anon && anonymous) })),
    });
  }

  function openAnswer(node, ctx, q) {
    openWrite({
      title: q.answeredAt ? 'Change your answer' : 'Answer it',
      quote: q.text,
      placeholder: 'your answer',
      max: 1000,
      rows: 5,
      value: q.answer || '',
      button: q.answeredAt ? 'Save' : 'Answer',
      note: q.answeredAt ? '' : `Your answer shows on your page with the question${q.asker ? ` (and ${q.asker.displayName}'s name)` : ''}, for everyone who can see it.`,
      send: async (text) => loadQuestions(node, ctx, await questionsCall(ctx, 'PUT', `/${q.id}`, { answer: text })),
    });
  }

  // Writing something for a page, in a box over it: a question for someone's box, or its owner's
  // answer. o: { title, quote, placeholder, max, rows, value, button, note, send(text, checked),
  // and check: a tick box (its label, and the note with it ticked and not) or null }.
  function openWrite(o) {
    let d = document.getElementById('hp-write');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'hp-write';
      d.className = 'hp-sign hp-write';
      const form = document.createElement('form');
      const h = document.createElement('h2');
      const quote = document.createElement('blockquote');
      quote.className = 'hp-write-quote';
      const box = document.createElement('textarea');
      box.required = true;
      const check = document.createElement('label');
      check.className = 'hp-write-check';
      const tick = document.createElement('input');
      tick.type = 'checkbox';
      check.append(tick, document.createElement('span'));
      const note = document.createElement('p');
      note.className = 'hp-write-note';
      const error = document.createElement('p');
      error.className = 'hp-sign-error';
      error.hidden = true;
      const row = document.createElement('div');
      row.className = 'hp-sign-row';
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'hp-sign-cancel';
      cancel.textContent = 'Cancel';
      cancel.addEventListener('click', () => d.close());
      const send = document.createElement('button');
      send.type = 'submit';
      send.className = 'hp-sign-send';
      row.append(cancel, send);
      form.append(h, quote, box, check, note, error, row);
      d.append(form);
      document.body.append(d);
      const noteText = () => {
        const c = d.opts.check;
        note.textContent = c ? (tick.checked ? c.on : c.off) : d.opts.note || '';
        note.hidden = !note.textContent;
      };
      d.noteText = noteText;
      tick.addEventListener('change', noteText);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        send.disabled = true;
        try {
          await d.opts.send(box.value, tick.checked);
          d.close();
        } catch (err) {
          error.textContent = err.message;
          error.hidden = false;
        } finally {
          send.disabled = false;
        }
      });
    }
    d.opts = o;
    d.querySelector('h2').textContent = o.title;
    const quote = d.querySelector('.hp-write-quote');
    quote.textContent = o.quote || '';
    quote.hidden = !o.quote;
    const box = d.querySelector('textarea');
    box.maxLength = o.max;
    box.rows = o.rows || 4;
    box.placeholder = o.placeholder || '';
    box.value = o.value || '';
    const check = d.querySelector('.hp-write-check');
    check.hidden = !o.check;
    check.querySelector('input').checked = false;
    check.querySelector('span').textContent = o.check ? o.check.label : '';
    d.noteText();
    d.querySelector('.hp-sign-error').hidden = true;
    d.querySelector('.hp-sign-send').textContent = o.button;
    d.showModal();
    box.focus();
  }

  // The music player: the owner's song, when a visitor presses play (never by itself), over and over.
  // Only one plays at a time.
  function musicPiece(node, p, ctx) {
    node.classList.add(`hp-music-${MUSICS[p.style] ? p.style : 'tunebox'}`);
    node.style.setProperty('--tint', hex(p.color, '#a57bff'));
    const audio = document.createElement('audio');
    audio.preload = 'none';
    audio.loop = true;
    loadSound(audio, ctx.fileUrl(p.file));
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'hp-play';
    play.setAttribute('aria-label', 'Play');
    const title = document.createElement('span');
    title.className = 'hp-song';
    const words = document.createElement('span');
    words.textContent = p.title || 'a song';
    title.append(words);
    const bars = document.createElement('span');
    bars.className = 'hp-bars';
    bars.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 7; i++) bars.append(document.createElement('i'));
    // How loud: the same on every player, on every page, for whoever's listening.
    const vol = document.createElement('input');
    vol.type = 'range';
    vol.className = 'hp-vol';
    vol.min = '0';
    vol.max = '100';
    vol.step = '1';
    vol.setAttribute('aria-label', 'Volume');
    vol.disabled = ctx.edit;
    showVolume(vol, songVolume());
    vol.addEventListener('input', () => setSongVolume(Number(vol.value) / 100));
    vol.addEventListener('click', (e) => e.stopPropagation());
    if (p.style === 'cassette') {
      const reels = document.createElement('span');
      reels.className = 'hp-reels';
      reels.setAttribute('aria-hidden', 'true');
      reels.append(document.createElement('i'), bars, document.createElement('i'));
      node.append(inside(title, reels, vol, play), audio);
    } else {
      const mid = document.createElement('span');
      mid.className = 'hp-mid';
      mid.append(title, vol);
      node.append(inside(play, mid, bars), audio);
    }
    // (One song at a time: another one playing fades out. This one fades in: the first time as the
    // limiter comes in, after that from silence, or from wherever it'd faded out to.)
    const start = () => {
      for (const other of document.querySelectorAll('.hp-music audio')) if (other !== audio) fadeOut(other, 0.35);
      if (soundCtx && soundCtx.state === 'suspended') soundCtx.resume().catch(() => {});
      const again = Boolean(audio.hpSound);
      const leaving = audio.hpLeaving;
      audio.hpLeaving = false;
      soundOn(audio, 1, songVolume());
      if (again) fadeSong(audio, songVolume(), 0.6, null, !leaving);
      showPlaying(true);
      if (leaving) visualize(node, audio, bars);
      return audio.play();
    };
    const showPlaying = (on) => {
      node.classList.toggle('hp-playing', on);
      play.setAttribute('aria-label', on ? 'Pause' : 'Play');
    };
    node.hpStart = start; // (and if it's the page's first song: firstSongStarts)
    node.hpAuto = p.auto !== false;
    play.addEventListener('click', (e) => {
      e.stopPropagation();
      if (audio.paused || audio.hpLeaving) start().catch(() => {});
      else fadeOut(audio);
    });
    audio.addEventListener('play', () => showPlaying(true));
    audio.addEventListener('playing', () => visualize(node, audio, bars));
    audio.addEventListener('hp-leaving', () => {
      showPlaying(false);
      stillBars(node, bars);
    });
    audio.addEventListener('pause', () => {
      showPlaying(false);
      stillBars(node, bars);
    });
  }

  // While a song plays, its bars go with it and its player glows with it (so it's easy to find, to
  // turn it down or off): from the sound as the limiter lets it out. Without the limiter (R2's not
  // letting the page read it), the bars dance by themselves, as they always have, and the glow
  // breathes. Someone who'd rather things didn't move sees still bars and a steady glow.
  function visualize(node, audio, bars) {
    cancelAnimationFrame(node.hpViz);
    const an = audio.hpSound && audio.hpSound.analyser;
    const live = Boolean(an) && !calmMotion();
    node.classList.toggle('hp-live', live);
    if (!live) return;
    const data = new Uint8Array(an.frequencyBinCount);
    const kids = [...bars.children];
    // (Each bar a band of it, low to high, from 60 Hz to 12 kHz, wider as they go up, as hearing
    // goes: by how many hertz each of the analyser's steps is, which a device's own rate decides.)
    const hz = an.context.sampleRate / an.fftSize;
    const edges = kids.map((_, i) => Math.max(1, Math.round((60 * 200 ** (i / kids.length)) / hz))).concat(Math.round(12000 / hz));
    let glow = 0.35;
    const step = () => {
      if (audio.paused || !node.isConnected) return;
      an.getByteFrequencyData(data);
      let sum = 0;
      kids.forEach((bar, i) => {
        let peak = 0;
        for (let k = edges[i]; k < Math.max(edges[i] + 1, edges[i + 1]); k++) peak = Math.max(peak, data[k]);
        const h = Math.max(0.15, (peak / 255) ** 1.6);
        bar.style.height = `${Math.round(h * 100)}%`;
        sum += h;
      });
      glow = glow * 0.85 + (sum / kids.length) * 0.15;
      node.style.setProperty('--level', glow.toFixed(3));
      node.hpViz = requestAnimationFrame(step);
    };
    node.hpViz = requestAnimationFrame(step);
  }

  function stillBars(node, bars) {
    cancelAnimationFrame(node.hpViz);
    node.classList.remove('hp-live');
    node.style.removeProperty('--level');
    for (const bar of bars.children) bar.style.height = '';
  }

  // A page's first song (of those its owner lets start by themselves) starts when the page is
  // shown, as loud as the listener's slider says (a tenth, to start with). Not if they'd rather
  // songs didn't (the app's Settings), or have turned them all the way down, or are in a call
  // (opts.quiet). A browser won't let sound start on a page nothing's been pressed on yet (one
  // opened from a link): then it starts at the first press anywhere, unless that's on a player
  // (which is pressed to do something of its own).
  function firstSongStarts(page, canvas, opts) {
    if (opts.quiet || pref('hpAutoplay', 'on') === 'off' || !songVolume()) return;
    const first = [...canvas.querySelectorAll(':scope > .hp-music')].filter((n) => n.hpAuto)
      .sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top) || parseFloat(a.style.left) - parseFloat(b.style.left))[0];
    if (!first) return;
    first.hpStart().catch(() => {
      const quit = () => {
        removeEventListener('pointerdown', once, true);
        removeEventListener('keydown', once, true);
        page.hpUnwait = null;
      };
      const once = (e) => {
        if (e.key === 'Escape') return;
        quit();
        if (!first.isConnected || (e.target.closest && e.target.closest('.hp-music'))) return;
        first.hpStart().catch(() => {});
      };
      addEventListener('pointerdown', once, true);
      addEventListener('keydown', once, true);
      page.hpUnwait = quit;
    });
  }

  // A shelf: covers standing on it (each as tall as the shelf lets it be, in its own shape), with
  // their names on tags underneath.
  function shelfPiece(node, p, ctx) {
    node.classList.add(`hp-shelf-${SHELVES[p.style] ? p.style : 'wood'}`);
    node.classList.toggle('hp-no-tags', p.labels === false);
    const row = document.createElement('div');
    row.className = 'hp-shelf-row';
    for (const it of p.items || []) {
      const item = document.createElement(it.href && !ctx.edit ? 'a' : 'span');
      item.className = 'hp-shelf-item';
      if (item.tagName === 'A') {
        item.href = it.href;
        item.target = '_blank';
        item.rel = 'noopener noreferrer nofollow ugc';
      }
      const cover = document.createElement('span');
      cover.className = 'hp-cover';
      const img = document.createElement('img');
      img.src = ctx.fileUrl(it.file);
      img.alt = it.title || '';
      img.draggable = false;
      img.loading = 'lazy';
      cover.append(img);
      const tag = document.createElement('span');
      tag.className = 'hp-tag';
      tag.textContent = it.title || '';
      if (it.title) item.title = it.title;
      item.append(cover, tag);
      row.append(item);
    }
    if (!(p.items || []).length && ctx.edit) {
      const hint = document.createElement('span');
      hint.className = 'hp-shelf-hint';
      hint.textContent = 'Pick the shelf to put things on it';
      row.append(hint);
    }
    const plank = document.createElement('span');
    plank.className = 'hp-plank';
    node.append(inside(row, plank));
  }

  // A friend button: an 88x31, the little badges old sites linked to each other with. It's made
  // from a friend (their name, and their card's colours and font), to take visitors to their page.
  // (About how wide each font's letters are, in em: the widest ones. The rest are about 0.6.)
  const LETTER_WIDTH = { tiny: 0.85, neon: 0.95, bubble: 0.72, terminal: 0.48, hand: 0.45 };
  function buttonPiece(node, p) {
    node.classList.add(`hp-button-${BUTTONS[p.style] ? p.style : 'bevel'}`);
    node.style.setProperty('--b1', hex(p.c1, '#000080'));
    node.style.setProperty('--b2', hex(p.c2, '#ffffff'));
    const kids = [];
    const icon = p.icon && PIXEL[p.icon];
    if (icon) {
      const img = document.createElement('img');
      img.className = 'hp-pixel';
      img.src = pixelSrc(p.icon);
      img.alt = '';
      img.draggable = false;
      kids.push(img);
    }
    const text = String(p.text || '');
    if (text.trim()) {
      const words = document.createElement('span');
      const two = text.includes('\n');
      words.className = `hp-button-words${two ? ' two' : ''}`;
      words.style.fontFamily = (FONTS[p.font] || FONTS.tiny).css;
      // (Long words get smaller to fit beside the sticker, rather than being cut off: the room
      // there, over about how wide this font's letters are.)
      const longest = Math.max(...text.split('\n').map((line) => [...line].length));
      const room = icon ? `86cqw - ${(64 / pixelRatio(p.icon)).toFixed(1)}cqh` : '90cqw';
      words.style.fontSize = `min(${two ? 27 : 34}cqh, calc((${room}) / ${(longest * (LETTER_WIDTH[p.font] || 0.6)).toFixed(2)}))`;
      words.textContent = text;
      kids.push(words);
    }
    node.append(inside(...kids));
  }

  // A fortune ball (one of Glow's): ask it something and click it, and an answer comes up out of
  // the mist. Its owner's answers, if they wrote some, or a forecast.
  const FORTUNES = [
    'The clouds say yes.', 'Clear skies: yes!', 'Absolutely.', 'The stars agree.', 'Yes, but bring an umbrella.',
    "It's looking bright.", 'All signs say go.', 'Probably!', 'Foggy... ask again.', 'The mist is thick. Try later.',
    'Ask me after the rain.', 'Hmm. Maybe.', "Can't see through the clouds.", 'Storm clouds say no.', 'Not today.',
    'Unlikely.', 'The winds say no.', 'Nope.', 'Definitely not.', 'Only if you believe.',
  ];
  function fortunePiece(node, p, ctx) {
    node.style.setProperty('--tint', hex(p.color, '#b98bff'));
    const ball = document.createElement('div');
    ball.className = 'hp-ball';
    const mist = document.createElement('span');
    mist.className = 'hp-ball-mist';
    const answer = document.createElement('span');
    answer.className = 'hp-ball-answer';
    answer.setAttribute('aria-live', 'polite');
    const shine = document.createElement('span');
    shine.className = 'hp-ball-shine';
    ball.append(mist, answer, shine);
    const stand = document.createElement('span');
    stand.className = 'hp-ball-stand';
    const label = document.createElement('span');
    label.className = 'hp-ball-label';
    label.textContent = p.label || '';
    node.append(inside(ball, stand, label));
    if (ctx.edit) return;
    const answers = p.answers && p.answers.length ? p.answers : FORTUNES;
    let last = -1;
    let timer = 0;
    ball.tabIndex = 0;
    ball.setAttribute('role', 'button');
    ball.setAttribute('aria-label', 'Ask the fortune ball');
    const ask = () => {
      clearTimeout(timer);
      answer.classList.remove('on');
      node.classList.remove('hp-asking');
      void node.offsetWidth; // (so it shakes again)
      node.classList.add('hp-asking');
      let i = Math.floor(Math.random() * answers.length);
      if (answers.length > 1 && i === last) i = (i + 1) % answers.length;
      last = i;
      timer = setTimeout(() => {
        node.classList.remove('hp-asking');
        answer.textContent = answers[i];
        answer.classList.add('on');
        timer = setTimeout(() => answer.classList.remove('on'), 9000);
      }, 950);
    };
    ball.addEventListener('click', (e) => {
      e.stopPropagation();
      ask();
    });
    ball.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        ask();
      }
    });
  }

  // Everything playing on the page stops (it's closing, or being drawn again): its songs, its pet,
  // and its effects.
  function hush(page) {
    if (page.hpUnwait) page.hpUnwait();
    if (page.hpScene) {
      page.hpScene.stop();
      page.hpScene = null;
    }
    for (const a of page.querySelectorAll('audio')) (a.closest('.hp-music') ? fadeOut(a, 0.35) : a.pause());
    for (const v of page.querySelectorAll('video')) {
      v.pause();
      if (videoWatch) videoWatch.unobserve(v);
    }
    const host = page.closest && page.closest('.hp-frame');
    if (host) for (const w of host.querySelectorAll(':scope > .hp-popup')) closePopup(w);
    if (page.hpPet) page.hpPet.stop();
    if (page.hpFx) page.hpFx.stop();
  }

  const DRAW = {
    text: textPiece, image: imagePiece, sticker: stickerPiece, tape: tapePiece, paper: paperPiece, me: mePiece,
    counter: counterPiece, guestbook: guestbookPiece, music: musicPiece, shelf: shelfPiece, button: buttonPiece,
    ask: askPiece, fortune: fortunePiece, video: videoPiece, taskbar: taskbarPiece,
  };

  // One piece, placed and turned. A click opens its link, or pops up its video. (In the editor,
  // neither happens.)
  function pieceEl(p, ctx) {
    // (A web address only: lib/homepages.js keeps no other kind, and this doesn't trust that.)
    const sounds = typeof p.sound === 'string' && /^[a-f0-9]{24}$/.test(p.sound) && !ctx.edit;
    const pops = !sounds && typeof p.pop === 'string' && /^[a-f0-9]{24}$/.test(p.pop) && !ctx.edit;
    const link = !sounds && !pops && typeof p.href === 'string' && /^https?:\/\//i.test(p.href) && !ctx.edit;
    const node = document.createElement(link ? 'a' : 'div');
    node.className = `hp-piece hp-${p.t}`;
    node.dataset.id = p.id;
    Object.assign(node.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, transform: `rotate(${p.r || 0}deg)` });
    if (p.t !== 'text') node.style.height = `${p.h}px`;
    if (link) {
      node.href = p.href;
      node.target = '_blank';
      node.rel = 'noopener noreferrer nofollow ugc';
    }
    if (pops || sounds) {
      const act = () => (sounds ? playSound(node, p, ctx) : popVideo(p, ctx, node));
      node.classList.add('hp-pops');
      node.tabIndex = 0;
      node.setAttribute('role', 'button');
      node.addEventListener('click', act);
      node.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        act();
      });
    }
    if (DRAW[p.t]) DRAW[p.t](node, p, ctx);
    if (sounds) clickSound(node, p, ctx);
    return node;
  }

  // ---------- Pets ----------
  // Someone's pet (lib/pets.js keeps it, and how fed and happy it is), drawn in pixels. It lives in
  // its room in the app, where its owner looks after it, and on their homepage too (unless they'd
  // rather it didn't): there it wanders about the part of the page that's showing (coming along
  // when it's scrolled), naps, and comes over to see what the pointer's up to. Petted, it hops and
  // hearts come up. Hungry, it mopes about (slowly, thinking of food) until it's fed; it never
  // gets ill or runs away. Everyone has three kinds to pick from, and Glow three more, each in a
  // few colours.

  // Its colours are letters in its picture (below): a, b, c and s are its coat's (main, light,
  // markings, shade); the rest are the same for every pet unless its coat says otherwise.
  const PETS = {
    cat: {
      label: 'Cat', name: 'Mochi', food: 'fish', speed: 52,
      coats: {
        ginger: { label: 'Ginger', a: '#f6a95c', b: '#fff1dc', c: '#d9782f', s: '#d4843f' },
        grey: { label: 'Grey', a: '#a8b0c2', b: '#eef0f6', c: '#7f889c', s: '#8a92a6' },
        black: { label: 'Black', a: '#3d3548', b: '#5a526c', c: '#2f2939', s: '#2f2939', e: '#ffd84d', p: '#ff9fbd' },
        snowy: { label: 'Snowy', a: '#fffaf2', b: '#ffffff', c: '#f1dcc0', s: '#e3d6c2' },
      },
    },
    dog: {
      label: 'Dog', name: 'Biscuit', food: 'bone', speed: 62,
      coats: {
        tan: { label: 'Tan', a: '#e2ad74', b: '#fff3e2', c: '#a8693c', s: '#c48a52' },
        brown: { label: 'Brown', a: '#a06c49', b: '#efd6b8', c: '#5e3a24', s: '#855638' },
        spotty: { label: 'Spotty', a: '#fbf8f3', b: '#ffffff', c: '#3d3548', s: '#ddd3c5' },
        smoky: { label: 'Smoky', a: '#959cae', b: '#eceef4', c: '#565d70', s: '#7a8195' },
      },
    },
    fish: {
      label: 'Fish', name: 'Bubbles', food: 'flakes', speed: 40, floats: true,
      coats: {
        goldfish: { label: 'Goldfish', a: '#ff9a3d', b: '#ffd9a0', c: '#ff6a3d', s: '#e07a2a' },
        blue: { label: 'Blue tang', a: '#4a9cf0', b: '#fff0a8', c: '#ffcc33', s: '#3478c8' },
        koi: { label: 'Koi', a: '#fff6ee', b: '#ffffff', c: '#ff5a3d', s: '#e8d8cc' },
        betta: { label: 'Betta', a: '#b36bff', b: '#f0dcff', c: '#ff5fb0', s: '#9150e0' },
      },
    },
    drop: {
      label: 'Droplet', name: 'Lumi', food: 'star', speed: 38, floats: true, glow: true, joy: 'ripple',
      coats: {
        lamp: { label: 'Lamplight', a: '#f9c862', b: '#fff1cc', c: '#ffffff', s: '#ee9f3c', g: '#ffd27a' },
        rain: { label: 'Rain', a: '#7cc4ff', b: '#dcf1ff', c: '#ffffff', s: '#4a8fe8', g: '#9fd6ff' },
        dusk: { label: 'Twilight', a: '#b99bff', b: '#efe6ff', c: '#ffffff', s: '#8a6ae0', g: '#cdb8ff' },
        mint: { label: 'Sea glass', a: '#7fdcbf', b: '#dffaf0', c: '#ffffff', s: '#3fb393', g: '#a6f0da' },
      },
    },
    dragon: {
      label: 'Dragon', name: 'Ember', food: 'flame', speed: 46, glow: true, joy: 'flame',
      coats: {
        jade: { label: 'Jade', a: '#63d6ab', b: '#fff1b8', c: '#35a582', h: '#fff6dc', s: '#4fbf95', g: '#8dffd2' },
        violet: { label: 'Violet', a: '#ab85ff', b: '#ffe2f2', c: '#7a50dc', h: '#fff3d6', s: '#9570eb', g: '#d0b0ff' },
        ruby: { label: 'Ruby', a: '#f25869', b: '#ffdba6', c: '#b32b43', h: '#fff1d6', s: '#d8475a', g: '#ffa0ab' },
        gold: { label: 'Gold', a: '#ffcb52', b: '#fff6d4', c: '#df9420', h: '#fffbeb', s: '#efb33d', g: '#ffe38f' },
      },
    },
    fox: {
      label: 'Spirit fox', name: 'Wisp', food: 'cherry', speed: 66, glow: true, wisps: true,
      coats: {
        snow: { label: 'Snow', a: '#ebe6fb', b: '#ffffff', p: '#ffc2da', s: '#cbc2ea', g: '#8fd8ff' },
        ember: { label: 'Ember', a: '#ff9552', b: '#fff2e4', p: '#ffc4a8', s: '#e8803f', g: '#ffd84d' },
        twilight: { label: 'Twilight', a: '#9689ff', b: '#eeeaff', p: '#ffc8ee', s: '#7d6fe8', g: '#ff9ce8' },
        frost: { label: 'Frost', a: '#c6edff', b: '#ffffff', p: '#ffd0e4', s: '#a3d6ee', g: '#7efaff' },
      },
    },
  };
  // (e eyes, w their glint, n a nose, r cheeks, m a mouth open, t a tongue, p the inside of its
  // ears, h horns, d raindrops, g what glows, k a line.)
  const PET_INK = { k: '#2a1f33', w: '#ffffff', e: '#2a1f33', n: '#ff7f9f', r: '#ff9cbc', m: '#8a2b4c', t: '#ff6f8f', p: '#ffb3c6', h: '#fff6dc', d: '#7fd0ff', g: '#ffffff' };

  // Each pet in pixels (18 across, 14 down), facing right, standing (or floating): a letter a
  // pixel, its colour (above). A line's drawn round it. The rest of how it looks is made from this
  // one (petFrames): `eyes` are where its eyes are (each 2 by 2, from its top left, or `eyeW` 1
  // across; `face` is the colour round them, if it isn't a), `mouth` where
  // it opens its mouth, `legs` the row its legs start on (lying down, the rest of it comes `drop`
  // rows down, over them), `head` the column its head starts at (it lowers it to eat), and the
  // changes for its tail (or fins) moving (`swish`) and its legs as it walks (`walk`), each
  // [x, y, 'letters'], from (x, y) along ('.' is nothing).
  const PET_PIXELS = {
    cat: {
      eyes: [[9, 4], [14, 4]], mouth: [12, 7], legs: 12, drop: 2, head: 8,
      rows: [
        '........a.......a.',
        '........ap.....pa.',
        '.a......aaacacaaa.',
        'a.......aaaaaaaaa.',
        'a.......aweaaawea.',
        'a.......aeeaaaeea.',
        '.a......arabnbara.',
        '..aacacaaabbbbbaa.',
        '..aacacaaaaaaaaa..',
        '..aaaaaaabbbb.....',
        '..aabbbbbbbba.....',
        '..aaaaaaaaaaa.....',
        '...s.a...s.a......',
        '...s.a...s.a......',
      ],
      swish: [[1, 2, '.a'], [0, 3, '.a']],
      walk: [[[0, 13, '..s...a.s...a.....']], [[0, 13, '....sa....sa......']]],
      sad: [[8, 0, '.'], [16, 0, '.']],
    },
    dog: {
      eyes: [[9, 4], [14, 4]], mouth: [12, 7], legs: 12, drop: 2, head: 7,
      rows: [
        '..................',
        '.........aaaaaaa..',
        '.......caaaaaaaaac',
        '.......caaaaaaaaac',
        '.a.....caweaaaweac',
        '.a.....caeeaaaeeac',
        '..a....carbbkbbrac',
        '..aaccaaaabbbbbaa.',
        '..aaccaaaaaaaaaa..',
        '..aaaaaaabbbb.....',
        '..aabbbbbbbba.....',
        '..aaaaaaaaaaa.....',
        '...s.a...s.a......',
        '...s.a...s.a......',
      ],
      swish: [[0, 4, 'a.']],
      walk: [[[0, 13, '..s...a.s...a.....']], [[0, 13, '....sa....sa......']]],
      glad: [[12, 7, 'm'], [12, 8, 't']],
    },
    fish: {
      eyes: [[11, 6]], mouth: [15, 7], floats: true,
      rows: [
        '..................',
        '..................',
        '.......ccc........',
        '......cccc........',
        'c....aaccaaaa.....',
        'cc..aacaaaaaaa....',
        '.ccaaaaaaaaweaa...',
        '..caaaaaaaaeeaam..',
        '.ccabbbbbbbbrba...',
        'cc..abbbbbbbba....',
        'c....aaaaaaaa.....',
        '......cc..........',
        '..................',
        '..................',
      ],
      swish: [[0, 4, '.c'], [0, 5, '.cc'], [0, 9, '.cc'], [0, 10, '.c'], [6, 11, '.cc']],
      walk: [[], [[0, 4, '.c'], [0, 5, '.cc'], [0, 9, '.cc'], [0, 10, '.c'], [6, 2, '..ccc'], [6, 11, '.cc']]],
      glad: [[15, 7, 'mm']],
      munch: [[15, 7, 'mk']],
    },
    // (Rainlit's own drop as a little guy: traced from the logo, its glow and all, by
    // scripts/tools/drop-pet.mjs.)
    drop: {
      eyes: [[7, 8], [11, 8]], eyeW: 1, face: 'b', mouth: [9, 10], floats: true,
      rows: [
        '.........s........',
        '........sss.......',
        '.......aaaaa......',
        '......aaaaaaa.....',
        '.....acaaaaaaa....',
        '....acabbbbbaaa...',
        '...aacbbbbbbbaaa..',
        '...aaabbbbbbbaaa..',
        '...aaabebbbebaaa..',
        '...aaabebbbebaaa..',
        '...aaabbbbbbbaaa..',
        '....aabbbbbbbaa...',
        '.....aabbbbbaa....',
        '.......aaaaa......',
      ],
      // (Its tip flickers this way and that, like a lamp's flame.)
      swish: [[8, 0, '..s'], [8, 1, '.sss']],
      walk: [[], [[8, 0, 's..'], [7, 1, 'sss.']]],
      breathe: [],
      sad: [[9, 0, '.']],
    },
    dragon: {
      eyes: [[9, 4], [14, 4]], mouth: [12, 7], legs: 12, drop: 2, head: 8,
      rows: [
        '........h....h....',
        '.........h....h...',
        '........aaaaaaaaa.',
        '....cc..aaaaaaaaa.',
        '...cccc.aweaaawea.',
        '...ccccaaeeaaaeea.',
        '..c.cccaarbkbkbra.',
        '..aaaaaaaabbbbbaa.',
        '..aaaaaaaaaaaaaa..',
        'c.aaaaaaabbbb.....',
        'ccaabbbbbbbba.....',
        'c.aaaaaaaaaaa.....',
        '...s.a...s.a......',
        '...s.a...s.a......',
      ],
      swish: [[0, 2, '...cc...'], [0, 3, '..cccc..'], [0, 4, '...ccc..'], [0, 5, '....ccc']],
      walk: [[[0, 13, '..s...a.s...a.....']],
        [[0, 13, '....sa....sa......'], [0, 2, '...cc...'], [0, 3, '..cccc..'], [0, 4, '...ccc..'], [0, 5, '....ccc']]],
    },
    fox: {
      eyes: [[9, 4], [14, 4]], mouth: [12, 7], legs: 11, drop: 3, head: 8,
      rows: [
        '..gg....a.......a.',
        '.gggg...ap.....pa.',
        '.aaaa...aaaagaaaa.',
        'saaaas..aaaaaaaaa.',
        'ssaaas..aweaaawea.',
        '.saaa...aeeaaaeea.',
        '..aaa...abbbkbbba.',
        '...aaaaaaabbbbbaa.',
        '....aaaaaabbbbaa..',
        '....aaaaaabbbb....',
        '....aaaaaaaaaa....',
        '.....s.a...s.a....',
        '.....s.a...s.a....',
        '.....s.a...s.a....',
      ],
      swish: [[0, 0, '...gg'], [0, 1, '..gggg']],
      walk: [[[0, 13, '....s...a.s...a...']], [[0, 13, '......sa....sa....']]],
      sad: [[8, 0, '.'], [16, 0, '.']],
    },
  };

  // ---------- What a pet wears ----------
  // Things for a pet to wear (lib/pets.js WEAR says what each costs, in dew): one on its head, one
  // on its eyes, one round its neck and one on its body. Each is drawn into its pixels, so it's
  // there in every frame (lying down, eating, hopping) and wherever it goes. A hat sits on its head
  // (`crown`: its head's top middle), glasses on its eyes (wherever they are), a collar goes round
  // its neck (`neck`: the row, from x0 round to its front, what hangs from it just behind x1; a
  // fish's `ring` is up and down; a droplet's bowtie
  // goes under its smile, `bow`), and a sweater on its body (JUMPER_AT; `coat`: which of its letters
  // are coat, not face). All in its pixels, standing and facing right.
  // More of it all (public/pet-more.js: more for its room, and to wear, each got with dew).
  const MORE = window.RainlitPetMore ? window.RainlitPetMore({ outlined, oval, mat, sparkle: (...a) => sparkle(...a) }) : {};
  const WEAR_AT = {
    cat: { crown: [12, 2], neck: [8, 14, 8] },
    dog: { crown: [12, 2], neck: [8, 14, 8] },
    fish: { crown: [11, 4], ring: [9, 4, 10] },
    drop: { crown: [9, 3], bow: [9, 11], coat: 'as' },
    dragon: { crown: [12, 2], neck: [8, 14, 8] },
    fox: { crown: [12, 2], neck: [8, 13, 8], coat: 'abs' },
  };
  // (What each can't wear: the droplet's all drop, with no neck for a collar and no body for a
  // sweater, though a bowtie suits it. lib/pets.js says the same.)
  const WEAR_NOT = { drop: { neck: ['collar', 'bandana', 'spiked', 'scarf', 'bell', 'lei', 'medal', 'neon', ...(MORE.DROP_NO_NECK || [])], body: true } };
  const canWear = (kind, slot, key) => {
    const no = WEAR_NOT[kind] && WEAR_NOT[kind][slot];
    return !(no === true || (Array.isArray(no) && no.includes(key)));
  };
  // Where a sweater goes, on each that wears one: from its neck back (only so far: `reach` columns
  // behind its head, the rest of it its own coat), its `back` rows behind its head (from its `rear`
  // to just before its head, at `neck`) and its `chest` rows under its head (to its `front`). Round
  // its neck, the sweater's collar: down behind its head, and along under its chin (the chest's top
  // row); at its back edge, a hem; on its front legs' tops, sleeves (`arms`), its paws out of them;
  // and a hood lying behind its head (`hood`). A fish's is all behind its head, like a band round it.
  const JUMPER_AT = {
    cat: { rear: 2, neck: 8, front: 12, back: [7, 8], chest: [9, 11], arms: [[9, 12], [11, 12]], hood: [[7, 5], [6, 6], [7, 6]] },
    dog: { rear: 2, neck: 7, front: 12, back: [7, 8], chest: [9, 11], arms: [[9, 12], [11, 12]], hood: [[6, 5], [5, 6], [6, 6]] },
    fish: { rear: 3, neck: 9, back: [4, 10], arms: [], hood: [] },
    dragon: { rear: 2, neck: 8, front: 12, back: [7, 8], chest: [9, 11], arms: [[9, 12], [11, 12]], hood: [] },
    fox: { rear: 3, neck: 8, front: 13, back: [7, 7], chest: [8, 10], arms: [[11, 11], [13, 11]], hood: [[7, 5], [6, 6], [7, 6]] },
  };
  // (A sweater's pixels on it, each [x, y, part]: 'body', 'collar', 'hem' or 'arm'.)
  function jumperOf(kind, reach) {
    const j = JUMPER_AT[kind];
    if (!j) return [];
    const cut = Math.max(j.rear, j.neck - reach);
    const px = [];
    for (let y = j.back[0]; y <= j.back[1]; y++) for (let x = cut; x < j.neck; x++) px.push([x, y, x === j.neck - 1 ? 'collar' : x === cut ? 'hem' : 'body']);
    if (j.chest) {
      for (let y = j.chest[0]; y <= j.chest[1]; y++) {
        for (let x = cut; x <= j.front; x++) px.push([x, y, y === j.chest[0] && x >= j.neck ? 'collar' : x === cut ? 'hem' : 'body']);
      }
    }
    for (const [x, y] of j.arms) px.push([x, y, 'arm']);
    return px;
  }
  // Hats: their rows, the bottom one on its head (moved along `dx`). Glasses: how they're made
  // round its eyes. Collars: `band` round its neck (its letters taking turns), a `tag` under it at
  // the front, something hanging (`hang`) or a `bow` there, and a `tail` at the back. Sweaters: how
  // far back they go (`reach`), and `paint`, the letter for each of their pixels (its part, and
  // where on it: `at`, its middle and lowest row); a `hood`, in its colour. The finest of them move:
  // `anim`, how many ways each is drawn (a hat's `frames`; glasses' twinkle; a scarf's `tails`; a
  // sweater's sparkle, `at.f`), one after another, each for `step` of WEAR_PHASES.
  const WEAR = {
    head: {
      bow: { label: 'Bow', rows: ['BB.BB', 'BBbBB'], colors: { B: '#ff6fae', b: '#c94a86' } },
      beanie: { label: 'Beanie', rows: ['...P...', '.BBBBB.', 'BBBBBBB', 'WBWBWBW'], colors: { P: '#ffffff', B: '#3a7bd5', W: '#2c5fa8' } },
      party: { label: 'Party hat', rows: ['..W..', '..P..', '.PSP.', 'PSPSP'], colors: { W: '#ffffff', P: '#ff5fa8', S: '#ffd23a' } },
      cap: { label: 'Cap', dx: 1, rows: ['.CCCC..', 'CCCCCVV'], colors: { C: '#e04a4a', V: '#a83434' } },
      tophat: { label: 'Top hat', rows: ['.TTT.', '.TTT.', '.RRR.', 'TTTTT'], colors: { T: '#26262e', R: '#c94a4a' } },
      // (A glint along its points, then its jewels catching the light.)
      crown: {
        label: 'Crown', rows: ['Y.Y.Y', 'YYYYY', 'YRYBY'], anim: { n: 4, step: 4 },
        frames: [['W.Y.Y', 'YYYYY', 'YRYBY'], ['Y.W.Y', 'YYYYY', 'YRYBY'], ['Y.Y.W', 'YYYYY', 'YRYBY'], ['Y.Y.Y', 'YYYYY', 'YrYbY']],
        colors: { Y: '#ffcf3a', R: '#e04a4a', B: '#4a8ae0', W: '#ffffff', r: '#ff9a9a', b: '#a8d0ff' },
      },
      // (Its propeller going round: side on, its two blades long, then short as they turn, then the
      // other way about.)
      propeller: {
        label: 'Propeller cap', rows: ['PPPhCCC', ...['..RYB..', '.RRYBB.', 'RRRYBBB']], anim: { n: 4, step: 1 },
        frames: [['PPPhCCC', ...['..RYB..', '.RRYBB.', 'RRRYBBB']], ['..PhC..', ...['..RYB..', '.RRYBB.', 'RRRYBBB']], ['CCChPPP', ...['..RYB..', '.RRYBB.', 'RRRYBBB']], ['..ChP..', ...['..RYB..', '.RRYBB.', 'RRRYBBB']]],
        colors: { P: '#ff5fa8', C: '#4fd1ff', h: '#3a3f4b', R: '#e04a4a', Y: '#ffd23a', B: '#3a7bd5' },
      },
      sprout: { label: 'Sprout', rows: ['GG.gg', '.Gsg.', '..s..'], colors: { G: '#3f9e57', g: '#6ad07a', s: '#4f7a3a' } },
      beret: { label: 'Beret', dx: -1, rows: ['....n..', '.BBBBBB', 'BBBBBBB', '.bbbbb.'], colors: { B: '#b8323a', b: '#8a242c', n: '#8a242c' } },
      cowboy: { label: 'Cowboy hat', rows: ['...CCC...', '..CCCCC..', 'C.hhhhh.C', 'CCCCCCCCC'], colors: { C: '#9a6a42', h: '#3a2a22' } },
      // (Floating over its head, a glint going round it.)
      halo: {
        label: 'Halo', rows: ['.YYYY.', 'Y....Y', '.YYYY.', '......'], anim: { n: 4, step: 4 },
        frames: [['.WYYY.', 'Y....Y', '.YYYY.', '......'], ['.YWYY.', 'Y....Y', '.YYYY.', '......'], ['.YYWY.', 'Y....Y', '.YYYY.', '......'], ['.YYYW.', 'Y....Y', '.YYYY.', '......']],
        colors: { Y: '#ffe680', W: '#ffffff' },
      },
      // (Glow's: a star floating over its head, twinkling, a + then an x.)
      wish: {
        label: 'Wishing star', perk: true, rows: ['..S..', '.SWS.', '..S..', '.....'], anim: { n: 2, step: 6 },
        frames: [['..S..', '.SWS.', '..S..', '.....'], ['.S.S.', '..W..', '.S.S.', '.....']],
        colors: { S: '#ffe066', W: '#ffffff' },
      },
      // (Its stars twinkling.)
      wizard: {
        label: 'Wizard hat', rows: ['...P...', '..PPS..', '.PSPPP.', 'BBBBBBB'], anim: { n: 2, step: 8 },
        frames: [['...P...', '..PPS..', '.PSPPP.', 'BBBBBBB'], ['...P...', '..PPW..', '.PWPPP.', 'BBBBBBB']],
        colors: { P: '#4a3a9a', S: '#ffe066', W: '#ffffff', B: '#2f2570' },
      },
    },
    eyes: {
      round: { label: 'Round glasses', glasses: 'round', colors: { F: '#c9a86a' } },
      sun: { label: 'Sunglasses', glasses: 'sun', colors: { L: '#22253a', F: '#22253a', W: '#9fb4d6' } },
      star: { label: 'Star glasses', glasses: 'star', anim: { n: 2, step: 8 }, colors: { F: '#ffd23a', S: '#ffffff' } },
      // (Glow's: dark shades, a light going along them.)
      led: { label: 'LED shades', perk: true, glasses: 'led', anim: { n: 4, step: 2 }, colors: { L: '#16161e', F: '#16161e', G: '#4dffb8' } },
      // (A gold bar along the top, dark lenses narrowing to a point, a glint.)
      aviator: { label: 'Aviators', glasses: 'aviator', colors: { F: '#d9a13a', L: '#2f3a4a', l: '#4a5a6a', W: '#dfe9ff' } },
      // (Red for the eye behind, blue for the one in front.)
      three: { label: '3D glasses', glasses: '3d', colors: { F: '#f2f2f2', R: '#e84a4a', U: '#4ad8f2' } },
      // (On the eye in front, and its chain hanging down.)
      monocle: { label: 'Monocle', glasses: 'monocle', colors: { F: '#d9a13a', C: '#c8a050' } },
    },
    neck: {
      collar: { label: 'Collar', band: 'C', tag: 'Y', colors: { C: '#d94a4a', Y: '#ffd23a' } },
      bandana: { label: 'Bandana', band: 'R', hang: ['RRR', '.R.'], colors: { R: '#3a6fd8' } },
      bowtie: { label: 'Bowtie', bow: ['B.B', 'BKB', 'B.B'], front: ['B...B', 'BBKBB', 'B...B'], colors: { B: '#d0304a', K: '#8a1f30' } },
      spiked: { label: 'Spiked collar', band: 'KS', colors: { K: '#2a2a33', S: '#d0d6e0' } },
      // (Its end hanging down at the back, then caught by the wind: [x along, y down, which colour].)
      scarf: { label: 'Scarf', band: 'SQ', tail: true, anim: { n: 2, step: 8 }, tails: [[[0, 1, 0], [0, 2, 1], [1, 1, 1]], [[0, 1, 0], [-1, 1, 1], [-2, 2, 0]]], colors: { S: '#e05a4a', Q: '#f3e6d0' } },
      // (Glow's: lit up, its lights going round it.)
      neon: { label: 'Neon collar', perk: true, bands: ['Nn', 'nN'], band: 'Nn', anim: { n: 2, step: 4 }, colors: { N: '#ff5fd0', n: '#6a2a5e' } },
      bell: { label: 'Bell collar', band: 'C', hang: ['.Y.', 'YYY', '.D.'], colors: { C: '#3a7bd5', Y: '#ffd23a', D: '#8a6a1a' } },
      lei: { label: 'Flower lei', band: 'PYOW', hang: ['PYO', '.W.'], colors: { P: '#ff6fae', Y: '#ffd23a', O: '#ff9a3d', W: '#ffffff' } },
      medal: { label: 'Medal', band: 'R', hang: ['.R.', 'YYY', 'YWY', '.Y.'], colors: { R: '#d94a4a', Y: '#ffcf3a', W: '#fff6c0' } },
    },
    body: {
      stripes: { label: 'Striped sweater', reach: 4, paint: (x, y, part) => (part === 'body' ? (y % 2 ? 'X' : 'Y') : 'Z'), colors: { X: '#d9534f', Y: '#f3e6d0', Z: '#a8403c' } },
      // (Its pocket: along its lowest row but one, in the middle.)
      hoodie: {
        label: 'Hoodie', reach: 5, hood: 'h', paint: (x, y, part, at) => (part !== 'body' || (y === at.low - 1 && Math.abs(x - at.mx) <= 1) ? 'h' : 'H'),
        colors: { H: '#7d8597', h: '#5d6577' },
      },
      knit: { label: 'Cozy knit', reach: 6, paint: (x, y, part) => (part === 'body' ? ((x + y) % 4 === 0 ? 'W' : 'N') : 'C'), colors: { N: '#2f7a4f', W: '#f3f3f3', C: '#e6dcc0' } },
      // (A little sparkle on its side, twinkling: a + then an x; it and its collar in gold, its cuffs
      // and hem a lighter blue.)
      rainlit: {
        label: 'Rainlit sweater', reach: 4, anim: { n: 2, step: 8 },
        paint: (x, y, part, at) => (part === 'collar' || (part === 'body' && sparkle(x - at.sx, y - at.my, at.f)) ? 'A' : part === 'body' ? 'R' : 'r'),
        colors: { R: '#24305a', r: '#3b4f8c', A: '#f9c862' },
      },
      // (Glow's: the night sky, its stars twinkling.)
      galaxy: {
        label: 'Galaxy sweater', perk: true, reach: 5, anim: { n: 2, step: 8 },
        paint: (x, y, part, at) => (part !== 'body' ? 'C' : (x * 3 + y * 5 + at.f * 4) % 11 === 0 ? 'S' : (x + y * 2) % 7 === 0 ? 'P' : 'G'),
        colors: { G: '#1d1a4a', P: '#3f2a80', S: '#ffffff', C: '#7a6ad8' },
      },
      // (Buttons down its middle, and its hood down behind its head.)
      raincoat: {
        label: 'Raincoat', reach: 5, hood: 'C', paint: (x, y, part, at) => (part !== 'body' ? 'C' : x === at.mx && y % 2 === 0 ? 'D' : 'Y'),
        colors: { Y: '#f2c230', C: '#c9961a', D: '#5a4a2a' },
      },
      // (Its sleeves another colour, its collar, cuffs and hem trimmed.)
      varsity: { label: 'Varsity jacket', reach: 5, paint: (x, y, part) => (part === 'arm' ? 'W' : part === 'body' ? 'V' : 'S'), colors: { V: '#2a3a6a', W: '#ece6da', S: '#d9a13a' } },
      // (A white shirt at its front, the rest black.)
      tux: { label: 'Tuxedo', reach: 5, paint: (x, y, part, at) => (part === 'collar' || (part === 'body' && x > at.mx + 1) ? 'W' : 'K'), colors: { K: '#22222b', W: '#f2f0ea' } },
    },
  };
  for (const slot of Object.keys(MORE.WEAR || {})) Object.assign(WEAR[slot], MORE.WEAR[slot]);
  const WEAR_SLOTS = ['head', 'eyes', 'neck', 'body'];
  // (How the things that move are drawn, one after another, and how long each: WEAR's `anim`.)
  const WEAR_PHASES = 16;
  const WEAR_STEP = 80;
  // (A sparkle, `dx` and `dy` from its middle: a +, or for `f` 1, an x.)
  const sparkle = (dx, dy, f) => (f ? Math.abs(dx) === Math.abs(dy) && Math.abs(dx) <= 1 : (dx === 0 && Math.abs(dy) <= 1) || (dy === 0 && Math.abs(dx) <= 1));
  // (Whether anything it's wearing moves.)
  const wearMoves = (kind, wear) => WEAR_SLOTS.some((slot) => wear && WEAR[slot][wear[slot]] && WEAR[slot][wear[slot]].anim && canWear(kind, slot, wear[slot]));
  // (What it's wearing, as a key: "head:bow,neck:collar".)
  const wearKey = (wear) => WEAR_SLOTS.filter((slot) => wear && WEAR[slot][wear[slot]]).map((slot) => `${slot}:${wear[slot]}`).join(',');

  // What it's wearing, as pixels to go on it: `over` drawn over it (and past it), `band` only over
  // it, and `paint` only over its coat, each [x, y, letter] (its own letters for the colours, given
  // out so no two of its things share one, the same however it's drawn), and the colours. `phase`:
  // which of WEAR_PHASES, for the things that move.
  function wearPixels(kind, wear, phase = 0) {
    const at = WEAR_AT[kind] || WEAR_AT.cat;
    const P = PET_PIXELS[kind] || PET_PIXELS.cat;
    const out = { over: [], band: [], paint: [], colors: {} };
    const free = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'];
    for (const slot of WEAR_SLOTS) {
      const item = wear && WEAR[slot][wear[slot]];
      if (!item || !canWear(kind, slot, wear[slot])) continue;
      const mine = {};
      const ink = (c) => {
        if (!mine[c]) {
          mine[c] = free.shift();
          out.colors[mine[c]] = item.colors[c];
        }
        return mine[c];
      };
      for (const c of Object.keys(item.colors)) ink(c);
      const put = (list, x, y, c) => list.push([x, y, ink(c)]);
      // (Which way it's drawn just now, if it moves.)
      const f = item.anim ? Math.floor(phase / item.anim.step) % item.anim.n : 0;
      if (slot === 'head') {
        const [cx, cy] = at.crown;
        const rows = item.frames ? item.frames[f] : item.rows;
        const w = rows[0].length;
        const x0 = cx - Math.floor(w / 2) + (item.dx || 0);
        rows.forEach((row, i) => [...row].forEach((c, j) => { if (c !== '.') put(out.over, x0 + j, cy - (rows.length - 1) + i, c); }));
      } else if (slot === 'eyes') {
        const ew = P.eyeW || 2;
        const front = P.eyes.length - 1;
        P.eyes.forEach(([x, y], i) => {
          if ((item.glasses === 'monocle' || item.glasses === 'patch') && i !== front) return;
          if (item.glasses === 'patch') {
            // (Over the eye in front, its strap up and back over its head: only where it is.)
            for (let gx = x - 1; gx <= x + ew; gx++) for (let gy = y - 1; gy <= y + 2; gy++) if (!((gx === x - 1 || gx === x + ew) && (gy === y - 1 || gy === y + 2))) put(out.over, gx, gy, 'K');
            for (let n = 1; n <= 9; n++) put(out.band, x - 1 - n, y - 1 - Math.ceil(n / 2), 'F');
            for (let n = 1; n <= 4; n++) put(out.band, x + ew + n, y + Math.floor(n / 2), 'F');
            return;
          }
          for (let gx = x - 1; gx <= x + ew; gx++) {
            for (let gy = y - 1; gy <= y + 2; gy++) {
              const edge = gx === x - 1 || gx === x + ew || gy === y - 1 || gy === y + 2;
              if (item.glasses === 'sun' && gy >= y && gy <= y + 1) put(out.over, gx, gy, gx === x - 1 && gy === y ? 'W' : 'L');
              else if (item.glasses === 'led' && gy >= y && gy <= y + 1) put(out.over, gx, gy, gy === y && gx === x - 1 + ((f + i) % (ew + 2)) ? 'G' : 'L');
              else if (item.glasses === 'aviator') {
                if (gy === y - 1) put(out.over, gx, gy, 'F');
                else if (gy <= y + 1) put(out.over, gx, gy, gx === x - 1 && gy === y ? 'W' : 'L');
                else if (gx >= x && gx < x + ew) put(out.over, gx, gy, 'l');
              } else if (item.glasses === '3d') put(out.over, gx, gy, edge ? 'F' : i === front && P.eyes.length > 1 ? 'U' : 'R');
              else if (item.glasses === 'lens') put(out.over, gx, gy, edge ? 'F' : gx === x && gy === y ? 'W' : 'L');
              else if (item.glasses !== 'sun' && item.glasses !== 'led' && edge) put(out.over, gx, gy, 'F');
            }
          }
          // (Star glasses: a twinkle off a top corner of each, one corner then the other.)
          if (item.glasses === 'star') put(out.over, f ? x + ew + 1 : x - 2, y - 2, 'S');
          if (item.glasses === 'monocle') [[x + ew, y + 3], [x + ew - 1, y + 4], [x + ew - 2, y + 5]].forEach(([cx, cy]) => put(out.over, cx, cy, 'C'));
        });
        // (Across between its eyes, and an arm back from the one behind: aviators', along their top.)
        const [a, b] = P.eyes;
        const by = item.glasses === 'aviator' ? a[1] - 1 : a[1];
        // (A snorkel: its tube up past its head, from behind the eye at the back.)
        if (item.tube) for (let n = 0; n < item.tube; n++) put(out.over, a[0] - 3, a[1] + 1 - n, n === item.tube - 1 ? 'O' : 'T');
        if (item.glasses !== 'monocle' && item.glasses !== 'patch') {
          if (b) for (let gx = a[0] + ew + 1; gx < b[0] - 1; gx++) put(out.over, gx, by, 'F');
          put(out.over, a[0] - 2, by, 'F');
        }
      } else if (slot === 'neck') {
        if (at.bow) {
          // (Face on, under its smile: the bow's `front`, its middle at x.)
          const [x, y] = at.bow;
          const rows = item.front || item.bow;
          if (rows) rows.forEach((row, i) => [...row].forEach((c, j) => { if (c !== '.') put(out.over, x - Math.floor(row.length / 2) + j, y + i, c); }));
        } else if (at.neck) {
          const [x0, x1, y] = at.neck;
          const front = x1 - 1;
          const band = item.bands ? item.bands[f] : item.band;
          // (All the way round to the front of its neck, however far that is: a band's only drawn
          // where it is.)
          if (band) for (let x = x0; x < P.rows[y].length; x++) put(out.band, x, y, band[(x - x0) % band.length]);
          if (item.tag) put(out.over, front, y + 1, item.tag);
          if (item.hang) item.hang.forEach((row, i) => [...row].forEach((c, j) => { if (c !== '.') put(out.over, front - 1 + j, y + 1 + i, c); }));
          if (item.bow) item.bow.forEach((row, i) => [...row].forEach((c, j) => { if (c !== '.') put(out.over, front - 1 + j, y + i, c); }));
          if (item.tail) for (const [dx, dy, c] of item.tails[f]) put(out.over, x0 + dx, y + dy, item.band[c] || item.band[0]);
        } else if (at.ring) {
          const [x, y0, y1] = at.ring;
          const band = item.bands ? item.bands[f] : item.band;
          if (band) for (let y = y0; y <= y1; y++) put(out.band, x, y, band[(y - y0) % band.length]);
          if (item.tag) put(out.over, x, y1 + 1, item.tag);
          if (item.hang) item.hang.forEach((row, i) => [...row].forEach((c, j) => { if (c !== '.') put(out.over, x - 1 + j, y1 + 1 + i, c); }));
          if (item.bow) item.bow.forEach((row, i) => [...row].forEach((c, j) => { if (c !== '.') put(out.over, x - 1 + j, y1 - 1 + i, c); }));
          if (item.tail) put(out.over, x - 1, y0, item.band[0]), put(out.over, x - 2, y0 - 1, item.band[1] || item.band[0]);
        }
      } else if (slot === 'body') {
        const px = jumperOf(kind, item.reach);
        const body = px.filter((p) => p[2] === 'body');
        if (!body.length) continue;
        // (Its middle, and its lowest row; and for a sparkle, its side, back from its middle and off
        // its collar.)
        const xs = body.map((p) => p[0]);
        const shape = {
          mx: Math.round(xs.reduce((n, x) => n + x, 0) / body.length), my: Math.round(body.reduce((n, p) => n + p[1], 0) / body.length),
          low: Math.max(...body.map((p) => p[1])), f,
        };
        shape.sx = clampTo(shape.mx - 2, Math.min(...xs) + 1, Math.max(Math.min(...xs) + 1, Math.max(...xs) - 1));
        for (const [x, y, part] of px) put(out.paint, x, y, item.paint(x, y, part, shape));
        if (item.hood) for (const [x, y] of JUMPER_AT[kind].hood) put(out.over, x, y, item.hood);
      }
    }
    out.coat = at.coat || 'abcs';
    return out;
  }

  // Dressing a frame (its pixels, a line's room round them already: `pad`), moved as the frame's
  // been from standing (lying down, eating, a hop).
  function dress(g, worn, move, P, pad) {
    const H = g.length;
    const W = g[0].length;
    const lie = !P.floats && (move === 'lie' || move === 'eat') ? P.drop : 0;
    const shift = (x, y) => [x + pad, y + pad + lie + (move === 'eat' && !P.floats && x >= P.head ? 1 : 0) - (move === 'hop' ? 1 : 0)];
    const coat = new Set(worn.coat);
    const at = (x, y) => (y >= 0 && y < H && x >= 0 && x < W ? g[y][x] : null);
    for (const [x, y, c] of worn.paint) {
      const [gx, gy] = shift(x, y);
      if (coat.has(at(gx, gy))) g[gy][gx] = c;
    }
    for (const [x, y, c] of worn.band) {
      const [gx, gy] = shift(x, y);
      const here = at(gx, gy);
      if (here && here !== '.') g[gy][gx] = c;
    }
    for (const [x, y, c] of worn.over) {
      const [gx, gy] = shift(x, y);
      if (at(gx, gy) !== null) g[gy][gx] = c;
    }
    return g;
  }

  // Its frames, each a picture in pixels (with its line round it, and a pixel's room past that):
  // standing, its tail moved, blinking, walking (two), lying down, asleep (two), glad (two: a
  // hop), eating (two), and hungry. In what it's wearing, if it's wearing anything.
  const PET_FRAMES = 13;
  const PET_MOVES = ['', '', '', '', '', 'lie', 'lie', 'lie', '', 'hop', 'eat', 'eat', '']; // (each frame, moved from standing)
  const framesMade = new Map();
  function petFrames(kind, wear, phase = 0) {
    const made = `${kind}|${wearKey(wear)}|${phase}`;
    if (framesMade.has(made)) return framesMade.get(made);
    const P = PET_PIXELS[kind];
    const W = 18;
    const H = 14;
    const base = P.rows.map((r) => r.split(''));
    const copy = (g) => g.map((r) => r.slice());
    const put = (g, changes = [], dy = 0) => {
      for (const [x, y, s] of changes) {
        const row = g[y + dy];
        if (row) [...s].forEach((ch, i) => { if (ch !== ' ' && x + i >= 0 && x + i < W) row[x + i] = ch; });
      }
      return g;
    };
    const F = P.face || 'a';
    const LOOK = P.eyeW === 1 ? {
      // (Eyes a pixel across: shut, a line out to the side; glad, a little ^.)
      shut: (x, y, i) => [[x, y, F], [i ? x : x - 1, y + 1, 'kk']],
      glad: (x, y) => [[x, y, 'k'], [x - 1, y + 1, `k${F}k`]],
      sad: (x, y) => [[x, y, F], [x, y + 1, 'e']],
    } : {
      shut: (x, y) => [[x, y, F + F], [x, y + 1, 'kk']],
      glad: (x, y) => [[x, y, 'kk'], [x - 1, y + 1, `k${F}${F}k`]],
      sad: (x, y) => [[x, y, F + F], [x, y + 1, 'ee']],
    };
    const eyes = (g, look, dy = 0) => {
      P.eyes.forEach(([x, y], i) => put(g, LOOK[look](x, y, i), dy));
      return g;
    };
    // (Everything from column x0 on, n rows down.)
    const lower = (g, n, x0 = 0) => {
      for (let y = H - 1; y >= 0; y--) for (let x = x0; x < W; x++) g[y][x] = y >= n ? g[y - n][x] : '.';
      return g;
    };
    const drop = P.floats ? 0 : P.drop;
    const lying = () => {
      const g = copy(base);
      if (!P.floats) {
        for (let y = P.legs; y < H; y++) g[y].fill('.');
        lower(g, drop);
      }
      return g;
    };
    const mouth = P.glad || [[P.mouth[0], P.mouth[1], 'm']];
    const glad = () => put(eyes(copy(base), 'glad'), mouth);
    const asleep = () => put(eyes(lying(), 'shut', drop), P.sleep, drop);
    const eating = (open) => {
      const g = eyes(lying(), 'shut', drop);
      if (!P.floats) lower(g, 1, P.head); // (its head down, in its bowl)
      if (open) put(g, P.munch || [[P.mouth[0], P.mouth[1], 'm']], drop + (P.floats ? 0 : 1));
      return g;
    };
    const hop = (g) => {
      g.push(g.shift().fill('.'));
      return g;
    };
    const worn = wearKey(wear) ? wearPixels(kind, wear, phase) : null;
    const frames = [
      copy(base), put(copy(base), P.swish), eyes(copy(base), 'shut'),
      put(copy(base), P.walk[0]), put(copy(base), P.walk[1]),
      lying(), asleep(), put(asleep(), P.breathe || P.swish, drop),
      glad(), hop(glad()), eating(true), eating(false),
      put(eyes(copy(base), 'sad'), P.sad),
    ].map((g, i) => {
      if (!worn) return outlined(g, 2);
      // (Room for its line first: what it's wearing can reach past it, and gets one too.)
      const room = Array.from({ length: H + 4 }, () => Array(W + 4).fill('.'));
      g.forEach((row, y) => row.forEach((ch, x) => { room[y + 2][x + 2] = ch; }));
      return outlined(dress(room, worn, PET_MOVES[i], P, 2), 0);
    });
    framesMade.set(made, frames);
    return frames;
  }

  // Pixels (rows of letters) with a line round them, `pad` pixels bigger each way.
  function outlined(rows, pad = 1) {
    const g = Array.from({ length: rows.length + pad * 2 }, () => Array(rows[0].length + pad * 2).fill('.'));
    rows.forEach((row, y) => [...row].forEach((ch, x) => { g[y + pad][x + pad] = ch; }));
    const on = (x, y) => Boolean(g[y] && g[y][x] && g[y][x] !== '.');
    const edge = [];
    g.forEach((row, y) => row.forEach((ch, x) => {
      if (ch === '.' && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) edge.push([x, y]);
    }));
    for (const [x, y] of edge) g[y][x] = 'k';
    return g.map((r) => r.join(''));
  }

  // A pet's frames side by side, in its coat's colours (and what it's wearing): a picture for its
  // background.
  const sheets = new Map();
  // (Something it's wearing moves: what's the same however it's drawn is drawn once, and what isn't,
  // each way it's drawn in turn (each lot shown for its phases, one after another, round and round).
  // Not for anyone who asks for less motion: just the first.)
  const calmWear = () => Boolean(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function petSheet(kind, coat, wear) {
    const moves = wearMoves(kind, wear) && !calmWear();
    const key = `${kind}:${coat}:${wearKey(wear)}${moves ? ':moving' : ''}`;
    if (!sheets.has(key)) {
      const coats = PETS[kind].coats;
      const colors = { ...PET_INK, ...(coats[coat] || Object.values(coats)[0]), ...(wearKey(wear) ? wearPixels(kind, wear).colors : {}) };
      const frames = petFrames(kind, wear);
      const fw = frames[0][0].length;
      let rects;
      if (!moves) {
        rects = frames.map((f, i) => rectsOf(f, colors, i * fw)).join('');
      } else {
        const sets = Array.from({ length: WEAR_PHASES }, (_, k) => petFrames(kind, wear, k));
        const same = frames.map((f, i) => f.map((row, y) => [...row].map((c, x) => (sets.every((s) => s[i][y][x] === c) ? c : '.')).join('')));
        const shown = new Map(); // (each way it's drawn: the phases it's in)
        sets.forEach((s, k) => {
          const own = s.map((f, i) => rectsOf(f.map((row, y) => [...row].map((c, x) => (same[i][y][x] === '.' ? c : '.')).join('')), colors, i * fw)).join('');
          if (!shown.has(own)) shown.set(own, []);
          shown.get(own).push(k);
        });
        rects = same.map((f, i) => rectsOf(f, colors, i * fw)).join('') + [...shown].map(([own, ks]) => {
          const values = Array.from({ length: WEAR_PHASES }, (_, k) => (ks.includes(k) ? 'visible' : 'hidden')).join(';');
          return `<g visibility="hidden"><animate attributeName="visibility" values="${values}" dur="${WEAR_PHASES * WEAR_STEP}ms" calcMode="discrete" repeatCount="indefinite"/>${own}</g>`;
        }).join('');
      }
      sheets.set(key, `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fw * frames.length} ${frames[0].length}" shape-rendering="crispEdges">${rects}</svg>`)}")`);
    }
    return sheets.get(key);
  }

  // Where the pet is in its frame (its first), in cells: the frame has room round it (its tail,
  // a hat), so the button by your profile can sit the pet itself in the middle.
  function petBox(kind, wear) {
    const f = petFrames(kind, wear)[0];
    const box = { fw: f[0].length, fh: f.length, x0: f[0].length, x1: -1, y0: f.length, y1: -1 };
    f.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '.') return;
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y);
    }));
    return box;
  }
  const PET_H = 18 / 22; // (how tall a pet's frame is, to how wide)

  // What each eats (for its bowl, and its thought bubble when it's hungry): a few of its own, and
  // pixel stickers for the rest.
  const FOODS = {
    fish: { rows: ['a...aaaa..', 'aa.aaaaaa.', 'aaaaaaaeaa', 'aa.aaaaaa.', 'a...aaaa..'], colors: { a: '#8ad7ff', e: '#2a1f33' } },
    bone: { rows: ['aa......aa', '.aaaaaaaa.', '.aaaaaaaa.', 'aa......aa'], colors: { a: '#fff8ec' } },
    flakes: { rows: ['a...b..c.', '..c...a..', '.b..a...b', '....c.b..', 'a.b....a.'], colors: { a: '#ff9f43', b: '#6ad07a', c: '#ffd84d' } },
  };
  const foodSrc = (food) => (FOODS[food] ? pixelsSrc(outlined(FOODS[food].rows), { k: '#2a1f33', ...FOODS[food].colors }) : pixelSrc(food) || pixelSrc('heart'));
  const DISH = pixelsSrc(outlined(['aaaaaaaaaaaaaa', 'bbbbbbbbbbbbbb', '.aaaaaaaaaaaa.', '..aaaaaaaaaa..', '....cccccc....']), { k: '#2a1f33', a: '#ff8fb1', b: '#ffc2d6', c: '#d6336c' });
  const BALL = pixelsSrc(outlined(['..aaa..', '.awaab.', 'awaaaab', 'aaaaaab', 'aaaaabb', '.aaabb.', '..bbb..']), { k: '#2a1f33', a: '#ff5f8f', w: '#ffffff', b: '#d6336c' });
  // A ripple spreading out under a droplet when it's petted (like the rings under Rainlit's own
  // drop), in its glow's colour.
  const RIPPLE = ['......aaaaaa......', '...aaa......aaa...', '.aa............aa.', 'a................a', '.aa............aa.', '...aaa......aaa...', '......aaaaaa......'];
  const ripples = new Map();
  const rippleSrc = (color) => {
    if (!ripples.has(color)) ripples.set(color, pixelsSrc(RIPPLE, { a: color }));
    return ripples.get(color);
  };

  // A pet, as it looks: standing about, unless it's given something to do (the classes in
  // homepage.css: walk, run, rest, sleep, joy, eat, sad).
  function petEl(kind, coat, wear) {
    const k = PETS[kind] ? kind : 'cat';
    const coats = PETS[k].coats;
    const c = coats[coat] ? coat : Object.keys(coats)[0];
    const node = document.createElement('div');
    node.className = `hp-pet hp-pet-${k}${PETS[k].glow ? ' hp-pet-glowy' : ''}`;
    node.style.setProperty('--pg', coats[c].g || '#ffffff');
    node.style.setProperty('--blink', `${(-Math.random() * 5).toFixed(2)}s`);
    node.innerHTML = `<span class="hp-pet-shadow"></span><span class="hp-pet-lift"><span class="hp-pet-bounce"><span class="hp-pet-in"><i class="hp-pet-sprite"></i>${PETS[k].wisps ? '<i class="hp-pet-wisp"></i><i class="hp-pet-wisp w2"></i>' : ''}</span></span></span>`;
    node.querySelector('.hp-pet-sprite').style.backgroundImage = petSheet(k, c, wear);
    return node;
  }

  // How full and how happy, in words.
  const fullWords = (v) => (v >= 0.7 ? 'Full' : v >= 0.4 ? 'Peckish' : v >= 0.2 ? 'Hungry' : 'Very hungry');
  const happyWords = (v) => (v >= 0.7 ? 'Happy' : v >= 0.4 ? 'Content' : v >= 0.2 ? 'Bored' : 'Mopey');
  // Its meters (for its owner): how full, and how happy.
  // Their icons, as they are: a food bowl, heaped, half full or empty, and a heart, whole, half or
  // just its outline (a third of the way, and two thirds).
  const METER_ICONS = {
    full: {
      colors: { o: '#2a1f33', k: '#ffb13d', K: '#ffe07a', R: '#a9d8ff', b: '#4f97d6', d: '#2f5f8c' },
      full: ['...kKk...', '.kkKkkKk.', 'oRRRRRRRo', 'obbbbbbbo', '.obbbbbo.', '..ooooo..'],
      half: ['.........', '...kKkk..', 'oRRRRRRRo', 'obbbbbbbo', '.obbbbbo.', '..ooooo..'],
      empty: ['.........', '.........', 'oRdddddRo', 'obbbbbbbo', '.obbbbbo.', '..ooooo..'],
    },
    happy: {
      colors: { o: '#2a1f33', p: '#ff6b9d', H: '#ffc2d8', e: '#7a6070' },
      full: ['.oo.oo.', 'oHpoppo', 'opppppo', '.opppo.', '..opo..', '...o...'],
      half: ['.oo.oo.', 'oHpoeeo', 'opppeeo', '.oppeo.', '..ope..', '...o...'],
      empty: ['.oo.oo.', 'oeeoeeo', 'oeeeeeo', '.oeeeo.', '..oeo..', '...o...'],
    },
  };
  const meterIcon = (kind, v) => {
    const art = METER_ICONS[kind];
    const state = v >= 2 / 3 ? 'full' : v >= 1 / 3 ? 'half' : 'empty';
    const i = document.createElement('i');
    i.className = `hp-pet-meter-icon ${state}`;
    i.setAttribute('aria-hidden', 'true');
    i.style.backgroundImage = `url("${pixelsSrc(art[state], art.colors)}")`;
    return i;
  };
  function petMeters(info) {
    const meter = (label, v, kind, words) => {
      const row = document.createElement('div');
      row.className = `hp-pet-meter ${kind}`;
      const name = document.createElement('span');
      name.className = 'hp-pet-meter-name';
      name.append(meterIcon(kind, v), label);
      const bar = document.createElement('span');
      bar.className = 'bar';
      const fill = document.createElement('i');
      fill.style.width = `${Math.round(Math.max(0.03, v) * 100)}%`;
      bar.append(fill);
      const say = document.createElement('em');
      say.textContent = words;
      row.append(name, bar, say);
      return row;
    };
    return [meter('Food', info.full, 'full', fullWords(info.full)), meter('Mood', info.happy, 'happy', happyWords(info.happy))];
  }

  const PET_W = 110; // (how wide a pet is on a page: 5 of the page's pixels to one of its own; never less than 46 on the screen)
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const clampTo = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Where a pet is: `box` is what it's in, `watch` where the pointer's watched, `card` where its
  // owner's card goes (or null), and view() the part of it that's showing, in its own units, and
  // where the pet can go there ({ s: the scale, w and h: the pet's size, top, bottom, x0, x1, y0,
  // y1: where its feet can be }); at(e): where a pointer event is, in its own units.
  // On a homepage: its canvas (in the page's units), the part of the page that's showing.
  function onPage(page, canvas, doc) {
    const scaleOf = (cr) => cr.width / (parseFloat(canvas.style.width) || WIDTH) || 1;
    return {
      box: canvas, watch: page, card: page.parentElement, scrolls: true,
      view() {
        const cr = canvas.getBoundingClientRect();
        const pr = page.getBoundingClientRect();
        const s = scaleOf(cr);
        const w = Math.max(PET_W, 46 / s);
        const h = w * PET_H;
        const top = (pr.top - cr.top) / s;
        const bottom = (pr.bottom - cr.top) / s;
        const x0 = Math.max(w / 2 + 4, (pr.left - cr.left) / s + w / 2 + 4);
        const x1 = Math.min(WIDTH - w / 2 - 4, (pr.right - cr.left) / s - w / 2 - 4);
        const y0 = Math.max(h + 6, top + h + 12);
        const y1 = Math.min((doc.height || 1000) - 6, bottom - 10);
        return { s, w, h, top, bottom, x0, x1: Math.max(x0, x1), y0, y1: Math.max(y0, y1) };
      },
      at(e) {
        const cr = canvas.getBoundingClientRect();
        const s = scaleOf(cr);
        return { x: (e.clientX - cr.left) / s, y: (e.clientY - cr.top) / s };
      },
    };
  }
  // In its room (the app's): the room's floor (a pet that floats can go anywhere in it), in pixels
  // the size of the room's own (P: one of them, for how far forward it is, among its things). nap():
  // where one of its beds is, if it has one.
  function inRoom(room, kind) {
    const size = () => {
      const P = roomPx(room);
      return { P, W: room.clientWidth || 480, H: room.clientHeight || P * 42 };
    };
    return {
      box: room, watch: room, card: null, scrolls: false,
      view() {
        const { P, W, H } = size();
        const w = 22 * P;
        const h = w * PET_H;
        // (Its feet on the open floor, in front of the furniture, which stands 13 rows up from the
        // bottom (a bed, 10): never up on the skirting or a desk. A pet that floats can go anywhere.)
        const y0 = PETS[kind] && PETS[kind].floats ? h + P * 2 : Math.max(h + 6, H - P * 10);
        return { s: 1, w, h, top: 0, bottom: H, x0: w / 2 + P, x1: Math.max(w / 2 + P, W - w / 2 - P), y0, y1: Math.max(y0, H - P * 2), P, W };
      },
      // (The part of the room that's showing, where its pet can be: to start off in sight.)
      seen(v) {
        const sc = room.prView && room.prView.prScroll;
        if (!sc || !sc.clientWidth) return v;
        const x0 = clampTo(sc.scrollLeft + v.w / 2 + v.P, v.x0, v.x1);
        return { x0, x1: clampTo(sc.scrollLeft + sc.clientWidth - v.w / 2 - v.P, x0, v.x1) };
      },
      nap() {
        const beds = room.prRoom ? room.prRoom.things.filter((t) => t.list === 'stand' && !t.tried && STANDS[t.key] && STANDS[t.key].nap) : [];
        if (!beds.length) return null;
        const { P, W } = size();
        const t = beds[Math.floor(Math.random() * beds.length)];
        const s = spotOf(t, geoIn(room));
        // (In it: a little up from its bottom, as far up as it's big.)
        return { x: (leftOf(t, s, P, W) + s.w / 2) * P, y: (s.top + s.h - 2 * t.size) * P };
      },
      at: (e) => spotIn(room, e),
    };
  }

  // A homepage's pet (the server sends it with the page, if its owner has it there), on the page.
  // The same pet carries on when the page is drawn again (the editor does, with every change).
  function petOn(page, canvas, doc, ctx) {
    const pet = ctx.pet;
    const key = [ctx.owner.id || '', pet.kind, pet.coat, pet.name].join('|');
    if (!page.hpPet || page.hpPet.key !== key) {
      if (page.hpPet) page.hpPet.stop();
      page.hpPet = petLife(pet, key);
    }
    page.hpPet.attach(onPage(page, canvas, doc), { info: pet, mine: ctx.mine, inert: ctx.edit, petUrl: `/api/homepages/${encodeURIComponent(ctx.owner.id || '')}/pet` });
    page.hpPet.dressIn(pet.wear);
    watchFor(page);
  }
  // Its owner's pet, in its room (the app's). Returns it, to feed and play with it there.
  function petRoom(room, pet, opts = {}) {
    const key = ['room', pet.kind, pet.coat, pet.name].join('|');
    if (!room.hpPet || room.hpPet.key !== key) {
      if (room.hpPet) {
        room.hpPet.stop();
        room.hpPet.node.remove();
      }
      room.hpPet = petLife(pet, key);
    }
    room.hpPet.attach(inRoom(room, pet.kind), { info: pet, mine: true, petUrl: '/api/pet/pet', ...opts });
    room.hpPet.dressIn(pet.wear);
    watchFor(room);
    return room.hpPet;
  }
  // (Where the pointer is: it comes to see.)
  function watchFor(el) {
    if (el.hpPetWatch) return;
    el.hpPetWatch = true;
    el.addEventListener('pointermove', (e) => { if (el.hpPet) el.hpPet.saw(e, false); }, { passive: true });
    el.addEventListener('pointerdown', (e) => { if (el.hpPet) el.hpPet.saw(e, true); }, { passive: true });
  }

  async function petCall(url) {
    const res = await fetch(url, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
    return data;
  }

  function petLife(pet, key) {
    const kind = PETS[pet.kind] ? pet.kind : 'cat';
    const K = PETS[kind];
    const name = pet.name || K.label;
    const node = petEl(kind, pet.coat, pet.wear);
    node.classList.add('hp-pet-live');
    const lift = node.querySelector('.hp-pet-lift');
    const inner = node.querySelector('.hp-pet-in');
    const shadow = node.querySelector('.hp-pet-shadow');
    const tag = document.createElement('span');
    tag.className = 'hp-pet-tag';
    const tagName = document.createElement('b');
    tagName.textContent = name;
    const tagLine = document.createElement('span');
    tag.append(tagName, tagLine);
    const think = document.createElement('span');
    think.className = 'hp-pet-think';
    const thought = document.createElement('img');
    thought.alt = '';
    thought.src = foodSrc(K.food);
    think.append(thought);
    const bits = document.createElement('span');
    bits.className = 'hp-pet-bits';
    node.append(tag, think, bits);
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', `Pet ${name}`);
    const calm = Boolean(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const me = {
      where: null, opts: {}, raf: 0, t: 0, born: 0, v: null,
      x: NaN, y: NaN, z: 0, dir: Math.random() < 0.5 ? -1 : 1, w: 0,
      mode: 'idle', until: 0, tx: 0, ty: 0, plan: [], arrive: null, pointer: null, sawAt: 0,
      info: { full: 0.9, happy: 0.7, pets: 0 }, tagUntil: 0, thinkUntil: 0, nextThink: 0, nextZ: 0, nextBubble: 0, props: [],
    };

    const hungry = () => me.info.full < 0.2;
    const glad = () => me.info.happy >= 0.7 && !hungry();
    const LOOKS = { walk: ['walk'], run: ['walk', 'run'], chase: ['walk', 'run'], rest: ['rest'], sleep: ['rest', 'sleep'], eat: ['rest', 'eat'], joy: ['joy'] };
    function mode(m, secs = Infinity) {
      me.mode = m;
      me.until = me.t + secs;
      node.classList.remove('walk', 'run', 'rest', 'sleep', 'eat', 'joy');
      node.classList.add(...(LOOKS[m] || []));
      updateTag();
    }
    function updateTag() {
      const n = Number(me.info.pets) || 0;
      tagLine.textContent = me.mode === 'sleep' ? 'asleep' : hungry() ? 'hungry' : n ? `petted ${n.toLocaleString()} ${n === 1 ? 'time' : 'times'}` : 'pet me!';
    }
    function mood() {
      node.classList.toggle('sad', hungry());
      updateTag();
    }
    // Hearts, z's, sparkles and bubbles, coming up from it (and a Glow pet's own: ripples spreading
    // out under it, a puff of flame).
    function bit(kind, text = '') {
      const b = document.createElement('i');
      b.className = `hp-pet-bit hp-pet-${kind}`;
      if (text) b.textContent = text;
      const src = { heart: 'heart', spark: 'sparkle', flame: 'flame' }[kind];
      if (src) b.style.backgroundImage = `url("${pixelSrc(src)}")`;
      if (kind === 'ripple') b.style.backgroundImage = `url("${rippleSrc((K.coats[pet.coat] || Object.values(K.coats)[0]).g)}")`;
      else b.style.left = `${(me.dir > 0 ? 70 : 30) + rand(-10, 10)}%`;
      b.style.setProperty('--drift', `${rand(-0.25, 0.25).toFixed(2)}`);
      b.addEventListener('animationend', () => b.remove());
      setTimeout(() => b.remove(), 3000); // (in case it doesn't move at all)
      bits.append(b);
    }
    const hearts = (n) => {
      for (let i = 0; i < n; i++) setTimeout(() => bit('heart'), i * 150);
      if (K.glow) for (let i = 0; i < n; i++) setTimeout(() => bit('spark'), 70 + i * 170);
      if (K.joy === 'ripple') for (let i = 0; i < 3; i++) setTimeout(() => bit('ripple'), i * 280);
      else if (K.joy) bit(K.joy);
    };

    // (`free`: somewhere past where it can walk about, like up in its bed.)
    function walkTo(x, y, how = 'walk', free = false) {
      me.tx = free ? x : clampTo(x, me.v.x0, me.v.x1);
      me.ty = free ? y : clampTo(y, me.v.y0, me.v.y1);
      mode(how);
    }

    // (Its size, where it is.)
    function fit() {
      const v = (me.v = me.where.view());
      if (v.w !== me.w) {
        me.w = v.w;
        node.style.width = `${v.w}px`;
        node.style.height = `${v.h}px`;
        node.style.setProperty('--pw', `${v.w}px`);
      }
      return v;
    }
    // (Its room's changed size: it's the right size for it at once, and in it.)
    function refit() {
      if (!me.where || Number.isNaN(me.x)) return;
      const v = fit();
      me.x = clampTo(me.x, v.x0, v.x1);
      me.y = clampTo(me.y, v.y0, v.y1);
      me.tx = clampTo(me.tx, v.x0, v.x1);
      me.ty = clampTo(me.ty, v.y0, v.y1);
      render();
    }

    // What next: whatever it's been asked to (plan), or back into view, or something of its own.
    function decide() {
      const v = fit();
      const next = me.plan.shift();
      if (next) return next();
      if (Number.isNaN(me.x)) {
        const seen = me.where.seen ? me.where.seen(v) : v;
        me.x = rand(seen.x0, seen.x1);
        me.y = rand(v.y0, v.y1);
        return mode(calm ? 'rest' : 'idle', rand(0.6, 1.6));
      }
      if (calm) return mode('rest', 5);
      // (Scrolled out of sight: it comes along, from just past the nearest edge.)
      if (me.where.scrolls && (me.y < v.top - 40 || me.y > v.bottom + v.h + 40 || me.x < v.x0 - 80 || me.x > v.x1 + 80)) {
        me.y = me.y < v.top ? v.top - 4 : v.bottom + v.h + 4;
        me.x = clampTo(me.x, v.x0, v.x1);
        return walkTo(rand(v.x0, v.x1), me.y < v.top ? v.y0 + rand(0, 90) : v.y1 - rand(0, 90), 'run');
      }
      // (In a room that's been made smaller: back in it.)
      if (me.x < v.x0 || me.x > v.x1 || me.y < v.y0 || me.y > v.y1) return walkTo(me.x, me.y);
      const r = Math.random();
      const lazy = hungry() ? 2.2 : 1;
      const p = me.pointer;
      if (p && me.t - p.at < 5 && r < 0.3 && Math.hypot(p.x - me.x, p.y - me.y) > v.w) {
        // (Coming to see what the pointer's doing, and sitting by it.)
        walkTo(p.x - Math.sign(p.x - me.x) * v.w * 0.7, p.y + v.h * 0.45);
        me.arrive = () => mode('idle', rand(2.5, 4.5));
        return;
      }
      if (r < 0.12 * lazy) return mode('rest', rand(3, 8));
      if (r < 0.18 * lazy && me.t - me.born > 15) {
        // (It naps in its bed, if it has one: along the floor to it, then up into it. Otherwise
        // wherever it is on the floor. Awake, it hops back down.)
        const bed = me.where.nap && me.where.nap();
        if (!bed) return mode('sleep', rand(8, 16));
        walkTo(bed.x, me.y);
        me.arrive = () => {
          walkTo(bed.x, bed.y, 'walk', true);
          me.arrive = () => mode('sleep', rand(10, 18));
        };
        return;
      }
      if (glad() && r > 0.9) return walkTo(me.x + rand(-1, 1) * 360, me.y + rand(-1, 1) * 160, 'run');
      walkTo(me.x + rand(-1, 1) * 240, me.y + rand(-1, 1) * 140);
    }
    function arrived() {
      const then = me.arrive;
      me.arrive = null;
      if (then) return then();
      mode('idle', rand(1.2, 3.6));
    }

    function step(dt, t) {
      if (me.mode === 'walk' || me.mode === 'run' || me.mode === 'chase') {
        const dx = me.tx - me.x;
        const dy = me.ty - me.y;
        const d = Math.hypot(dx, dy);
        if (Math.abs(dx) > 1.5) me.dir = dx > 0 ? 1 : -1;
        const go = K.speed * (me.mode === 'walk' ? 1 : 2.1) * (hungry() ? 0.6 : 1) * (me.w / PET_W) * dt;
        if (d <= go) {
          me.x = me.tx;
          me.y = me.ty;
          return arrived();
        }
        me.x += (dx / d) * go;
        me.y += (dy / d) * go;
      } else if (me.pointer && me.mode === 'idle' && t - me.pointer.at < 3 && Math.abs(me.pointer.x - me.x) > 24) {
        me.dir = me.pointer.x > me.x ? 1 : -1; // (standing about, it looks at the pointer)
      }
      if (K.floats) {
        const base = me.mode === 'sleep' ? 0.04 : me.mode === 'rest' || me.mode === 'eat' ? 0.07 : 0.12;
        me.z += (me.w * base + Math.sin(t * 2.1) * me.w * 0.03 - me.z) * Math.min(1, dt * 4);
      }
      if (me.mode === 'sleep' && t > me.nextZ) {
        me.nextZ = t + 1.4;
        bit('z', 'z');
      }
      if (kind === 'fish' && me.mode !== 'eat' && t > me.nextBubble) {
        me.nextBubble = t + rand(2.5, 6);
        bit('bubble');
      }
      if (hungry() && me.mode === 'idle' && t > me.nextThink) {
        me.nextThink = t + rand(9, 16);
        me.thinkUntil = t + 3.2;
        think.classList.add('on');
      }
      if (me.thinkUntil && t > me.thinkUntil) {
        me.thinkUntil = 0;
        think.classList.remove('on');
      }
      if (me.tagUntil && t > me.tagUntil) {
        me.tagUntil = 0;
        node.classList.remove('tagged');
      }
    }

    function render() {
      node.style.transform = `translate(${(me.x - me.w / 2).toFixed(1)}px, ${(me.y - me.w * PET_H).toFixed(1)}px)`;
      // (In its room, among its things: in front of what's behind where it's standing.)
      if (me.v && me.v.P) node.style.zIndex = String(10 + Math.round((me.y / me.v.P) * 10));
      lift.style.transform = me.z ? `translateY(${(-me.z).toFixed(1)}px)` : '';
      inner.classList.toggle('left', me.dir < 0);
      node.classList.toggle('lf', me.dir < 0);
      const k = Math.min(0.5, me.z / (me.w * 0.6));
      shadow.style.transform = k ? `scale(${(1 - k).toFixed(3)})` : '';
      shadow.style.opacity = k ? String(1 - k) : '';
      reflect();
    }

    // In its room, in front of a mirror: in it too, as it passes (a copy of it, where it is, doing
    // what it does, facing as it faces: the mirror's glass is its mask, its shine over it; level
    // with the glass's middle, so it's seen in it however high the mirror's hung). And its room's
    // wallpaper and floor in it, behind it (whichever it has now), under a glassy tint: the copy smaller (in a mirror, it's twice
    // as far away), standing on the floor's edge, below the glass's middle.
    function reflect() {
      const room = me.where && me.where.box;
      if (!room || !room.prRoom || !me.v || !me.v.P) return;
      const mirrors = room.prMirrors || (room.prMirrors = room.getElementsByClassName('pr-reflects')); // (a live list: kept up to date as it's done up)
      if (!mirrors.length) return;
      const { P } = me.v;
      const W = me.v.W || room.clientWidth;
      const pw = me.w;
      const ph = me.w * PET_H;
      for (const m of mirrors) {
        const t = m.prThing;
        const art = t && thingOf(t.list, t.key, t.tint);
        const inside = m.querySelector('.pr-reflect-in');
        if (!art || !art.glass || !inside) continue;
        const s = spotOf(t, geoIn(room));
        const K = 0.62; // (how big it looks in the mirror)
        const floorY = art.glassY * t.size * P * 1.42; // (the floor's edge, in the glass)
        const glass = inside.parentElement;
        const edgeY = `${(floorY - ph * K * 0.1).toFixed(1)}px`; // (where the floor meets the wall: a little behind its paws)
        for (const [cls, from] of [['pr-reflect-wall', '.pr-wall'], ['pr-reflect-floor', '.pr-floor']]) {
          const real = room.querySelector(from);
          if (!real) continue;
          let layer = glass.querySelector(`:scope > .${cls}`);
          if (!layer) {
            layer = document.createElement('i');
            layer.className = cls;
            glass.insertBefore(layer, inside); // (behind its pet's copy)
          }
          if (layer.style.backgroundImage !== real.style.backgroundImage) {
            layer.style.backgroundImage = real.style.backgroundImage;
            layer.style.backgroundSize = real.style.backgroundSize || getComputedStyle(real).backgroundSize;
          }
          const prop = cls === 'pr-reflect-wall' ? 'height' : 'top';
          if (layer.style[prop] !== edgeY) layer.style[prop] = edgeY;
        }
        const x = me.x - leftOf(t, s, P, W) * P; // (its middle, from the mirror's left)
        let copy = inside.firstElementChild;
        if (x + (pw * K) / 2 <= 0 || x - (pw * K) / 2 >= s.w * P) {
          if (copy && !copy.hidden) copy.hidden = true;
          continue;
        }
        if (!copy) {
          copy = node.cloneNode(true);
          for (const extra of copy.querySelectorAll('.hp-pet-tag, .hp-pet-think, .hp-pet-shadow, .hp-pet-bits, .hp-pet-care')) extra.remove();
          for (const a of ['tabindex', 'role', 'aria-label', 'title']) copy.removeAttribute(a);
          copy.setAttribute('aria-hidden', 'true');
          copy.style.zIndex = '';
          inside.append(copy);
        }
        copy.hidden = false;
        const cls = `${node.className.replace(/\b(hp-pet-live|tagged)\b/g, '').trim()} pr-reflect-pet`;
        if (copy.className !== cls) copy.className = cls;
        if (copy.style.width !== node.style.width) {
          copy.style.width = node.style.width;
          copy.style.height = node.style.height;
          copy.style.setProperty('--pw', node.style.getPropertyValue('--pw'));
        }
        const sprite = node.querySelector('.hp-pet-sprite');
        const itsSprite = copy.querySelector('.hp-pet-sprite');
        if (itsSprite && sprite && itsSprite.style.backgroundImage !== sprite.style.backgroundImage) itsSprite.style.backgroundImage = sprite.style.backgroundImage;
        const itsInner = copy.querySelector('.hp-pet-in');
        if (itsInner) itsInner.classList.toggle('left', me.dir < 0);
        const itsLift = copy.querySelector('.hp-pet-lift');
        if (itsLift && itsLift.style.transform !== lift.style.transform) itsLift.style.transform = lift.style.transform;
        copy.style.transform = `translate(${(x - (pw * K) / 2).toFixed(1)}px, ${(floorY - ph * K).toFixed(1)}px) scale(${K})`;
      }
    }

    function frame(ms) {
      me.raf = 0;
      if (!node.isConnected || !me.where) return;
      const t = ms / 1000;
      const dt = me.t ? Math.min(0.1, t - me.t) : 0;
      me.t = t;
      if (!me.born) me.born = t;
      if (t >= me.until) decide();
      step(dt, t);
      if (!Number.isNaN(me.x)) render();
      me.raf = requestAnimationFrame(frame);
    }

    // Petted: it hops, hearts come up, and it's counted (a pet a second, at most, so it's only
    // sent that often). In its owner's room, it's patted for dew too (onPat: app.js), and what
    // that brought comes up. (On their homepage, its owner gets its card too.) Busy eating or
    // chasing its ball, it carries on.
    let petSent = -Infinity;
    let pattedAt = -Infinity;
    function petted() {
      if (me.opts.inert) return;
      const now = performance.now();
      const quick = now - pattedAt < 450; // (patted again and again: fewer hearts each time)
      pattedAt = now;
      if (!me.plan.length && !me.arrive && me.mode !== 'eat') mode('joy', 1.3);
      hearts(quick ? 1 : 3);
      showTag(3);
      const got = me.opts.onPat ? me.opts.onPat() : '';
      if (got) bit('dew', got);
      if (now - petSent >= 1000) {
        petSent = now;
        petCall(me.opts.petUrl).then((d) => {
          if (!d || !d.pet) return;
          me.info = { ...me.info, ...d.pet };
          mood();
          if (me.opts.onInfo) me.opts.onInfo(me.info);
          const card = me.caring && cardOf();
          if (card && card.life === life) fillCare(card);
        }).catch(() => {});
      }
      if (me.opts.mine && me.where.card) care();
    }
    function showTag(secs) {
      updateTag();
      node.classList.add('tagged');
      me.tagUntil = me.t + secs;
    }
    node.addEventListener('click', (e) => {
      e.stopPropagation();
      petted();
    });
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) petted(); // (a key held down repeats: a pat a press, as a pat a click)
      }
    });
    node.addEventListener('pointerenter', updateTag);

    // Its owner's card, on their homepage: how it's doing, and feeding it or playing with it.
    const cardOf = () => me.where && me.where.card && me.where.card.querySelector('.hp-pet-care');
    function care() {
      const box = me.where.card;
      let card = cardOf();
      if (!card) {
        card = document.createElement('div');
        card.className = 'hp-pet-care';
        card.setAttribute('role', 'dialog');
        card.innerHTML = '<button class="hp-pet-x" type="button" aria-label="Close">×</button><strong></strong><div class="hp-pet-meters"></div><p class="hp-pet-sub"></p><div class="hp-pet-do"><button class="feed" type="button"></button><button class="play" type="button">Play</button></div><p class="hp-pet-msg" hidden></p>';
        box.append(card);
        card.querySelector('.hp-pet-x').addEventListener('click', () => card.life.closeCare());
        card.querySelector('.feed').addEventListener('click', () => card.life.tend('feed'));
        card.querySelector('.play').addEventListener('click', () => card.life.tend('play'));
        card.addEventListener('pointerdown', (e) => e.stopPropagation());
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            card.life.closeCare();
          }
        });
      }
      card.life = life;
      fillCare(card);
      card.hidden = false;
      const fr = box.getBoundingClientRect();
      const pr = node.getBoundingClientRect();
      const left = clampTo(pr.left + pr.width / 2 - fr.left - card.offsetWidth / 2, 8, fr.width - card.offsetWidth - 8);
      let top = pr.top - fr.top - card.offsetHeight - 10;
      if (top < 8) top = Math.min(fr.height - card.offsetHeight - 8, pr.bottom - fr.top + 10);
      card.style.left = `${left}px`;
      card.style.top = `${top}px`;
      me.caring = true;
      card.querySelector('.feed').focus({ preventScroll: true });
    }
    function fillCare(card) {
      const i = me.info;
      card.querySelector('strong').textContent = name;
      card.querySelector('.hp-pet-meters').replaceChildren(...petMeters(i));
      const n = Number(i.pets) || 0;
      const days = Math.max(1, Math.ceil((Date.now() - (i.since || Date.now())) / 86_400_000));
      card.querySelector('.hp-pet-sub').textContent = `Petted ${n.toLocaleString()} ${n === 1 ? 'time' : 'times'} · yours ${days} ${days === 1 ? 'day' : 'days'}`;
      card.querySelector('.feed').textContent = `Feed ${name}`;
    }
    function closeCare() {
      const card = cardOf();
      if (card && card.life === life) card.hidden = true;
      me.caring = false;
    }
    async function tend(what) {
      const card = cardOf();
      const msg = card.querySelector('.hp-pet-msg');
      msg.hidden = true;
      let data;
      try {
        data = await petCall(`/api/pet/${what}`);
      } catch (err) {
        msg.textContent = err.message;
        msg.hidden = false;
        return;
      }
      closeCare();
      did(what, data.pet);
    }

    // What it's eating from or playing with (a bowl, a ball): put away when something else starts
    // first, or a ball thrown again and again would be left lying about.
    let busy = null;
    function putAway(n) {
      if (!n || n.classList.contains('gone')) return;
      n.classList.add('gone');
      setTimeout(() => n.remove(), 600);
    }

    // Fed (a bowl comes, and it eats), or played with (a ball's thrown for it, three times).
    function did(what, info) {
      if (info) me.info = { ...me.info, ...info };
      mood();
      if (me.opts.onInfo) me.opts.onInfo(me.info);
      if (!me.where || calm || Number.isNaN(me.x)) return hearts(3);
      const v = (me.v = me.where.view());
      me.plan = [];
      me.arrive = null;
      if (what === 'feed') {
        putAway(busy);
        const bx = clampTo(me.x + me.dir * v.w * 0.95, v.x0, v.x1);
        const by = K.floats ? me.y - me.z : me.y;
        const bowl = (busy = prop('hp-pet-bowl', bx, by, v.w * 0.45));
        const food = document.createElement('i');
        food.style.backgroundImage = `url("${foodSrc(K.food)}")`;
        const dish = document.createElement('i');
        dish.style.backgroundImage = `url("${DISH}")`;
        bowl.append(food, dish);
        const side = bx >= me.x ? -1 : 1;
        walkTo(bx + side * v.w * 0.55, me.y);
        me.arrive = () => {
          me.dir = -side;
          mode('eat', 2.8);
          me.plan.push(() => {
            putAway(bowl);
            mode('joy', 1.3);
            hearts(3);
          });
        };
      } else if (what === 'play') {
        // (Already playing: the same ball, thrown again.)
        const playing = busy && busy.classList.contains('hp-pet-ball') && !busy.classList.contains('gone');
        if (!playing) putAway(busy);
        const ball = (busy = playing ? busy : prop('hp-pet-ball', me.x, me.y - 4, v.w * 0.22));
        ball.style.backgroundImage = `url("${BALL}")`;
        let throws = 3;
        const toss = () => {
          const w = me.v;
          const bx = clampTo(me.x + rand(0.5, 1) * (Math.random() < 0.5 ? -1 : 1) * w.w * 2.2, w.x0, w.x1);
          const by = clampTo(me.y + rand(-1, 1) * w.h, w.y0, w.y1);
          place(ball, bx, by - 4, w.w * 0.22);
          walkTo(bx - Math.sign(bx - me.x) * w.w * 0.3, by, 'chase');
          me.arrive = () => {
            if (--throws > 0) {
              mode('joy', 0.6);
              me.plan.push(toss);
            } else {
              putAway(ball);
              mode('joy', 1.3);
              hearts(4);
            }
          };
        };
        setTimeout(toss, 60);
      } else {
        hearts(3);
      }
    }
    // Something of its own where it is (a bowl, a ball), where it can see it.
    function prop(cls, x, y, w) {
      const n = document.createElement('span');
      n.className = cls;
      me.where.box.append(n);
      me.props.push(n);
      place(n, x, y, w);
      return n;
    }
    function place(n, x, y, w) {
      n.style.width = `${w}px`;
      n.style.height = `${w}px`;
      n.style.transform = `translate(${(x - w / 2).toFixed(1)}px, ${(y - w).toFixed(1)}px)`;
      if (me.v && me.v.P) n.style.zIndex = String(10 + Math.round((y / me.v.P) * 10));
    }

    // Where the pointer is, now and then.
    function saw(e, down) {
      if (!me.where || (!down && e.timeStamp - me.sawAt < 90)) return;
      me.sawAt = e.timeStamp;
      me.pointer = { ...me.where.at(e), at: me.t };
      if (down && me.caring && !node.contains(e.target)) closeCare();
    }

    function attach(where, opts) {
      me.where = where;
      me.opts = opts;
      if (opts.info) me.info = { ...me.info, ...opts.info };
      node.tabIndex = opts.inert ? -1 : 0;
      where.box.append(node);
      me.props = me.props.filter((n) => !n.classList.contains('gone'));
      for (const n of me.props) where.box.append(n);
      mood();
      if (!me.raf) me.raf = requestAnimationFrame(frame);
    }
    function stop() {
      if (me.raf) cancelAnimationFrame(me.raf);
      me.raf = 0;
      me.t = 0;
      closeCare();
    }
    // (Its room's being done up: asleep, it wakes, and gets down from its bed if it's in one.)
    function wake() {
      if (me.mode === 'sleep') mode('idle', 0.4);
    }
    // (In something else: the same pet, carrying on.)
    function dressIn(wear) {
      node.querySelector('.hp-pet-sprite').style.backgroundImage = petSheet(kind, pet.coat, wear);
    }
    const life = { key, node, attach, stop, saw, did, refit, closeCare, tend, dressIn, wake, info: () => me.info, get bounds() { return me.where ? me.where.view() : null; }, go: (x, y) => walkTo(x, y, 'run') };
    return life;
  }

  // ---------- A pet's room ----------
  // Where someone's pet lives in the app, in pixels like it: a wallpaper and a floor, windows with
  // the rain outside, and its things, wherever its owner's put them: rugs, things on the wall,
  // things hanging from the ceiling and things standing on the floor (a pet bed is where it naps).
  // A few of each, and some of Glow's. Its owner picks them (lib/pets.js keeps them). It's all
  // measured in the room's own pixels (--px: the same size as its pet's). How big the room is
  // comes in tiers, each bought with dew (ROOM_TIERS, the same as lib/pets.js: across, down, how
  // much of that is wall, and how many things fit): 92 by 42 to begin with, up to twice as wide
  // and a third taller. One wider than the app's view of it is looked round (roomView).

  const ROOM_TIERS = [
    { cols: 92, rows: 42, wall: 26, things: 24 },
    { cols: 115, rows: 42, wall: 26, things: 28, label: 'A wider room', about: 'A quarter as wide again.', cost: 1e9 },
    { cols: 115, rows: 49, wall: 31, things: 32, label: 'A higher ceiling', about: 'More wall to hang things on.', cost: 100e9 },
    { cols: 138, rows: 49, wall: 31, things: 36, label: 'Wider still', about: 'Half as wide again as it began.', cost: 10e12 },
    { cols: 138, rows: 56, wall: 36, things: 40, label: 'A high ceiling', about: 'Higher still, with a deeper floor.', cost: 5e15 },
    { cols: 184, rows: 56, wall: 36, things: 48, label: 'A grand room', about: 'Twice as wide as it began.', cost: 5e18 },
  ];
  const tierOf = (v) => (Number.isInteger(v) && v >= 0 && v < ROOM_TIERS.length ? v : 0);
  const geoOf = (tier) => ROOM_TIERS[tierOf(tier)];
  // (A thing's node says which room's it is (prGeo), from when it's made: before it's in the room,
  // closest() finds nothing, and the first room's size was being used, which put a wall thing
  // dragged low back up when the room was drawn again.)
  const geoIn = (node) => {
    if (node && node.prGeo) return node.prGeo;
    const r = node && node.closest('.pr-room');
    return r && r.prRoom ? r.prRoom.geo : ROOM_TIERS[0];
  };
  // (Where each kind of thing can be, rows down: its top for what's on the wall or hangs from the
  // ceiling, its bottom for a rug or what stands on the floor.)
  const thingY = (list, geo) => ({ hang: [0, geo.wall + 2], ceiling: [0, geo.wall - 2], rug: [geo.wall + 2, geo.rows], stand: [geo.wall + 3, geo.rows] })[list];
  // (Wall tiles are drawn as tall as the tallest wall; a lower wall shows their bottom part.)
  const WALL_ROWS = 36;
  const ROOM_DEFAULT = { wall: 'stripes', floor: 'wood', sky: 'auto', light: 'day' };

  // (Pixels made to a shape: a flat oval in rings, from the middle out.)
  function oval(w, h, rings) {
    const rows = [];
    for (let y = 0; y < h; y++) {
      let row = '';
      for (let x = 0; x < w; x++) {
        const d = Math.hypot((x + 0.5 - w / 2) / (w / 2), (y + 0.5 - h / 2) / (h / 2));
        row += d > 1 ? '.' : rings[Math.min(rings.length - 1, Math.floor(d * rings.length))];
      }
      rows.push(row);
    }
    return rows;
  }
  // (A mat: a border, stripes, and a fringe at each end.)
  function mat(w, h) {
    const rows = [];
    for (let y = 0; y < h; y++) {
      let row = '';
      for (let x = 0; x < w; x++) {
        if (x === 0 || x === w - 1) row += y % 2 ? 'w' : '.';
        else row += y === 0 || y === h - 1 || x === 1 || x === w - 2 ? 'a' : y % 3 === 1 ? 'c' : 'b';
      }
      rows.push(row);
    }
    return rows;
  }
  // (Fairy lights on a wire in two swoops, every other one dimmed or not.)
  function fairyLights(dim) {
    const W = 36;
    const g = Array.from({ length: 6 }, () => Array(W).fill('.'));
    const sag = (x) => Math.round(3 * Math.sin((Math.PI * (x % 18)) / 17));
    for (let x = 0; x < W; x++) g[sag(x)][x] = 'm';
    for (let i = 0, x = 2; x < W - 1; x += 4, i++) {
      const t = 'ypcg'[i % 4];
      const lit = (i + dim) % 4 < 2;
      g[sag(x) + 1][x] = lit ? t : t.toUpperCase();
      g[sag(x) + 2][x] = lit ? t : t.toUpperCase();
    }
    return g.map((r) => r.join(''));
  }
  // (A bookshelf: three shelves of books, all sorts.)
  function bookshelf() {
    const W = 14;
    const books = [[2, 4, 'r'], [1, 3, 'u'], [2, 4, 'g'], [1, 4, 'y'], [2, 3, 'p'], [1, 4, 'r'], [2, 4, 'u'], [1, 2, 'g'], [2, 4, 'y']];
    const rows = ['B'.repeat(W)];
    for (let shelf = 0, i = 0; shelf < 3; shelf++) {
      const band = Array.from({ length: 4 }, () => ['B', ...Array(W - 2).fill('d'), 'B']);
      for (let x = 1; x < W - 1;) {
        const [bw, bh, c] = books[i++ % books.length];
        for (let n = 0; n < bw && x < W - 1; n++, x++) for (let y = 4 - bh; y < 4; y++) band[y][x] = c;
      }
      rows.push(...band.map((r) => r.join('')), 'B'.repeat(W));
    }
    return rows;
  }
  // (A lava lamp, on a little table: its blobs where they are in its glass, [x, y, how big].)
  function lavaLamp(blobs) {
    const glass = ['.lll.', '.lll.', '.lll.', 'lllll', 'lllll', 'lllll', 'lllll'].map((row, y) => [...row]
      .map((c, x) => (c === 'l' && blobs.some(([bx, by, r]) => Math.hypot(x - bx, y - by) <= r) ? 'o' : c)).join(''));
    const lamp = ['.mmm.', ...glass, '.mmm.', 'mmmmm', 'mmmmm'];
    return [...lamp.map((row) => `..${row}..`), 'ttttttttt', 'TTTTTTTTT', '.DDDDDDD.', '.DddyddD.', '.DDDDDDD.', '.D.....D.', '.D.....D.'];
  }
  // (The northern lights, in bands that wave.)
  function auroraTile() {
    const rows = [];
    for (let y = 0; y < WALL_ROWS; y++) {
      let row = '';
      for (let x = 0; x < 12; x++) {
        const wave = 6 + Math.round(2 * Math.sin((2 * Math.PI * x) / 12));
        const d = y - wave;
        row += d >= 0 && d < 2 ? 'g' : d >= 2 && d < 4 ? 't' : d >= 5 && d < 7 ? 'p' : y > 18 ? 'b' : 'a';
      }
      rows.push(row);
    }
    return rows;
  }

  // (A woven rug: a border, a row of diamonds, and a fringe at each end.)
  function woven(w, h) {
    const rows = [];
    for (let y = 0; y < h; y++) {
      let row = '';
      for (let x = 0; x < w; x++) {
        if (x === 0 || x === w - 1) row += y % 2 ? 'w' : '.';
        else if (y === 0 || y === h - 1 || x === 1 || x === w - 2) row += 'c';
        else {
          const d = Math.abs(((x - 2) % 8) - 3.5) + Math.abs(y - (h - 1) / 2);
          row += d <= 1.5 ? 'c' : d <= 2.5 ? 'b' : 'a';
        }
      }
      rows.push(row);
    }
    return rows;
  }
  // (A dartboard: black and cream wedges, a red ring and a green one, the bull, and a dart in it.)
  function dartboard() {
    const n = 15;
    const g = [];
    for (let y = 0; y < n; y++) {
      const row = [];
      for (let x = 0; x < n; x++) {
        const dx = x + 0.5 - n / 2;
        const dy = y + 0.5 - n / 2;
        const d = Math.hypot(dx, dy);
        const seg = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 8) % 2;
        row.push(d > 7.3 ? '.' : d > 6.4 ? 'K' : d > 5.5 ? 'r' : d > 3.6 ? (seg ? 'c' : 'K') : d > 2.7 ? 'g' : d > 1.3 ? (seg ? 'c' : 'K') : 'r');
      }
      g.push(row);
    }
    for (const [x, y, c] of [[8, 6, 's'], [9, 5, 's'], [10, 4, 's'], [11, 3, 'y'], [12, 2, 'y'], [11, 2, 'y'], [12, 3, 'y']]) g[y][x] = c;
    return g.map((r) => r.join(''));
  }
  // (A lightning bolt as a neon tube: just its edge.)
  function neonBolt() {
    const pts = [[6, 0], [12, 0], [8, 6.5], [12, 6.5], [3, 17], [5.5, 9], [1, 9]];
    const inside = (px, py) => {
      let hit = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
      }
      return hit;
    };
    const m = Array.from({ length: 17 }, (_, y) => Array.from({ length: 13 }, (_, x) => inside(x + 0.5, y + 0.5)));
    const at = (x, y) => Boolean(m[y] && m[y][x]);
    return m.map((row, y) => row.map((v, x) => (v && !(at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1)) ? 'c' : '.')).join(''));
  }
  // (Tartan: wide bands each way, darker where they cross, and a thin red line.)
  function plaidTile() {
    const rows = [];
    for (let y = 0; y < 16; y++) {
      let row = '';
      for (let x = 0; x < 16; x++) {
        const bx = x >= 4 && x < 8;
        const by = y >= 4 && y < 8;
        row += x === 12 || y === 12 ? 'r' : bx && by ? 'd' : bx || by ? 'n' : x === 0 || y === 0 ? 'l' : 'g';
      }
      rows.push(row);
    }
    return rows;
  }
  // (A city at night: buildings against the sky, their windows lit, and a few stars.)
  function cityTile() {
    const W = 32;
    const tops = [[0, 4, 13], [4, 6, 9], [10, 5, 15], [15, 3, 11], [18, 7, 7], [25, 5, 12], [30, 2, 16]]; // ([x, width, how tall])
    // (The sky lighter towards the city, in steps, each step's edge checkered so it's no hard line;
    // and stars all down it, so a room of any height has some: 2026-11-26, two flat blues with a
    // hard line between, and stars only at the top a first-size room never shows.)
    const H = WALL_ROWS;
    const shade = (x, y) => {
      const from = y - (H - 36); // (as if the wall were 36 tall: the steps where they'd be)
      const edge = (at) => from === at || from === at + 1 ? (x + y) % 2 === 0 : from > at + 1;
      return edge(22) ? 'c' : edge(12) ? 'b' : 'a';
    };
    const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => shade(x, y)));
    for (const [x, y] of [[3, 2], [13, 5], [22, 1], [28, 4], [8, 8], [17, 11], [26, 14], [5, 16], [11, 19]]) if (y < H) g[H - 36 + y] && (g[H - 36 + y][x] = 's');
    for (const [x, y] of [[20, 7], [1, 10], [30, 9], [15, 3], [9, 13], [24, 18], [29, 20]]) if (g[H - 36 + y]) g[H - 36 + y][x] = 't';
    for (const [x0, w, tall] of tops) {
      for (let x = x0; x < Math.min(W, x0 + w); x++) for (let y = WALL_ROWS - tall; y < WALL_ROWS; y++) g[y][x] = 'h';
      for (let x = x0 + 1; x < Math.min(W, x0 + w) - 1; x += 2) for (let y = WALL_ROWS - tall + 2; y < WALL_ROWS - 1; y += 2) g[y][x] = (x * 7 + y * 3) % 5 === 0 ? 'h' : 'y';
    }
    return g.map((r) => r.join(''));
  }
  // (Leaves with dew on them, on a deep green: two to a tile.)
  function leavesTile() {
    const g = Array.from({ length: 16 }, () => Array(16).fill('a'));
    const leaf = ['..bb...', '.bbbb..', 'bbcbbb.', 'bbbcbbb', '.bbbcbb', '..bbbbb', '...bbb.'];
    const stamp = (x0, y0) => leaf.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') g[y0 + y][x0 + x] = c; }));
    stamp(1, 1);
    stamp(9, 8);
    for (const [x, y] of [[3, 3], [11, 10], [13, 2], [5, 12]]) g[y][x] = 'd';
    return g.map((r) => r.join(''));
  }
  // (A rug like a leaf: a vein down its middle, and veins off it, towards its tip.)
  function leafRug() {
    const w = 36;
    return oval(w, 10, 'bbbbbba').map((row, y) => [...row].map((c, x) => {
      if (c === '.') return c;
      if ((y === 4 || y === 5) && x > 1 && x < w - 2) return 'c';
      const off = y < 4 ? 4 - y : y > 5 ? y - 5 : 0;
      return off && x > 3 && x < w - 4 && (x - off * 2 + 60) % 6 === 0 ? 'c' : c;
    }).join(''));
  }
  // (A terrarium on a little stand: moss and plants behind glass, and a drop running down the
  // glass, at `drop` rows down.)
  function terrarium(drop) {
    const rows = [
      '.cccccccccccccc.', 'cqqqqqqqqqqqqqqc', 'cqqqqqqqqqGqqqqc', 'cqqqqqqqqGGGqqqc', 'cqqgqqqqGgGgGqqc', 'cqgggqqqGGgGGqqc', 'cqgGgqqqqGgGqqqc',
      'cqqGqqpqqqGqqqqc', 'cmmmmmmmmmmmmmmc', 'cssssssssssssssc', 'cccccccccccccccc', '.TTTTTTTTTTTTTT.', '.T............T.', '.T............T.',
    ];
    return rows.map((r, y) => (y === drop ? `${r.slice(0, 4)}d${r.slice(5)}` : r));
  }
  // (A disco ball: its mirrors catching the light here and there, `shift` along.)
  function discoBall(shift) {
    const rows = ['....mmm....'];
    for (let y = 0; y < 11; y++) {
      let row = '';
      for (let x = 0; x < 11; x++) {
        if (Math.hypot(x + 0.5 - 5.5, y + 0.5 - 5.5) > 5.6) {
          row += '.';
          continue;
        }
        const tile = (Math.floor(x / 2) + Math.floor(y / 2)) % 2;
        if ((x * 3 + y * 5 + shift) % 13 === 0) row += 'wcp'[(x + y + shift) % 3];
        else row += x + y > 12 ? (tile ? 'A' : 'B') : tile ? 'a' : 'b';
      }
      rows.push(row);
    }
    return rows;
  }
  // (A mobile: a moon and two stars on strings from a little bar, the stars bobbing.)
  function mobile(bob) {
    const g = Array.from({ length: 14 }, () => Array(19).fill('.'));
    g[0][9] = 's';
    g[1].fill('t');
    const hang = (x, y, art) => {
      for (let yy = 2; yy < y; yy++) g[yy][x] = 's';
      art.forEach((row, dy) => [...row].forEach((c, dx) => { if (c !== '.') g[y + dy][x - 1 + dx] = c; }));
    };
    hang(2, 4 + bob, ['.y.', 'yYy', '.y.']);
    hang(9, 8, ['.mm', 'mm.', 'm..', 'mm.', '.mm']);
    hang(16, 6 - bob, ['.y.', 'yYy', '.y.']);
    return g.map((r) => r.join(''));
  }
  // (A little rain cloud, raining: drops `f` along, under it, with no outline of their own.)
  const CLOUD = ['.....wwww......', '...wwwwwwww....', '..wwwwwwwwwwww.', '.wwwWwwwwwwwwww', 'wwwwwwwwwwwWwww', 'wWwwwwwwwwwwwww', '.WWWWWWWWWWWWW.'];
  function rainCloud(f) {
    const rows = [...outlined(CLOUD), ...Array(6).fill('.'.repeat(CLOUD[0].length + 2))].map((r) => [...r]);
    for (const [x, y0] of [[4, 0], [7, 3], [10, 1], [13, 4]]) {
      const y = 9 + ((y0 + f) % 6);
      rows[y][x] = 'b';
      if (rows[y + 1]) rows[y + 1][x] = 'b';
    }
    return rows.map((r) => r.join(''));
  }
  // (A pet bed: there are two.)
  const BED_ROWS = ['.....pppppppppppp.....', '...ppbbbbbbbbbbbbpp...', '..pbbbbbbbbbbbbbbbbp..', '.pbbbbbbbbbbbbbbbbbbp.', 'ppbbbbbbbbbbbbbbbbbbpp', 'pppbbbbbbbbbbbbbbbbppp', 'PpppppbbbbbbbbbbpppppP', '.PPPppppppppppppppPPP.', '...PPPPPPPPPPPPPPPP...'];

  // Wallpapers and floors: a tile each, repeated (and for some of Glow's, some of it twinkling).
  // (`perk`: one of Glow's. `dew`: one that dew brings, lib/pets.js DEW_ROOM, which says what it
  // costs.)
  const WALLS = {
    stripes: { label: 'Stripes', tile: ['aaabbb'], colors: { a: '#4b3f73', b: '#554880' } },
    dots: { label: 'Dots', tile: ['aaaaaaaa', 'abbaaaaa', 'abbaaaaa', 'aaaaaaaa', 'aaaaaaaa', 'aaaaabba', 'aaaaabba', 'aaaaaaaa'], colors: { a: '#2f5d62', b: '#3f7a7f' } },
    checks: { label: 'Checks', tile: ['aaaabbbb', 'aaaabbbb', 'aaaabbbb', 'aaaabbbb', 'bbbbaaaa', 'bbbbaaaa', 'bbbbaaaa', 'bbbbaaaa'], colors: { a: '#7a4a55', b: '#86525e' } },
    bricks: { label: 'Bricks', tile: ['aaaaaaabaaaaaaab', 'aaaaaaabaaaaaaab', 'aaaaaaabaaaaaaab', 'bbbbbbbbbbbbbbbb', 'aaabaaaaaaabaaaa', 'aaabaaaaaaabaaaa', 'aaabaaaaaaabaaaa', 'bbbbbbbbbbbbbbbb'], colors: { a: '#8c4a3a', b: '#6e3a2e' } },
    hearts: {
      label: 'Hearts',
      tile: ['aaaaaaaaaaaa', 'abbabbaaaaaa', 'abbbbbaaaaaa', 'aabbbaaaaaaa', 'aaabaaaaaaaa', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', 'aaaaaaabbabb', 'aaaaaaabbbbb', 'aaaaaaaabbba', 'aaaaaaaaabaa', 'aaaaaaaaaaaa'],
      colors: { a: '#e9a3bd', b: '#d9779c' },
    },
    slate: { label: 'Slate', tile: ['baaaaaaaaaac', 'baaaaaaaaaac', 'baaaaadaaaac', 'baaaaaaaaaac', 'baaaaaaaaaac', 'baadaaaaaaac', 'baaaaaaaaaac', 'baaaaaaaaaac'], colors: { a: '#4b5563', b: '#56606e', c: '#3e4652', d: '#525c6a' } },
    panels: { label: 'Wood panels', tile: ['baaaacbaaaac', 'baadacbaaaac', 'baadacbaaaac', 'baaaacbadaac', 'baaaacbadaac', 'baaaacbaaaac', 'badaacbaaaac', 'badaacbaaadc', 'baaaacbaaadc', 'baaaacbaaaac'], colors: { a: '#6b4a32', b: '#7a5638', c: '#4f3523', d: '#5e412c' } },
    plaid: { label: 'Plaid', tile: plaidTile(), colors: { g: '#2f4a3a', l: '#3a5746', n: '#283a55', d: '#1f2c3f', r: '#9a3a3a' } },
    starlit: {
      label: 'Starlit', perk: true, twinkle: 'b',
      tile: ['aaaaaaaaaaaaaaaa', 'aaaaaaaaaaacaaaa', 'aabaaaaaaaaaaaaa', 'abbbaaaaaaaaaaaa', 'aabaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaa', 'aaaaaaacaaaaaaaa', 'aaaaaaaaaaaaabaa',
        'aaaaaaaaaaaaaaaa', 'aaacaaaaaaaaaaaa', 'aaaaaaaaaabaaaaa', 'aaaaaaaaabbbaaaa', 'aaaaaaaaaabaaaaa', 'aaaaaaaaaaaaaaaa', 'aaaaaacaaaaaaaca', 'aaaaaaaaaaaaaaaa'],
      colors: { a: '#141a3a', b: '#fff4c2', c: '#8f96c9' },
    },
    aurora: { label: 'Aurora', perk: true, twinkle: 'g', tile: auroraTile(), colors: { a: '#0f1a33', b: '#0b1328', g: '#5ff0b0', t: '#2a9f96', p: '#7a5cd6' } },
    city: { label: 'City at night', perk: true, twinkle: 'y', tile: cityTile(), colors: { a: '#0d1229', b: '#151c3e', c: '#202a54', s: '#dbe3ff', t: '#7f8bc4', h: '#0a0d1c', y: '#ffd76a' } },
    leaves: { label: 'Dewy leaves', dew: true, tile: leavesTile(), colors: { a: '#284a37', b: '#3f7a4f', c: '#5fa36a', d: '#cfeeff' } },
    retro: { label: 'Seventies', dew: true, tile: ['aaabbbcccdddcccbbb'], colors: { a: '#4a2c1a', b: '#b5562a', c: '#d99a34', d: '#efd29a' } },
    raindrops: { label: 'Raindrops', dew: true, tile: ['aaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaa', 'aaaabaaaaaaaaaaa', 'aaaabaaaaaaadaaa', 'aaabbbaaaaaaaaaa', 'aabbbbbaaaaaaaaa', 'aabcbbbadaaaaaaa',
      'aaabbbaaaaaaaaaa', 'aaaaaaaaaaaaaaaa', 'aaaaaaaaaaaabaaa', 'aaaaaaaaaaaabaaa', 'aaaaaaaaaaabbbaa', 'aaaaadaaaabbbbba', 'aaaaaaaaaabcbbba',
      'aaaaaaaaaaabbbaa', 'aaaaaaaaaaaaaada'], colors: { a: '#3a5272', b: '#6f9fcf', c: '#cdeaff', d: '#4f6a8e' } },
    cabin: { label: 'Log cabin', dew: true, tile: ['cccccccccccccccc', 'aaaaaaaaaaaaaaaa', 'aaaaadaaaaaaaaaa', 'bbbbbbbbbbbbbbbb', 'eeeeeeeeeeeeeeee', 'cccccccccccccccc', 'aaaaaaaaaaaaaaaa',
      'aaaaaaaaaaaadaaa', 'bbbbbbbbbbbbbbbb', 'eeeeeeeeeeeeeeee'], colors: { c: '#b07a4a', a: '#94603a', b: '#6e4428', d: '#5a3820', e: '#d8c8a8' } },
    waves: { label: 'Waves', dew: true, tile: ['bbbcaaaaaaaacbbb', 'bbbbbaccccabbbbb', 'ccbbbbcbbcbbbbcc', 'aaccbbbbbbbbccaa', 'aaaacbbbbbbcaaaa', 'ccabbbbbbbbbbacc', 'bcbbbbccccbbbbcb',
      'bbbbccaaaaccbbbb'], colors: { a: '#22405f', b: '#2b4f78', c: '#6f9fc8' } },
    nebula: { label: 'Nebula', perk: true, twinkle: 's', tile: ['nmmmnaaaaaaaaaaa', 'mmmmnataaaasaann', 'mmmnnnnaaaaanmma', 'nnsaanaaaanmmmma', 'aaaaaaaaaanmmmna', 'aaaaaaaaatmmmnna', 'aaaaaaaaanmmnaaa',
      'aaaaaaaaaanaataa', 'nnaaaaaaaaaaaaaa', 'mnaaaaasaaaaaaaa', 'ntaaaannaaaaaaaa', 'aaaannnnnaaaaaaa', 'aaaannnnnmnnaasa', 'aaaannnmmmmaaaaa',
      'aaaasanmmmnaaaan', 'aaaaaanmmnaaaanm'], colors: { a: '#120e2c', n: '#2a1d58', m: '#46286e', s: '#ffffff', t: '#8f9be0' } },
  };
  const FLOORS = {
    wood: { label: 'Wood', tile: ['aaaaaaaaaaaaaaab', 'acaaaaaaaaaaaaab', 'aaaaaaaaaaaaaaab', 'bbbbbbbbbbbbbbbb', 'aaaaaaabaaaaaaaa', 'aaaaaaabaaaaacaa', 'aaaaaaabaaaaaaaa', 'bbbbbbbbbbbbbbbb'], colors: { a: '#a8744c', b: '#8a5c3a', c: '#b8845a' } },
    // (Cream tiles with grout between them, each lit at its top and left edges.)
    tiles: { label: 'Tiles', tile: ['gggggggg', 'ghhhhhha', 'ghaaaaas', 'ghaaaaas', 'ghaaaaas', 'ghaaaaas', 'ghaaaaas', 'gassssss'], colors: { g: '#b3a48c', h: '#fbf6ec', a: '#ece3d1', s: '#d6cab3' } },
    carpet: { label: 'Carpet', tile: ['abac', 'baca', 'acab', 'caba'], colors: { a: '#5b4a8a', b: '#6a58a0', c: '#4f4079' } },
    grass: { label: 'Grass', tile: ['aaaaaaaa', 'abaaaaba', 'aaaacaaa', 'aaaaaaaa', 'aaabaaaa', 'baaaaaab', 'aaaaadaa', 'aaaaaaaa'], colors: { a: '#5fa84f', b: '#4f9442', c: '#ffd84d', d: '#ffffff' } },
    walnut: { label: 'Dark wood', tile: ['aaaaaaaaaaaaaaab', 'acaaaaaaaaaaaaab', 'aaaaaaaaaaaaaaab', 'bbbbbbbbbbbbbbbb', 'aaaaaaaaaaabaaaa', 'aaaaacaaaaabaaaa', 'aaaaaaaaaaabaaaa', 'bbbbbbbbbbbbbbbb'], colors: { a: '#5e3d27', b: '#46291a', c: '#6e4a30' } },
    stone: { label: 'Stone', tile: ['aaaaaaambbbbbbbm', 'aacaaaambbbbbcbm', 'aaaaaaambbbbbbbm', 'mmmmmmmmmmmmmmmm', 'bbbmaaaaaaambbbb', 'bbbmaaacaaambbbb', 'bbbmaaaaaaambbbb', 'mmmmmmmmmmmmmmmm'], colors: { a: '#7d8088', b: '#6f727a', c: '#8a8d95', m: '#55575e' } },
    clouds: {
      label: 'Clouds', perk: true,
      tile: ['aaaaaaaaaaaaaaaa', 'aabbbaaaaaaaaaaa', 'abbbbbaaaaabbaaa', 'abbbbbbaaabbbbaa', 'aabbbbaaaabbbbba', 'aaaccaaaaaabbbaa', 'aaaaaaaaaaacccaa', 'aaaaaaaaaaaaaaaa'],
      colors: { a: '#cfe9ff', b: '#ffffff', c: '#b3dcf7' },
    },
    crystal: { label: 'Crystal', perk: true, twinkle: 'c', tile: ['aaabbaaa', 'aabbbbaa', 'abbcbbba', 'bbcbbbbb', 'abbbbbba', 'aabbbbaa', 'aaabbaaa', 'aaaaaaaa'], colors: { a: '#5a3fa0', b: '#8a6fd6', c: '#e2d4ff' } },
    moss: { label: 'Moss', dew: true, tile: ['abaacaba', 'baabaaab', 'acbaabca', 'abaacaba', 'baaabaab', 'aadbaaba', 'cabaabaa', 'abaabcab'], colors: { a: '#3d6b38', b: '#4b8043', c: '#5c9650', d: '#d6f2ff' } },
    checker: { label: 'Checkerboard', dew: true, tile: ['aaaabbbb', 'aaaabbbb', 'aaaabbbb', 'aaaabbbb', 'bbbbaaaa', 'bbbbaaaa', 'bbbbaaaa', 'bbbbaaaa'], colors: { a: '#26262e', b: '#e6e6ea' } },
    pebbles: { label: 'River stones', dew: true, tile: ['gaaaaggggbbbgggg', 'aaaaaagbbhbbbbgg', 'gaaaaggbbbbbbbgg', 'gggggggggbbbgggg', 'bgggcccccggggaag', 'bbbcccccccggahbb', 'bbbgcccccgggaabb',
      'bggggggggggggaag'], colors: { g: '#3a3632', a: '#8a8680', b: '#a09486', c: '#7a7f86', h: '#c2bdb4' } },
    parquet: { label: 'Parquet', dew: true, tile: ['aaaaaaaaaaadbbbd', 'aaacaaaaaaadbbbd', 'aaaaaaaaaaadbbbd', 'ddddddddacadbbbd', 'bbbbbbbbaaadbbbd', 'bbbbbcbbaaadbcbd', 'bbbbbbbbaaadbbbd',
      'ddddddddaaadbbbd', 'aaadbbbdaaaaaaaa', 'aaadbbbdaaacaaaa', 'aaadbbbdaaaaaaaa', 'acadbbbddddddddd', 'aaadbbbdbbbbbbbb', 'aaadbcbdbbbbbcbb',
      'aaadbbbdbbbbbbbb', 'aaadbbbddddddddd'], colors: { a: '#b3804f', b: '#a5733f', c: '#c4935e', d: '#7d5530' } },
    marble: { label: 'Marble', dew: true, tile: ['aaaaaaaaaaaaaaag', 'aaabbaaaaaaaavag', 'aabbbbaaaaaaavag', 'aaabbaaaaaaavaag', 'aaaaaaaaaaavvaag', 'aaaaaaaaaavaaaag', 'vaaaaaaaaavaaaag',
      'avaaaaaaavaabbag', 'aavaaaaavaabbbbg', 'aaavvaavaaaabbag', 'aaaaavvaaaaaaaag', 'aaaaaavaaaaaaaag', 'aaaaaaavaaawaaag', 'abbaaaaavaawaaag',
      'bbbbaaaaavawaaag', 'gggggggggggggggg'], colors: { a: '#ece9e4', b: '#dedad4', v: '#9a9aa8', w: '#c8c6ce', g: '#cdc8bf' } },
    neongrid: { label: 'Neon grid', perk: true, twinkle: 'c', tile: ['cbbbbbbb', 'baaaaaaa', 'baaaaaaa', 'baaaaaaa', 'baaaaaaa', 'baaaaaaa', 'baaaaaaa', 'baaaaaaa'], colors: { a: '#160c2c', b: '#ff3fd0', c: '#ffffff' } },
  };
  // Rugs, things on the wall, and things for the corners: a picture each (or two, taking turns),
  // with a line round it unless it glows (`bare`).
  const RUGS = {
    none: { label: 'None' },
    round: { label: 'Round', rows: oval(36, 10, 'bbababa'), colors: { a: '#e8799f', b: '#f3a9c4' } },
    rect: { label: 'Striped', rows: mat(34, 9), colors: { a: '#3f6fc0', b: '#9fc3f5', c: '#f2f6ff', w: '#f2f6ff' } },
    woven: { label: 'Woven', rows: woven(34, 9), colors: { a: '#a8502f', b: '#e8d8b8', c: '#2f3f5f', w: '#e8d8b8' } },
    charcoal: { label: 'Charcoal', rows: oval(36, 10, 'bbababa'), colors: { a: '#4a4e57', b: '#5d626c' } },
    magic: { label: 'Magic circle', perk: true, glow: '#9ae8ff', bare: true, rows: oval(38, 10, '...c.b.a').map((r, y) => (y === 4 || y === 5 ? r.replace(/c/g, 'w') : r)), colors: { a: '#7efaff', b: '#b58cff', c: '#b58cff', w: '#ffffff' } },
    leaf: { label: 'Leaf', dew: true, rows: leafRug(), colors: { a: '#2f6a3a', b: '#4f9a5a', c: '#3a7a45' } },
    puddle: {
      label: 'Puddle', dew: true, bare: true,
      frames: [
        ['......BBBBBBBBBBBBBBBBBB......', '...BBBbbbbbbbbbbbbbbbbbbBB....', '..BBbbbbbwwwwbbbbbbbbWWbbbBB..', '.BBbbbbwwbbbbwwbbbbbbbbbbbbBB.',
         '.BBbbbbwwbbbbwwbbbbbbbbbbbbBB.', '..BBbbbbbwwwwbbbbbbbbbbbbbBB..', '...BBBbbbbbbbbbbbbbbbbbbBB....', '......BBBBBBBBBBBBBBBBBB......'],
        ['......BBBBBBBBBBBBBBBBBB......', '...BBBbbwwwwwwbbbbbbbbbbBB....', '..BBbwwwwwbbwwwwwbbbbWWbbbBB..', '.BBbwwwbbbbbbbbwwwbbbbbbbbbBB.',
         '.BBbwwwbbbbbbbbwwwbbbbbbbbbBB.', '..BBbwwwwwbbwwwwwbbbbbbbbbBB..', '...BBBbbwwwwwwbbbbbbbbbbBB....', '......BBBBBBBBBBBBBBBBBB......'],
      ],
      colors: { b: '#5f9fd6', B: '#4a80b5', w: '#a9d4f5', W: '#e6f6ff' },
    },
    persian: {
      label: 'Persian rug', dew: true,
      rows: ['wbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbw', '.bcbbcbbcbbcbbcbbcbbcbbcbbcbbcbbcbbcb.', 'wbbddddddddddddddddddddddddddddddddbbw', '.bbdaaaaaeaaaaaaccccccaeaaaaaaeaaadbb.',
        'wbcdaeaaaaaaecccbbbbbbcccaeaaaaaaedcbw', '.bbdaaaaeacccbbbddddddbbbcccaeaaaadbb.', 'wbbdeaaaaaaeacccbbbbbbccceaaaaaaeadbbw', '.bcdaaaeaaaaaaeaccccccaaaaaaeaaaaadcb.',
        'wbbddddddddddddddddddddddddddddddddbbw', '.bbcbbcbbcbbcbbcbbcbbcbbcbbcbbcbbcbbb.', 'wbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbw'],
      colors: { a: '#8a2a2a', b: '#1f2f55', c: '#d9a13a', d: '#f2e2c0', e: '#a8403a', w: '#f2e2c0' },
    },
  };
  const HANGS = {
    none: { label: 'None' },
    // (A window, with the weather out of it: WINDOW, paintSky.)
    window: { label: 'Window', window: true },
    picture: {
      label: 'Picture',
      rows: ['ffffffffffffff', 'fuuuuuuuuuuyyf', 'fuuuuuuuuuyyyf', 'fuuuuuuuuuuyuf', 'fuuuuuuuuuuuuf', 'fuuugguuuuuuuf', 'fuuggggguuuguf', 'fugggggggggggf', 'fGgggGggggggGf', 'fGGGGGGGGGGGGf', 'ffffffffffffff'],
      colors: { f: '#c89a5a', u: '#8fd3ff', y: '#ffd84d', g: '#6ad07a', G: '#3f9e57' },
    },
    clock: {
      label: 'Clock',
      rows: ['...aaaaa...', '.aaawwwaaa.', '.awwwkwwwa.', 'aawwwkwwwaa', 'awwwwkwwwwa', 'awwwwkkkwwa', 'awwwwwwwwwa', 'aawwwwwwwaa', '.awwwwwwwa.', '.aaawwwaaa.', '...aaaaa...'],
      colors: { a: '#ef4d5e', w: '#fff8ec' },
      // (In a room, its hands say the time: clockHands. As shown to pick, as drawn.)
      hands: { x: 5, y: 5, minute: 4, hour: 2.4, ink: 'k', face: 'w' },
    },
    shelf: {
      label: 'Shelf',
      rows: ['...g................', '..ggg.......r.......', '.gGgGg....yyru.pp...', '..gGg.....yyruupp...', '..ooo.....yyruupp...', '..ooo.....yyruupp...', 'bbbbbbbbbbbbbbbbbbbb', 'BBBBBBBBBBBBBBBBBBBB', '..B..............B..'],
      colors: { g: '#6ad07a', G: '#3f9e57', o: '#e07a4a', b: '#b8845a', B: '#8a5c3a', y: '#ffd84d', r: '#ef4d5e', u: '#4c8dff', p: '#a57bff' },
    },
    guitar: {
      label: 'Guitar',
      rows: ['...NNN...', '..tNNNt..', '..tNNNt..', '....n....', '....n....', '....n....', '....n....', '....n....', '..bbnbb..', '.bbbnbbB.', '.bbbbbbB.', '..bbbbB..', '.bbbbbbB.', 'bbbhhhbbB', 'bbbhhhbbB', 'bbbbbbbbB', 'bbbNNNbBB', '.bbbbbbB.', '..BBBBB..'],
      colors: { N: '#4a2f22', n: '#7a4a2a', t: '#d8d8d8', b: '#d9893f', B: '#b06a2a', h: '#3a2a22' },
    },
    darts: { label: 'Dartboard', rows: dartboard(), colors: { K: '#26262b', c: '#efe6cf', r: '#d64545', g: '#3f9e57', s: '#cfd3dc', y: '#ffd84d' } },
    lights: {
      label: 'Fairy lights', perk: true, glow: '#fff1a8', emit: 'ypcg', bare: true, pace: 420, frames: [0, 3, 2, 1].map((n) => fairyLights(n)),
      colors: { m: '#7a7a92', y: '#ffd84d', Y: '#8a7a3a', p: '#ff6fb5', P: '#7a3a5c', c: '#7fe3ff', C: '#3a6a7a', g: '#8dff7a', G: '#3f6a3a' },
    },
    neon: {
      label: 'Neon heart', perk: true, glow: '#ff5fc8', bare: true, flicker: true,
      rows: ['..ppp...ppp..', '.p...p.p...p.', 'p.....p.....p', 'p...........p', 'p...........p', '.p.........p.', '..p.......p..', '...p.....p...', '....p...p....', '.....p.p.....', '......p......'],
      colors: { p: '#ff7ad6' },
    },
    bolt: { label: 'Neon bolt', perk: true, glow: '#4fe0ff', bare: true, flicker: true, rows: neonBolt(), colors: { c: '#7ff6ff' } },
    umbrella: {
      label: 'Umbrella', dew: true,
      rows: ['.......k.......', '.....rrRrr.....', '...rrrrRrrrr...', '..rrrRrRrRrrr..', '.rrrRrrRrrRrrr.', '.rrRrrrRrrrRrr.', 'rrRrrrrRrrrrRrr', 'rr.rr.rrr.rr.rr',
        '.......h.......', '.......h.......', '.......h.......', '.......h.......', '.......h...h...', '........hhh....'],
      colors: { r: '#f2c230', R: '#c9961a', k: '#5a3a26', h: '#5a3a26' },
    },
    poster: {
      label: 'Band poster', dew: true,
      rows: ['wwwwwwwwwwwww', 'wkkkkkkkkkkkw', 'wkkkkkkyykkkw', 'wkkkkkyykkkkw', 'wkkkkyykkkkkw', 'wkkkyyyyyykkw', 'wkkkkkkyykkkw', 'wkkkkkyykkkkw',
        'wkkkkyykkkkkw', 'wkkkkykkkkkkw', 'wkkkkkkkkkkkw', 'wkpppkpppkppw', 'wkkkkkkkkkkkw', 'wkkpppppppkkw', 'wkkkkkkkkkkkw', 'wwwwwwwwwwwww'],
      colors: { w: '#ece6da', k: '#1d1b26', y: '#ffd23a', p: '#ff5fa8' },
    },
    mirror: {
      label: 'Round mirror', dew: true,
      rows: ['....ffff....', '..ffffffff..', '.ffggggggff.', '.fggwgwgggf.', 'ffgwgwggggff', 'ffggwgggggff', 'fggwggggggGf', 'fggggggggGGf', 'ffggggggGGff',
        'ffgggggGGGff', '.fggggGGGGf.', '.ffggGGGGff.', '..ffffffff..', '....ffff....'],
      colors: { f: '#d9a13a', g: '#bcd9e8', G: '#9fc2d6', w: '#ffffff' },
      glass: 'gGw', sheen: 'w', // (its pet shows in its glass as it passes: petLife's reflect)
    },
    map: {
      label: 'Map', dew: true,
      rows: ['ffffffffffffffffff', 'fssssssssssssssssf', 'fsgggssssssggggssf', 'fsgGggsssssgGgggsf', 'fssgggsssssggGgssf', 'fssggssrssssgggssf', 'fsssgssssssssgsssf',
        'fsssggsssssssssgsf', 'fssssgsssgggsssssf', 'fsssssssssGgssssff', 'fssssssssssssssssf', 'ffffffffffffffffff'],
      colors: { f: '#8a5c3a', s: '#9fd0e8', g: '#7cc07a', G: '#5a9a58', r: '#e04a4a' },
    },
    rainbow: {
      label: 'Rainbow', dew: true,
      rows: ['......................', '........rrrrrr........', '.....rrroooooorrr.....', '....rrooyyyyyyoorr....', '...rooyyggggggyyoor...', '..rooyggbbbbbbggyoor..',
        '.rroyggbbppppbbggyorr.', '.royggbpp....ppbggyor.', '.roygbp........pbgyor.', 'rwwwbbp........pbbwwwr', 'wwwwwp..........pwwwww', 'WWWWWW..........WWWWWW'],
      colors: { r: '#e8504a', o: '#f2903a', y: '#f2d23a', g: '#5fb85a', b: '#4a8ae0', p: '#9a6ad8', w: '#ffffff', W: '#dfe8f0' },
    },
    cuckoo: {
      label: 'Cuckoo clock', dew: true,
      frames: [
        ['......rr......', '.....rrrr.....', '....rrddrr....', '...rrrddrrr...', '..rrrrrrrrrr..', '.rrrrrrrrrrrr.', '...hhhhhhhh...', '...hhwwwwhh...',
         '...hwwwnwwwh..', '...hwwwnnnwh..', '...hwwwwwwwh..', '...hhwwwwwhh..', '...hhhhhhhhh..', '..hhhhhhhhhhh.', '......c...e.e.', '.....c........',
         '....c.........', '...oo.........', '..........e.e.', '.........eeeee', '..........eee.'],
        ['......rr......', '.....rrrr.....', '....rrddrr....', '...rrrddrrr...', '..rrrrrrrrrr..', '.rrrrrrrrrrrr.', '...hhhhhhhh...', '...hhwwwwhh...',
         '...hwwwnwwwh..', '...hwwwnnnwh..', '...hwwwwwwwh..', '...hhwwwwwhh..', '...hhhhhhhhh..', '..hhhhhhhhhhh.', '......c...e.e.', '.......c......',
         '........c.....', '........oo....', '..........e.e.', '.........eeeee', '..........eee.'],
      ],
      colors: { r: '#5e3f2c', R: '#7a5234', h: '#9a6b45', d: '#ffd84d', w: '#f2ecdc', n: '#2a1f33', c: '#b8a070', o: '#d9a13a', e: '#5a3a26' },
      hands: { x: 7, y: 9, minute: 2, hour: 1.4, ink: 'n', face: 'w' },
    },
    moonlamp: {
      label: 'Moon lamp', perk: true, glow: '#fff2c4', bare: true,
      rows: ['....mmmm....', '..mmmmmmmm..', '.mmmmmmmmmm.', '.mmccmmmmmm.', 'mmmmmmmccmmm', 'mmmmmmmcmmmM', 'mmcmmmmmmmMM', 'mmmmcmmmmMMM', '.mmmmcmmcMM.',
        '.mmmmmmMMMM.', '..mmmmMMMM..', '....mMMM....'],
      colors: { m: '#fff4d6', M: '#ecdcae', c: '#dcc898' },
    },
  };
  const STANDS = {
    none: { label: 'None' },
    plant: {
      label: 'Plant',
      rows: ['....g.....', '..g.gg..g.', '.gg.gGg.gg', '.gGggGggGg', '..gGgGgGg.', 'g..gGGGg..', 'gg.ggGgg.g', '.gggGGgggg', '..ggGGgGg.', '...gGGgg..', '..OOOOOO..', '..oooooo..', '...oooo...', '...oooo...', '...oooo...', '...OOOO...'],
      colors: { g: '#6ad07a', G: '#3f9e57', o: '#e07a4a', O: '#b85a33' },
    },
    lamp: {
      label: 'Lamp', glow: '#ffd27a', emit: 'yY', lightY: 0.14,
      rows: ['..yyyyy..', '.yyyyyyy.', '.yyyyyyy.', 'yyyyyyyyy', 'yyyyyyyyy', 'YYYYYYYYY', ...Array(15).fill('....m....'), '...mmm...', '..mmmmm..', '.mmmmmmm.'],
      colors: { y: '#ffd27a', Y: '#e0a84a', m: '#6a6f80' },
    },
    // (`out`: rows out from the wall, on the floor. A bed's low: back against the skirting, it
    // looks like it's up on the trim.)
    bed: { label: 'Pet bed', nap: true, out: 3, rows: BED_ROWS, colors: { p: '#e8799f', b: '#ffc2d6', P: '#c95c80' } },
    bedgrey: { label: 'Grey pet bed', nap: true, out: 3, rows: BED_ROWS, colors: { p: '#5b6372', b: '#c3c8d2', P: '#454b57' } },
    books: { label: 'Bookshelf', rows: bookshelf(), colors: { B: '#8a5c3a', d: '#4a2f22', r: '#ef4d5e', u: '#4c8dff', g: '#6ad07a', y: '#ffd84d', p: '#a57bff' } },
    desk: {
      label: 'Desk',
      rows: ['..mmmmmmmmmmm.......', '..mbbbbbbbbbm.......', '..mbccbbbbbbm.......', '..mbcbbbbbbbm.......', '..mbbbbbbbbbm.......', '..mmmmmmmmmmm.......', '.......m.......ww...', '.....mmmmm.KK..wwW..', 'tttttttttttttttttttt', 'TTTTTTTTTTTTTTTTTTTT', 'T..........DDDDDDDDT', 'T..........DddddddDT', 'T..........DDDDDDDDT', 'T..........DddddddDT', 'T..........DDDDDDDDT'],
      colors: { m: '#3a3f4b', b: '#3d6fd6', c: '#9fd0ff', w: '#f2f2f2', W: '#cfcfcf', K: '#262a33', t: '#9a6b45', T: '#7a5234', D: '#6b4a32', d: '#8a5f3d' },
    },
    armchair: {
      label: 'Armchair',
      rows: ['...bbbbbbbbbb...', '..baaaaaaaaaac..', '..baaaaaaaaaac..', '..baaaaaaaaaac..', 'bbbaaaaaaaaaacbb', 'baacaaaaaaaacaac', 'baacbbbbbbbbcaac', 'baacaaaaaaaacaac', 'baaccccccccccaac', 'baaaaaaaaaaaaaac', 'cccccccccccccccc', '.l............l.'],
      colors: { a: '#6b7280', b: '#7d8492', c: '#565c68', l: '#4a3424' },
    },
    aquarium: {
      label: 'Aquarium', perk: true, glow: '#8fd8ff', emit: 'caowgy', lightY: 0.35,
      frames: [
        ['mmmmmmmmmmmmmmmmmm', 'caaaaaaaaaaaaaaaac', 'caaaaaaaaaaawaaaac', 'caaaaaaaaaaaaaaaac', 'caaaooaaaaaaaawaac', 'caaoooooaaaaaaaaac', 'caaaooaaaaaaaaaaac', 'caaaaaaaaaaaaagaac', 'cagaaaaaaaaaaggaac', 'caggaaaaaaaaaagaac', 'cyyyyyyyyyyyyyyyyc', 'mmmmmmmmmmmmmmmmmm', '.bbbbbbbbbbbbbbbb.', '.b..............b.', '.b..............b.', '.bb............bb.'],
        ['mmmmmmmmmmmmmmmmmm', 'caaaaaaaaaaaaawaac', 'caaaaaaaaaaaaaaaac', 'caaaaaaaaaaaawaaac', 'caaaaaaooaaaaaaaac', 'caaaaaoooooaaaaaac', 'caaaaaaooaaaaaaaac', 'caaaaaaaaaaaaagaac', 'cagaaaaaaaaaaggaac', 'caggaaaaaaaaaagaac', 'cyyyyyyyyyyyyyyyyc', 'mmmmmmmmmmmmmmmmmm', '.bbbbbbbbbbbbbbbb.', '.b..............b.', '.b..............b.', '.bb............bb.'],
      ],
      colors: { m: '#8a8fa3', c: '#cdeeff', a: '#5fb4e8', o: '#ff9a3d', w: '#e6f7ff', g: '#4fbf6a', y: '#e3c27a', b: '#8a5c3a' },
    },
    lava: {
      label: 'Lava lamp', perk: true, glow: '#c08aff', emit: 'lo',
      pace: 520, frames: Array.from({ length: 8 }, (_, i) => lavaLamp([0, 0.5].map((off, n) => {
        const t = (i / 8 + off) % 1;
        return [n ? 2.5 : 1.6, 6.6 - 7.2 * t, 0.55 + 0.6 * Math.sin(Math.PI * t)];
      }))),
      colors: { m: '#9aa0b5', l: '#8a5cff', o: '#ff9a3d', t: '#9a6b45', T: '#7a5234', D: '#6b4a32', d: '#8a5f3d', y: '#e3c27a' },
    },
    arcade: {
      label: 'Arcade machine', perk: true, glow: '#7fd8ff', emit: 'mMsgy', lightY: 0.3,
      frames: [
        ['aaaaaaaaaaaa', 'ammmmmmmmmma', 'amMmmMmmMmma', 'aaaaaaaaaaaa', 'aAssssssssAa', 'aAssgsssssAa', 'aAsgggssssAa', 'aAssgsssysAa', 'aAssssssssAa', 'aAssssssssAa', 'aaaaaaaaaaaa', 'cccccccccccc', 'ccrccccbyccc', 'aaaaaaaaaaaa', 'aAAAAAAAAAAa', 'aAAAyyyyAAAa', 'aAAAAAAAAAAa', 'aAAAAAAAAAAa', 'aAAAAAAAAAAa', 'aAAAAAAAAAAa', 'aaaaaaaaaaaa'],
        ['aaaaaaaaaaaa', 'aMmmMmmMmmma', 'ammmmmmmmmma', 'aaaaaaaaaaaa', 'aAssssssssAa', 'aAssssgsssAa', 'aAsssgggssAa', 'aAssssgsssAa', 'aAssyyssssAa', 'aAssssssssAa', 'aaaaaaaaaaaa', 'cccccccccccc', 'ccrccccbyccc', 'aaaaaaaaaaaa', 'aAAAAAAAAAAa', 'aAAAyyyyAAAa', 'aAAAAAAAAAAa', 'aAAAAAAAAAAa', 'aAAAAAAAAAAa', 'aAAAAAAAAAAa', 'aaaaaaaaaaaa'],
      ],
      colors: { a: '#2b2f3d', A: '#363b4d', m: '#ff5fa8', M: '#ffd0e6', s: '#13233f', g: '#7dff8a', y: '#ffd84d', c: '#4a5068', r: '#ef4d5e', b: '#4c8dff' },
    },
    barrel: {
      label: 'Rain barrel', dew: true,
      rows: ['..BBBBBBBBBB..', '.BaaaaaaaaaaB.', '.BbbbbbbbbbbB.', '.MMMMMMMMMMMM.', 'bbdbbbdbbbdbbb', 'bbdbbbdbbbdbbb', 'bbdbbbdbbbdbbb', 'MMMMMMMMMMMMMM',
        'bbdbbbdbbbdbss', 'bbdbbbdbbbdbbS', 'bbdbbbdbbbdbbb', 'MMMMMMMMMMMMMM', '.bbdbbbdbbbdb.', '.bbdbbbdbbbdb.', '..BBBBBBBBBB..'],
      colors: { B: '#4e321d', a: '#6fb8e8', b: '#9a6a3f', d: '#7a4f2c', M: '#8a93a3', s: '#b8c0cc', S: '#7d8592' },
    },
    records: {
      label: 'Record player', dew: true,
      rows: ['....KKKKKKKK..a...', '...KkkkllkkkK.aa..', '.mmmmmmmmmmmmmmmm.', '.mggggggggggggoom.', '.mmmmmmmmmmmmmmmm.', 'tttttttttttttttttt', 'TTTTTTTTTTTTTTTTTT',
        'TruyGpruyTDDDDDDDT', 'TruyGpruyTDdddddDT', 'TruyGpruyTDddoddDT', 'TruyGpruyTDdddddDT', 'TruyGpruyTDDDDDDDT', 'TTTTTTTTTTTTTTTTTT', '.T..............T.'],
      colors: { K: '#15151a', k: '#2a2a33', l: '#e8504a', a: '#c8ccd4', m: '#3a3f4b', g: '#59606e', o: '#c8ccd4', t: '#9a6b45', T: '#7a5234',
        r: '#e04a4a', u: '#4a7de0', y: '#e8c23a', G: '#4fae5a', p: '#a06ad8', D: '#6b4a32', d: '#8a5f3d' },
    },
    terrarium: {
      label: 'Terrarium', dew: true, pace: 280, frames: [2, 3, 4, 5, 6, 7, -1, -1, -1, -1].map((n) => terrarium(n)),
      colors: { c: '#bfe3ee', q: 'rgba(191, 231, 240, 0.22)', d: '#f0fcff', g: '#5fae5a', G: '#3f8a45', p: '#ff8fc6', m: '#4f8a3f', s: '#6b4a32', T: '#7a5234' },
    },
    boots: {
      label: 'Rain boots', dew: true,
      rows: ['rrrr...rrrr...', 'yYyy...yYyy...', 'yYyy...yYyy...', 'yyyy...yyyy...', 'yyyy...yyyy...', 'yyyy...yyyy...', 'yyyyy..yyyyy..', 'yyyyyy.yyyyyy.',
        'ssssss.ssssss.'],
      colors: { y: '#f2c230', Y: '#ffe68a', r: '#c9961a', s: '#4a3a2a' },
    },
    cactus: {
      label: 'Cactus', dew: true,
      rows: ['....p......', '...gGg.....', '...gGg.....', 'g..gGg.....', 'g..gGg..g..', 'gg.gGg..g..', 'gggggg.gg..', '.ggGgggg...', '...gGg.....',
        '...gGg.....', '...gGg.....', 'OOOOOOOOO..', '.ooooooo...', '.ooooooo...', '..ooooo....'],
      colors: { g: '#5aa650', G: '#3f8a45', p: '#ff8fc6', o: '#e07a4a', O: '#b85a33' },
    },
    stove: {
      label: 'Wood stove', dew: true, glow: '#ff9a4a', emit: 'fFy', lightY: 0.66,
      frames: [
        ['....pp......', '....pp......', '....pp......', '....pp......', '....pp......', '....pp......', '....pp......', '..iiiiiiii..', '.iIIIIIIIIi.',
         '.iiiiiiiiii.', '.ihhhhhhhhi.', '.ihfFf.Ffhi.', '.ihFyFfFyhi.', '.ihyyyyyyhi.', '.ihhhhhhhhi.', '.iiiiiiiiii.', '.i........i.'],
        ['....pp......', '....pp......', '....pp......', '....pp......', '....pp......', '....pp......', '....pp......', '..iiiiiiii..', '.iIIIIIIIIi.',
         '.iiiiiiiiii.', '.ihhhhhhhhi.', '.ih.FfF.fhi.', '.ihfFyFyFhi.', '.ihyyyyyyhi.', '.ihhhhhhhhi.', '.iiiiiiiiii.', '.i........i.'],
      ],
      colors: { p: '#3a3a44', i: '#2f2f38', I: '#4a4a55', h: '#55555f', f: '#e8504a', F: '#ff9a3d', y: '#ffe066' },
    },
    telescope: {
      label: 'Telescope', dew: true,
      rows: ['...................', '.................b.', '................Bl.', '..............BBbl.', '............BBbbbl.', '..........BBbbbb.b.',
        '........BBbbbb.....', '......BBbbbb.......', '....BBbbbm.........', '...cbbbb.m.........', '..ccbb...m.........', '..c......m.........',
        '........mmm........', '.......m.m.m.......', '......m..m..m......', '.....m...m...m.....', '....m....m....m....', '...m.....m.....m...'],
      colors: { b: '#d9a13a', B: '#f3cf7a', c: '#5a4632', m: '#4a3424', l: '#cfe9ff' },
    },
    piano: {
      label: 'Piano', dew: true,
      rows: ['..bbbbbbbbbbbbbbbbbb..', '..BBBBBBBBBBBBBBBBBB..', '..bbbbbbbbbbbbbbbbbb..', '..bbbbbbwwwwwwbbbbbb..', '..bbbbbbwnnnnwbbbbbb..', '..bbbbbbwwwwwwbbbbbb..',
        '..bbbbbbbbbbbbbbbbbb..', 'bbbbbbbbbbbbbbbbbbbbbb', 'wqwqwwqwqwqwwqwqwwqwqw', 'wwwwwwwwwwwwwwwwwwwwww', 'BBBBBBBBBBBBBBBBBBBBBB', '.bbbbbbbbbbbbbbbbbbbb.',
        '.bBbbbbbbbbbbbbbbbbBb.', '.bBbbbbbbbbbbbbbbbbBb.', '.bbbbbbbbggbbbbbbbbbb.', '.bb................bb.'],
      colors: { b: '#2a2833', B: '#45424f', w: '#f2f0ea', q: '#1d1b26', n: '#a8a4b0', g: '#d9a13a' },
    },
    plasma: {
      label: 'Plasma ball', perk: true, glow: '#c58aff', emit: 'pPw', lightY: 0.42,
      frames: [
        ['....ggggg....', '...ggpddgg...', '..gddpddddg..', '.gddpdddddpg.', 'ggdddpddpddgg', 'gdddddPdpdddg', 'gddddPwPddddg', 'gdddpdPdpdddg',
         'ggdpddddddpgg', '.gpddddddddg.', '..gdddddddg..', '...ggdddgg...', '....ggggg....', '...bbbbbbb...', '..bbbbbbbbb..'],
        ['....ggggg....', '...ggddpgg...', '..gdddddpdg..', '.gdddddpdddg.', 'ggdddddpdddgg', 'gpdppdPdddddg', 'gddddPwPppdpg', 'gdddddPdddddg',
         'ggdddddpdddgg', '.gdddddpdddg.', '..gdddddpdg..', '...ggddpgg...', '....ggggg....', '...bbbbbbb...', '..bbbbbbbbb..'],
      ],
      colors: { d: '#1f1238', g: '#6f5f9e', p: '#e07aff', P: '#f4c8ff', w: '#ffffff', b: '#26262e' },
    },
    jukebox: {
      label: 'Jukebox', perk: true, glow: '#ff8ad8', emit: 'nm', lightY: 0.35,
      frames: [
        ['...ttttttt...', '.ntttttttttn.', 'tmtttttttttmt', 'tmtwwrrrwwtmt', 'tntwrryrrwtnt', 'tntwrrrrrwtnt', 'tmtwwrrrwwtmt', 'tmtwwwwwwwtmt',
         'tntttttttttnt', 'tntcBcBcBctnt', 'tmtttttttttmt', 'tmtgggggggtmt', 'tntGGGGGGGtnt', 'tntgggggggtnt', 'tmtGGGGGGGtmt', 'tmtgggggggtmt',
         'ttttttttttttt', 'ttttttttttttt', 'TTTTTTTTTTTTT'],
        ['...ttttttt...', '.mtttttttttm.', 'tntttttttttnt', 'tntwwrrrwwtnt', 'tmtwrryrrwtmt', 'tmtwrrrrrwtmt', 'tntwwrrrwwtnt', 'tntwwwwwwwtnt',
         'tmtttttttttmt', 'tmtcBcBcBctmt', 'tntttttttttnt', 'tntgggggggtnt', 'tmtGGGGGGGtmt', 'tmtgggggggtmt', 'tntGGGGGGGtnt', 'tntgggggggtnt',
         'ttttttttttttt', 'ttttttttttttt', 'TTTTTTTTTTTTT'],
      ],
      colors: { t: '#7a3a2a', T: '#5a2a1e', n: '#ff5fd0', m: '#5ff0ff', w: '#1a1630', r: '#2a2a33', y: '#ffd84d', c: '#c8ccd4', B: '#ff5f5f', g: '#3a3038', G: '#9a8a7a' },
    },
  };
  // Hanging from the ceiling, on a cord as long as its owner likes.
  const CEILINGS = {
    pendant: {
      label: 'Pendant lamp', glow: '#ffd27a', emit: 'y', lightY: 0.8,
      rows: ['....aaa....', '...abbba...', '..abbbbba..', '.abbbbbbba.', 'abbbbbbbbba', 'ccccccccccc', '...yyyyy...', '....yyy....'],
      colors: { a: '#2f6a5a', b: '#4f9a80', c: '#24524a', y: '#fff1b8' },
    },
    hangplant: {
      label: 'Hanging plant',
      rows: ['......r......', '.....r.r.....', '....r...r....', '...r.....r...', '..r..g.g..r..', '.r.gGgGgGg.r.', 'gOOOOOOOOOOOg', 'G.ooooooooo.G',
        'g.ooooooooo.g', 'G..ooooooo..G', 'g...........g', 'G...........g', '.g.........G.', '..G.......g..'],
      colors: { r: '#d8c8a8', g: '#6ad07a', G: '#3f9e57', O: '#b85a33', o: '#e07a4a' },
    },
    lantern: {
      label: 'Paper lantern', glow: '#ff9a6a', emit: 'rR',
      rows: ['...yyyyy...', '.rrrrrrrrr.', 'rRRRRRRRRRr', 'rrrrrrrrrrr', 'rRRRRRRRRRr', 'rrrrrrrrrrr', 'rRRRRRRRRRr', '.rrrrrrrrr.', '...yyyyy...', '.....y.....'],
      colors: { r: '#e8504a', R: '#c43a3a', y: '#e8c23a' },
    },
    disco: {
      label: 'Disco ball', perk: true, glow: '#cfe8ff', emit: 'abABwcp', pace: 360, frames: [0, 5, 10, 2, 7, 12].map((n) => discoBall(n)),
      colors: { m: '#6a6f80', a: '#dfe5ee', b: '#aab3c2', A: '#9aa3b2', B: '#6f7888', w: '#ffffff', c: '#7fe3ff', p: '#ff8fd6' },
    },
    mobile: { label: 'Star mobile', perk: true, glow: '#ffe9a8', emit: 'yYm', bare: true, pace: 520, frames: [0, 1, 0, -1].map((n) => mobile(n)), colors: { s: '#d8d0c0', t: '#c8a06a', y: '#ffe066', Y: '#fff6c0', m: '#fff1b8' } },
    raincloud: { label: 'Rain cloud', dew: true, bare: true, pace: 150, frames: [0, 1, 2, 3, 4, 5].map((n) => rainCloud(n)), colors: { w: '#eef3f8', W: '#cfd8e2', b: '#7fd0ff' } },
    chimes: {
      label: 'Wind chimes', dew: true,
      frames: [
        ['.ttttttttttt.', '..TTTTTTTTT..', '..s.s.s.s.s..', '..A.A.s.A.A..', '..a.a.s.a.a..', '..a.a.s.a.a..', '..a.a.s.a.a..', '..a.a.s.a.a..',
         '..a.a.s.a.a..', '..a.a.s.a.a..', '..a.a.s.a.a..', '..a.as..a.a..', '..a.aw..a.a..', '....aw..a....', '....aw..a....', '.............',
         '.............'],
        ['.ttttttttttt.', '..TTTTTTTTT..', '..s.s.s.s.s..', '..A.A.s.A.A..', '..a.a.s.a.a..', '..a.a.s.a.a..', '..a.a.s.a.a..', '..a.a.s.a.a..',
         '..a.a.s.a.a..', '..a.a.s.a.a..', '..a.a.s.a.a..', '..a.a..sa.a..', '..a.a..wa.a..', '....a..wa....', '....a..wa....', '.............',
         '.............'],
      ],
      colors: { t: '#8a5c3a', T: '#b8845a', s: '#d8c8a8', a: '#c8d0dc', A: '#9aa3b2', w: '#e8504a' },
    },
    chandelier: {
      label: 'Chandelier', dew: true, glow: '#ffd27a', emit: 'fy', lightY: 0.25,
      frames: [
        ['..........m..........', '..........m..........', '..y....f..g..f....y..', '..c....c..g..c....c..', '.ggg..ggg.g.ggg..ggg.', '..g....g..g..g....g..',
         '..gg...gg.g.gg...gg..', '...gg...ggggg...gg...', '....ggggggggggggg....', '.........ggg.........', '..........d..........', '.........d.d.........'],
        ['..........m..........', '..........m..........', '..f....y..g..y....f..', '..c....c..g..c....c..', '.ggg..ggg.g.ggg..ggg.', '..g....g..g..g....g..',
         '..gg...gg.g.gg...gg..', '...gg...ggggg...gg...', '....ggggggggggggg....', '.........ggg.........', '..........d..........', '.........d.d.........'],
      ],
      colors: { m: '#6a6f80', g: '#d9a13a', c: '#f2ecdc', f: '#ffb347', y: '#fff1a8', d: '#cfeeff' },
    },
    ufo: {
      label: 'UFO', perk: true, glow: '#7fffd0', emit: 'lLq', lightY: 0.7, bare: true,
      frames: [
        ['.......kkk.......', '.....kkdddkk.....', '...kkddDDDddkk...', '..ksssssssssssk..', '.ksSlSSSLSSSlSsk.', 'ksssssssssssssssk', '.kkkssssssssskkk.',
         '....kkkkkkkkk....', '......qqqqq......', '.....qqqqqqq.....', '....qqqqqqqqq....', '...qqqqqqqqqqq...', '..qqqqqqqqqqqqq..', '.qqqqqqqqqqqqqqq.'],
        ['.......kkk.......', '.....kkdddkk.....', '...kkddDDDddkk...', '..ksssssssssssk..', '.ksSLSSSlSSSLSsk.', 'ksssssssssssssssk', '.kkkssssssssskkk.',
         '....kkkkkkkkk....', '......qqqqq......', '.....qqqqqqq.....', '....qqqqqqqqq....', '...qqqqqqqqqqq...', '..qqqqqqqqqqqqq..', '.qqqqqqqqqqqqqqq.'],
      ],
      colors: { k: '#2a1f33', d: '#9fe6ff', D: '#dff6ff', s: '#9aa3b8', S: '#c8cede', l: '#7fffd0', L: '#2f6a5a', q: 'rgba(160, 255, 215, 0.28)' },
    },
  };
  // Some of those, moving for longer than the two frames drawn above: more made from them.
  {
    const row = (rows, y, to) => rows.map((r, j) => (j === y ? to(r) : r));
    const flip = (rows) => rows.map((r) => [...r].reverse().join(''));
    // (The aquarium: its fish from one side to the other and back, its bubbles rising all the while.)
    const tank = STANDS.aquarium.frames.map((rows) => rows.map((r) => r.replace(/o/g, 'a')));
    const fish = (rows, x) => rows.map((r, y) => (y === 5 ? `${r.slice(0, x)}ooooo${r.slice(x + 5)}` : y === 4 || y === 6 ? `${r.slice(0, x + 1)}oo${r.slice(x + 3)}` : r));
    Object.assign(STANDS.aquarium, { pace: 460, frames: [1, 3, 5, 7, 9, 7, 5, 3].map((x, i) => fish(tank[i % 2], x)) });
    // (A fire, and the plasma ball's sparks: the two drawn, then each the other way round.)
    const fire = (rows) => rows.map((r, y) => (y === 11 || y === 12 ? `${r.slice(0, 3)}${[...r.slice(3, 9)].reverse().join('')}${r.slice(9)}` : r));
    Object.assign(STANDS.stove, { pace: 240, frames: [...STANDS.stove.frames, ...STANDS.stove.frames.map(fire)] });
    Object.assign(STANDS.plasma, { pace: 300, frames: [...STANDS.plasma.frames, ...STANDS.plasma.frames.map(flip)] });
    // (A pendulum, and the chimes' clapper: through the middle on its way from side to side.)
    const [tick, tock] = HANGS.cuckoo.frames;
    const mid = tick.map((r, y) => ({ 15: '......c.......', 16: '......c.......', 17: '.....oo.......' }[y] || r));
    Object.assign(HANGS.cuckoo, { pace: 420, frames: [tick, mid, tock, mid] });
    const [ding, dong] = CEILINGS.chimes.frames;
    const still = ding.map((r, y) => ({ 11: '..a.a.s.a.a..', 12: '..a.a.w.a.a..', 13: '....a.w.a....', 14: '....a.w.a....' }[y] || r));
    Object.assign(CEILINGS.chimes, { pace: 400, frames: [ding, still, dong, still] });
    // (The UFO's lights: one lit, going along it.)
    const lights = (rows, n) => row(rows, 4, () => `.ksS${[0, 1, 2].map((i) => (i === n ? 'l' : 'L')).join('SSS')}Ssk.`);
    Object.assign(CEILINGS.ufo, { pace: 300, frames: [0, 1, 2, 1].map((n) => lights(CEILINGS.ufo.frames[0], n)) });
    // (A puddle: a drop's ring, then it wider, then the water still a while.)
    const calm = RUGS.puddle.frames[0].map((r) => r.replace(/w/g, 'b'));
    Object.assign(RUGS.puddle, { pace: 420, frames: [...RUGS.puddle.frames, calm, calm] });
  }
  // What's out its window: the weather. Its owner picks one, or it changes by itself (day or night
  // by their own clock, and the hour's weather: weatherNow). Each is the sky through the window (18
  // by 11 of the room's pixels: two panes, the bar between) and, over it, rain or snow falling,
  // clouds or the northern lights drifting by, or stars twinkling.
  const SKY_W = 18;
  const SKY_H = 11;
  const skyRows = (fn) => Array.from({ length: SKY_H }, (_, y) => Array.from({ length: SKY_W }, (_, x) => fn(x, y)).join(''));
  const dotted = (w, h, at, ch) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (at.some(([a, b]) => a === x && b === y) ? ch : '.')).join(''));
  const at = (list, x, y) => list.some(([a, b]) => a === x && b === y);
  const STARS = [[1, 1], [5, 3], [3, 8], [6, 6], [11, 9], [16, 8], [11, 2], [7, 0], [15, 6]];
  const MOON = [[14, 1], [15, 1], [13, 2], [14, 2], [15, 2], [16, 2], [13, 3], [14, 3], [15, 3], [16, 3], [14, 4], [15, 4]];
  const SUN = [[2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [4, 3], [2, 4], [3, 4]];
  const LOW_SUN = [[13, 8], [14, 8], [12, 9], [13, 9], [14, 9], [15, 9], [12, 10], [13, 10], [14, 10], [15, 10]];
  const RAIN_TILE = ['........', '.r......', '.r......', '........', '.....r..', '.....r..', '........', '........'];
  const WEATHER = {
    auto: { label: 'Changes by itself' },
    rain: { label: 'Rain', scene: skyRows(() => 'n'), colors: { n: '#1a2350' }, fx: 'rain', tile: RAIN_TILE, tileColors: { r: '#8fb8ff' } },
    clear: {
      label: 'Clear night', scene: skyRows((x, y) => (at(MOON, x, y) ? (x === 16 || y === 4 ? 'M' : 'm') : at(STARS, x, y) ? 's' : 'n')),
      colors: { n: '#141c44', s: '#9fb0e8', m: '#ffeeb8', M: '#d9c27a' },
      fx: 'twinkle', tile: dotted(SKY_W, SKY_H, [[1, 1], [11, 9], [7, 0], [16, 8]], 't'), tileColors: { t: '#ffffff' },
    },
    snow: {
      label: 'Snow', scene: skyRows((x, y) => (y < 5 ? 'a' : 'b')), colors: { a: '#3a4870', b: '#4a5a84' },
      fx: 'snow', tile: dotted(12, 12, [[2, 1], [8, 4], [5, 7], [10, 9], [1, 10], [6, 0]], 'w'), tileColors: { w: '#ffffff' },
    },
    sunny: {
      label: 'Sunny day', scene: skyRows((x, y) => (at(SUN, x, y) ? 'y' : y < 6 ? 'a' : 'b')), colors: { a: '#72c1ff', b: '#a6dbff', y: '#ffe066' },
      fx: 'drift',
      tile: Array.from({ length: SKY_H }, (_, y) => Array.from({ length: 24 }, (_, x) => ((y === 2 && x >= 9 && x <= 11) || (y === 3 && x >= 7 && x <= 13) || (y === 7 && x >= 19 && x <= 21) || (y === 8 && x >= 17 && x <= 23) ? 'w' : (y === 4 && x >= 8 && x <= 12) || (y === 9 && x >= 18 && x <= 22) ? 'W' : '.')).join('')),
      tileColors: { w: '#ffffff', W: '#dcecff' },
    },
    sunset: {
      label: 'Sunset', scene: skyRows((x, y) => (at(LOW_SUN, x, y) ? 'S' : y < 2 ? 'p' : y < 5 ? 'q' : y < 8 ? 'o' : 'y')),
      colors: { p: '#5a3f8c', q: '#b8578f', o: '#ff7e5f', y: '#ffb36b', S: '#ffe39a' },
      fx: 'drift',
      tile: Array.from({ length: SKY_H }, (_, y) => Array.from({ length: 24 }, (_, x) => ((y === 3 && x >= 2 && x <= 8) || (y === 6 && x >= 14 && x <= 21) ? 'c' : '.')).join('')),
      tileColors: { c: '#8e4f86' },
    },
    storm: {
      label: 'Thunderstorm', perk: true, scene: skyRows(() => 'n'), colors: { n: '#0e1330' },
      fx: 'storm', tile: ['.r....r.', '.r....r.', '...r....', '...r...r', 'r......r', 'r...r...', '....r...', '..r.....'], tileColors: { r: '#a9c4ff' },
    },
    aurora: {
      label: 'Northern lights', perk: true, scene: skyRows((x, y) => (at(STARS, x, y) ? 's' : 'n')), colors: { n: '#0c1330', s: '#8fa3e0' },
      fx: 'aurora',
      tile: Array.from({ length: SKY_H }, (_, y) => Array.from({ length: 36 }, (_, x) => {
        const mid = 4 + Math.round(2 * Math.sin((2 * Math.PI * x) / 36));
        return y === mid - 1 ? 'v' : y === mid ? 'g' : y === mid + 1 ? 'c' : '.';
      }).join('')),
      tileColors: { v: '#b07bff', g: '#5dffa8', c: '#5ee7ff' },
    },
    fog: {
      label: 'Foggy morning', dew: true, scene: skyRows((x, y) => (y < 4 ? 'a' : y < 8 ? 'b' : 'c')), colors: { a: '#9fb0c0', b: '#b3c1ce', c: '#c7d1da' },
      fx: 'drift',
      tile: Array.from({ length: SKY_H }, (_, y) => Array.from({ length: 24 }, (_, x) => ((y === 3 && x >= 1 && x <= 10) || (y === 4 && x >= 3 && x <= 14) || (y === 7 && x >= 12 && x <= 22) || (y === 8 && x >= 10 && x <= 19) ? 'w' : '.')).join('')),
      tileColors: { w: '#e6ecf1' },
    },
    fireflies: {
      label: 'Fireflies', dew: true, scene: ['aaaaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbbbb', 'bbbbbbbbbbbbbbbbbb', 'bbbbbbbbbbbbbbbbbb', 'cccccccccccccccccc',
      'ccccctcccccccccctc', 'ctcctttcccttcccttt', 'tttcttttcttttctttt', 'tttttttttttttttttt'], colors: { a: '#1d2a4a', b: '#26405a', c: '#2f5560', t: '#14261f' },
      fx: 'twinkle', tile: dotted(SKY_W, SKY_H, [[2, 5], [5, 7], [9, 4], [12, 6], [15, 3], [7, 2], [16, 6]], 't'), tileColors: { t: '#eaff7a' },
    },
    rainbow: {
      label: 'Rainbow', dew: true, scene: ['aaaaaaaaaaaaaaaaaa', 'aaaaarrrrrrrraaaaa', 'aaarrroooooorrraaa', 'arroooyyyyyyooorra', 'rroyyyggggggyyyorr', 'royyggbbbbbbggyyor', 'oyggbbccccccbbggyo',
      'yggbccccccccccbggy', 'ygbccccccccccccbgy', 'gbccccccccccccccbg', 'gbccccccccccccccbg'], colors: { a: '#7cc3ff', c: '#a9dbff', r: '#ef6a5a', o: '#f5a04a', y: '#f5d65a', g: '#7ccf6a', b: '#6aa8f0' },
      fx: 'drift', tile: ['........................', '...www..................', '.wwwwwww................', '..WWWWW.................', '........................',
      '...............www......', '.............wwwwwww....', '..............WWWWW.....', '........................', '........................',
      '........................'], tileColors: { w: '#ffffff', W: '#e6f2ff' },
    },
    // (Shooting stars, one after another, across the night.)
    meteors: {
      label: 'Meteor shower', perk: true, scene: ['aaaaaaaaaaaaaaaaaa', 'aaaaaaasaaaaaaaaaa', 'aasaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaasaaaa', 'aaaaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbbbb', 'bbbbbbbbbbsbbbbbbb',
      'bbbbbbbbbbbbbbbbsb', 'bbbbsbbbbbbbbbbbbb', 'bbbbbbbbbbbbbbbbbb', 'bbbbbbbbbbbbbbbbbb'], colors: { a: '#0e0a28', b: '#1c1440', s: '#b8c4ff' },
      fx: 'meteor', tile: ['........................', '........................', '........................', '........................', '.........u..............',
      '........v...............', '.......v................', '......w.................', '........................', '........................',
      '........................', '........................', '........................', '........................', '........................',
      '....................u...', '...................v....', '..................v.....', '.................w......', '........................',
      '........................', '........................'], tileColors: { w: '#ffffff', v: '#c8d4ff', u: '#6a74b0' },
    },
  };

  // The light in its room: daylight, just as it is; a little warmer or cooler; or dimmer (`dim`: the
  // colour it all goes), lit by its windows and what glows in it (lamps, lanterns, an aquarium...),
  // each a pool of light round it (`window`, `glow`: its colour; `reach`: how far it reaches, in the
  // room's pixels). Candlelight flickers; Glow's (`perk`) move (`fx`). (`dew`: one that dew brings,
  // lib/pets.js DEW_ROOM.)
  const LIGHTS = {
    day: { label: 'Daylight' },
    warm: { label: 'Warm', dim: '#ffe4c2' },
    cool: { label: 'Cool', dim: '#d9e5ff' },
    golden: { label: 'Golden hour', dew: true, dim: '#efb184', window: '#fff1d2', glow: '#ffe2b0', reach: 34 },
    lamplit: { label: 'Lamplight', dew: true, dim: '#545878', window: '#8f98c8', glow: '#ffe7bd', reach: 28 },
    moon: { label: 'Moonlight', dew: true, dim: '#4f5d92', window: '#e2ecff', glow: '#c9d6ff', reach: 32 },
    candle: { label: 'Candlelight', dew: true, dim: '#4f3330', window: '#8a6a68', glow: '#ffcc8e', reach: 26, flicker: true },
    neon: { label: 'Neon night', dew: true, dim: '#40306e', window: '#8ff3ff', glow: '#ff9fe8', reach: 28 },
    // (Glow's: the aurora's colours drifting through greens and violets; a disco's going round.)
    aurora: { label: 'Aurora', perk: true, dim: '#3d6270', window: '#c8fff0', glow: '#d8c8ff', reach: 30, fx: 'aurora' },
    disco: { label: 'Disco', perk: true, dim: '#5c3c80', window: '#ffffff', glow: '#ffd8f4', reach: 30, fx: 'disco' },
  };

  const ROOM = { wall: WALLS, floor: FLOORS, rug: RUGS, hang: HANGS, stand: STANDS, ceiling: CEILINGS, sky: WEATHER, light: LIGHTS };
  for (const list of Object.keys(MORE.ROOM || {})) Object.assign(ROOM[list], MORE.ROOM[list]);
  // (Which list each of the room's own picks from: its wallpaper, its floor, the weather out its
  // windows, and its light.)
  const ROOM_SLOTS = { wall: 'wall', floor: 'floor', sky: 'sky', light: 'light' };
  // (A light's swatch: a little room for it to light, its window on the left, a lamp on the right,
  // and a rug.)
  const LIGHT_SWATCH = pixelsSrc([
    'aaaaaaaaaaaa', 'abbbbbaaaaaa', 'abcbcbaayyya', 'abcbcbaaYYYa', 'abbbbbaaamaa', 'aaaaaaaaamaa', 'aaaaaaaaamaa', 'dddddddddmdd',
    'eeeeeeeemmme', 'eeerrrrrreee', 'eerrrrrrrree', 'eeeeeeeeeeee',
  ], { a: '#4b3f73', b: '#8a5a3c', c: '#8fd3ff', y: '#ffd27a', Y: '#e0a84a', m: '#6a6f80', d: '#c89a6a', e: '#a8744c', r: '#e8799f' });

  // Each thing's other colours, three of them, to pick from where it's put (arrange): each a name and
  // the colours it changes (the first its main one, for its swatch), and a `glow` of its own for
  // what glows. A wood's white, black or birch; a pot, a shade, a cushion, a neon tube its own.
  const TINTS = {
    'rug:round': [{ name: 'Blue', a: '#4f7fd0', b: '#8fb6f0' }, { name: 'Sage', a: '#5f9a6a', b: '#a3d0aa' }, { name: 'Gold', a: '#d9a13a', b: '#f3cf7a' }],
    'rug:rect': [{ name: 'Red', a: '#c0463f', b: '#f5a99f' }, { name: 'Green', a: '#3f8a4f', b: '#a9e0b0' }, { name: 'Purple', a: '#6a4fc0', b: '#c3b0f5' }],
    'rug:woven': [{ name: 'Teal', a: '#2f7a7a', c: '#6a2f3f' }, { name: 'Plum', a: '#7a3f6a', c: '#2f5f4f' }, { name: 'Olive', a: '#6a7a2f', c: '#5f2f2f' }],
    'rug:charcoal': [{ name: 'Cream', a: '#d8cbb0', b: '#e8dcc4' }, { name: 'Navy', a: '#2f3f6a', b: '#3f5080' }, { name: 'Forest', a: '#2f4f3a', b: '#3f6a4a' }],
    'rug:magic': [
      { name: 'Rose', a: '#ff9ad6', b: '#ffd27a', c: '#ffd27a', glow: '#ff9ae0' }, { name: 'Emerald', a: '#7aff9a', b: '#7ad6ff', c: '#7ad6ff', glow: '#9affb0' },
      { name: 'Ember', a: '#ffb07a', b: '#ff6f6f', c: '#ff6f6f', glow: '#ffb08a' },
    ],
    'rug:leaf': [{ name: 'Autumn', b: '#d9822f', a: '#a8502f', c: '#c0682f' }, { name: 'Golden', b: '#d9b43a', a: '#a8862a', c: '#c09a2f' }, { name: 'Frost', b: '#8fc0d0', a: '#4f7a8a', c: '#6a9aaa' }],
    'hang:window': [{ name: 'White', b: '#f3efe6', a: '#d8d2c6', c: '#a8a094' }, { name: 'Black', b: '#55555f', a: '#3a3a44', c: '#26262e' }, { name: 'Teal', b: '#4fa49c', a: '#2f7a76', c: '#235a56' }],
    'hang:picture': [
      { name: 'Night', u: '#1a2350', f: '#3a3a44', y: '#ffeeb8', g: '#3f6a5a', G: '#2f4f44' }, { name: 'Sunset', u: '#ff9a6a', f: '#8a5a3c', y: '#ffe066', g: '#8a5a8a', G: '#5a3f6a' },
      { name: 'Sea', u: '#bfe8ff', f: '#f3efe6', y: '#ffffff', g: '#3a7bd5', G: '#2c5fa8' },
    ],
    'hang:clock': [{ name: 'Blue', a: '#3a7bd5' }, { name: 'Green', a: '#3f9e57' }, { name: 'Black', a: '#2f2f38' }],
    'hang:shelf': [{ name: 'White', b: '#ece6da', B: '#c8c0b0' }, { name: 'Black', b: '#4a4a55', B: '#33333b' }, { name: 'Birch', b: '#e0c08a', B: '#b89a60' }],
    'hang:guitar': [{ name: 'Red', b: '#d9483f', B: '#a8302a' }, { name: 'Black', b: '#3a3a44', B: '#26262e' }, { name: 'Blue', b: '#3f7fd0', B: '#2c5fa8' }],
    'hang:darts': [{ name: 'Blue', r: '#3a7bd5', g: '#e8c23a' }, { name: 'Purple', r: '#8a4fc0', g: '#ffd84d' }, { name: 'Grey', r: '#2f2f38', g: '#9aa0b0' }],
    'hang:lights': [
      { name: 'Warm', y: '#fff1c0', Y: '#8a7a5a', p: '#ffd9a0', P: '#8a6a4a', c: '#fff1c0', C: '#8a7a5a', g: '#ffd9a0', G: '#8a6a4a', glow: '#fff1c0' },
      { name: 'Ice', y: '#c8f0ff', Y: '#4a6a7a', p: '#9fd8ff', P: '#3a5a7a', c: '#c8f0ff', C: '#4a6a7a', g: '#9fd8ff', G: '#3a5a7a', glow: '#bfe8ff' },
      { name: 'Candy', y: '#ff6fae', Y: '#7a3a5c', p: '#ffffff', P: '#7a7a8a', c: '#ff6fae', C: '#7a3a5c', g: '#ffffff', G: '#7a7a8a', glow: '#ffc2dc' },
    ],
    'hang:neon': [{ name: 'Blue', p: '#7ad6ff', glow: '#5fc8ff' }, { name: 'Green', p: '#7aff9a', glow: '#5fff8a' }, { name: 'Gold', p: '#ffe07a', glow: '#ffd05f' }],
    'hang:bolt': [{ name: 'Pink', c: '#ff7ad6', glow: '#ff5fc8' }, { name: 'Gold', c: '#ffe07a', glow: '#ffd05f' }, { name: 'Green', c: '#7aff9a', glow: '#5fff8a' }],
    'hang:umbrella': [{ name: 'Red', r: '#e04a4a', R: '#a83434' }, { name: 'Blue', r: '#3a7bd5', R: '#2c5fa8' }, { name: 'Green', r: '#4f9a5a', R: '#3a7a45' }],
    'hang:poster': [{ name: 'Blue', y: '#7fd0ff', p: '#ffd23a' }, { name: 'Pink', y: '#ff5fa8', p: '#7fd0ff' }, { name: 'Light', k: '#f3e6d0', w: '#1d1b26', y: '#e04a4a', p: '#3a7bd5' }],
    'stand:plant': [{ name: 'White pot', o: '#ece6da', O: '#c8c0b0' }, { name: 'Blue pot', o: '#3a7bd5', O: '#2c5fa8' }, { name: 'Black pot', o: '#3a3a44', O: '#26262e' }],
    'stand:lamp': [{ name: 'Mint', y: '#a8f0d8', Y: '#6ac0a8', glow: '#c0ffe8' }, { name: 'Rose', y: '#ffb0c8', Y: '#e07a98', glow: '#ffc8d8' }, { name: 'White', y: '#fffaf0', Y: '#d8d0c0', glow: '#fffaf0' }],
    'stand:bed': [{ name: 'Blue', p: '#4f7fd0', b: '#a8c8f5', P: '#3a5fa8' }, { name: 'Purple', p: '#8a5ac0', b: '#d4c0f0', P: '#6a3fa0' }, { name: 'Yellow', p: '#e0b030', b: '#fbe6a0', P: '#b08a20' }],
    'stand:bedgrey': [{ name: 'Red', p: '#c04a4a', b: '#f0b0a8', P: '#963434' }, { name: 'Orange', p: '#e0863a', b: '#fbd0a0', P: '#b0642a' }, { name: 'Green', p: '#4f8a5a', b: '#b8dcbc', P: '#3a6a44' }],
    'stand:books': [{ name: 'White', B: '#ece6da', d: '#b8b0a4' }, { name: 'Black', B: '#3a3a44', d: '#22222a' }, { name: 'Birch', B: '#d8b07a', d: '#8a6a40' }],
    'stand:desk': [
      { name: 'White', t: '#ece6da', T: '#c8c0b0', D: '#b0a898', d: '#d8d0c0' }, { name: 'Black', t: '#4a4a55', T: '#33333b', D: '#26262e', d: '#3a3a44' },
      { name: 'Birch', t: '#e0c08a', T: '#b89a60', D: '#a08048', d: '#c8a870' },
    ],
    'stand:armchair': [{ name: 'Red', a: '#a8443f', b: '#c05a52', c: '#86342f' }, { name: 'Green', a: '#4f8a5a', b: '#62a06c', c: '#3a6a44' }, { name: 'Mustard', a: '#c8a03a', b: '#dab452', c: '#a0802a' }],
    'stand:aquarium': [{ name: 'Tropical', a: '#4fd0c0', y: '#f0d890', glow: '#8ff0e0' }, { name: 'Deep', a: '#2f5fa8', m: '#3a3a44', glow: '#6a9aff' }, { name: 'Pond', a: '#6aa86a', y: '#8a6a4a', glow: '#a8e0a8' }],
    'stand:lava': [{ name: 'Red', l: '#ff5f5f', o: '#ffd84d', glow: '#ff8a8a' }, { name: 'Green', l: '#3fd0a0', o: '#ffffff', glow: '#8affd8' }, { name: 'Blue', l: '#3a7bd5', o: '#ff6fae', glow: '#8ab8ff' }],
    'stand:arcade': [
      { name: 'Red', a: '#6a2424', A: '#843434', m: '#ffd84d', M: '#fff3b0' }, { name: 'Blue', a: '#22346a', A: '#2f4384', m: '#7fe3ff', M: '#d8f6ff' },
      { name: 'White', a: '#c8c4bc', A: '#e0dcd4', m: '#ff5fa8', M: '#ffd0e6' },
    ],
    'stand:barrel': [{ name: 'Dark', b: '#6b4a32', d: '#4e321d', B: '#33200f' }, { name: 'Blue', b: '#3a6fc0', d: '#2c56a0', B: '#1f3a70' }, { name: 'Green', b: '#4f8a5a', d: '#3a6a44', B: '#24442b' }],
    'stand:records': [
      { name: 'White', t: '#ece6da', T: '#c8c0b0', D: '#b0a898', d: '#d8d0c0' }, { name: 'Black', t: '#4a4a55', T: '#33333b', D: '#26262e', d: '#3a3a44' },
      { name: 'Teal', t: '#3a8a86', T: '#2a6662', D: '#245854', d: '#307874' },
    ],
    'stand:terrarium': [{ name: 'Sunny', p: '#ffd84d', T: '#3a3a44', s: '#2f2f38' }, { name: 'Blue', p: '#7fd0ff', m: '#3a6a8a' }, { name: 'Autumn', p: '#ff6f4f', g: '#d0a03a', G: '#a87a2a' }],
    'ceiling:pendant': [{ name: 'Red', b: '#c04a4a', a: '#8a2f2f', c: '#6a2424' }, { name: 'Black', b: '#3f3f4a', a: '#2a2a33', c: '#1d1d24' }, { name: 'White', b: '#ece6da', a: '#c8c0b0', c: '#a8a090' }],
    'ceiling:hangplant': [{ name: 'White pot', o: '#ece6da', O: '#c8c0b0' }, { name: 'Blue pot', o: '#3a7bd5', O: '#2c5fa8' }, { name: 'Black pot', o: '#3a3a44', O: '#26262e' }],
    'ceiling:lantern': [{ name: 'White', r: '#f3eee4', R: '#d8d0c0', glow: '#fff1d0' }, { name: 'Blue', r: '#4f7fd0', R: '#3a5fa8', glow: '#9ac0ff' }, { name: 'Yellow', r: '#ffd23a', R: '#e0a82a', glow: '#ffe08a' }],
    'ceiling:disco': [
      { name: 'Gold', a: '#ffe9a8', b: '#e0c070', A: '#c8a050', B: '#a08030', glow: '#ffe9a8' }, { name: 'Rose', a: '#ffd0e4', b: '#e8a0c0', A: '#c88aa8', B: '#a06888', glow: '#ffc8e0' },
      { name: 'Night', a: '#9aa3b2', b: '#6f7888', A: '#4f5868', B: '#3a4252', glow: '#a8c8ff' },
    ],
    'ceiling:mobile': [{ name: 'Pastel', y: '#ffb0c8', Y: '#ffe0ec', m: '#c8f0ff', glow: '#ffd0e0' }, { name: 'Ocean', y: '#7fd0ff', Y: '#d0f0ff', m: '#ffffff', glow: '#a8e0ff' }, { name: 'Sunset', y: '#ff9a3d', Y: '#ffd8a8', m: '#ffe066', glow: '#ffc890' }],
    'ceiling:raincloud': [{ name: 'Storm', w: '#8a93a3', W: '#6a7383', b: '#9fd8ff' }, { name: 'Sunset', w: '#ffd8c0', W: '#f0b090', b: '#ffe9a8' }, { name: 'Candy', w: '#ffd8ea', W: '#f0aed0', b: '#ff8fd6' }],
    'stand:plasma': [{ name: 'Blue', p: '#6ac8ff', P: '#c8ecff', glow: '#7ac8ff' }, { name: 'Green', p: '#6aff9a', P: '#c8ffd8', glow: '#7aff9a' }, { name: 'Red', p: '#ff6a6a', P: '#ffc8c8', glow: '#ff7a7a' }],
    'stand:jukebox': [{ name: 'Black', t: '#26262e', T: '#16161c' }, { name: 'White', t: '#e8e2d6', T: '#c8c0b0' }, { name: 'Teal', t: '#2f6a6a', T: '#1f4a4a' }],
    'hang:moonlamp': [{ name: 'Blue', m: '#dbe8ff', M: '#b8ccf0', c: '#a8bce6', glow: '#c8dcff' }, { name: 'Pink', m: '#ffe0ee', M: '#f2c0d8', c: '#e6aac8', glow: '#ffc8e4' }, { name: 'Harvest', m: '#ffd29a', M: '#f0b070', c: '#d89a5a', glow: '#ffc07a' }],
    'ceiling:ufo': [{ name: 'Pink', l: '#ff8ad8', L: '#6a2a5a', q: 'rgba(255, 160, 220, 0.28)', glow: '#ff9ae0' }, { name: 'Gold', l: '#ffd84d', L: '#6a5a2a', q: 'rgba(255, 230, 150, 0.28)', glow: '#ffe07a' }, { name: 'Red', l: '#ff6a5a', L: '#6a2a2a', q: 'rgba(255, 150, 140, 0.28)', glow: '#ff7a6a' }],
    'stand:boots': [{ name: 'Red', y: '#e04a4a', Y: '#ff9a9a', r: '#a83434' }, { name: 'Navy', y: '#34508a', Y: '#7090c8', r: '#22355f' }, { name: 'Green', y: '#4f9a5a', Y: '#9ad49e', r: '#3a7a45' }],
    'stand:cactus': [{ name: 'Blue pot', o: '#3a7bd5', O: '#2c5fa8' }, { name: 'White pot', o: '#ece6da', O: '#c8c0b0' }, { name: 'Black pot', o: '#3a3a44', O: '#26262e' }],
    'stand:stove': [{ name: 'Red', i: '#8a2a24', I: '#b8443a', h: '#5a1a16', p: '#5a1a16' }, { name: 'Green', i: '#2f5a3a', I: '#4f8a5a', h: '#1f3a28', p: '#1f3a28' }, { name: 'Cream', i: '#d8cbb0', I: '#f0e6d0', h: '#a89a80', p: '#a89a80' }],
    'stand:telescope': [{ name: 'Silver', b: '#9aa3b2', B: '#dfe5ee' }, { name: 'Black', b: '#2f2f38', B: '#5a5a66' }, { name: 'White', b: '#e8e4dc', B: '#ffffff' }],
    'stand:piano': [{ name: 'White', b: '#e6e2da', B: '#ffffff' }, { name: 'Wood', b: '#6b4a32', B: '#8a5f3d' }, { name: 'Red', b: '#7a2424', B: '#a83a3a' }],
    'hang:mirror': [{ name: 'Silver', f: '#b8c0cc' }, { name: 'Black', f: '#2f2f38' }, { name: 'Wood', f: '#8a5c3a' }],
    'hang:map': [{ name: 'Old', s: '#e8d8b0', g: '#b89a60', G: '#8a6a40', f: '#5e3f2c' }, { name: 'Night', s: '#1f2c5a', g: '#3f7a8a', G: '#2a5a6a', f: '#3a3a44' }, { name: 'Bright', s: '#4a8ae0', g: '#f2e2b0', G: '#d8c08a', f: '#f2f2f2' }],
    'hang:rainbow': [{ name: 'Pastel', r: '#f5a9b8', o: '#f9c99a', y: '#f9e9a0', g: '#b0e0b0', b: '#a9c9f5', p: '#d0b8f0' }, { name: 'Sunset', r: '#ff6f4f', o: '#ff9a5a', y: '#ffc46a', g: '#e8789a', b: '#b05a9a', p: '#6a3f8a' }, { name: 'Silver', r: '#f2f2f5', o: '#d8dae0', y: '#bfc2cc', g: '#a5a9b5', b: '#8c90a0', p: '#73788a' }],
    'hang:cuckoo': [{ name: 'White', h: '#ece6da', r: '#a8a094', R: '#c8c0b0' }, { name: 'Black', h: '#3a3a44', r: '#26262e', R: '#2f2f38' }, { name: 'Red', h: '#b84040', r: '#7a2424', R: '#9a3030' }],
    'ceiling:chimes': [{ name: 'Gold', a: '#f3cf7a', A: '#d9a13a' }, { name: 'Copper', a: '#e0956a', A: '#b06a40' }, { name: 'Glass', a: '#bfe8ff', A: '#7fc0e8', w: '#7fc0e8' }],
    'ceiling:chandelier': [{ name: 'Silver', g: '#b8c0cc' }, { name: 'Black', g: '#2f2f38' }, { name: 'Crystal', g: '#cfe8f5', d: '#ffffff' }],
    'rug:puddle': [{ name: 'Muddy', b: '#8a6a4a', B: '#6e5236', w: '#b09070' }, { name: 'Night', b: '#2f3f6a', B: '#22305a', w: '#5a6aa0', W: '#c8d0f0' }, { name: 'Teal', b: '#3fa39a', B: '#2f857c', w: '#8fdcd2' }],
    'rug:persian': [{ name: 'Navy', a: '#1f2f55', b: '#8a2a2a', e: '#2f4070' }, { name: 'Green', a: '#2f5a3a', b: '#5a2a2a', e: '#3f6a4a' }, { name: 'Gold', a: '#c08a2a', b: '#3a2a5a', e: '#d09a3a', c: '#f2e2c0', d: '#3a2a5a' }],
  };
  Object.assign(TINTS, MORE.TINTS || {});
  // (One of its other colours, if it has it: `tint` 1 to 3. Its main colour, for a swatch: the
  // first that its other colours change.)
  const tintOf = (list, key, tint) => (tint && TINTS[`${list}:${key}`] && TINTS[`${list}:${key}`][tint - 1]) || null;
  const tintsOf = (list, key) => (TINTS[`${list}:${key}`] || []).length;
  function tintMain(list, key, tint) {
    const all = TINTS[`${list}:${key}`];
    if (!all) return '';
    const main = Object.keys(all[0]).find((k) => k.length === 1);
    if (tint) return all[tint - 1][main];
    return ROOM[list][key].window ? WINDOW_COLORS[main] : ROOM[list][key].colors[main];
  }

  // Its things, each where its owner's put it (lib/pets.js keeps them): `x` from one side to the
  // other (0 to 1: as far left as it goes, to as far right), `y` in the room's pixels from its top:
  // the top of what's on the wall or hanging from the ceiling (on a cord that long), the bottom of a
  // rug or of what stands on the floor (as far back as the skirting, to the front). `size`: three
  // quarters as big, to half as big again. `flip`: facing the other way.
  const THING_LISTS = ['stand', 'hang', 'ceiling', 'rug'];
  const THINGS_MAX = ROOM_TIERS[ROOM_TIERS.length - 1].things;

  // The window (its weather in its panes: paintSky).
  const WINDOW_ROWS = outlined(['aaaaaaaaaaaaaaaaaaaa', ...Array(5).fill('a........aa........a'), 'aaaaaaaaaaaaaaaaaaaa', ...Array(5).fill('a........aa........a'), 'aaaaaaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbbbbbb', '.cccccccccccccccccc.']);
  const WINDOW_COLORS = { k: '#2a1f33', a: '#8a5a3c', b: '#b07a52', c: '#5e3f2c' };
  const WINDOW = pixelsSrc(WINDOW_ROWS, WINDOW_COLORS);
  // (To pick it: blue sky in its panes.)
  const WINDOW_SWATCH_ROWS = WINDOW_ROWS.map((r, y) => (y >= 2 && y <= 12 ? r.slice(0, 2) + r.slice(2, 20).replace(/\./g, 'u') + r.slice(20) : r));
  const WINDOW_SWATCH = pixelsSrc(WINDOW_SWATCH_ROWS, { ...WINDOW_COLORS, u: '#8fd3ff' });
  const BASEBOARD = pixelsSrc(['aaaaaaaa', 'bbbbbbbb', 'cccccccc'], { a: '#c89a6a', b: '#8a5c3a', c: '#5e3f2c' });

  // A clock's hands, saying the time (the one looking's, as its window's weather is): its face's
  // hands taken off, and drawn again from its middle, the minute hand longer, as far as its face goes.
  function clockHands(rows, h, d = new Date()) {
    const g = rows.map((r) => [...r.replace(new RegExp(h.ink, 'g'), h.face)]);
    const hand = (turn, len) => {
      for (let r = 0.5; r <= len; r += 0.5) {
        const x = Math.round(h.x + Math.sin(turn * 2 * Math.PI) * r);
        const y = Math.round(h.y - Math.cos(turn * 2 * Math.PI) * r);
        if (g[y] && g[y][x] === h.face) g[y][x] = h.ink;
      }
    };
    const m = d.getMinutes();
    hand(m / 60, h.minute);
    hand(((d.getHours() % 12) + m / 60) / 12, h.hour);
    g[h.y][h.x] = h.ink;
    return g.map((r) => r.join(''));
  }
  const handsStamp = (d = new Date()) => `${d.getHours()}:${d.getMinutes()}`;

  const thingSrc = new Map();
  // A thing's picture (its frames side by side), and how big it is, in the room's pixels (`rows`: its
  // first frame's, to tell where it's drawn and where there's nothing). `tint`: in one of its other
  // colours (TINTS).
  function thingOf(list, key, tint = 0) {
    const pal = tintOf(list, key, tint);
    const id = `${list}:${key}:${pal ? tint : 0}`;
    const t0 = ROOM[list] && ROOM[list][key];
    const stamp = t0 && t0.hands ? handsStamp() : '';
    if (!thingSrc.has(id) || (stamp && (thingSrc.get(id) || {}).stamp !== stamp)) {
      const t = ROOM[list][key];
      if (t && t.window) {
        const src = pal ? pixelsSrc(WINDOW_ROWS, { ...WINDOW_COLORS, ...pal }) : WINDOW;
        const still = pal ? pixelsSrc(WINDOW_SWATCH_ROWS, { ...WINDOW_COLORS, ...pal, u: '#8fd3ff' }) : WINDOW_SWATCH;
        thingSrc.set(id, { src, still, w: WINDOW_ROWS[0].length, h: WINDOW_ROWS.length, frames: 1, rows: null });
      } else if (!t || (!t.rows && !t.frames && !t.tile)) {
        thingSrc.set(id, null);
      } else if (t.tile) {
        const twinkle = t.twinkle ? t.tile.map((r) => r.replace(new RegExp(`[^${t.twinkle}]`, 'g'), '.')) : null;
        thingSrc.set(id, { src: pixelsSrc(t.tile, t.colors), twinkle: twinkle && pixelsSrc(twinkle, t.colors), w: t.tile[0].length, h: t.tile.length });
      } else {
        const frames = (t.frames || [t.rows]).map((f) => (t.hands ? clockHands(f, t.hands) : f)).map((f) => (t.bare ? f : outlined(f)));
        const colors = { k: '#2a1f33', ...t.colors, ...(pal || {}) };
        const fw = frames[0][0].length;
        const svg = (rects) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fw * frames.length} ${frames[0].length}" shape-rendering="crispEdges">${rects}</svg>`)}`;
        const src = svg(frames.map((f, i) => rectsOf(f, colors, i * fw)).join(''));
        const still = frames.length > 1 ? pixelsSrc(frames[0], colors) : src;
        // (What in it gives its light, if that's not all of it (`emit`): the rest left out. That's
        // what glows, not the whole of it: a lamp's shade, not its stand.)
        const not = t.emit && new RegExp(`[^${t.emit}]`, 'g');
        const emits = not ? svg(frames.map((f, i) => rectsOf(f.map((r) => r.replace(not, '.')), colors, i * fw)).join('')) : null;
        // (A mirror: its glass (`glass`), where its room's pet shows as it passes (petLife's reflect),
        // as a mask; the middle of the glass, from its top; and its shine (`sheen`), over that.)
        const only = (letters) => frames[0].map((r) => r.replace(new RegExp(`[^${letters}]`, 'g'), '.'));
        const glassRows = t.glass ? only(t.glass) : null;
        const lit = glassRows ? glassRows.map((r, i) => (/[^.]/.test(r) ? i : -1)).filter((i) => i >= 0) : [];
        const glass = glassRows ? svg(rectsOf(glassRows, Object.fromEntries([...t.glass].map((c) => [c, '#fff'])), 0)) : null;
        const sheen = t.sheen ? svg(rectsOf(only(t.sheen), colors, 0)) : null;
        const glassY = lit.length ? (lit[0] + lit[lit.length - 1] + 1) / 2 : 0;
        thingSrc.set(id, { src, still, emits, glass, sheen, glassY, w: fw, h: frames[0].length, frames: frames.length, pace: t.pace || 650, rows: frames[0], stamp });
      }
    }
    return thingSrc.get(id);
  }

  // (Something that moves: its frames one after another, each for its `pace`. style.css: pr-frames.)
  function framesOn(n, art) {
    n.classList.toggle('pr-frames', art.frames > 1);
    if (art.frames > 1) {
      n.style.setProperty('--frames', String(art.frames));
      n.style.setProperty('--frames-ms', `${art.frames * art.pace}ms`);
    }
  }

  const skySrc = new Map();
  function skyOf(key) {
    if (!skySrc.has(key)) {
      const t = WEATHER[key];
      skySrc.set(key, t && t.scene ? {
        scene: pixelsSrc(t.scene, t.colors), fx: t.tile ? pixelsSrc(t.tile, t.tileColors) : null,
        fw: t.tile ? t.tile[0].length : 0, fh: t.tile ? t.tile.length : 0, anim: t.fx || '',
      } : null);
    }
    return skySrc.get(key);
  }

  // "Changes by itself": the hour's weather where its owner is, the same all that hour. Day or night
  // by their clock, a sunset in the evening, rain often (it's Rainlit), and snow only in winter
  // (December to February: north of the equator, where most are).
  function weatherNow(d = new Date()) {
    const h = d.getHours();
    const winter = [11, 0, 1].includes(d.getMonth());
    const day = Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 86_400_000);
    const r = (Math.imul((d.getFullYear() % 100) * 10_000 + day * 24 + h + 1, 2654435761) >>> 0) / 4294967296;
    if (h >= 18 && h < 20) return r < 0.6 ? 'sunset' : 'rain';
    if (h >= 7 && h < 18) return r < (winter ? 0.35 : 0.6) ? 'sunny' : r < (winter ? 0.7 : 1) ? 'rain' : 'snow';
    return r < (winter ? 0.4 : 0.55) ? 'clear' : r < (winter ? 0.75 : 1) ? 'rain' : 'snow';
  }

  // The window's weather: the sky in its panes, and what falls or drifts across it.
  function paintSky(win, key) {
    const k = key === 'auto' || !(WEATHER[key] && WEATHER[key].scene) ? weatherNow() : key;
    if (win.dataset.weather === k) return;
    const s = skyOf(k);
    win.dataset.weather = k;
    win.dataset.fx = s.anim;
    win.style.setProperty('--sky', `url("${s.scene}")`);
    win.style.setProperty('--fx', s.fx ? `url("${s.fx}")` : 'none');
    win.style.setProperty('--fx-w', String(s.fw || 1));
    win.style.setProperty('--fx-h', String(s.fh || 1));
  }

  // A room's pixel: as big as its pet's (a pet is 22 of them across), by how wide the view of the
  // room is (the room itself may be wider than the view: its tier's columns of them).
  const roomPx = (el) => Math.round(clampTo(((el.prView || el).clientWidth || 480) * 0.24, 88, 132) / 22);
  const isThing = (t) => Boolean(t && THING_LISTS.includes(t.list) && Object.hasOwn(ROOM[t.list], t.key) && t.key !== 'none');
  // (A room from before things could be moved, or none yet: its window, something on the wall, a rug
  // and a thing in each corner, where they were (lib/pets.js says the same).)
  function legacyThings(room) {
    const of = (slot, list, d) => (room && typeof room[slot] === 'string' && Object.hasOwn(ROOM[list], room[slot]) ? room[slot] : d);
    const out = (key) => (STANDS[key] && STANDS[key].out) || 0;
    const left = of('left', 'stand', 'plant');
    const right = of('right', 'stand', 'bed');
    return [
      { list: 'hang', key: 'window', x: 0.1, y: 3 }, { list: 'hang', key: of('hang', 'hang', 'none'), x: 0.5, y: 5 }, { list: 'rug', key: of('rug', 'rug', 'round'), x: 0.5, y: 40 },
      { list: 'stand', key: left, x: 0.04, y: 29 + out(left) }, { list: 'stand', key: right, x: 0.96, y: 29 + out(right) },
    ].filter(isThing);
  }
  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const roomOf = (room) => {
    const r = { ...ROOM_DEFAULT };
    for (const [slot, list] of Object.entries(ROOM_SLOTS)) if (room && ROOM[list][room[slot]]) r[slot] = room[slot];
    r.tier = tierOf(room && room.tier);
    r.geo = geoOf(r.tier);
    r.things = (room && Array.isArray(room.things) ? room.things : legacyThings(room)).filter(isThing).slice(0, r.geo.things + 1).map((t) => {
      const [y0, y1] = thingY(t.list, r.geo);
      return {
        list: t.list, key: t.key, x: clampTo(num(t.x, 0.5), 0, 1), y: clampTo(Math.round(num(t.y, y0)), y0, y1), size: clampTo(num(t.size, 1), 0.75, 1.5), flip: t.flip === true,
        tint: clampTo(Math.round(num(t.tint, 0)), 0, tintsOf(t.list, t.key)), ...(t.tried ? { tried: true } : {}),
      };
    });
    return r;
  };

  // Where a thing is in its room, in the room's pixels: how big it's drawn, its top (all of it in
  // the room: on the wall, or above the skirting for what hangs from the ceiling, or on the floor),
  // and how far forward it is (`depth`: where it stands, for what's on the floor; a pet bed's a
  // little further back, so its pet's in front of it, lying in it).
  function spotOf(t, geo = ROOM_TIERS[0]) {
    const art = thingOf(t.list, t.key);
    const w = art.w * t.size;
    const h = art.h * t.size;
    const top = t.list === 'hang' || t.list === 'ceiling' ? clampTo(t.y, 0, Math.max(0, thingY(t.list, geo)[1] - h))
      : clampTo(t.y, t.list === 'rug' ? Math.min(geo.rows, geo.wall + 2 + h) : Math.max(geo.wall + 3, h), geo.rows) - h;
    return { w, h, top, depth: top + h - (ROOM[t.list][t.key].nap ? 3 * t.size : 0) };
  }
  // (Where its left side is, in the room's pixels, `x` of the way along the room beside it.)
  const leftOf = (t, s, P, W) => t.x * Math.max(0, W / P - s.w);
  function placeThing(n) {
    const t = n.prThing;
    const s = spotOf(t, geoIn(n));
    n.style.setProperty('--x', String(t.x));
    n.style.setProperty('--w', String(s.w));
    n.style.setProperty('--h', String(s.h));
    n.style.setProperty('--t', String(s.top));
    n.style.setProperty('--s', String(t.size));
    n.classList.toggle('pr-flip', t.flip);
    // (What stands on the floor: in front of what's behind it, and its pet too: petLife's depth.)
    if (t.list === 'stand') n.style.zIndex = String(10 + Math.round(s.depth * 10));
    const room = n.closest('.pr-room');
    if (room) relight(room); // (its light goes where it goes)
  }

  // Its light (LIGHTS): a layer over everything in the room, its pet too, that each pixel's
  // multiplied by: `dim` all over, and lighter in a pool round each window and whatever glows, where
  // each is (as .pr-thing's placed: --x of the way across beside it, its middle, `lightY` of the way
  // down it, its own pixels' size) so it moves with it, and stays put as the room's drawn bigger or
  // smaller.
  function relight(el) {
    const r = el.prRoom;
    const L = r && LIGHTS[r.light];
    let layer = el.querySelector(':scope > .pr-light');
    if (!L || !L.dim) {
      if (layer) layer.remove();
      return;
    }
    if (!layer) {
      layer = document.createElement('i');
      layer.className = 'pr-light';
      layer.setAttribute('aria-hidden', 'true');
    }
    if (!layer.isConnected) el.append(layer);
    layer.classList.toggle('pr-candle', Boolean(L.flicker));
    layer.dataset.fx = L.fx || '';
    const pools = [];
    for (const n of el.querySelectorAll('.pr-thing')) {
      const t = n.prThing;
      const info = t && ROOM[t.list][t.key];
      if (!info) continue;
      const color = info.window ? L.window : (tintOf(t.list, t.key, t.tint) || {}).glow || info.glow ? L.glow : '';
      if (!color) continue;
      const s = spotOf(t, r.geo);
      const x = `calc((100% - var(--px) * ${s.w}) * ${t.x} + var(--px) * ${s.w / 2})`;
      const y = `calc(var(--px) * ${s.top + s.h * (info.lightY ?? (info.window ? 0.42 : 0.5))})`;
      const reach = L.reach * (info.window ? 1.15 : 1) * Math.sqrt(t.size);
      pools.push(`radial-gradient(circle calc(var(--px) * ${reach.toFixed(2)}) at ${x} ${y}, ${color}, ${color} 18%, transparent)`);
    }
    layer.style.background = [...pools, L.dim].join(', ');
  }
  function thingNode(t, i, sky, geo = ROOM_TIERS[0]) {
    const info = ROOM[t.list][t.key];
    const n = document.createElement('i');
    n.className = `pr-thing pr-${t.list} pr-${t.key}`;
    n.dataset.i = String(i);
    n.prThing = t;
    n.prGeo = geo;
    paintThing(n);
    if (info.window) paintSky(n, sky);
    if (info.flicker) n.classList.add('pr-flicker');
    if (t.tried) n.classList.add('pr-tried');
    placeThing(n);
    return n;
  }
  // (Its picture, in its colours, and its glow.)
  function paintThing(n) {
    const t = n.prThing;
    const info = ROOM[t.list][t.key];
    const art = thingOf(t.list, t.key, t.tint);
    if (info.window) {
      n.classList.add('pr-window');
      n.style.setProperty('--frame', `url("${art.src}")`);
    } else {
      n.style.backgroundImage = `url("${art.src}")`;
      framesOn(n, art);
    }
    const glow = (tintOf(t.list, t.key, t.tint) || {}).glow || info.glow;
    n.classList.toggle('pr-glow', Boolean(glow));
    if (glow) n.style.setProperty('--glow', glow);
    // (Only what gives its light glows, if that's not all of it: drawn again over it, glowing.)
    n.classList.toggle('pr-emit', Boolean(glow && art.emits));
    if (glow && art.emits) n.style.setProperty('--emit', `url("${art.emits}")`);
    // (A mirror: its glass, where its pet's copy goes (petLife's reflect), and its shine over it.)
    n.classList.toggle('pr-reflects', Boolean(art.glass));
    if (art.glass && !n.querySelector(':scope > .pr-reflect')) {
      n.style.setProperty('--glass', `url("${art.glass}")`);
      const glass = document.createElement('i');
      glass.className = 'pr-reflect';
      const inside = document.createElement('i');
      inside.className = 'pr-reflect-in';
      glass.append(inside);
      const sheen = document.createElement('i');
      sheen.className = 'pr-sheen';
      if (art.sheen) sheen.style.backgroundImage = `url("${art.sheen}")`;
      n.append(glass, sheen);
    }
    const room = n.closest('.pr-room');
    if (room) relight(room);
  }

  // Furnishing a room (`room`: what's in it, as lib/pets.js keeps it; `tried`: one more thing in it,
  // to see, not its own yet). Its wallpaper, floor and skirting, then its things: on the wall (its
  // windows, with the weather in them), hanging from the ceiling, rugs, and what stands on the
  // floor, nearer the front over what's further back.
  // The view of a room: the room's twice as wide as it (and as tall as it), so you look round it:
  // dragging it along (a finger, or the mouse), the wheel sideways (or with shift), the arrows at
  // its edges. "Whole room" shows all of it at once, smaller. The room's element becomes the
  // view's child (the view takes its place and its margins), and anything of the room's that isn't
  // the room (the dew count, boosts, "pick a pet") goes up to the view. It opens on the middle
  // (where an older room's things are).
  function roomView(el) {
    if (el.prView) return el.prView;
    const view = document.createElement('div');
    view.className = 'pr-view';
    // (The room scrolls inside a box of its own, so the arrows and the rest stay put at the edges.)
    const sc = document.createElement('div');
    sc.className = 'pr-scroll';
    el.replaceWith(view);
    view.append(sc);
    sc.append(el);
    for (const n of el.querySelectorAll(':scope > .pet-room-empty, :scope > .pet-dew, :scope > .dew-boosts')) view.append(n);
    el.prView = view;
    view.prScroll = sc;
    const arrow = (dir) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pr-pan pr-pan-${dir}`;
      b.title = dir === 'left' ? 'Further left' : 'Further right';
      b.setAttribute('aria-label', b.title);
      b.innerHTML = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dir === 'left' ? 'M12 4 6 10l6 6' : 'm8 4 6 6-6 6'}"/></svg>`;
      b.addEventListener('click', () => {
        const from = sc.scrollLeft;
        const want = clampTo(from + (dir === 'left' ? -0.6 : 0.6) * sc.clientWidth, 0, Math.max(0, sc.scrollWidth - sc.clientWidth));
        const t0 = performance.now();
        const glide = (t) => {
          const k = Math.min(1, (t - t0) / 240);
          pan.to(from + (want - from) * (1 - (1 - k) ** 3));
          if (k < 1) requestAnimationFrame(glide);
        };
        requestAnimationFrame(glide);
      });
      return b;
    };
    const whole = document.createElement('button');
    whole.type = 'button';
    whole.className = 'pr-whole';
    whole.addEventListener('click', () => pan.fit(!view.classList.contains('pr-fit'), true));
    // (Whole, or closer: as it was last left, on this device. Doing it up has its own (whole to
    // watch its pet, and closer to do it up, say): as it was last left doing it up, or till it's
    // been picked there, as the room's looked at.)
    const KEEP = { look: 'rainlit.roomWhole', doing: 'rainlit.roomWholeDecor' };
    const doing = () => el.classList.contains('pr-arranging');
    const wantsWhole = () => {
      try {
        return ((doing() && localStorage.getItem(KEEP.doing)) || localStorage.getItem(KEEP.look)) === 'on';
      } catch { return false; }
    };
    const pan = {
      // (Where it's looking, 0 to 1 along the room, kept across its being drawn again.)
      at: 0.5,
      settle() {
        const most = sc.scrollWidth - sc.clientWidth;
        sc.scrollLeft = view.classList.contains('pr-fit') ? 0 : pan.at * most;
        pan.edges();
      },
      edges() {
        const most = sc.scrollWidth - sc.clientWidth;
        const fit = view.classList.contains('pr-fit');
        view.classList.toggle('pr-wide', fit || most > 2);
        view.classList.toggle('pr-more-left', !fit && sc.scrollLeft > 2);
        view.classList.toggle('pr-more-right', !fit && sc.scrollLeft < most - 2);
        whole.textContent = fit ? 'Closer' : 'Whole room';
        whole.title = fit ? 'Back to looking round the room' : 'See the whole room at once';
      },
      to(left, byHand = true) {
        const most = Math.max(0, sc.scrollWidth - sc.clientWidth);
        sc.scrollLeft = clampTo(left, 0, most);
        pan.at = most ? sc.scrollLeft / most : 0.5;
        if (byHand) pan.handAt = Date.now();
        pan.edges();
      },
      // (Its pet near an edge of the view, or past it: the view glides to keep it in sight. Not for
      // a few seconds after you've looked round yourself, nor doing the room up, nor seeing it whole.)
      handAt: 0,
      // (The room drawn, or done being done up: whole again if that's how it was left, and it's a
      // room worth it (wider than the view).)
      apply() {
        // (Its own width, not what's scrolled: drawn whole, that's no wider than the view.)
        const roomW = el.prRoom ? roomPx(el) * el.prRoom.geo.cols : sc.scrollWidth;
        pan.fit(wantsWhole() && roomW > sc.clientWidth + 2);
      },
      follow() {
        const pet = el.hpPet && el.hpPet.node;
        if (!pet || !pet.isConnected || drag || view.classList.contains('pr-fit') || el.classList.contains('pr-arranging') || Date.now() - pan.handAt < 5000) return;
        const m = /translate\(([-\d.]+)px/.exec(pet.style.transform);
        if (!m) return;
        const mid = Number(m[1]) + pet.offsetWidth / 2;
        const w = sc.clientWidth;
        const seen = mid - sc.scrollLeft;
        if (seen > w * 0.2 && seen < w * 0.8) return;
        const most = Math.max(0, sc.scrollWidth - w);
        const want = clampTo(mid - w / 2, 0, most);
        const step = (want - sc.scrollLeft) * 0.12;
        if (Math.abs(step) < 0.5) return;
        pan.to(sc.scrollLeft + step, false);
      },
      by(part) {
        pan.to(sc.scrollLeft + part * sc.clientWidth);
      },
      // (Whole room, or closer. `keep`: chosen, so it's remembered; otherwise, as when the room's
      // done up, just for now.)
      fit(on, keep = false) {
        on = Boolean(on);
        if (keep) try { localStorage.setItem(doing() ? KEEP.doing : KEEP.look, on ? 'on' : 'off'); } catch {}
        // (Its size worked out again even when it was whole already: another room (visiting one
        // pet, then another's, smaller) or another width kept the last one's, and was drawn at
        // that: half a room, and half blank (Imbruski's report).)
        const was = view.classList.contains('pr-fit');
        const fitWas = view.style.getPropertyValue('--fit');
        view.classList.toggle('pr-fit', on);
        view.style.setProperty('--fit', on ? String(sc.clientWidth / (roomPx(el) * el.prRoom.geo.cols)) : '1');
        if (was === on && view.style.getPropertyValue('--fit') === fitWas) return;
        pan.settle();
        if (el.hpPet) el.hpPet.refit();
        if (el.prArrange) el.prArrange.drawn(!on); // (doing it up: the bar over what's picked out, placed again; closer, the view on it)
        pan.edges();
      },
    };
    view.prPan = pan;
    view.append(arrow('left'), arrow('right'), whole);
    const following = setInterval(() => {
      if (!view.isConnected) return clearInterval(following);
      pan.follow();
    }, 60);
    // (Dragged along, when its things aren't being dragged about: not a click on its pet, then.)
    let drag = null;
    view.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || el.classList.contains('pr-arranging') || view.classList.contains('pr-fit') || e.target.closest('.pr-pan, .pr-whole, .pet-dew, .dew-boosts, .dew-rainbow')) return;
      drag = { id: e.pointerId, x: e.clientX, left: sc.scrollLeft, moved: false };
    });
    view.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        try { view.setPointerCapture(e.pointerId); } catch {}
        view.classList.add('pr-panning');
      }
      pan.to(drag.left - dx);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved;
      drag = null;
      view.classList.remove('pr-panning');
      if (moved) view.prPanned = Date.now();
    };
    view.addEventListener('pointerup', end);
    view.addEventListener('pointercancel', end);
    view.addEventListener('click', (e) => {
      if (view.prPanned && Date.now() - view.prPanned < 400 && !e.target.closest('.pr-pan, .pr-whole')) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
    view.addEventListener('wheel', (e) => {
      if (view.classList.contains('pr-fit')) return;
      const dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      if (!dx) return;
      e.preventDefault();
      pan.to(sc.scrollLeft + dx);
    }, { passive: false });
    sc.addEventListener('scroll', () => { if (!drag) pan.edges(); }, { passive: true });
    return view;
  }

  function furnish(el, room, opts = {}) {
    const r = roomOf(room);
    if (isThing(opts.tried)) r.things.push({ ...roomOf({ things: [opts.tried] }).things[0], tried: true });
    el.prRoom = r;
    el.classList.add('pr-room');
    const view = roomView(el);
    const px = roomPx(el);
    view.style.setProperty('--px', `${px}px`);
    view.style.setProperty('--cols', String(r.geo.cols));
    view.style.setProperty('--rows', String(r.geo.rows));
    view.style.setProperty('--wall', String(r.geo.wall));
    if (el.prTier !== r.tier) {
      el.prTier = r.tier;
      queueMicrotask(() => { view.prPan.settle(); view.prPan.apply(); }); // (grown: looked at from its middle again, or whole, as it was left)
    } else if (!el.prApplied) {
      queueMicrotask(() => view.prPan.apply());
    }
    el.prApplied = true;
    if (!el.prSized) {
      el.prSized = true;
      new ResizeObserver(() => {
        view.style.setProperty('--px', `${roomPx(el)}px`);
        // (Whole, and the view's another size now: the room's size to fit it, again.)
        if (view.classList.contains('pr-fit')) view.style.setProperty('--fit', String(view.prScroll.clientWidth / (roomPx(el) * el.prRoom.geo.cols)));
        if (el.hpPet) el.hpPet.refit();
        if (el.prArrange) el.prArrange.drawn();
        view.prPan.settle();
      }).observe(view);
    }
    let scene = el.querySelector('.pr-scene');
    if (!scene) {
      scene = document.createElement('div');
      scene.className = 'pr-scene';
      scene.setAttribute('aria-hidden', 'true');
      el.prepend(scene);
    }
    const layer = (cls, t, fill) => {
      const n = document.createElement('i');
      n.className = cls;
      if (!t) return n;
      n.style.backgroundImage = `url("${t.src}")`;
      if (fill) {
        n.style.backgroundSize = `calc(var(--px) * ${t.w}) calc(var(--px) * ${t.h})`;
        if (t.twinkle) {
          const tw = document.createElement('i');
          tw.className = 'pr-twinkle';
          tw.style.backgroundImage = `url("${t.twinkle}")`;
          tw.style.backgroundSize = n.style.backgroundSize;
          n.append(tw);
        }
      } else {
        n.style.width = `calc(var(--px) * ${t.w})`;
        n.style.height = `calc(var(--px) * ${t.h})`;
        framesOn(n, t);
      }
      return n;
    };
    // (The weather changing by itself: looked at again every few minutes, for a new hour.)
    clearInterval(el.prSkyTimer);
    // (A clock's hands: looked at again every 20 seconds, for a new minute.)
    clearInterval(el.prClockTimer);
    el.prClockTimer = setInterval(() => {
      if (!el.isConnected) return clearInterval(el.prClockTimer);
      for (const n of el.querySelectorAll('.pr-thing')) if (n.prThing && (ROOM[n.prThing.list][n.prThing.key] || {}).hands) paintThing(n);
    }, 20_000);
    if (r.sky === 'auto') el.prSkyTimer = setInterval(() => { for (const w of el.querySelectorAll('.pr-window')) paintSky(w, 'auto'); }, 5 * 60_000);
    const base = layer('pr-base', null);
    base.style.backgroundImage = `url("${BASEBOARD}")`;
    const nodes = r.things.map((t, i) => thingNode(t, i, r.sky, r.geo));
    const of = (list) => nodes.filter((n) => n.prThing.list === list);
    scene.replaceChildren(layer('pr-wall', thingOf('wall', r.wall), true), layer('pr-floor', thingOf('floor', r.floor), true), base, ...of('hang'), ...of('ceiling'), ...of('rug'));
    // (What stands on the floor is in the room itself, with its pet, not behind it with the rest.)
    for (const n of el.querySelectorAll(':scope > .pr-stand')) n.remove();
    scene.after(...of('stand'));
    relight(el);
    if (el.prArrange) el.prArrange.drawn();
  }

  // A thing just put in a room: where there's space for it, if there is (what stands on the floor,
  // against the wall).
  function newThing(el, list, key) {
    const P = roomPx(el);
    const W = el.clientWidth || 480;
    const geo = el.prRoom ? el.prRoom.geo : ROOM_TIERS[0];
    const t = { list, key, x: 0.5, y: { hang: 4, ceiling: 2, rug: geo.rows - 2, stand: geo.wall + 3 }[list], size: 1, flip: false };
    const s = spotOf(t, geo);
    const others = (el.prRoom ? el.prRoom.things : []).filter((u) => u.list === list);
    const free = (x) => others.every((u) => {
      const a = spotOf(u, geo);
      const ax = leftOf(u, a, P, W);
      const bx = leftOf({ x }, s, P, W);
      return ax >= bx + s.w || bx >= ax + a.w || a.top >= s.top + s.h || s.top >= a.top + a.h;
    });
    // (In the part of the room that's showing, from its middle out.)
    const sc = el.prView && el.prView.prScroll;
    const room = Math.max(1, W / P - s.w);
    const mid = sc ? clampTo((sc.scrollLeft + sc.clientWidth / 2) / P - s.w / 2, 0, room) / room : 0.5;
    const span = sc ? Math.min(0.5, sc.clientWidth / P / room / 2) : 0.5;
    const tries = [0, -0.2, 0.2, -0.35, 0.35, -0.1, 0.1, -0.45, 0.45, -0.28, 0.28].map((d) => clampTo(mid + d * span * 2, 0, 1));
    t.x = tries.find(free) ?? tries[0];
    return t;
  }

  // Doing up a room (its owner's, in Decorate): its things dragged about, and the one picked out
  // flipped, made bigger or smaller, given other colours, or put away, with the little bar by it (or
  // with keys: arrows to move it, F to flip it, + and - for its size, C for its colours, Delete to
  // put it away, Esc to leave it). Its pet
  // keeps out of the way meanwhile. `changed(things)`: something's been done, with all its things as
  // they are now (the one tried, too).
  const TOOL_ICONS = {
    flip: '<path d="M7 6 3 10l4 4M3 10h14M13 6l4 4-4 4"/>',
    smaller: '<path d="M5 10h10"/>',
    bigger: '<path d="M5 10h10M10 5v10"/>',
    away: '<path d="M4 6h12M8 6V3h4v3M6 6l1 11h6l1-11"/>',
  };
  function arrange(el, changed) {
    if (el.prArrange) return el.prArrange;
    el.prLabel = el.getAttribute('aria-label') || 'Its room';
    const st = { on: false, sel: -1, drag: null };
    const things = () => (el.prRoom ? el.prRoom.things : []);
    const nodeOf = (i) => el.querySelector(`.pr-thing[data-i="${i}"]`);
    const tools = document.createElement('div');
    tools.className = 'pr-tools';
    tools.hidden = true;
    const name = document.createElement('span');
    name.className = 'pr-tools-name';
    const tool = (what, label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pr-tool pr-tool-${what}`;
      b.title = label;
      b.setAttribute('aria-label', label);
      b.innerHTML = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${TOOL_ICONS[what]}</svg>`;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        fn();
      });
      return b;
    };
    // (Its colours: its own, and its others, a swatch each.)
    const tints = document.createElement('span');
    tints.className = 'pr-tints';
    tools.append(name, tool('flip', 'Flip it', () => edit((t) => { t.flip = !t.flip; })),
      tool('smaller', 'Smaller', () => edit((t) => { t.size = clampTo(Math.round(t.size * 8 - 1) / 8, 0.75, 1.5); })),
      tool('bigger', 'Bigger', () => edit((t) => { t.size = clampTo(Math.round(t.size * 8 + 1) / 8, 0.75, 1.5); })),
      tints, tool('away', 'Put it away', putAway));
    tools.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.append(tools);

    // (The little bar: above the one picked out, or below it if it's too near the top.)
    function show() {
      for (const n of el.querySelectorAll('.pr-picked')) n.classList.remove('pr-picked');
      const n = st.on && st.sel >= 0 ? nodeOf(st.sel) : null;
      tools.hidden = !n || Boolean(st.drag && st.drag.moved);
      if (!n) {
        el.setAttribute('aria-label', st.on ? `${el.prLabel}: Enter picks out its things, one after another` : el.prLabel);
        return;
      }
      n.classList.add('pr-picked');
      const t = things()[st.sel];
      name.textContent = ROOM[t.list][t.key].label;
      el.setAttribute('aria-label', `${el.prLabel}: ${name.textContent} picked out. Arrow keys move it, F flips it, plus and minus make it bigger or smaller, C changes its colours, Delete puts it away.`);
      tools.querySelector('.pr-tool-smaller').disabled = t.size <= 0.75;
      tools.querySelector('.pr-tool-bigger').disabled = t.size >= 1.5;
      const many = tintsOf(t.list, t.key);
      tints.hidden = !many;
      if (many && tints.dataset.for !== `${t.list}:${t.key}`) {
        tints.dataset.for = `${t.list}:${t.key}`;
        tints.replaceChildren(...Array.from({ length: many + 1 }, (_, k) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'pr-tint';
          b.dataset.tint = String(k);
          b.title = `Colours: ${k ? tintOf(t.list, t.key, k).name : 'its own'}`;
          b.setAttribute('aria-label', b.title);
          b.style.setProperty('--c', tintMain(t.list, t.key, k));
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            edit((u) => { u.tint = k; });
          });
          return b;
        }));
      }
      for (const b of tints.children) b.setAttribute('aria-pressed', String(Number(b.dataset.tint) === (t.tint || 0)));
      if (tools.hidden) return;
      // (The whole room in view, drawn smaller: the bar its own size all the same, so it's grown
      // back by as much, and placed by the size it's drawn at.)
      const view = el.prView;
      const k = view && view.classList.contains('pr-fit') ? Number(view.style.getPropertyValue('--fit')) || 1 : 1;
      tools.style.transformOrigin = '0 0';
      tools.style.transform = k !== 1 ? `scale(${1 / k})` : '';
      const tw = tools.offsetWidth / k;
      const th = tools.offsetHeight / k;
      const W = el.clientWidth;
      const H = el.clientHeight;
      const left = n.offsetLeft + n.offsetWidth / 2 - tw / 2;
      tools.style.left = `${clampTo(left, 4, Math.max(4, W - tw - 4))}px`;
      const above = n.offsetTop - th - 6 / k;
      tools.style.top = `${above >= 4 ? above : Math.min(H - th - 4, n.offsetTop + n.offsetHeight + 6 / k)}px`;
    }
    function select(i) {
      st.sel = i < things().length ? i : -1;
      show();
    }
    function done() {
      show();
      if (el.hpPet) el.hpPet.wake();
      changed(things().map((t) => ({ ...t })));
    }
    function edit(fn) {
      const t = things()[st.sel];
      if (!t) return;
      fn(t);
      paintThing(nodeOf(st.sel));
      placeThing(nodeOf(st.sel));
      done();
    }
    function putAway() {
      if (!things()[st.sel]) return;
      things().splice(st.sel, 1);
      st.sel = -1;
      furnish(el, el.prRoom);
      done();
    }
    // (One that's been moved goes in front of the rest of its kind: last, before the one tried.)
    function toFront() {
      const list = things();
      const t = list[st.sel];
      if (t.tried) return;
      const end = list.findIndex((u) => u.tried);
      list.splice(st.sel, 1);
      const at = end < 0 ? list.length : end - (end > st.sel ? 1 : 0);
      list.splice(at, 0, t);
      st.sel = at;
      furnish(el, el.prRoom);
    }
    // (Closer, and something dragged to an edge of the view: the view glides along that way, and it
    // with it, so it can be taken right across the room. Faster the further past the edge, and as
    // fast on any screen, whatever its frame rate: 90 to 640 px a second.)
    let gliding = 0;
    let glide = null; // ({ at, pos }: when it last moved, and to where (unrounded))
    function edgeGlide(now) {
      gliding = 0;
      const d = st.drag;
      const view = el.prView;
      if (!d || !d.moved || !d.at || !view || view.classList.contains('pr-fit')) return (glide = null);
      const sc = view.prScroll;
      const r = sc.getBoundingClientRect();
      const zone = Math.min(48, r.width * 0.12);
      const x = d.at.clientX;
      const over = x < r.left + zone ? x - (r.left + zone) : x > r.right - zone ? x - (r.right - zone) : 0;
      const most = Math.max(0, sc.scrollWidth - sc.clientWidth);
      if (!over || (over < 0 && sc.scrollLeft <= 0) || (over > 0 && sc.scrollLeft >= most - 0.5)) return (glide = null); // (as far as it goes)
      const dt = glide ? Math.min(0.05, (now - glide.at) / 1000) : 1 / 60;
      const pos = clampTo((glide ? glide.pos : sc.scrollLeft) + Math.sign(over) * Math.min(640, 90 + Math.abs(over) * 10) * dt, 0, most);
      glide = { at: now, pos };
      view.prPan.to(pos);
      const p = spotIn(el, d.at);
      const P = roomPx(el);
      moveFrom(st.sel, d.t0, (p.x - d.p.x) / P, (p.y - d.p.y) / P);
      gliding = requestAnimationFrame(edgeGlide);
    }
    // (Closer: the one picked out brought into view (to the middle of it, `mid`), if it's out of it.)
    function reveal(mid = false) {
      const view = el.prView;
      const n = st.on && st.sel >= 0 ? nodeOf(st.sel) : null;
      if (!n || !view || view.classList.contains('pr-fit')) return;
      const sc = view.prScroll;
      const left = n.offsetLeft;
      const right = left + n.offsetWidth;
      const pad = 24;
      if (mid) view.prPan.to((left + right) / 2 - sc.clientWidth / 2);
      else if (left < sc.scrollLeft + pad) view.prPan.to(left - pad);
      else if (right > sc.scrollLeft + sc.clientWidth - pad) view.prPan.to(right - sc.clientWidth + pad);
    }
    // (Moved from where it was, `dx` and `dy` along, in the room's pixels: a pixel at a time, up and
    // down.)
    function moveFrom(i, t0, dx, dy) {
      const t = things()[i];
      const P = roomPx(el);
      const W = el.clientWidth || 480;
      const geo = geoIn(el);
      const s = spotOf(t0, geo);
      const room = Math.max(0, W / P - s.w);
      t.x = room > 0 ? clampTo(Math.round(((leftOf(t0, s, P, W) + dx) / room) * 1000) / 1000, 0, 1) : 0.5;
      const [y0, y1] = thingY(t.list, geo);
      t.y = clampTo(Math.round((t.list === 'hang' || t.list === 'ceiling' ? s.top : s.top + s.h) + dy), y0, y1);
      placeThing(nodeOf(i));
    }
    // (What's under the pointer: the one in front, where it's drawn, not just its box. What stands on
    // the floor is in front of rugs, which are in front of what hangs from the ceiling, then the wall.)
    const RANK = { hang: 1, ceiling: 2, rug: 3, stand: 4 };
    function hit(p) {
      const P = roomPx(el);
      const list = things();
      const order = list.map((t, i) => i).sort((a, b) => {
        const ta = list[a], tb = list[b];
        return RANK[tb.list] - RANK[ta.list] || (ta.list === 'stand' ? spotOf(tb, geoIn(el)).depth - spotOf(ta, geoIn(el)).depth : 0) || b - a;
      });
      for (const i of order) {
        const t = list[i];
        const n = nodeOf(i);
        if (!n) continue;
        const x0 = n.offsetLeft, y0 = n.offsetTop, w = n.offsetWidth, h = n.offsetHeight;
        if (p.x < x0 - 2 || p.x > x0 + w + 2 || p.y < y0 - 2 || p.y > y0 + h + 2) continue;
        const art = thingOf(t.list, t.key);
        if (!art.rows) return i;
        const ax = Math.floor(((p.x - x0) / w) * art.w), ay = Math.floor(((p.y - y0) / h) * art.h);
        const cx = t.flip ? art.w - 1 - ax : ax;
        // (Near enough: a pixel either side, at its size.)
        const near = Math.max(1, Math.round(4 / (P * t.size)));
        for (let yy = ay - near; yy <= ay + near; yy++) {
          for (let xx = cx - near; xx <= cx + near; xx++) if (art.rows[yy] && art.rows[yy][xx] && art.rows[yy][xx] !== '.') return i;
        }
      }
      return -1;
    }

    el.addEventListener('pointerdown', (e) => {
      if (!st.on || e.button > 0 || e.target.closest('.dew-rainbow, .pet-dew')) return;
      const p = spotIn(el, e);
      const i = hit(p);
      if (i < 0) return select(-1);
      e.preventDefault();
      el.focus({ preventScroll: true });
      st.sel = i;
      st.drag = { id: e.pointerId, p, t0: { ...things()[i] }, moved: false };
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      show();
    });
    el.addEventListener('pointermove', (e) => {
      const d = st.drag;
      if (!d || e.pointerId !== d.id) return;
      const p = spotIn(el, e);
      const P = roomPx(el);
      if (!d.moved && Math.hypot(p.x - d.p.x, p.y - d.p.y) < 4) return;
      d.moved = true;
      tools.hidden = true;
      el.classList.add('pr-dragging');
      moveFrom(st.sel, d.t0, (p.x - d.p.x) / P, (p.y - d.p.y) / P);
      d.at = { clientX: e.clientX, clientY: e.clientY };
      if (!gliding) gliding = requestAnimationFrame(edgeGlide);
    });
    const end = (e) => {
      const d = st.drag;
      if (!d || e.pointerId !== d.id) return;
      st.drag = null;
      if (gliding) cancelAnimationFrame(gliding);
      gliding = 0;
      glide = null;
      el.classList.remove('pr-dragging');
      if (!d.moved) return show();
      toFront();
      done();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', (e) => {
      if (!st.on || e.target !== el) return;
      // (Enter, or space: the next thing picked out.)
      if ((e.key === 'Enter' || e.key === ' ') && things().length) {
        e.preventDefault();
        select((st.sel + 1) % things().length);
        return reveal();
      }
      if (st.sel < 0 || !things()[st.sel]) return;
      const step = e.shiftKey ? 4 : 1;
      const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (by) moveFrom(st.sel, { ...things()[st.sel] }, by[0], by[1]);
      else if (e.key === 'f' || e.key === 'F') things()[st.sel].flip = !things()[st.sel].flip;
      else if (e.key === '+' || e.key === '=') things()[st.sel].size = clampTo(Math.round(things()[st.sel].size * 8 + 1) / 8, 0.75, 1.5);
      else if (e.key === '-' || e.key === '_') things()[st.sel].size = clampTo(Math.round(things()[st.sel].size * 8 - 1) / 8, 0.75, 1.5);
      else if ((e.key === 'c' || e.key === 'C') && tintsOf(things()[st.sel].list, things()[st.sel].key)) {
        const t = things()[st.sel];
        t.tint = ((t.tint || 0) + 1) % (tintsOf(t.list, t.key) + 1);
      }
      else if (e.key === 'Delete' || e.key === 'Backspace') return (e.preventDefault(), putAway());
      else if (e.key === 'Escape') return (e.preventDefault(), e.stopPropagation(), select(-1));
      else return;
      e.preventDefault();
      paintThing(nodeOf(st.sel));
      placeThing(nodeOf(st.sel));
      done();
      if (by) reveal();
    });
    const arr = {
      // (On, or off: nothing picked out.)
      set(on) {
        st.on = Boolean(on);
        el.classList.toggle('pr-arranging', st.on);
        if (el.prView) {
          el.prView.prPan.apply(); // (whole, or closer, as it was left: things move about in either)
        }
        if (st.on) el.tabIndex = 0;
        else el.removeAttribute('tabindex');
        if (!st.on) st.sel = -1;
        show();
      },
      select,
      // (Drawn again: the same one picked out, if it's still there. `look`: closer now, so the view
      // goes to it.)
      drawn(look = false) {
        if (st.sel >= things().length) st.sel = -1;
        if (!tools.isConnected) el.append(tools);
        show();
        if (look) reveal(true);
      },
      get picked() {
        return st.sel;
      },
    };
    el.prArrange = arr;
    return arr;
  }

  // Dew's pictures (app.js shows them in its pet's Dew tab): a drop of it, and each thing that
  // collects it (lib/dew.js).
  const DEW_ICONS = {
    drop: { rows: ['....b....', '...bbb...', '...bbb...', '..bbbbb..', '.bwbbbbb.', '.bwbbbbb.', '.bbbbbbB.', '..bbbbB..', '...BBB...'], colors: { b: '#7fd0ff', w: '#ffffff', B: '#4fa3d9' } },
    leaf: {
      rows: ['.......ggg', '.....ggggg', '....ggggGg', '...gggGggg', '..ggGgggbg', '..gGggggg.', '.gGggggg..', '.Gggggg...', 'G.ggg.....', 'G.........'],
      colors: { g: '#5aa650', G: '#3f8a45', b: '#bfeaff' },
    },
    acorn: { rows: ['..........', '.bbbbbbbb.', 'cCcCcCcCcC', 'CcCcCcCcCc', '.cCcCcCcC.', '..cCcCcC..', '...cccc...', '....cc....'], colors: { c: '#8a5a32', C: '#6e4426', b: '#7fd0ff' } },
    web: { rows: ['w...w...w', '.w.www.w.', '.www.w.ww', '..w.bw.w.', 'wwwwwwwww', '..w.w.bw.', '.ww.w.ww.', '.w.www.w.', 'w...w...w'], colors: { w: '#d8dde6', b: '#7fd0ff' } },
    moss: { rows: ['...gGg....', '.gGgggGg..', 'gggGgggGg.', 'GgggbgggGg', 'gGgggggGgg', 'tttttttttt', '.TTTTTTTT.'], colors: { g: '#5aa650', G: '#3f8a45', b: '#bfeaff', t: '#8a5f3d', T: '#6b4a32' } },
    net: { rows: ['p........p', 'pnnnnnnnnp', 'pn.n.n.n.p', 'pnnnnnnnnp', 'pn.n.n.nbp', 'pnnnnnnnnp', 'p........p', 'p........p', 'p........p'], colors: { p: '#7a5234', n: '#c8d0dc', b: '#7fd0ff' } },
    pond: { rows: ['.r......r.', '.r......r.', '.rGggggGr.', 'Gbbbbbbbbg', 'gbbwbbbbbg', 'gbbbbbbbbG', '.Gbbbbbbg.', '..gGggGg..'], colors: { r: '#4f8a3f', g: '#5aa650', G: '#3f8a45', b: '#4fa3d9', w: '#bfe8ff' } },
    mist: { rows: ['..wwww....', '.wwwwww.w.', 'wwwwwwwwww', '.www.www..', '...MM.....', '.MMMMMMMM.', '.MlMMMMoM.', '.MMMMMMMM.', '.M......M.'], colors: { w: '#e8eef4', M: '#5a6272', l: '#7fd0ff', o: '#ffd23a' } },
    garden: { rows: ['.b..b...b.', '..........', '.g..G..g..', 'gGg.G.gGg.', '.G.gGg.G..', '.G..G..G..', 'tttttttttt', 'tTTTTTTTTt', '.tttttttt.'], colors: { b: '#7fd0ff', g: '#5aa650', G: '#3f8a45', t: '#8a5f3d', T: '#6b4a32' } },
    cloud: { rows: ['....h.....', '....h.....', '..wwwww...', '.wwwwwwww.', 'wwwWwwwwww', 'wWwwwwWwww', '.wwwwwwww.', '..b..b..b.', '.b..b..b..'], colors: { w: '#eef3f8', W: '#cfd8e2', h: '#8a93a3', b: '#7fd0ff' } },
    dance: { rows: ['.s......s.', '..s....s..', '...s..s...', '.cccccccc.', '.cwwwwwwc.', '.rRrRrRrR.', '.RrRrRrRr.', '.rRrRrRrR.', '.cccccccc.'], colors: { c: '#d8c8a8', w: '#f2ead8', r: '#d94a4a', R: '#a83434', s: '#6b4a32' } },
    jar: {
      rows: ['..mmmmmm..', '.gggggggg.', '.gnnnnnng.', '.gnNNNnng.', '.gnnyNnng.', '.gqqyqqqg.', '.gbqyqqbg.', '.gqbqqbqg.', '.gggggggg.'],
      colors: { m: '#8a93a3', g: '#bfe3ee', n: '#5a6272', N: '#3f4552', y: '#ffd23a', b: '#7fd0ff', q: 'rgba(191, 231, 240, 0.3)' },
    },
    station: { rows: ['....rr....', '...rwwr...', '...rwwr...', '...rwwr...', '...rbbr...', '...rbbr...', '..rbbbbr..', '..rbbbbr..', '...rrrr...'], colors: { r: '#c8ccd4', w: '#ffffff', b: '#4fa3d9' } },
    moon: { rows: ['....yyy...', '..yyyy....', '.yyy......', '.yy.......', '.yy.......', '.yyy......', '..yyyy....', '....yyy...', 'bBbbBbbBbb', 'bbBbbBbbBb'], colors: { y: '#ffe9a8', b: '#4fa3d9', B: '#7fd0ff' } },
    // (Rings of colour, an arch: drawn, not written out.)
    loom: {
      rows: Array.from({ length: 7 }, (_, y) => Array.from({ length: 12 }, (_, x) => {
        const d = Math.hypot(x + 0.5 - 6, y + 0.5 - 7);
        return d > 6 || d < 1.5 ? '.' : 'roygbp'[Math.min(5, Math.floor((6 - d) / 0.75))];
      }).join('')),
      colors: { r: '#ff5f6d', o: '#ffa24a', y: '#ffe066', g: '#6fe08a', b: '#5fb4ff', p: '#b07bff' },
    },
    // (The collectors after the loom: a comet, a star sieve, a nebula, an aurora harp, an ocean up in
    // the clouds, and the first rain, shining.)
    comet: { rows: ['T.........', '.Tt.......', '.tTt......', '..ttTt....', '...ttyy...', '....yYYy..', '....yYYy..', '.....yy...'], colors: { T: '#4fa3d9', t: '#7fd0ff', y: '#ffe9a8', Y: '#ffffff' } },
    sieve: { rows: ['.rrrrrrrr.', 'rmmmmmmmmr', 'rmsmmsmmmr', '.rmmmmsmr.', '..rrrrrr..', '...b..b...', '.....b....', '..b.....b.'], colors: { r: '#c8a060', m: '#5a6272', s: '#fff4b0', b: '#7fd0ff' } },
    nebula: { rows: ['...pppp...', '.ppPPPpp..', 'pPPsPPPPp.', 'pPPPvvPPpp', '.pPvvsvPPp', '..pPvvvPp.', '...ppPPp..', '.....pp...'], colors: { p: '#b07bff', P: '#d17bff', v: '#5fb4ff', s: '#ffffff' } },
    harp: { rows: ['gg........', 'g.g.......', 'g.a.g.....', 'g.ab.g....', 'g.abc.g...', 'g.abcd.g..', 'g.abcde.g.', 'g.abcdef.g', 'gggggggggg'], colors: { g: '#d9a13a', a: '#6fe0a0', b: '#4fd1c5', c: '#5fb4ff', d: '#8a7bff', e: '#d17bff', f: '#ff6f91' } },
    ocean: { rows: ['.bB..bB...', 'bBbbBBbbB.', 'bbbbbbbbbb', 'wwwwwwwwww', 'wWwwwwwWww', '.wwwwwwww.', '..b..b..b.', '.b..b..b..'], colors: { b: '#4fa3d9', B: '#7fd0ff', w: '#eef3f8', W: '#cfd8e2' } },
    first: { rows: ['y...w...y.', '.y..w..y..', '....b.....', '...bbb....', '..bbwbb...', '..bwbbb...', '..bbbbB...', '...bbB....', 'y.......y.'], colors: { b: '#9fe3ff', B: '#5fb4ff', w: '#ffffff', y: '#fff4b0' } },
    // (A heart, for the upgrades for a happy pet; a paw, for the upgrades to pats; and a rainbow
    // drop, rolling down the window now and then.)
    heart: { rows: ['.hh...hh.', 'hHhh.hhhh', 'hhhhhhhhh', 'hhhhhhhhh', '.hhhhhhh.', '..hhhhh..', '...hhh...', '....h....'], colors: { h: '#ff6f91', H: '#ffd0dc' } },
    pat: { rows: ['.pp...pp.', '.pp...pp.', '.........', 'pp.ppp.pp', 'pp.ppp.pp', '..ppppp..', '.ppppppp.', '.ppppppp.', '..ppppp..'], colors: { p: '#f6c28b' } },
    rainbow: {
      rows: ['....r....', '...ror...', '...ooo...', '..oyyyo..', '.wyyggyy.', '.wgggggg.', '.bbbbbbb.', '..pbbbp..', '...ppp...'],
      colors: { r: '#ff5f6d', o: '#ffa24a', y: '#ffe066', g: '#6fe08a', b: '#5fb4ff', p: '#b07bff', w: '#ffffff' },
    },
    // (The other drops (lib/dew.js DROPS; a dewdrop is dew's own drop): the rarer, the bigger.)
    firefly: { rows: ['....g....', '...ggg...', '...gyg...', '..gyyyg..', '.gwyYyyg.', '.gwYYYyg.', '.gyYYYyG.', '..gyyyG..', '...GGG...'], colors: { g: '#b6e35a', y: '#f2ff8a', Y: '#ffffd8', w: '#ffffff', G: '#7fb239' } },
    lava: { rows: ['....r....', '...rrr...', '...ror...', '..royor..', '.rwoyyor.', '.rwyyyor.', '.royyooR.', '..rooRR..', '...RRR...'], colors: { r: '#e8452c', o: '#ff8a2a', y: '#ffd23a', R: '#a8281c', w: '#ffe9b0' } },
    storm: {
      rows: ['.....b.....', '....bbb....', '....bbb....', '...bbbbb...', '..bbbbyyb..', '..bwbbybb..', '.bwbbyybbb.', '.bwbyyyybb.', '.bbbbbybbB.', '.bbbbybbbB.', '..bbbybbB..', '...BBBBB...'],
      colors: { b: '#4a5ba8', B: '#2c3570', y: '#ffe066', w: '#a8b8ff' },
    },
    aurora: {
      rows: ['.....g.....', '....ggg....', '....gwg....', '...ggtgg...', '..gwttttg..', '..wtttvtt..', '.gttvvvvtt.', '.tvvvpvvvV.', '.vvppppvvV.', '.vpppppvvV.', '..vpppvvV..', '...VVVVV...'],
      colors: { g: '#6fe0a0', t: '#4fd1c5', v: '#8a7bff', p: '#d17bff', V: '#5a4bb0', w: '#e8fff6' },
    },
    golden: {
      rows: ['......y......', '.....yyy.....', '.....yYy.....', '....yyYyy....', '...yyYYYyy...', '..yWyYYYYyy..', '..yWYYYYYYy..', '.yWYYYYYYYyO.', '.yWYYYYYYYYO.', '.yYYYYYYYYyO.',
        '.yyYYYYYYyyO.', '..yyYYYYyyO..', '...yyyyyOO...', '....OOOOO....'],
      colors: { y: '#ffcc33', Y: '#ffe680', W: '#ffffff', O: '#c8901a' },
    },
    star: {
      rows: ['......n......', '.....nnn.....', '.....nnn.....', '....nnnnn....', '...nnnsnnn...', '..nwnnsnnnn..', '..nwsssssnn..', '.nwnnsssnnnN.', '.nnnnsnsnnnN.', '.nnnsnnnsnnN.',
        '.nnnnnnnnnnN.', '..nnnnnnnnN..', '...nnnnnNN...', '....NNNNN....'],
      colors: { n: '#2d3a8c', N: '#1a2260', s: '#fff4b0', w: '#8fa0ff' },
    },
  };
  const dewIconSrc = new Map();
  function dewIcon(key) {
    const icon = DEW_ICONS[key] || DEW_ICONS.drop;
    if (!dewIconSrc.has(key)) dewIconSrc.set(key, pixelsSrc(outlined(icon.rows), { k: '#2a1f33', ...icon.colors }));
    return dewIconSrc.get(key);
  }

  // One of a room's things (or a wallpaper or floor), small: to pick it (in one of its other colours:
  // `tint`).
  function roomSwatch(list, key, tint = 0) {
    const n = document.createElement('i');
    n.className = `pr-swatch pr-swatch-${list}`;
    // (The weather: a little window of it. Changing by itself: half day, half night.)
    if (list === 'sky') {
      const shown = key === 'auto' ? ['sunny', 'clear'] : [key];
      n.append(...shown.map((k, i) => {
        const s = skyOf(k);
        const pane = document.createElement('i');
        if (!s) return pane;
        pane.style.backgroundImage = `${s.fx ? `url("${s.fx}"), ` : ''}url("${s.scene}")`;
        const fxSize = s.fx ? `${s.anim === 'twinkle' ? '36px 22px' : `${s.fw * 2}px ${s.fh * 2}px`}, ` : '';
        pane.style.backgroundSize = `${fxSize}36px 22px`;
        pane.style.backgroundPosition = shown.length > 1 && i ? `${s.fx ? '-18px 0, ' : ''}-18px 0` : '0 0';
        return pane;
      }));
      return n;
    }
    // (A light: a little room in it, its window on the left and a lamp on the right.)
    if (list === 'light') {
      const L = LIGHTS[key];
      n.style.backgroundImage = `url("${LIGHT_SWATCH}")`;
      if (L && L.dim) {
        const pool = (c, x, y) => `radial-gradient(circle 13px at ${x} ${y}, ${c}, ${c} 18%, transparent)`;
        n.style.setProperty('--light', [...(L.window ? [pool(L.window, '29%', '28%')] : []), ...(L.glow ? [pool(L.glow, '79%', '22%')] : []), L.dim].join(', '));
      }
      return n;
    }
    const t = thingOf(list, key, tint);
    if (!t) {
      n.classList.add('pr-none');
      return n;
    }
    if (THING_LISTS.includes(list)) n.classList.add('pr-swatch-thing');
    if (list === 'wall' || list === 'floor') {
      n.style.backgroundImage = `url("${t.src}")`;
      n.style.backgroundSize = `${t.w * 4}px ${t.h * 4}px`;
    } else {
      n.style.backgroundImage = `url("${t.still}")`;
    }
    return n;
  }

  // ---------- Effects for visitors (Glow's) ----------
  // A trail behind a visitor's pointer, and a burst where they click or tap: drawn on a canvas over
  // the page, only while there's something to draw (and not at all for anyone who asks for less
  // motion).

  const FX_COLORS = {
    sparkles: ['#fff6c9', '#ffffff', '#ffe08a', '#dccbff'], hearts: ['#ff6b9d', '#ff8fc6', '#ff4d6d', '#ffc2d9'], paws: ['#f1e4d6'],
    stars: ['#ffd84d', '#ffe98a', '#ffb347', '#fff3b0'], raindrops: ['#8ad7ff', '#6ec3f2', '#b5e6ff'],
    confetti: ['#ff5f8f', '#ffa24c', '#ffe14d', '#6be07e', '#57c7ff', '#a57bff'],
    pixels: ['#7dff8a', '#57c7ff', '#ff5f8f', '#ffd84d', '#ffffff'], fireworks: ['#ffd84d', '#ff6b6b', '#7ff6ff', '#9dff7a', '#c99bff', '#ffa24c'],
  };
  function starPath(n, big, small) {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 ? small : big;
      const a = (Math.PI * i) / n - Math.PI / 2;
      d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`;
    }
    return `${d}Z`;
  }
  const FX_SHAPES = typeof Path2D === 'function' ? {
    hearts: new Path2D('M0 .34C-.14 .24-.56 0-.56-.28C-.56-.48-.4-.58-.24-.56C-.11-.54 0-.45 0-.34C0-.45.11-.54.24-.56C.4-.58.56-.48.56-.28C.56 0 .14.24 0 .34Z'),
    paws: new Path2D('M-.34 .22a.34 .28 0 1 0 .68 0a.34 .28 0 1 0-.68 0ZM-.5-.2a.13 .15 0 1 0 .26 0a.13 .15 0 1 0-.26 0ZM-.27-.44a.13 .16 0 1 0 .26 0a.13 .16 0 1 0-.26 0ZM.01-.44a.13 .16 0 1 0 .26 0a.13 .16 0 1 0-.26 0ZM.24-.2a.13 .15 0 1 0 .26 0a.13 .15 0 1 0-.26 0Z'),
    sparkles: new Path2D('M0-1Q.14-.14 1 0Q.14.14 0 1Q-.14.14-1 0Q-.14-.14 0-1Z'),
    stars: new Path2D(starPath(5, 1, 0.46)),
    raindrops: new Path2D('M0-1C.3-.52.56-.16.56.2A.56.56 0 0 1-.56.2C-.56-.16-.3-.52 0-1Z'),
  } : null;
  const anyOf = (list) => list[Math.floor(Math.random() * list.length)];

  // host: what they're drawn over (it's positioned); on: where the pointer's watched.
  function effectsOn(host, on) {
    const cv = document.createElement('canvas');
    cv.className = 'hp-fx';
    cv.setAttribute('aria-hidden', 'true');
    host.append(cv);
    const g = cv.getContext('2d');
    const calm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    const parts = [];
    let chosen = { trail: 'none', click: 'none' };
    let live = false;
    let raf = 0;
    let at = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let last = null;
    let gap = 0;
    let drawn = null; // (the box last frame's were drawn in: only that's cleared, not all of it)
    const size = () => {
      const nw = host.clientWidth;
      const nh = host.clientHeight;
      const nd = Math.min(2, (window.devicePixelRatio || 1) * (host.currentCSSZoom || 1));
      if (nw === w && nh === h && nd === dpr) return;
      drawn = null;
      w = nw;
      h = nh;
      dpr = nd;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    };
    const add = (p) => {
      if (!g || parts.length >= 200 || (!FX_SHAPES && !['ring', 'bubble', 'bit', 'square', 'spark'].includes(p.shape))) return;
      parts.push({ t: 0, rot: Math.random() * 6.3, spin: 0, drag: 0, ...p });
      if (!raf) {
        at = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const TRAIL = {
      sparkles: (x, y) => add({ shape: 'sparkles', x: x + rand(-4, 4), y: y + rand(-4, 4), vx: rand(-18, 18), vy: rand(-8, 26), g: 30, size: rand(4, 8), life: 0.8, spin: rand(-2, 2) }),
      hearts: (x, y) => add({ shape: 'hearts', x: x + rand(-3, 3), y, vx: rand(-14, 14), vy: rand(-46, -24), g: -6, size: rand(10, 14), life: 1.1, rot: rand(-0.3, 0.3) }),
      stars: (x, y) => add({ shape: 'stars', x, y, vx: rand(-34, 34), vy: rand(-30, 10), g: 110, size: rand(5, 9), life: 0.9, spin: rand(-5, 5) }),
      bubbles: (x, y) => add({ shape: 'bubble', x, y, vx: rand(-8, 8), vy: rand(-44, -22), g: -12, size: rand(4, 10), life: 1.3, wob: rand(0, 6) }),
      raindrops: (x, y) => add({ shape: 'raindrops', x: x + rand(-5, 5), y, vx: 0, vy: rand(20, 50), g: 420, size: rand(4, 6.5), life: 0.6, rot: 0 }),
      pixels: (x, y) => add({ shape: 'square', x: x + rand(-5, 5), y: y + rand(-5, 5), vx: rand(-12, 12), vy: rand(-6, 30), g: 70, size: rand(3, 6), life: 0.8, color: anyOf(FX_COLORS.pixels) }),
      // (Prints left where the pointer walked: left, right, left, along its way, fading.)
      paws: (x, y) => {
        foot = -foot;
        const side = heading + Math.PI / 2;
        add({ shape: 'paws', x: x + Math.cos(side) * 7 * foot, y: y + Math.sin(side) * 7 * foot, vx: 0, vy: 0, g: 0, size: 12, life: 1.8, rot: heading + Math.PI / 2, color: '#f1e4d6' });
      },
      torch: () => {},
    };
    // (Torchlight: the page dark but round the pointer, while a mouse is over it.)
    let torch = null;
    let torchFade = 0;
    let demoUntil = 0; // (Torchlight shown in the editor: until then)
    let heading = 0;
    let foot = 1;
    const STEP = { paws: 24 };
    const BURST = {
      confetti: (x, y) => {
        for (let i = 0; i < 28; i++) {
          const a = rand(-Math.PI * 0.95, -Math.PI * 0.05);
          const v = rand(140, 360);
          add({ shape: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 560, size: rand(5, 9), life: rand(1.1, 1.6), spin: rand(-9, 9), color: anyOf(FX_COLORS.confetti), drag: 1.6 });
        }
      },
      hearts: (x, y) => {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + rand(-0.2, 0.2);
          const v = rand(70, 150);
          add({ shape: 'hearts', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: -40, size: rand(11, 17), life: 1.2, rot: rand(-0.3, 0.3), drag: 2.4 });
        }
      },
      stars: (x, y) => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const v = rand(120, 260);
          add({ shape: 'stars', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160, size: rand(6, 11), life: 1, spin: rand(-6, 6), drag: 2 });
        }
      },
      ripples: (x, y) => {
        for (let i = 0; i < 3; i++) add({ shape: 'ring', x, y, vx: 0, vy: 0, g: 0, size: 4, grow: 110, delay: i * 0.16, life: 0.9 + i * 0.16 });
      },
      // (A shell going off: streaks out every way, in a colour, and some in another.)
      fireworks: (x, y) => {
        const c1 = anyOf(FX_COLORS.fireworks);
        const c2 = anyOf(FX_COLORS.fireworks);
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * Math.PI * 2 + rand(-0.06, 0.06);
          const v = rand(170, 250) * (i % 3 ? 1 : 0.6);
          add({ shape: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 150, size: 2, life: rand(0.9, 1.25), color: i % 3 ? c1 : c2, drag: 1.7 });
        }
      },
    };
    function tick(now) {
      const dt = Math.min(0.05, (now - at) / 1000);
      at = now;
      size();
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (demoUntil > now) torch = { x: w * (0.22 + 0.56 * (1 - (demoUntil - now) / 1800)), y: h * (0.5 + Math.sin((demoUntil - now) / 300) * 0.08) };
      else if (demoUntil) {
        demoUntil = 0;
        torch = null;
      }
      const dark = (chosen.trail === 'torch' && live && (torch || torchFade > 0)) || torchFade > 0 || demoUntil > now;
      if (dark || drawn === 'all') g.clearRect(0, 0, cv.width, cv.height);
      else if (drawn) g.clearRect(drawn[0], drawn[1], drawn[2] - drawn[0], drawn[3] - drawn[1]);
      if (dark) {
        torchFade = clampTo(torchFade + (torch ? dt : -dt) * 2.5, 0, 1);
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(4, 5, 12, ' + (0.82 * torchFade).toFixed(3) + ')';
        g.fillRect(0, 0, cv.width, cv.height);
        if (torch) {
          const r = 150 * dpr;
          const light = g.createRadialGradient(torch.x * dpr, torch.y * dpr, 0, torch.x * dpr, torch.y * dpr, r);
          light.addColorStop(0, 'rgba(0, 0, 0, 1)');
          light.addColorStop(0.55, 'rgba(0, 0, 0, 0.85)');
          light.addColorStop(1, 'rgba(0, 0, 0, 0)');
          g.globalCompositeOperation = 'destination-out';
          g.fillStyle = light;
          g.fillRect(torch.x * dpr - r, torch.y * dpr - r, r * 2, r * 2);
          g.globalCompositeOperation = 'source-over';
          // (A warm edge to the light.)
          const warm = g.createRadialGradient(torch.x * dpr, torch.y * dpr, r * 0.2, torch.x * dpr, torch.y * dpr, r);
          warm.addColorStop(0, 'rgba(255, 200, 120, 0.1)');
          warm.addColorStop(1, 'rgba(255, 200, 120, 0)');
          g.fillStyle = warm;
          g.fillRect(torch.x * dpr - r, torch.y * dpr - r, r * 2, r * 2);
        }
      }
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.t += dt;
        if (p.t >= p.life) {
          parts.splice(i, 1);
          continue;
        }
        if (p.delay && p.t < p.delay) continue;
        if (p.drag) {
          const k = Math.max(0, 1 - p.drag * dt);
          p.vx *= k;
          p.vy *= k;
        }
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
        draw(p);
        // (How far from where it is it can reach: a ring as it grows, a spark's streak behind it.)
        const r = p.shape === 'ring' ? p.size + p.grow * (p.t - (p.delay || 0)) + 2 : p.shape === 'spark' ? Math.hypot(p.vx, p.vy) * 0.04 + p.size : p.size * 1.5 + 4;
        x0 = Math.min(x0, p.x - r);
        y0 = Math.min(y0, p.y - r);
        x1 = Math.max(x1, p.x + r);
        y1 = Math.max(y1, p.y + r);
      }
      g.globalAlpha = 1;
      drawn = dark ? 'all' : x1 > x0 ? [Math.max(0, Math.floor(x0 * dpr) - 2), Math.max(0, Math.floor(y0 * dpr) - 2), Math.min(cv.width, Math.ceil(x1 * dpr) + 2), Math.min(cv.height, Math.ceil(y1 * dpr) + 2)] : null;
      raf = parts.length || torch || torchFade > 0 || demoUntil > now ? requestAnimationFrame(tick) : 0;
      if (!raf && drawn === 'all') {
        g.clearRect(0, 0, cv.width, cv.height);
        drawn = null;
      }
    }
    function draw(p) {
      const k = p.t / p.life;
      g.globalAlpha = k < 0.65 ? 1 : Math.max(0, 1 - (k - 0.65) / 0.35);
      if (p.shape === 'ring') {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(p.x, p.y, p.size + p.grow * (p.t - (p.delay || 0)), 0, Math.PI * 2);
        g.stroke();
        return;
      }
      if (p.shape === 'bubble') {
        const x = p.x + Math.sin(p.t * 5 + p.wob) * 3;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.strokeStyle = 'rgba(205, 239, 255, 0.95)';
        g.fillStyle = 'rgba(205, 239, 255, 0.16)';
        g.lineWidth = 1.3;
        g.beginPath();
        g.arc(x, p.y, p.size, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(255, 255, 255, 0.9)';
        g.beginPath();
        g.arc(x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.22, 0, Math.PI * 2);
        g.fill();
        return;
      }
      if (p.shape === 'spark') {
        // (A streak, along the way it's going.)
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.strokeStyle = p.color;
        g.lineWidth = p.size;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        g.stroke();
        return;
      }
      if (p.shape === 'square') {
        // (A pixel: square on, on whole pixels.)
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.fillStyle = p.color;
        const q = Math.round(p.size);
        g.fillRect(Math.round(p.x - q / 2), Math.round(p.y - q / 2), q, q);
        return;
      }
      const s = p.size * (p.shape === 'sparkles' ? 0.75 + 0.25 * Math.sin(p.t * 18) : 1) * dpr;
      const c = Math.cos(p.rot) * s;
      const n = Math.sin(p.rot) * s;
      g.fillStyle = p.color || (p.color = anyOf(FX_COLORS[p.shape] || FX_COLORS.sparkles));
      if (p.shape === 'bit') {
        const flip = Math.cos(p.t * 11 + p.x * 0.05); // (confetti turning over as it falls)
        g.setTransform(c, n, -n * flip, c * flip, p.x * dpr, p.y * dpr);
        g.fillRect(-0.5, -0.32, 1, 0.64);
        return;
      }
      g.setTransform(c, n, -n, c, p.x * dpr, p.y * dpr);
      if (FX_SHAPES) g.fill(FX_SHAPES[p.shape]);
    }
    const point = (e) => spotIn(host, e);
    on.addEventListener('pointermove', (e) => {
      if (!live || chosen.trail === 'none' || e.pointerType === 'touch' || calm.matches) return;
      const { x, y } = point(e);
      if (chosen.trail === 'torch') {
        torch = { x, y };
        if (!raf) {
          at = performance.now();
          raf = requestAnimationFrame(tick);
        }
        return;
      }
      if (last) {
        gap += Math.hypot(x - last.x, y - last.y);
        if (x !== last.x || y !== last.y) heading = Math.atan2(y - last.y, x - last.x);
      }
      last = { x, y };
      if (gap < (STEP[chosen.trail] || 13)) return;
      gap = 0;
      size();
      TRAIL[chosen.trail](x, y);
    }, { passive: true });
    on.addEventListener('pointerleave', () => {
      last = null;
      torch = null;
    });
    on.addEventListener('pointerdown', (e) => {
      if (!live || chosen.click === 'none' || calm.matches || e.button > 0) return;
      const { x, y } = point(e);
      size();
      BURST[chosen.click](x, y);
    }, { passive: true });
    return {
      set(settings, isLive) {
        chosen = { trail: 'none', click: 'none', ...(settings || {}) };
        if (!TRAIL[chosen.trail]) chosen.trail = 'none';
        if (!BURST[chosen.click]) chosen.click = 'none';
        live = Boolean(isLive);
        last = null;
        torch = null;
        if (drawn === 'all' && chosen.trail !== 'torch') {
          torchFade = 0;
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, cv.width, cv.height);
          drawn = null;
        }
      },
      // A taste of them (in the editor, as one's picked): a trail across the middle, then a burst.
      demo(which = chosen) {
        if (calm.matches) return;
        size();
        const trail = which.trail === 'torch' ? null : TRAIL[which.trail];
        const burst = BURST[which.click];
        if (which.trail === 'torch') {
          demoUntil = performance.now() + 1800;
          if (!raf) {
            at = performance.now();
            raf = requestAnimationFrame(tick);
          }
        }
        if (trail) {
          for (let i = 0; i <= 36; i++) {
            const k = i / 36;
            setTimeout(() => trail(w / 2 + Math.sin(k * Math.PI * 2) * w * 0.28, h / 2 + Math.sin(k * Math.PI * 4) * h * 0.12), i * 24);
          }
        }
        if (burst) setTimeout(() => burst(w / 2, h / 2), trail ? 950 : 0);
      },
      stop() {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        parts.length = 0;
        if (g) g.clearRect(0, 0, cv.width, cv.height);
      },
    };
  }

  // ---------- A whole page ----------

  // The page everyone has before making their own: under construction.
  function starter() {
    return {
      v: 1, title: '', height: 1000,
      bg: { kind: 'pattern', pattern: 'stars', c1: '#1b2140', c2: '#f5d76e', sky: 'rain' },
      pieces: [
        { id: 'tape1', t: 'tape', x: 322, y: 52, w: 150, h: 34, r: -4, style: 'stripes', color: '#8fd3ff' },
        { id: 'me', t: 'me', x: 270, y: 70, w: 260, h: 290, r: -2, style: 'card', color: '#fffaf0', font: 'rainlit' },
        { id: 'flame', t: 'sticker', set: 'pixel', name: 'flame', x: 548, y: 64, w: 78, h: 96, r: 8, outline: true },
        { id: 'drop', t: 'sticker', set: 'pixel', name: 'raindrop', x: 196, y: 262, w: 52, h: 71, r: -10, outline: true },
        { id: 'hi', t: 'text', x: 110, y: 396, w: 580, h: 80, r: 0, text: 'welcome to my homepage!', font: 'script', size: 44, color: '#ffe9a8', c2: '#fff59d', c3: '#ff7eb6', fx: 'glow', box: 'none', align: 'center' },
        { id: 'sparkle', t: 'sticker', set: 'pixel', name: 'sparkle', x: 640, y: 380, w: 45, h: 39, r: 0, outline: true },
        { id: 'uc', t: 'text', x: 235, y: 500, w: 330, h: 60, r: -3, text: 'UNDER CONSTRUCTION', font: 'tiny', size: 22, color: '#1a1a1a', c2: '#ffd23f', c3: '#ffffff', fx: 'none', box: 'hazard', align: 'center', bold: true },
        { id: 'note', t: 'text', x: 280, y: 610, w: 240, h: 110, r: 3, text: 'this page is still being built.\ncome back soon!', font: 'hand', size: 26, color: '#3a2e2a', c2: '#fff59d', c3: '#ffffff', fx: 'none', box: 'note', align: 'center' },
      ],
    };
  }

  // Draws a page into `page` (an element that scrolls): its background, the weather, and a
  // canvas with its pieces (and its pet), scaled to fit. Returns { doc, canvas, fit }. (data: the
  // page as the server sends it. opts: edit, and in the app, report(what), to report a question
  // in your own box; arrive: it's being arrived at (opened, not drawn again), for an old browser's
  // page to come in as over dial-up.)
  function mount(page, data, opts = {}) {
    const doc = data.doc || starter();
    const ctx = {
      owner: data.owner || {}, views: data.views || 0, fileUrl: (id) => `/homepage-files/${id}`, edit: Boolean(opts.edit), report: opts.report || null,
      pet: data.pet || null, mine: Boolean(data.mine),
    };
    hush(page);
    page.replaceChildren();
    page.classList.add('hp-page');
    Object.assign(page.style, backgroundStyle(doc.bg, ctx.fileUrl));
    // The weather and the pieces, one over the other: the weather stays in view as the page
    // scrolls, over all of it and behind everything on it. Paper and pictures cover it, as they
    // cover the background, and see-through tape shows a bit of both. (A moving pattern stays in
    // view the same way, behind the weather.)
    const room = document.createElement('div');
    room.className = 'hp-room';
    const backdrop = patternLayer(doc.bg);
    if (backdrop) {
      page.style.backgroundImage = 'none';
      room.append(backdrop);
    }
    const sky = document.createElement('div');
    setSky(sky, doc.bg && doc.bg.sky);
    const stage = document.createElement('div');
    stage.className = 'hp-stage';
    const canvas = document.createElement('div');
    canvas.className = 'hp-canvas';
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${doc.height}px`;
    const turns = new Map();
    for (const p of doc.pieces || []) {
      canvas.append(pieceEl(p, ctx));
      turns.set(p.id, ((p.r || 0) * Math.PI) / 180);
    }
    stage.append(canvas);
    room.append(sky, stage);
    page.append(room);
    if (doc.bg && doc.bg.kind === 'scene') {
      // (An old browser's page comes in as over dial-up, as it's arrived at, and again on Reload.)
      const dial = !ctx.edit && DIAL_UP[doc.bg.scene];
      const firstLoad = dial && opts.arrive ? dialUp(canvas, doc.pieces, dial) : null;
      page.hpScene = sceneOn(page, room, doc.bg, {
        name: ctx.owner.displayName || ctx.owner.username || '',
        // (An old browser's page: a picture on it, repeated or stretched.)
        picture: doc.bg.pagePic && ctx.fileUrl ? { url: ctx.fileUrl(doc.bg.pagePic), fit: doc.bg.pageFit === 'stretch' ? 'stretch' : 'tile' } : null,
        ...(dial ? { firstLoad, reload: () => dialUp(canvas, doc.pieces, dial) } : {}),
      });
    }
    if (!ctx.edit) firstSongStarts(page, canvas, opts);
    // Pieces can reach past the page's 800px, and below it. The page is in the middle of the view,
    // as it was made, with those showing around it; one that'd be out of view there moves it over
    // just enough to show it (not to the middle of everything: on a screen a little narrower, a
    // piece hanging off one side would push the whole page well over to the other). On a screen
    // too narrow for all of it (a phone), it's all shown, scaled down to fit with the page still in
    // the middle: as far out each side as its farthest piece is on either. (Times the zoom, from
    // pinching.) The top is the page's edge: anything above it is cut off (a lamp hanging from
    // the ceiling, say), and putting something higher never moves the rest of the page down.
    const reach = () => {
      const b = { left: 0, right: WIDTH, top: 0, bottom: doc.height };
      for (const node of canvas.children) {
        if (!node.classList.contains('hp-piece')) continue; // (not the pet, or its things)
        const a = turns.get(node.dataset.id) || 0;
        const w = node.offsetWidth, h = node.offsetHeight;
        const hw = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2;
        const hh = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2;
        const cx = node.offsetLeft + w / 2, cy = node.offsetTop + h / 2;
        b.left = Math.min(b.left, cx - hw);
        b.right = Math.max(b.right, cx + hw);
        b.bottom = Math.max(b.bottom, cy + hh);
      }
      return b;
    };
    // (A page opens at its fitted size.)
    page.hpZoom = 1;
    if (page.hpBack) page.hpBack.hidden = true;
    const fit = () => {
      const b = reach();
      const avail = page.clientWidth || WIDTH;
      const half = Math.max(WIDTH / 2 - b.left, b.right - WIDTH / 2); // (from its middle to its farthest piece)
      const fits = avail >= b.right - b.left ? 1 : Math.min(1, avail / (2 * half));
      const width = Math.max(avail / fits, b.right - b.left); // (the view, in the page's own pixels)
      const left = Math.min(Math.max((width - WIDTH) / 2, -b.left), width - b.right);
      const s = fits * (page.hpZoom || 1);
      canvas.style.transform = `translate(${left * s}px, ${-b.top * s}px) scale(${s})`;
      stage.style.width = `${width * s}px`;
      stage.style.height = `${(b.bottom - b.top) * s}px`;
      for (const layer of backdrop ? [sky, backdrop] : [sky]) {
        layer.style.width = `${page.clientWidth}px`;
        layer.style.height = `${page.clientHeight}px`;
      }
      page.style.setProperty('--hp-scale', String(s));
      page.classList.toggle('hp-zoomed', (page.hpZoom || 1) > 1);
      return s;
    };
    page.hpFit = opts.edit ? null : fit; // (for zooming; not while it's being edited)
    zoomable(page);
    fit();
    // Its pet, and the effects for visitors (while it's being looked at; the editor shows them
    // as they're picked).
    if (ctx.pet && PETS[ctx.pet.kind]) {
      petOn(page, canvas, doc, ctx);
    } else if (page.hpPet) {
      page.hpPet.stop();
      page.hpPet.node.remove();
      page.hpPet = null;
    }
    if (page.parentElement) {
      page.hpFx = page.hpFx || effectsOn(page.parentElement, page);
      page.hpFx.set(doc.effects, !ctx.edit);
    }
    return { doc, canvas, ctx, fit };
  }

  // Zooming a page: two fingers (up to 4 times), or a double tap (in, or back out). The
  // browser's own zoom is off in the Android app, and this zooms the page under its bar rather
  // than everything. "Fit" puts it back.
  function zoomable(page) {
    if (page.hpZoomable) return;
    page.hpZoomable = true;
    page.hpZoom = page.hpZoom || 1;
    const frame = page.parentElement;
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'hp-unzoom';
    back.textContent = 'Fit';
    back.title = 'Back to the whole page';
    back.hidden = true;
    if (frame) frame.append(back);
    page.hpBack = back;
    const stageOf = () => page.querySelector('.hp-stage');
    // Zooms to z, keeping the spot at (x, y) (in the page's box) where it is.
    const zoomTo = (z, x, y) => {
      const stage = stageOf();
      if (!page.hpFit || !stage) return;
      const s0 = Number(page.style.getPropertyValue('--hp-scale')) || 1;
      const px = (page.scrollLeft + x - stage.offsetLeft) / s0;
      const py = (page.scrollTop + y - stage.offsetTop) / s0;
      page.hpZoom = Math.min(4, Math.max(1, z));
      const s1 = page.hpFit();
      page.scrollLeft = px * s1 + stage.offsetLeft - x;
      page.scrollTop = py * s1 + stage.offsetTop - y;
      back.hidden = page.hpZoom <= 1;
    };
    back.addEventListener('click', () => zoomTo(1, page.clientWidth / 2, page.clientHeight / 2));
    let pinch = null;
    let tap = null;
    const point = (t) => spotIn(page, t);
    page.addEventListener('touchstart', (e) => {
      if (!page.hpFit) return;
      if (e.touches.length === 2) {
        const [a, b] = [point(e.touches[0]), point(e.touches[1])];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: page.hpZoom };
        tap = null;
      } else if (e.touches.length === 1) {
        // (Tapping the pet, or the fortune ball, again and again isn't zooming.)
        if (e.target.closest && e.target.closest('.hp-pet-live, .hp-ball')) {
          tap = null;
          return;
        }
        const p = point(e.touches[0]);
        const now = Date.now();
        if (tap && now - tap.at < 300 && Math.hypot(p.x - tap.x, p.y - tap.y) < 30) {
          e.preventDefault();
          zoomTo(page.hpZoom > 1 ? 1 : 2.5, p.x, p.y);
          tap = null;
        } else {
          tap = { ...p, at: now };
        }
      }
    }, { passive: false });
    page.addEventListener('touchmove', (e) => {
      if (!pinch || e.touches.length !== 2 || !page.hpFit) return;
      e.preventDefault();
      const [a, b] = [point(e.touches[0]), point(e.touches[1])];
      zoomTo((pinch.z * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }, { passive: false });
    page.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinch = null; });
    page.addEventListener('touchcancel', () => { pinch = null; });
  }

  // The weather on a page (behind its pieces), or on someone's card. (A thunderstorm has more to it:
  // clouds drifting along the top, and lightning. Only drawn again when it's changed, so it carries
  // on as the page or card around it is.)
  const SKY_PARTS = { storm: ['hp-storm-clouds far', 'hp-storm-clouds', 'hp-storm-bolt far', 'hp-storm-bolt'], meteors: ['hp-meteor', 'hp-meteor', 'hp-meteor'] };
  // (Shooting stars: each on a time of its own, and somewhere new each time it comes: in the upper
  // part of the sky, mostly falling down to the left, now and then to the right.)
  const METEOR_TIMES = [11, 17, 23];
  const aimMeteor = (m) => {
    const right = Math.random() < 0.3;
    m.style.left = `${(right ? 5 : 30) + Math.random() * 60}%`;
    m.style.top = `${Math.random() * 45}%`;
    m.style.setProperty('--a', `${right ? 25 + Math.random() * 20 : 135 + Math.random() * 20}deg`);
    m.style.setProperty('--len', `${90 + Math.random() * 80}px`);
    m.style.setProperty('--d', `${200 + Math.random() * 160}px`);
  };
  function setSky(sky, kind) {
    const k = SKIES[kind] ? kind : 'none';
    if (sky.dataset.sky === k) return;
    sky.dataset.sky = k;
    sky.className = `hp-sky hp-sky-${k}`;
    inStep(sky);
    sky.replaceChildren(...(SKY_PARTS[k] || []).map((cls, i) => {
      const part = document.createElement('i');
      part.className = cls;
      if (cls === 'hp-meteor') {
        part.style.setProperty('--t', `${METEOR_TIMES[i]}s`);
        part.style.setProperty('--late', `${[9.5, 12, 14][i]}s`);
        aimMeteor(part);
        part.addEventListener('animationiteration', () => aimMeteor(part));
      }
      return part;
    }));
  }

  window.Homepage = {
    WIDTH, FONTS, EFFECTS, BOXES, FRAMES, TAPES, PAPERS, ME_STYLES, PATTERNS, SKIES, PERKS, PIXEL, PIXEL_NAMES, DECOS, decoEl, fxInStep,
    COUNTERS, GUESTBOOKS, MUSICS, SHELVES, BUTTONS, ASKS, PETS, TRAILS, CLICKS, PIECE_NAMES, WINDOWS, TASKBARS, DESKTOP, SCENES, sceneSwatch, windowSwatch,
    pixelSrc, pixelRatio, backgroundStyle, patternSwatch, patternLayer, pieceEl, starter, mount, setSky, light, hush,
    // (a call's starting: any song playing stops)
    songsOff,
    // (a piece's video popped up, or its sound played, to try: the editor)
    popVideo, closeTopPopup, playSound,
    petEl, petRoom, petMeters, fullWords, happyWords,
    ROOM, ROOM_DEFAULT, ROOM_SLOTS, THING_LISTS, THINGS_MAX, ROOM_TIERS, roomGeo: (room) => geoOf(room && room.tier), furnish, newThing, arrange, roomSwatch, dewIcon, thingArt: thingOf, MORE, WEAR, WEAR_SLOTS, canWear,
    // (its owner fed the page's pet, or played with it, from elsewhere: it does it)
    petDid: (page, what, info) => { if (page.hpPet) page.hpPet.did(what, info); },
    // (the sheet of a pet's frames, to look at them)
    petSheet,
    petBox,
    // (a taste of the effects for visitors: the editor, as one's picked)
    showEffects: (page, which) => { if (page.hpFx) page.hpFx.demo(which); },
    // (effects over something else, to try: Glow's box)
    effectsOver: (host, settings) => {
      const fx = effectsOn(host, host);
      fx.set(settings, true);
      return fx;
    },
    // (someone signed a guestbook, or asked or answered a question, that's showing: read it again)
    reloadGuestbooks: (page, ctx) => { for (const n of page.querySelectorAll('.hp-guestbook')) loadGuestbook(n, ctx); },
    reloadQuestions: (page, ctx) => { for (const n of page.querySelectorAll('.hp-ask')) loadQuestions(n, ctx); },
  };
})();
