'use strict';

// Everything live: each signed-in tab keeps one WebSocket open to the server.
// Over it the server shares who's online, rings you when a friend calls, and
// relays the small setup messages that let two browsers connect for a call.
// Audio and video never pass through here.

const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { userForToken, tokenFrom, sha256, sameOrigin } = require('./auth');
const { userById, publicUser, areFriends, friendIdsOf } = require('./people');
const dms = require('./dms');
const push = require('./push');
const spaces = require('./spaces');
const sounds = require('./sounds');
const callrecord = require('./callrecord');
const traces = require('./traces');
const voice = require('./voice');
const { hasBlocked } = require('./safety');
const { db } = require('./db');

// How long someone can be disconnected before their spot in a call is released.
// If everyone is disconnected this long, the call ends.
const RECONNECT_MS = (Number(process.env.RECONNECT_MINUTES) || 30) * 60_000;
// Phones freeze an app's page when they've been locked a while (to save battery), even in a
// call. The call itself carries on without the page, so a page that said it was being frozen
// mid-call (see 'frozen') keeps its place this long: all night, if both phones are asleep.
const FROZEN_MS = 12 * 3600_000;
// Drops shorter than this are treated as a blip and not shown to the other person.
const AWAY_GRACE_MS = (Number(process.env.AWAY_GRACE_SECONDS) || 8) * 1000;
// A page in a call that has stopped talking to us while its connection stays open (its
// phone paused the app, say): pages ping every 10 seconds, or at worst about once a minute
// in the background, so after this long it's gone as far as the call's concerned. Closing
// the connection marks them away; when the page wakes up it reconnects and joins again.
const SILENT_MS = (Number(process.env.SILENT_SECONDS) || 90) * 1000;
// How long to remember a finished call, so someone reconnecting late sees how it ended.
const ENDED_KEEP_MS = 6 * 3600_000;
// How long a call rings before it counts as unanswered.
const RING_MS = 60_000;

const ID_RE = /^[A-Za-z0-9-]{8,64}$/;
const MAX_LOG = 500;

function newId() {
  return crypto.randomBytes(12).toString('hex');
}

function send(ws, msg) {
  if (ws && ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

function formatDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m ${s % 60}s`;
}

// ---------- Who's online ----------

/** userId -> that user's open connections (one per tab or device) */
const sockets = new Map();
// (However many tabs and devices someone has open, but not thousands: each one costs the server.)
const SOCKETS_MAX = 20;

function socketsOf(userId) {
  return sockets.get(userId) || new Set();
}

function sendToUser(userId, msg) {
  for (const ws of socketsOf(userId)) send(ws, msg);
}

// Everyone with Rainlit open (an announcement, say).
function sendToEveryone(msg) {
  for (const set of sockets.values()) for (const ws of set) send(ws, msg);
}

// Whether any of the person's devices has Rainlit open. If not, their phone gets a push
// notification instead (see lib/push.js).
// (The Android app says when it's in the background; its phone gets push notes then.)
const isOnline = (userId) => [...socketsOf(userId)].some((ws) => !ws.background);
// Everyone that's so (lib/dew.js collects for them).
const onlineIds = () => [...sockets.keys()].filter(isOnline);
// And since when: the connection of theirs that's been open longest (out of the background longest,
// on a phone), or null. (lib/dew.js collects from then.)
function onlineSince(userId) {
  let since = null;
  for (const ws of socketsOf(userId)) if (!ws.background && (since === null || ws.onlineAt < since)) since = ws.onlineAt;
  return since;
}
// (Told just before one of someone's connections stops counting as online, closed or gone to the
// background, while it still does: lib/dew.js collects up to then.)
let beforeOffline = () => {};
function setBeforeOffline(fn) {
  beforeOffline = fn;
}
function goingOffline(ws) {
  if (ws.background) return;
  try {
    beforeOffline(ws.userId);
  } catch (err) {
    console.error('[offline]', err.message);
  }
}

function pushRing(target, callerId, note) {
  if (isOnline(target)) return;
  const caller = userById(callerId);
  push.send(target, { ...note, from: { id: callerId, name: caller ? caller.display_name : 'A friend' } }, { topic: `ring${callerId}`, ttl: 60 });
}

// What friends see. "Appear offline" hides you completely; "do not disturb" shows as that (red)
// while you're here; otherwise you're away if you picked away or every tab you have open has gone
// idle.
function presenceOf(userId) {
  const u = userById(userId);
  const conns = socketsOf(userId);
  if (!u || u.presence === 'invisible' || !conns.size) return 'offline';
  if (u.presence === 'dnd') return 'dnd';
  if (u.presence === 'away') return 'away';
  return [...conns].some((ws) => !ws.idle) ? 'online' : 'away';
}

const lastPresence = new Map();

// Tells your friends, and people in your spaces, if your presence changed (with what you're
// doing: see below).
function announcePresence(userId) {
  const p = presenceOf(userId);
  if (lastPresence.get(userId) === p) return;
  lastPresence.set(userId, p);
  const msg = { type: 'presence', id: userId, presence: p, doing: doingOf(userId) };
  for (const id of new Set([...friendIdsOf(userId), ...spaces.coMembersOf(userId)])) sendToUser(id, msg);
}

// ---------- What people are doing (their activity) ----------
// "Playing Hades", or "Listening to (a song) by (an artist)": from Rainlit for Windows, only if
// its person said yes. It goes to the same people who see them online, only while they don't
// appear offline, and it's never kept. Each connection has its own; the newest one counts.

const DOING_WORDS = 150;
const oneLine = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const msIn = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 86_400_000 ? Math.round(Number(v)) : null);

// What an app sent, as it's passed on: { playing: { name, since }, listening: { title, artist,
// album, app, position, duration, at } } (either can be missing), or null.
function cleanDoing(d, before) {
  if (!d || typeof d !== 'object') return null;
  const out = {};
  const name = d.playing && typeof d.playing === 'object' ? oneLine(d.playing.name, 100) : '';
  if (name) out.playing = { name, since: before && before.playing && before.playing.name === name ? before.playing.since : Date.now() };
  const l = d.listening && typeof d.listening === 'object' ? d.listening : null;
  const title = l ? oneLine(l.title, DOING_WORDS) : '';
  if (title) {
    out.listening = {
      title, artist: oneLine(l.artist, DOING_WORDS), album: oneLine(l.album, DOING_WORDS), app: oneLine(l.app, 40),
      position: msIn(l.position), duration: msIn(l.duration), at: Date.now(),
    };
  }
  return out.playing || out.listening ? out : null;
}

// Someone's activity now (null: nothing, or they appear offline).
function doingOf(userId) {
  if (presenceOf(userId) === 'offline') return null;
  let newest = null;
  for (const ws of socketsOf(userId)) if (ws.doing && (!newest || ws.doingAt > newest.doingAt)) newest = ws;
  return newest ? newest.doing : null;
}

// Tells them (on their other devices too), their friends, and people in their spaces.
function announceDoing(userId) {
  if (presenceOf(userId) === 'offline') return;
  const msg = { type: 'doing', id: userId, doing: doingOf(userId) };
  for (const id of new Set([userId, ...friendIdsOf(userId), ...spaces.coMembersOf(userId)])) sendToUser(id, msg);
}

// An app saying what's happening now. (At most every 2 seconds each: a quicker one waits.)
function setDoing(ws, doing) {
  clearTimeout(ws.doingWait);
  const wait = 2000 - (Date.now() - (ws.doingSent || 0));
  if (wait > 0) {
    ws.doingWait = setTimeout(() => setDoing(ws, doing), wait);
    return;
  }
  ws.doingSent = Date.now();
  ws.doing = cleanDoing(doing, ws.doing);
  ws.doingAt = Date.now();
  announceDoing(ws.userId);
}

// Tells your friends, and everyone in your spaces, about a new name, picture, status or badge.
function announceProfile(user) {
  const msg = { type: 'profile', user: publicUser(user) };
  for (const id of new Set([...friendIdsOf(user.id), ...spaces.coMembersOf(user.id)])) sendToUser(id, msg);
}

// Both people's friend lists changed (a request, an accept, a removal).
function friendsChanged(...userIds) {
  for (const id of userIds) sendToUser(id, { type: 'friends-changed' });
  for (const id of userIds) {
    lastPresence.delete(id); // new friends need to hear it even if it didn't change
    announcePresence(id);
  }
}

// After a password change: sign out every other device that's still connected. (`why`:
// what those devices are told, 'deleted' if the account's gone.)
function closeOtherSessions(userId, keepToken, why = '') {
  const keep = sha256(keepToken || '');
  for (const ws of socketsOf(userId)) {
    if (ws.tokenHash !== keep) {
      send(ws, { type: 'signed-out', why: why || undefined });
      ws.close();
    }
  }
}

// An account that's been deleted: out of any call or voice channel, and signed out everywhere.
// (`why`: what their devices are told: 'deleted', or 'suspended'.)
function forgetUser(userId, why = 'deleted') {
  for (const room of [...rooms.values()]) if (room.members.has(userId)) removeMember(room, userId, 'leave');
  if (voiceOf.has(userId)) voiceLeave(userId);
  closeOtherSessions(userId, null, why);
}

// ---------- Rooms, calls & signaling ----------
//
// Each pair of friends has one room. A *call* starts the first time both are in the
// room together, and keeps going as long as at least one person is still in it.
//
// If someone's connection drops, their spot is held and the call carries on for
// whoever is still there. When they come back (same device or another one) they
// slot straight back in.
//
// The call ends when:
//   - the last person still connected presses Leave, or
//   - nobody has been connected for RECONNECT_MINUTES.

/**
 * @typedef {{ id:string, name:string, ws:any, state:object, connected:boolean,
 *   awaySince:number|null, awayAnnounced:boolean, announceTimer:any, expireTimer:any, expiresAt:number,
 *   frozen:boolean, heardAt:number|null, heardTraced:boolean }} Member
 * @typedef {{ id:string, startedAt:number, endedAt:number|null, log:object[], seq:number }} Call
 * @typedef {{ id:string, pair:string[], members:Map<string,Member>, call:Call|null, lastEnded:Call|null,
 *   cleanupTimer:any, ring:{caller:string,target:string}|null, ringTimer:any, noRing:string|null }} Room
 */

/** @type {Map<string, Room>} */
const rooms = new Map();

const pairOf = (x, y) => (x < y ? [x, y] : [y, x]);

function getRoom(x, y) {
  const pair = pairOf(x, y);
  const id = pair.join(':');
  let room = rooms.get(id);
  if (!room) {
    room = { id, pair, members: new Map(), call: null, lastEnded: null, cleanupTimer: null, ring: null, ringTimer: null, noRing: null };
    rooms.set(id, room);
  }
  clearTimeout(room.cleanupTimer);
  room.cleanupTimer = null;
  return room;
}

function maybeDeleteRoom(room) {
  if (room.members.size || room.call || room.restored) return;
  if (!room.lastEnded) return void rooms.delete(room.id);
  // Remember the last call for a while so someone reconnecting late can see how it ended.
  clearTimeout(room.cleanupTimer);
  room.cleanupTimer = setTimeout(() => {
    if (!room.members.size && !room.call) rooms.delete(room.id);
  }, ENDED_KEEP_MS);
}

const connected = (room) => [...room.members.values()].filter((m) => m.connected);

function broadcast(room, msg, exceptId = null) {
  for (const m of room.members.values()) if (m.id !== exceptId && m.connected) send(m.ws, msg);
}

function peerInfo(m) {
  return { id: m.id, name: m.name, state: m.state, away: !m.connected, awaySince: m.awaySince };
}

function publicCall(call) {
  return call && { id: call.id, startedAt: call.startedAt, endedAt: call.endedAt, log: call.log };
}

function logEvent(room, kind, data = {}, t = Date.now()) {
  const call = room.call;
  if (!call) return;
  const entry = { seq: ++call.seq, t, kind, ...data };
  call.log.push(entry);
  if (call.log.length > MAX_LOG) call.log.shift();
  broadcast(room, { type: 'log', entry, now: Date.now() });
}

// The call debug log (lib/traces.js): what the server saw of a call, when someone in it has
// Settings > Call debug log on.
function traceRoom(room, kind, data = {}) {
  if (!room.traced) return;
  try {
    traces.add({ pair: room.id, callId: room.call ? room.call.id : null, kind, data });
  } catch (err) {
    console.error('[trace]', err.message);
  }
}

function names(room) {
  return connected(room).map((m) => m.name).join(' and ');
}

// ---------- Calls going on, kept through a restart ----------
// A call lives in the server's memory. This keeps a note of each one going (lib/db.js:
// active_calls), so the server restarting (an update) doesn't lose it, however long it's been
// going. Back up, the server waits for the two of them: the first back is in it again at once,
// its id and its start as they were (the timer carries on), and the other one away until they're
// back too; nobody's rung. If neither is back in time, it ended when it was last known to be
// going, and the conversation's note of it says how long it was.

const STAMP_MS = 15_000;
const keptCalls = {
  save: db.prepare('INSERT OR REPLACE INTO active_calls (pair, call_id, started_at, caller_id, seen_at) VALUES (?, ?, ?, ?, ?)'),
  forget: db.prepare('DELETE FROM active_calls WHERE pair = ?'),
  seen: db.prepare('UPDATE active_calls SET seen_at = ? WHERE pair = ? AND call_id = ?'),
  all: db.prepare('SELECT * FROM active_calls'),
};

function keepCall(room, callerId = null) {
  keptCalls.save.run(room.id, room.call.id, room.call.startedAt, callerId, Date.now());
}

// When a room's call was last known to be going: now, with anyone in it; otherwise when the last
// of them was last seen (or heard by the other). (Nobody at all: not known.)
function liveAt(room) {
  const members = [...room.members.values()];
  if (!members.length) return null;
  if (members.some((m) => m.connected)) return Date.now();
  return Math.max(...members.map((m) => Math.max(m.awaySince || 0, m.heardAt || 0))) || null;
}

// (Every few seconds, and as the server stops: stopping.)
function stampCalls() {
  for (const room of rooms.values()) {
    const at = room.call && liveAt(room);
    if (at) keptCalls.seen.run(at, room.id, room.call.id);
  }
}

// The calls going on when the server last stopped: each waits for its two people.
function restoreCalls() {
  for (const r of keptCalls.all.all()) {
    const [a, b] = String(r.pair).split(':');
    if (!a || !b) {
      keptCalls.forget.run(r.pair);
      continue;
    }
    const room = getRoom(a, b);
    room.restored = { id: r.call_id, startedAt: r.started_at, caller: r.caller_id, seenAt: Math.max(r.started_at, r.seen_at) };
    clearTimeout(room.restoreTimer);
    room.restoreTimer = setTimeout(() => endRestored(room), RECONNECT_MS);
  }
}

// The first of them back after a restart: in the call again at once, as it was. The other one is
// away (since the call was last known to be going) until they're back too, their place held.
function restoreCall(room, me) {
  const r = room.restored;
  room.restored = null;
  clearTimeout(room.restoreTimer);
  room.call = { id: r.id, startedAt: r.startedAt, endedAt: null, log: [], seq: 0 };
  me.wasInCall = true;
  me.resume = null;
  const otherId = room.pair.find((id) => id !== me.id);
  if (!room.members.has(otherId)) {
    const u = userById(otherId);
    const other = {
      id: otherId, name: u ? u.display_name : '', ws: null, tab: null, state: cleanState(), connected: false,
      awaySince: r.seenAt, awayAnnounced: true, announceTimer: null, expireTimer: null, expiresAt: 0,
      frozen: false, heardAt: null, heardTraced: false, wasInCall: true, resume: null,
    };
    room.members.set(otherId, other);
    holdSpot(room, other, RECONNECT_MS);
  }
  for (const id of room.pair) callrecord.callStarted(id, room.pair.find((x) => x !== id), room.call, r.caller);
  keepCall(room, r.caller);
  console.log(`[call] picked up again after a restart, ${formatDuration(Date.now() - r.startedAt)} in`);
  traceRoom(room, 'call-restored', { who: me.name, inMin: Math.round((Date.now() - r.startedAt) / 60_000) });
}

// Neither of them came back after a restart: the call ended when it was last known to be going.
function endRestored(room) {
  const r = room.restored;
  if (!r || room.call) return;
  room.restored = null;
  room.call = { id: r.id, startedAt: r.startedAt, endedAt: null, log: [], seq: 0 };
  endCall(room, r.seenAt, 'nobody-back-after-restart');
}

// The server's stopping (an update): when each call was last known to be going, as of now.
function stopping() {
  try {
    stampCalls();
  } catch (err) {
    console.error('[calls]', err.message);
  }
}

function startCallIfReady(room) {
  if (room.call || connected(room).length < 2) return;
  // After the server restarts (an update), people come back still in the same call. Carry
  // that call on, with its original start time, instead of starting a new one. (One of them
  // may have rung the other in the meantime, giving up their claim; the other's still counts.)
  const claims = connected(room).map((m) => m.resume).filter(Boolean);
  const resumed = claims.length > 0 && claims.every((c) => c.id === claims[0].id);
  room.call = resumed
    ? { id: claims[0].id, startedAt: Math.min(...claims.map((c) => c.startedAt)), endedAt: null, log: [], seq: 0 }
    : { id: newId(), startedAt: Date.now(), endedAt: null, log: [], seq: 0 };
  for (const m of room.members.values()) {
    m.wasInCall = true;
    m.resume = null;
  }
  // (In the call records of either of them who keeps one: lib/callrecord.js.)
  for (const id of room.pair) callrecord.callStarted(id, room.pair.find((x) => x !== id), room.call, resumed || !room.ring ? null : room.ring.caller);
  keepCall(room, resumed || !room.ring ? null : room.ring.caller);
  console.log(`[call] ${resumed ? 'picked up again' : 'started'} with ${names(room)}`);
  broadcast(room, { type: 'call-started', call: publicCall(room.call), now: Date.now() });
  logEvent(room, 'start', { names: connected(room).map((m) => m.name) });
  traceRoom(room, 'call-started', { resumed, who: names(room) });
  // "Bea started a call" in their conversation (but not again when a call's picked up after a restart).
  if (!resumed) noteCall(room, { started: true, call: room.call.id }, room.ring ? room.ring.caller : null, room.call.startedAt);
}

// Leaves a note about a call in the two people's conversation ("Call, 12 min" or
// "Missed call"). Saved if the conversation is saving, shown live either way.
function noteCall(room, meta, author = null, at = Date.now()) {
  const [a, b] = room.pair;
  const dm = dms.getDm(a, b);
  const fields = { id: newId(), dm: dm.id, author, kind: 'call', meta, at };
  const message = dm.save ? dms.addMessage(fields) : dms.passing(fields);
  for (const id of room.pair) sendToUser(id, { type: 'dm-message', message });
}

function endCall(room, endedAt = Date.now(), why = '') {
  const call = room.call;
  if (!call) return;
  traceRoom(room, 'call-ended', { why, lastedMin: Math.round((endedAt - call.startedAt) / 60_000) });
  noteCall(room, { durationMs: endedAt - call.startedAt, call: call.id }, null, endedAt);
  for (const id of room.pair) callrecord.callEnded(id, call, endedAt);
  keptCalls.forget.run(room.id);
  call.endedAt = endedAt;
  call.seq++;
  call.log.push({ seq: call.seq, t: endedAt, kind: 'end', durationMs: endedAt - call.startedAt });
  room.call = null;
  room.lastEnded = call;
  for (const m of room.members.values()) {
    clearTimeout(m.announceTimer);
    clearTimeout(m.expireTimer);
  }
  room.members.clear();
  tellWaiting(room);
  console.log(`[call] ended after ${formatDuration(endedAt - call.startedAt)}`);
  maybeDeleteRoom(room);
}

/** reason: 'leave' (pressed Leave) | 'timeout' (didn't come back) | 'replaced' (rejoined from another device) */
function removeMember(room, memberId, reason) {
  const m = room.members.get(memberId);
  if (!m) return;
  traceRoom(room, 'member-removed', { who: m.name, reason });
  clearTimeout(m.announceTimer);
  clearTimeout(m.expireTimer);
  room.members.delete(memberId);
  broadcast(room, { type: 'peer-left', id: memberId, reason });
  if (reason === 'replaced') return; // their new connection takes over right away

  if (room.call) {
    if (connected(room).length === 0 && reason === 'leave') {
      // The last person still in the call left on purpose: the call is over.
      logEvent(room, 'leave', { id: m.id, name: m.name });
      endCall(room, Date.now(), 'last-one-left');
    } else if (room.members.size === 0) {
      // Everyone dropped and nobody came back. The call ended when the last person was last
      // seen (or heard, by the other one).
      endCall(room, Math.max(m.awaySince || 0, m.heardAt || 0) || Date.now(), 'nobody-came-back');
    } else {
      logEvent(room, reason === 'leave' ? 'leave' : 'timeout', { id: m.id, name: m.name });
    }
  }
  if (m.id === room.noRing) room.noRing = null;
  updateRing(room);
  tellWaiting(room);
  maybeDeleteRoom(room);
}

function markAway(room, m) {
  m.connected = false;
  m.ws = null;
  m.awaySince = Date.now();
  m.awayAnnounced = false;
  clearTimeout(m.announceTimer);
  clearTimeout(m.expireTimer);
  updateRing(room);

  if (!room.call) {
    // No call yet (they were waiting alone). Just tidy up if they don't return soon.
    holdSpot(room, m, AWAY_GRACE_MS * 3);
    return;
  }
  // Short blips are ignored. Only tell the other person once it's clearly a real drop.
  m.announceTimer = setTimeout(() => {
    m.awayAnnounced = true;
    tellWaiting(room);
    traceRoom(room, 'away-announced', { who: m.name });
    broadcast(room, { type: 'peer-away', id: m.id, awaySince: m.awaySince, now: Date.now() }, m.id);
    logEvent(room, 'away', { id: m.id, name: m.name }, m.awaySince);
  }, AWAY_GRACE_MS);
  holdSpot(room, m, m.frozen ? FROZEN_MS : RECONNECT_MS);
}

// Someone away keeps their place in the call this much longer; after that, they're out.
function holdSpot(room, m, ms) {
  clearTimeout(m.expireTimer);
  m.expiresAt = Date.now() + ms;
  m.expireTimer = setTimeout(() => removeMember(room, m.id, 'timeout'), ms);
}

// Someone away whose voice (or anything else of theirs) still reaches the other person: their
// phone has frozen Rainlit's page, most likely, which doesn't stop the call itself. They're
// still in it, whatever their link to here says.
function stillHeard(room, m) {
  m.heardAt = Date.now();
  if (m.expiresAt - Date.now() < RECONNECT_MS) holdSpot(room, m, RECONNECT_MS);
  if (!m.heardTraced) {
    m.heardTraced = true;
    traceRoom(room, 'still-heard', { who: m.name });
  }
}

// ---------- "Waiting for you" ----------
// One of a pair is in their call and the other isn't: still waiting after the ringing stopped,
// or carrying on after the other one dropped out or left. The one who isn't sees it in their
// conversation (with a way to join) for as long as it lasts.

function waitingOne(room) {
  const inIt = room.pair.filter((id) => room.members.has(id));
  if (inIt.length === 1) return inIt[0];
  // (Both in it, but one gone, their place held: a phone that closed the app, say. The other's
  // still in their call, which is what the one coming back is told, so the app can rejoin it.)
  const here = inIt.filter((id) => room.members.get(id).connected);
  return here.length === 1 ? here[0] : null;
}

// (`away`: their connection dropped a while ago, and their spot is being held for them.)
function waitingNote(room, forUser) {
  const other = room.pair.find((id) => id !== forUser);
  const m = waitingOne(room) === other ? room.members.get(other) : null;
  if (!m) return { type: 'call-waiting', with: other, on: false };
  return { type: 'call-waiting', with: other, on: true, call: Boolean(room.call), away: m.awayAnnounced };
}

// (What was last said about who's waiting, so it's said again only when that changes.)
function waitingKey(room) {
  const who = waitingOne(room);
  return who ? `${who}:${room.call ? room.call.id : ''}:${room.members.get(who).awayAnnounced ? 'away' : ''}` : '';
}

function tellWaiting(room) {
  const key = waitingKey(room);
  if ((room.waitingTold || '') === key) return;
  room.waitingTold = key;
  for (const id of room.pair) sendToUser(id, waitingNote(room, id));
}

// ---------- Ringing ----------
//
// Before a call has started, whoever is waiting in it rings the other person on
// every device they have open, until they join, decline, or a minute passes.

function ringMessage(room) {
  const caller = userById(room.ring.caller);
  return { type: 'ring', from: caller ? publicUser(caller) : { id: room.ring.caller } };
}

function updateRing(room) {
  let want = null;
  const waiting = connected(room);
  // Someone coming back to a call the server lost in a restart isn't calling anew: no ringing.
  if (!room.call && waiting.length === 1 && !waiting[0].resume) {
    const caller = waiting[0].id;
    const target = room.pair.find((id) => id !== caller);
    if (!room.members.has(target) && room.noRing !== caller) want = { caller, target };
  }
  const same = want && room.ring && want.caller === room.ring.caller && want.target === room.ring.target;
  if (same || (!want && !room.ring)) return;

  if (room.ring) {
    sendToUser(room.ring.target, { type: 'ring-stop', from: room.ring.caller });
    pushRing(room.ring.target, room.ring.caller, { type: 'ring-end', missed: !room.call });
    clearTimeout(room.ringTimer);
    // It stopped ringing without the call starting: they missed it (or declined).
    if (!room.call) noteCall(room, { missed: true }, room.ring.caller);
  }
  room.ring = want;
  if (!want) return;
  sendToUser(want.target, ringMessage(room));
  pushRing(want.target, want.caller, { type: 'ring' });
  room.ringTimer = setTimeout(() => {
    // Nobody answered. Stop ringing, and let the caller know.
    if (room.ring !== want) return;
    room.noRing = want.caller;
    updateRing(room);
    sendToUser(want.caller, { type: 'no-answer', id: want.target });
  }, RING_MS);
}

function declineRing(ws, msg) {
  const callerId = String(msg.from || '');
  const room = rooms.get(pairOf(ws.userId, callerId).join(':'));
  if (!room || !room.ring || room.ring.target !== ws.userId) return;
  room.noRing = callerId;
  updateRing(room);
  sendToUser(callerId, { type: 'declined', id: ws.userId });
}

// ---------- Joining a call ----------

function cleanState(s) {
  s = s && typeof s === 'object' ? s : {};
  return {
    mic: Boolean(s.mic), cam: Boolean(s.cam), screen: Boolean(s.screen), phone: Boolean(s.phone), micBusy: Boolean(s.micBusy), deaf: Boolean(s.deaf),
    // (An app that can show a camera and a screen at once; the stream its own screen goes out on, and
    // whether it's going out there now, beside the camera, or in the camera's place, as before.)
    both: Boolean(s.both), share: typeof s.share === 'string' && /^[\w{}-]{1,64}$/.test(s.share) ? s.share : null, apart: Boolean(s.apart),
    // (An app that asks before showing a screen (Watch stream), and whether it's watching its friend's.)
    watch: Boolean(s.watch), watching: Boolean(s.watching),
    // (Whether it's hidden its friend's camera (Hide camera): theirs stops sending it.)
    hidesCam: Boolean(s.hidesCam),
  };
}

function handleJoin(ws, msg) {
  const user = userById(ws.userId);
  const friendId = String(msg.with || '');
  if (!user || !areFriends(user.id, friendId)) return send(ws, { type: 'error', code: 'not-friends' });
  const cid = user.id;
  const name = user.display_name;
  const room = getRoom(cid, friendId);
  if (msg.trace) room.traced = true; // (someone in it has the call debug log on)

  // Reconnecting to a call that already ended while they were gone.
  if (msg.callId && room.lastEnded && room.lastEnded.id === msg.callId && (!room.call || room.call.id !== msg.callId)) {
    traceRoom(room, 'told-it-ended', { who: name, call: room.lastEnded.id.slice(0, 8) });
    send(ws, { type: 'call-ended', call: publicCall(room.lastEnded), now: Date.now() });
    maybeDeleteRoom(room);
    return null;
  }

  // The call they believe they're in, if the server doesn't know it (it restarted since, and had
  // no note of it: from before calls were kept through restarts). Up to a week old.
  const started = Number(msg.callStartedAt);
  const resume = msg.callId && ID_RE.test(String(msg.callId)) && !room.call
    && started > Date.now() - 7 * 24 * 3600_000 && started <= Date.now()
    ? { id: String(msg.callId), startedAt: started }
    : null;

  let me = room.members.get(cid);
  let returning = null; // { awayMs } if they were announced as away
  let how = 'joined'; // (for the call debug log)
  // Which tab or app it is (a new id each time one starts), to tell one connecting again from
  // the call opened somewhere else.
  const tab = ID_RE.test(String(msg.tab || '')) ? String(msg.tab) : null;

  if (me) {
    // Coming back: a network blip, a reload, a reopened app, or the call opened on another tab or device.
    const old = me.ws && me.ws !== ws && me.ws.readyState === me.ws.OPEN ? me.ws : null;
    // The same tab on a new connection, before its old one was seen to drop: something between
    // (a proxy) can cut one off without this end hearing for a while. That's not a move: the call's
    // own link (direct between the two) may never have broken, so it carries on as it was.
    const reconnected = Boolean(old && tab && me.tab === tab);
    const moved = Boolean(old) && !reconnected;
    if (old) old.call = null; // that tab stays signed in, it just isn't in the call any more
    if (moved) send(old, { type: 'replaced' });
    if (reconnected) old.terminate(); // (gone at that end already)
    clearTimeout(me.announceTimer);
    clearTimeout(me.expireTimer);
    if (me.awayAnnounced) returning = { awayMs: Date.now() - me.awaySince };
    how = reconnected ? 'reconnected' : moved ? 'moved-device' : me.connected ? 'rejoined' : 'came-back';
    Object.assign(me, { ws, tab, name, state: cleanState(msg.state), connected: true, awaySince: null, awayAnnounced: false, frozen: false, heardAt: null, heardTraced: false, resume });
    if (returning) broadcast(room, { type: 'peer-back', peer: peerInfo(me) }, cid);
    // Moved to another device: the other person connects to that one afresh.
    else if (moved) broadcast(room, { type: 'peer-moved', peer: peerInfo(me) }, cid);
  } else {
    // A fresh try at calling clears an earlier "no answer" or "declined".
    if (room.noRing === cid) room.noRing = null;
    me = {
      id: cid, name, ws, tab, state: cleanState(msg.state), connected: true, awaySince: null, awayAnnounced: false,
      announceTimer: null, expireTimer: null, expiresAt: 0, frozen: false, heardAt: null, heardTraced: false, wasInCall: false, resume,
    };
    room.members.set(cid, me);
    broadcast(room, { type: 'peer-joined', peer: peerInfo(me) }, cid);
  }
  // Back after the server restarted (an update) during their call: it carries on as it was.
  if (room.restored && !room.call) restoreCall(room, me);

  tellWaiting(room);
  const peer = [...room.members.values()].find((m) => m.id !== cid);
  send(ws, { type: 'joined', with: friendId, peer: peer ? peerInfo(peer) : null, call: publicCall(room.call), now: Date.now() });

  traceRoom(room, `member-${how}`, {
    who: name, awayS: returning ? Math.round(returning.awayMs / 1000) : undefined, claim: resume ? resume.id.slice(0, 8) : undefined,
  });
  if (room.call) {
    if (returning) logEvent(room, 'back', { id: cid, name, awayMs: returning.awayMs });
    else if (!me.wasInCall) logEvent(room, 'join', { id: cid, name });
    me.wasInCall = true;
  } else {
    startCallIfReady(room);
  }
  updateRing(room);
  return { room, member: me };
}

// Messages about the call you're in.
// Things one side fixed by itself during a call (like a mic the phone stopped), for the summary.
const NOTES = new Set(['mic-ended', 'mic-silent', 'mic-failed', 'sound-stalled', 'app-restarted']);

function handleCallMessage(ws, msg) {
  const session = ws.call;
  if (!session) return;
  const { room, member: me } = session;
  if (room.members.get(me.id) !== me || me.ws !== ws) return; // stale connection

  switch (msg.type) {
    case 'signal':
      broadcast(room, { type: 'signal', from: me.id, data: msg.data }, me.id);
      break;
    case 'state':
      me.state = cleanState(msg.state);
      broadcast(room, { type: 'state', from: me.id, state: me.state }, me.id);
      break;
    case 'delete':
      // Someone removed a file they sent straight to the other person during the call
      // (with saving off). Tell the other person so it vanishes for them too.
      if (!ID_RE.test(String(msg.id))) break;
      broadcast(room, { type: 'delete', id: String(msg.id), from: me.id, name: me.name }, me.id);
      break;
    case 'note':
      if (NOTES.has(msg.what)) logEvent(room, 'note', { id: me.id, name: me.name, what: msg.what });
      break;
    case 'trace':
      if (msg.on) room.traced = true; // (they turned the call debug log on during the call)
      break;
    case 'frozen':
      // Their phone is about to freeze Rainlit's page. If its link to here goes quiet now, they
      // haven't left: their place is held (see FROZEN_MS).
      me.frozen = true;
      break;
    case 'peer-heard':
      // The other person's page has gone quiet to us, but their voice still reaches this one.
      for (const m of room.members.values()) if (m !== me && !m.connected && room.call) stillHeard(room, m);
      break;
    case 'leave':
      removeMember(room, me.id, 'leave');
      ws.call = null;
      break;
  }
}

// ---------- Connections ----------

let BUILD = '';

// ----- Voice channels: who's in which -----
// The sound and video go through LiveKit (lib/voice.js). This keeps the list everyone sees:
// who's in each voice channel, and whether they're muted, deafened, on camera or sharing.
// People say when they join and leave; someone whose app vanishes is taken out after a little
// while, in case they're only reconnecting.

const VOICE_GRACE_MS = 20_000;
const voiceIn = new Map(); // channel id -> Map(user id -> { muted, deafened, video, screen, watching, since, ws, tab })
const voiceOf = new Map(); // user id -> the channel they're in
const voiceGone = new Map(); // user id -> timer for taking them out

function voiceList(channelId) {
  const members = voiceIn.get(channelId);
  // (watching: whose screens they're watching, of those sharing one now.)
  const sharing = (id) => Boolean(members && members.get(id) && members.get(id).screen);
  return members ? [...members].map(([id, s]) => ({
    id, muted: s.muted, deafened: s.deafened, video: s.video, screen: s.screen,
    watching: (s.watching || []).filter((w) => w !== id && sharing(w)), since: s.since, pub: voice.pubOf(id),
  })) : [];
}
// (Whose screens someone says they're watching: user ids, a few.)
const watchingOf = (v) => (Array.isArray(v) ? [...new Set(v.map(String).filter((id) => /^[\w-]{1,64}$/.test(id)))].slice(0, 25) : []);

function tellVoice(channelId) {
  const channel = spaces.channel(channelId);
  if (!channel) return;
  const msg = { type: 'voice-state', channel: channelId, members: voiceList(channelId) };
  for (const id of spaces.channelAudience(channel)) sendToUser(id, msg);
}

// (soft: their app went away without saying, and may be back: see lib/voice.js. session: the
// Cloudflare session they said they're leaving.)
function voiceLeave(userId, soft = false, session = '') {
  clearTimeout(voiceGone.get(userId));
  voiceGone.delete(userId);
  const channelId = voiceOf.get(userId);
  voice.left(userId, soft, session ? { session } : { channelId });
  if (!channelId) return;
  voiceOf.delete(userId);
  callrecord.voiceOut(userId, channelId);
  const members = voiceIn.get(channelId);
  if (members) {
    members.delete(userId);
    if (!members.size) voiceIn.delete(channelId);
  }
  tellVoice(channelId);
  if (!voiceIn.has(channelId)) groupCallEnded(channelId); // (the last one out of a group's call)
}

// ----- Group calls -----
// A group's call is its voice channel. The first one in starts it: the group's chat says so,
// and everyone else in the group is rung (on every device with Rainlit open, and phones get a
// notification) until they join or decline, or a minute passes. When the last one leaves,
// the chat says how long it lasted. Someone back in it after the server restarted (an
// update) carries it on, rather than starting it again.

const groupCalls = new Map(); // voice channel id -> { startedAt, ringing: Set(user id), ringTimer }

function groupCallNote(spaceId, authorId, meta, at = Date.now()) {
  const chat = spaces.groupChat(spaceId);
  if (!chat) return;
  const message = dms.addMessage({ id: newId(), dm: chat.id, author: authorId, kind: 'call', meta, at });
  for (const id of spaces.memberIds(spaceId)) sendToUser(id, { type: 'dm-message', message });
}

function groupCallStarted(channel, space, userId, msg) {
  const since = Number(msg.since);
  if (msg.again) {
    groupCalls.set(channel.id, { startedAt: since > 0 && since <= Date.now() ? since : Date.now(), ringing: new Set(), ringTimer: null });
    return;
  }
  const call = { startedAt: Date.now(), ringing: new Set(), ringTimer: null };
  groupCalls.set(channel.id, call);
  groupCallNote(space.id, userId, { started: true }, call.startedAt);
  const caller = userById(userId);
  const from = caller ? publicUser(caller) : { id: userId };
  const chat = spaces.groupChat(space.id);
  for (const id of spaces.memberIds(space.id)) {
    if (id === userId) continue;
    call.ringing.add(id);
    sendToUser(id, { type: 'group-ring', space: space.id, channel: channel.id, from });
    // A phone with Rainlit in the background: a notification that opens the group.
    if (!isOnline(id) && chat) {
      push.send(id, { type: 'message', from: { id: `ch:${chat.id}`, name: `${from.displayName || 'Someone'} started a call${space.name ? ` in ${space.name}` : ''}` } },
        { topic: `ring${channel.id}`, ttl: 60 });
    }
  }
  call.ringTimer = setTimeout(() => stopGroupRing(channel.id), RING_MS);
}

// Asking someone into the voice channel you're in ("Invite to voice"): they're rung, as for a group's
// call, with whose it is and where. Only someone who can join it and isn't in it already, and not if
// either's blocked the other; not the same person again for half a minute, nor more than a dozen
// a minute. The one asking hears how it went.
const VOICE_INVITE_AGAIN_MS = 30_000;
const VOICE_INVITES_A_MINUTE = 12;
const voiceInvited = new Map(); // `${from}:${to}` -> when
const voiceInvitesBy = new Map(); // from -> [when, ...] (the last minute's)
function voiceInvite(ws, msg) {
  const from = ws.userId;
  const to = String(msg.to || '');
  const channel = spaces.channel(String(msg.channel || ''));
  const answer = (ok, why = '') => send(ws, { type: 'voice-invite-sent', to, ok, why: why || undefined });
  if (!channel || channel.kind !== 'voice' || voiceOf.get(from) !== channel.id) return answer(false, "You're not in that voice channel now.");
  const member = to !== from && spaces.memberOf(channel.space_id, to);
  const access = member && spaces.channelAccess(channel, member);
  if (!access || !access.connect || hasBlocked(to, from) || hasBlocked(from, to)) return answer(false, "They can't be invited to this channel.");
  if (voiceOf.get(to) === channel.id) return answer(false, "They're in it already.");
  const now = Date.now();
  const key = `${from}:${to}`;
  if (now - (voiceInvited.get(key) || 0) < VOICE_INVITE_AGAIN_MS) return answer(false, 'You just invited them: give them a moment.');
  const recent = (voiceInvitesBy.get(from) || []).filter((t) => now - t < 60_000);
  if (recent.length >= VOICE_INVITES_A_MINUTE) return answer(false, "That's a lot of invites at once: wait a minute.");
  if (voiceInvited.size > 10_000) voiceInvited.clear();
  if (voiceInvitesBy.size > 10_000) voiceInvitesBy.clear();
  recent.push(now);
  voiceInvitesBy.set(from, recent);
  voiceInvited.set(key, now);
  const space = spaces.getSpace(channel.space_id);
  const inviter = userById(from);
  const who = inviter ? publicUser(inviter) : { id: from };
  sendToUser(to, { type: 'voice-invite', space: channel.space_id, channel: channel.id, name: channel.name, place: space ? space.name || '' : '', group: spaces.isGroup(space), from: who });
  // (A phone with Rainlit in the background: a notification.)
  if (!isOnline(to)) {
    push.send(to, { type: 'message', from: { id: `ch:${channel.id}`, name: `${who.displayName || 'Someone'} invites you to voice${space && space.name ? ` in ${space.name}` : ''}` } },
      { topic: `invite${channel.id}`, ttl: 60 });
  }
  answer(true);
}

// Stops ringing someone (they joined, or declined), or everyone.
function stopGroupRing(channelId, userId = null) {
  const call = groupCalls.get(channelId);
  if (!call) return;
  for (const id of userId ? [userId] : [...call.ringing]) {
    if (!call.ringing.delete(id)) continue;
    sendToUser(id, { type: 'group-ring-stop', channel: channelId });
  }
  if (!call.ringing.size) clearTimeout(call.ringTimer);
}

function groupCallEnded(channelId) {
  const call = groupCalls.get(channelId);
  const channel = spaces.channel(channelId);
  if (!call) return;
  stopGroupRing(channelId);
  groupCalls.delete(channelId);
  if (channel) groupCallNote(channel.space_id, null, { durationMs: Date.now() - call.startedAt });
}

function voiceJoin(ws, msg) {
  const channel = spaces.channel(String(msg.channel || ''));
  const member = channel && channel.kind === 'voice' && spaces.memberOf(channel.space_id, ws.userId);
  const access = member && spaces.channelAccess(channel, member);
  if (!access || !access.connect) return;
  if (voiceOf.get(ws.userId) !== channel.id) voiceLeave(ws.userId);
  clearTimeout(voiceGone.get(ws.userId));
  voiceGone.delete(ws.userId);
  const wasEmpty = !voiceIn.has(channel.id);
  if (!voiceIn.has(channel.id)) voiceIn.set(channel.id, new Map());
  const before = voiceIn.get(channel.id).get(ws.userId);
  voiceIn.get(channel.id).set(ws.userId, {
    muted: Boolean(msg.muted), deafened: Boolean(msg.deafened), video: Boolean(msg.video), screen: Boolean(msg.screen), watching: watchingOf(msg.watching),
    since: before ? before.since : Date.now(), ws, tab: String(msg.tab || '').slice(0, 64),
  });
  voiceOf.set(ws.userId, channel.id);
  const space = spaces.getSpace(channel.space_id);
  callrecord.voiceIn(ws.userId, channel.id, spaces.isGroup(space) ? `Group call${space.name ? `: ${space.name}` : ''}` : `#${channel.name} · ${space ? space.name : ''}`);
  // (Cloudflare: after the server restarted, what this app says it's sending is checked with
  // Cloudflare, then shown.)
  if (voice.backend === 'cloudflare' && msg.session) {
    voice.cf.restore(ws.userId, channel.id, { pub: String(msg.session), sub: String(msg.sub || '') }, msg.pub, msg.tab, access.speak)
      .then((changed) => { if (changed) tellVoice(channel.id); })
      .catch(() => {});
  }
  tellVoice(channel.id);
  if (spaces.isGroup(space)) {
    const call = groupCalls.get(channel.id);
    if (!call) {
      if (wasEmpty) groupCallStarted(channel, space, ws.userId, msg);
    } else {
      stopGroupRing(channel.id, ws.userId); // (they answered)
      const since = Number(msg.since);
      if (msg.again && since > 0 && since < call.startedAt) call.startedAt = since;
    }
  }
}

function voiceUpdate(ws, msg) {
  const channelId = voiceOf.get(ws.userId);
  const s = channelId && voiceIn.get(channelId) && voiceIn.get(channelId).get(ws.userId);
  if (!s) return;
  for (const key of ['muted', 'deafened', 'video', 'screen']) if (key in msg) s[key] = Boolean(msg[key]);
  if ('watching' in msg) s.watching = watchingOf(msg.watching);
  s.ws = ws;
  tellVoice(channelId);
}

// Their app closing as they're in a voice channel (a beacon as it goes: server.js), or saying at
// its next start that the last one was in one when it went (it crashed, say): out at once, rather
// than after the while a lost connection gets. Only about the tab that's in it (its id, from its
// join), so another tab or device of theirs can't take them out.
function voiceQuit(userId, tab, session = '') {
  const channelId = voiceOf.get(userId);
  const s = channelId && voiceIn.get(channelId) && voiceIn.get(channelId).get(userId);
  if (!s || !tab || s.tab !== tab) return false;
  voiceLeave(userId, false, session);
  return true;
}

// The app they were in voice on went away: take them out soon, unless they come back. Its page
// closing (the tab, or the app quitting) says "going away" (1001) as it goes: out at once, then.
// (The apps' own reconnecting closes without a code, and a connection that died has none.)
function voiceSocketClosed(ws, code) {
  const channelId = voiceOf.get(ws.userId);
  const s = channelId && voiceIn.get(channelId) && voiceIn.get(channelId).get(ws.userId);
  if (!s || s.ws !== ws) return;
  clearTimeout(voiceGone.get(ws.userId));
  if (code === 1001) return voiceLeave(ws.userId);
  voiceGone.set(ws.userId, setTimeout(() => voiceLeave(ws.userId, true), VOICE_GRACE_MS));
}

const voiceChannelOf = (userId) => voiceOf.get(userId) || null;
const voiceMembers = (channelId) => [...(voiceIn.get(channelId) || new Map()).keys()];

// ----- Alone in a voice channel -----
// Voice channels cost by the minute on LiveKit Cloud (its free plan has 5,000 a month), and
// someone left alone in one overnight uses up a good part of that. So after VOICE_ALONE_MINUTES
// (15) alone, they're asked if they're still there, and taken out two minutes later if they
// don't say so. The server does it, so it works even if their phone or computer is asleep.
// (0 turns it off: with your own LiveKit server, minutes don't cost anything.)

const ALONE_MINUTES = process.env.VOICE_ALONE_MINUTES === undefined ? 15 : Number(process.env.VOICE_ALONE_MINUTES) || 0;
const ALONE_MS = ALONE_MINUTES * 60_000;
const ALONE_ASK_MS = Math.min(2 * 60_000, ALONE_MS / 2);
const alone = new Map(); // channel id -> { userId, since, askedAt }

function checkAlone() {
  const now = Date.now();
  for (const channelId of alone.keys()) if (!voiceIn.has(channelId)) alone.delete(channelId);
  for (const [channelId, members] of voiceIn) {
    if (members.size !== 1) {
      alone.delete(channelId);
      continue;
    }
    const [userId] = members.keys();
    let a = alone.get(channelId);
    if (!a || a.userId !== userId) alone.set(channelId, (a = { userId, since: now, askedAt: 0 }));
    if (!a.askedAt && now - a.since >= ALONE_MS) {
      a.askedAt = now;
      sendToUser(userId, { type: 'voice-alone', channel: channelId, leaveAt: now + ALONE_ASK_MS, minutes: ALONE_MINUTES });
    } else if (a.askedAt && now - a.askedAt >= ALONE_ASK_MS) {
      alone.delete(channelId);
      voiceLeave(userId);
      sendToUser(userId, { type: 'voice-ended', channel: channelId, reason: 'alone', minutes: ALONE_MINUTES });
      voice.removeParticipant(channelId, userId);
    }
  }
}
if (ALONE_MS > 0) setInterval(checkAlone, Math.min(15_000, ALONE_MS / 4)).unref();

// "I'm still here": the time alone starts again.
function voiceStay(ws) {
  const a = alone.get(voiceOf.get(ws.userId));
  if (a && a.userId === ws.userId) {
    a.since = Date.now();
    a.askedAt = 0;
  }
}

// ----- The soundboard (lib/sounds.js) -----
// Someone in a call or a voice channel plays a sound for everyone there, them too: it's passed on
// to the app each of them is there with, which plays it (unless they've turned sounds off). One
// every few seconds at most, each.

// Five in any five seconds each, then a wait for the next (each one stops their last: app.js).
const SOUND_BURST = 5;
const SOUND_WINDOW_MS = 5000;
const soundTimes = new Map(); // user id -> when they played their last few

function playSound(ws, msg) {
  const now = Date.now();
  const recent = (soundTimes.get(ws.userId) || []).filter((t) => now - t < SOUND_WINDOW_MS);
  if (recent.length >= SOUND_BURST) return;
  const sound = sounds.playable(msg.sound, ws.userId);
  if (!sound) return;
  let to;
  let where;
  const channelId = voiceOf.get(ws.userId);
  const mine = channelId && voiceIn.get(channelId) && voiceIn.get(channelId).get(ws.userId);
  if (mine && mine.ws === ws) {
    const channel = spaces.channel(channelId);
    const access = channel && spaces.channelAccess(channel, spaces.memberOf(channel.space_id, ws.userId));
    if (!access || !access.sounds) return;
    to = [...voiceIn.get(channelId).values()].map((s) => s.ws);
    where = { channel: channelId };
  } else if (ws.call) {
    const { room, member: me } = ws.call;
    if (room.members.get(me.id) !== me || me.ws !== ws || !room.call) return;
    to = connected(room).map((m) => m.ws);
    where = { call: room.call.id };
  } else {
    return;
  }
  soundTimes.set(ws.userId, [...recent, now]);
  for (const w of new Set(to)) send(w, { type: 'sound', from: ws.userId, sound, ...where });
}
setInterval(() => {
  for (const [id, times] of soundTimes) if (Date.now() - times.at(-1) > SOUND_WINDOW_MS) soundTimes.delete(id);
}, 60_000).unref();

// A listener's mistake (a bug, or a request nobody thought of) is logged, not the end of the
// server: the WebSocket's listeners run outside anything else that would catch it.
const guarded = (what, fn) => (...args) => {
  try {
    return fn(...args);
  } catch (err) {
    console.error(`[${what}]`, err);
  }
};

function attach(server, { build = '' } = {}) {
  BUILD = build;
  try {
    traces.add({ pair: '*', kind: 'server-start', data: { build: build.slice(0, 12) } });
  } catch (err) {
    console.error('[trace]', err.message);
  }
  restoreCalls();
  setInterval(stampCalls, STAMP_MS).unref();
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

  server.on('upgrade', (req, socket, head) => {
    try {
      upgrade(req, socket, head);
    } catch (err) {
      console.error('[upgrade]', err);
      socket.destroy();
    }
  });
  function upgrade(req, socket, head) {
    const { pathname } = new URL(req.url, 'http://localhost');
    // Only this site's own pages may connect (the browser sends your sign-in cookie with the request).
    if (pathname !== '/ws' || !sameOrigin(req)) return socket.destroy();
    const token = tokenFrom(req);
    const user = userForToken(token);
    if (!user) {
      socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      return;
    }
    if ((sockets.get(user.id)?.size || 0) >= SOCKETS_MAX) {
      socket.end('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      ws.userId = user.id;
      ws.tokenHash = sha256(token);
      wss.emit('connection', ws);
    });
  }

  wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.lastHeard = Date.now();
    ws.openedAt = Date.now();
    ws.onlineAt = ws.openedAt; // (see onlineSince)
    ws.idle = false;
    ws.call = null;
    ws.on('pong', () => (ws.isAlive = true));

    if (!sockets.has(ws.userId)) sockets.set(ws.userId, new Set());
    sockets.get(ws.userId).add(ws);
    // (with any friends waiting for them in a call)
    const waiting = [...rooms.values()].filter((room) => room.pair.includes(ws.userId) && waitingOne(room) && waitingOne(room) !== ws.userId);
    // (Told here, so when it changes, everyone's told again: see tellWaiting.)
    for (const room of waiting) room.waitingTold = waitingKey(room);
    send(ws, { type: 'hello', now: Date.now(), build: BUILD, waiting: waiting.map((room) => waitingNote(room, ws.userId)) });
    announcePresence(ws.userId);
    // A friend might already be calling.
    for (const room of rooms.values()) {
      if (room.ring && room.ring.target === ws.userId) send(ws, ringMessage(room));
    }

    ws.on('message', guarded('ws', (raw) => {
      ws.isAlive = true;
      ws.lastHeard = Date.now();
      let msg;
      try { msg = JSON.parse(raw.toString()); } catch { return; }
      if (!msg || typeof msg.type !== 'string') return;
      if (ws.call && msg.type !== 'frozen') ws.call.member.frozen = false; // (awake again)

      switch (msg.type) {
        case 'ping':
          return send(ws, { type: 'pong', now: Date.now() });
        case 'activity':
          ws.idle = Boolean(msg.idle);
          return announcePresence(ws.userId);
        case 'background': {
          const on = Boolean(msg.on);
          if (on) goingOffline(ws);
          else if (ws.background) ws.onlineAt = Date.now(); // (back: online from now)
          ws.background = on;
          return;
        }
        case 'doing':
          return setDoing(ws, msg.doing);
        case 'typing': {
          // "Alice is typing…", passed straight on and never kept: to that friend, or to
          // everyone else in the channel.
          const on = Boolean(msg.on);
          if (msg.channel) {
            const channel = spaces.channel(msg.channel);
            const member = channel && spaces.memberOf(channel.space_id, ws.userId);
            const access = member && spaces.channelAccess(channel, member);
            if (!access || !access.send) return;
            for (const id of spaces.channelAudience(channel)) {
              if (id !== ws.userId) sendToUser(id, { type: 'typing', from: ws.userId, channel: channel.id, on });
            }
            return;
          }
          const to = String(msg.to || '');
          if (!areFriends(ws.userId, to)) return;
          return sendToUser(to, { type: 'typing', from: ws.userId, on });
        }
        case 'voice-join':
          return voiceJoin(ws, msg);
        case 'voice-update':
          return voiceUpdate(ws, msg);
        case 'voice-leave':
          voiceLeave(ws.userId, false, String(msg.session || ''));
          return;
        case 'voice-gone': // (the app's last page was in a voice channel when it went: see voiceQuit)
          voiceQuit(ws.userId, String(msg.tab || ''));
          return;
        case 'voice-stay':
          return voiceStay(ws);
        case 'sound':
          return playSound(ws, msg);
        case 'group-ring-decline':
          return stopGroupRing(String(msg.channel || ''), ws.userId);
        case 'voice-invite':
          return voiceInvite(ws, msg);
        case 'call-join':
          ws.call = handleJoin(ws, msg) || null;
          return;
        case 'ring-decline':
          return declineRing(ws, msg);
        default:
          return handleCallMessage(ws, msg);
      }
    }));

    ws.on('close', guarded('ws-close', (code) => {
      goingOffline(ws);
      const mine = sockets.get(ws.userId);
      if (mine) {
        mine.delete(ws);
        if (!mine.size) sockets.delete(ws.userId);
      }
      clearTimeout(ws.doingWait);
      announcePresence(ws.userId);
      if (ws.doing) announceDoing(ws.userId); // (what their other devices say, if anything)
      voiceSocketClosed(ws, code);
      const session = ws.call;
      if (!session) return;
      const { room, member: me } = session;
      if (room.members.get(me.id) !== me || me.ws !== ws) return;
      traceRoom(room, 'socket-closed', {
        who: me.name, code, cause: ws.endCause, background: ws.background || undefined, frozen: me.frozen || undefined,
        quietS: Math.round((Date.now() - ws.lastHeard) / 1000), openMin: Math.round((Date.now() - ws.openedAt) / 60_000),
      });
      markAway(room, me);
    }));
  });

  // Find connections that died without saying goodbye (e.g. someone's internet cut out).
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive || (ws.call && Date.now() - ws.lastHeard > SILENT_MS)) {
        ws.endCause = !ws.isAlive ? 'no-pong' : 'silent'; // (for the call debug log)
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      try { ws.ping(); } catch {}
    }
  }, 10_000);
  wss.on('close', () => clearInterval(heartbeat));
}

module.exports = {
  RECONNECT_MS, attach, stopping, presenceOf, doingOf, announcePresence, announceProfile, friendsChanged, closeOtherSessions, forgetUser, sendToUser, sendToEveryone, isOnline, onlineIds,
  onlineSince, setBeforeOffline,
  voiceList, voiceLeave, voiceQuit, voiceChannelOf, voiceMembers, tellVoice,
};
