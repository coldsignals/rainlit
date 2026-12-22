'use strict';

// Gifts: an effect around a picture (lib/looks.js GIFT_DECOS) that's free to claim for a while
// (Christmas '26: till the end of December 2026), and kept by whoever claimed it. Never sold, and
// nothing to do with Glow. Each person's, on their row (users.gifts, as JSON): for each gift,
// when they were told of it (the bell: lib/notices.js; once), when its box was shown (the app's
// popup; once, on whichever device) and when they claimed it.

const { db } = require('./db');
const { GIFT_DECOS } = require('./looks');

class GiftError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function of(u) {
  try {
    const g = u && u.gifts ? JSON.parse(u.gifts) : {};
    return g && typeof g === 'object' && !Array.isArray(g) ? g : {};
  } catch {
    return {};
  }
}
const keep = (userId, g) => db.prepare('UPDATE users SET gifts = ? WHERE id = ?').run(JSON.stringify(g), String(userId));
const row = (userId) => db.prepare('SELECT id, gifts FROM users WHERE id = ?').get(String(userId));

const open = (key, now = Date.now()) => Boolean(GIFT_DECOS[key]) && now < GIFT_DECOS[key].until;
// The ones they've claimed.
const owned = (u) => Object.keys(GIFT_DECOS).filter((k) => (of(u)[k] || {}).at);
const owns = (u, key) => Boolean((of(u)[key] || {}).at);
// The ones there to claim now, that they haven't: { key, until, seen (its box was shown) }.
function offers(u, now = Date.now()) {
  const g = of(u);
  return Object.keys(GIFT_DECOS).filter((k) => open(k, now) && !(g[k] || {}).at).map((k) => ({ key: k, until: GIFT_DECOS[k].until, seen: Boolean((g[k] || {}).seen) }));
}

// The ones to tell them of (once each): marked told, and returned, for the bell.
function toTell(userId, now = Date.now()) {
  const u = row(userId);
  if (!u) return [];
  const g = of(u);
  const fresh = Object.keys(GIFT_DECOS).filter((k) => open(k, now) && !(g[k] || {}).at && !(g[k] || {}).told);
  if (!fresh.length) return [];
  for (const k of fresh) g[k] = { ...(g[k] || {}), told: now };
  keep(userId, g);
  return fresh;
}

// Its box was shown to them.
function seen(userId, key, now = Date.now()) {
  const u = row(userId);
  if (!u || !GIFT_DECOS[key]) return;
  const g = of(u);
  if ((g[key] || {}).seen) return;
  g[key] = { ...(g[key] || {}), seen: now };
  keep(userId, g);
}

// Claiming one: theirs from now on (again: still theirs). Not after it's over.
function claim(userId, key, now = Date.now()) {
  if (!GIFT_DECOS[key]) throw new GiftError("That isn't a gift.", 404);
  const u = row(userId);
  if (!u) throw new GiftError('Sign in first.', 401);
  const g = of(u);
  if ((g[key] || {}).at) return;
  if (!open(key, now)) throw new GiftError('That gift was only there for a while, and the while is over.', 410);
  g[key] = { ...(g[key] || {}), at: now, seen: (g[key] || {}).seen || now };
  keep(userId, g);
}

// The notice about one, for one person (lib/notices.js: its ref).
const noticeRef = (userId, key) => `gift:${key}:${userId}`;

module.exports = { GiftError, open, owned, owns, offers, toTell, seen, claim, noticeRef };
