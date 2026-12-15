'use strict';

// Conversations between two friends: their messages and files, and how far each
// person has read. When a conversation's saving is off, messages still pass
// between you, but only in memory (see "passing" below), never on disk.

const fs = require('fs');
const path = require('path');
const { db, DATA_DIR } = require('./db');
const blobs = require('./blobs');
const images = require('./images');
const videos = require('./videos');

const FILES_DIR = path.join(DATA_DIR, 'files');
fs.mkdirSync(FILES_DIR, { recursive: true });
// The smaller copies of photos that the chat shows (lib/images.js), each named after its file.
const PREVIEWS_DIR = path.join(DATA_DIR, 'previews');
fs.mkdirSync(PREVIEWS_DIR, { recursive: true });

// Pictures, videos and audio the app can show or play in place. Anything else is
// only ever offered as a download.
const SHOWABLE_TYPES = /^(image\/(png|jpeg|gif|webp|avif|bmp)|video\/(mp4|webm|ogg|quicktime)|audio\/(mpeg|mp3|ogg|wav|x-wav|wave|webm|mp4|x-m4a|aac|flac|x-flac))$/;

const pairOf = (x, y) => (x < y ? [x, y] : [y, x]);

function dmIdOf(x, y) {
  return pairOf(x, y).join(':');
}

function inDm(dmId, userId) {
  return String(dmId).split(':').includes(userId);
}

// The conversation between two people, made the first time it's needed.
function getDm(x, y) {
  const [a, b] = pairOf(x, y);
  const id = `${a}:${b}`;
  db.prepare('INSERT OR IGNORE INTO dms (id, user_a, user_b, save, created_at) VALUES (?, ?, ?, 1, ?)').run(id, a, b, Date.now());
  return db.prepare('SELECT * FROM dms WHERE id = ?').get(id);
}

function setSave(dmId, save) {
  db.prepare('UPDATE dms SET save = ? WHERE id = ?').run(save ? 1 : 0, dmId);
}

// ---------- Messages ----------

function fileUrl(id, name) {
  return `/files/${id}/${encodeURIComponent(name)}`;
}

// A file's description for the app: a photo big enough to be worth it also has a smaller copy
// for the chat to show (the original's still what opens, or saves), and a video its still, if
// the app that sent it made one (kept where a photo's smaller copy is).
function fileJson(r) {
  const url = fileUrl(r.id, r.file_name);
  const extra = images.previewable(r.file_type, r.file_size) ? { preview: `${url}?preview=1` }
    : /^video\//.test(r.file_type || '') && blobs.exists('previews', `${r.file_path}.webp`) ? { poster: `${url}?preview=1` } : {};
  // (A video some phones can't play, with a copy that they can: lib/videos.js.)
  if (/^video\//.test(r.file_type || '') && videos.stateOf(r) === 'ready') extra.play = `${url}?play=1`;
  // (A spoiler, as its sender marked it: blurred till it's clicked. And pictures sent together: their
  // album, so they show as one, side by side.)
  try {
    const meta = r.meta ? JSON.parse(r.meta) : null;
    if (meta && meta.spoiler) extra.spoiler = true;
    if (meta && typeof meta.album === 'string') extra.album = meta.album;
  } catch {}
  // (A GIF: what it's called as a favorite GIF (server.js /me/gifs/favorites/files), from its
  // fingerprint, so its star shows whether it's one of yours, whoever sent it.)
  if (r.file_type === 'image/gif' && r.file_hash) extra.gifKey = `up_${r.file_hash.slice(0, 32)}`;
  return { name: r.file_name, size: r.file_size, type: r.file_type, url, ...extra };
}

// A photo's smaller copy (made the first time it's asked for, then kept with it): its name among
// the previews (lib/blobs.js), or null: the original's as good. ".same" marks one that isn't
// worth a copy, so it's only looked at once.
const making = new Map();
function previewOf(r) {
  const name = `${r.file_path}.webp`;
  const same = path.join(PREVIEWS_DIR, `${r.file_path}.same`);
  if (blobs.exists('previews', name)) return Promise.resolve(name);
  if (!images.previewable(r.file_type, r.file_size) || fs.existsSync(same)) return Promise.resolve(null);
  if (!making.has(r.file_path)) {
    // (The original may be in R2: a copy's fetched back to work from.)
    making.set(r.file_path, blobs.localCopy('files', r.file_path)
      .then((src) => (src ? images.preview(src, r.file_size) : null))
      .catch(() => null) // (not a picture sharp can read after all)
      .then((buf) => {
        if (!blobs.exists('files', r.file_path)) return null; // (deleted meanwhile)
        if (!buf) {
          fs.writeFileSync(same, '');
          return null;
        }
        const out = path.join(PREVIEWS_DIR, name);
        fs.writeFileSync(`${out}.part`, buf);
        fs.renameSync(`${out}.part`, out);
        blobs.offload('previews', name, 'image/webp'); // (to R2, if it's set up)
        return name;
      })
      .finally(() => making.delete(r.file_path)));
  }
  return making.get(r.file_path);
}

// Deletes a kept file, and its smaller copy (wherever they are).
function removeFile(file) {
  if (!file) return;
  blobs.remove('files', file);
  blobs.remove('previews', `${file}.webp`);
  fs.rm(path.join(PREVIEWS_DIR, `${file}.same`), { force: true }, () => {});
  videos.removeFor(file); // (a video's copy that plays everywhere)
}

// Smaller copies whose file's gone (the server stopped before it could delete them, say).
// (Gone from the database: the file itself may be in R2 rather than here.)
function sweepPreviews() {
  const kept = new Set(db.prepare('SELECT file_path FROM messages WHERE file_path IS NOT NULL UNION SELECT file_path FROM kept_messages WHERE file_path IS NOT NULL').all().map((r) => r.file_path));
  for (const name of fs.readdirSync(PREVIEWS_DIR)) {
    const file = name.replace(/\.(webp|same|webp\.part|play\.mp4|play\.mp4\.part|fine|nocopy)$/, '');
    if (!kept.has(file)) fs.rm(path.join(PREVIEWS_DIR, name), { force: true }, () => {});
  }
}
setTimeout(sweepPreviews, 60_000).unref();
setInterval(sweepPreviews, 24 * 3600_000).unref();

function messageJson(r) {
  return {
    id: r.id,
    dm: r.dm_id,
    author: r.author_id,
    kind: r.kind,
    text: r.text,
    meta: r.meta ? JSON.parse(r.meta) : null,
    file: r.kind === 'file' ? fileJson(r) : null,
    at: r.created_at,
    editedAt: r.edited_at || null,
    replyTo: r.reply_to ? { id: r.reply_to } : null, // (what it says is added by withReplies)
    seq: r.rowid ?? null, // position in the saved history; null if it wasn't saved
    saved: r.rowid != null,
  };
}

function addMessage({ id, dm, author = null, kind, text = '', file = null, meta = null, replyTo = null, at = Date.now() }) {
  // (file.hash: its fingerprint, when it's known already: one of your favorite GIFs, sent. Any
  // other's is added just after: lib/abuse.js afterUpload.)
  db.prepare(`
    INSERT INTO messages (id, dm_id, author_id, kind, text, file_name, file_size, file_type, file_path, file_hash, meta, reply_to, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, dm, author, kind, text, file ? file.name : null, file ? file.size : null, file ? file.type : null,
    file ? file.path : null, (file && file.hash) || null, meta ? JSON.stringify(meta) : null, replyTo, at);
  return withReplies([messageJson(db.prepare('SELECT rowid, * FROM messages WHERE id = ?').get(id))])[0];
}

function getRow(id) {
  return db.prepare('SELECT rowid, * FROM messages WHERE id = ?').get(String(id)) || null;
}

function getMessage(id) {
  const r = getRow(id);
  return r ? withReplies(withReactions(withMentions([messageJson(r)])))[0] : null;
}

// A page of history, oldest first. `before` is a seq from an earlier page.
function history(dmId, before, limit = 50) {
  const rows = before
    ? db.prepare('SELECT rowid, * FROM messages WHERE dm_id = ? AND rowid < ? ORDER BY rowid DESC LIMIT ?').all(dmId, before, limit + 1)
    : db.prepare('SELECT rowid, * FROM messages WHERE dm_id = ? ORDER BY rowid DESC LIMIT ?').all(dmId, limit + 1);
  return { messages: withReplies(withReactions(withMentions(rows.slice(0, limit).reverse().map(messageJson)))), more: rows.length > limit };
}

// Everything after `after` (a seq), oldest first: what someone missed while disconnected (or the
// next page down, from older messages).
function since(dmId, after, limit = 200) {
  return withReplies(withReactions(withMentions(db.prepare('SELECT rowid, * FROM messages WHERE dm_id = ? AND rowid > ? ORDER BY rowid ASC LIMIT ?')
    .all(dmId, after, limit).map(messageJson))));
}

// A page around one message (a search result, say): up to `half` before it, and it and up to
// `half` - 1 after, oldest first; and whether there are more either side.
function around(dmId, seq, half = 25) {
  const older = db.prepare('SELECT rowid, * FROM messages WHERE dm_id = ? AND rowid < ? ORDER BY rowid DESC LIMIT ?').all(dmId, seq, half + 1);
  const newer = db.prepare('SELECT rowid, * FROM messages WHERE dm_id = ? AND rowid >= ? ORDER BY rowid ASC LIMIT ?').all(dmId, seq, half + 1);
  const rows = [...older.slice(0, half).reverse(), ...newer.slice(0, half)];
  return { messages: decorate(rows.map(messageJson)), more: older.length > half, newer: newer.length > half };
}

// Messages as the apps get them: with what they're replying to, their reactions and who they mention.
const decorate = (messages) => withReplies(withReactions(withMentions(messages)));

// Replaces a message or file with "removed", keeping who and when, and deletes the file itself.
// (by: a moderator who removed someone else's message.)
function removeMessage(id, by = null) {
  const r = getRow(id);
  if (!r) return;
  const was = r.kind === 'file' ? 'file' : 'message';
  db.prepare(`
    UPDATE messages SET kind = 'removed', text = '', file_name = NULL, file_size = NULL, file_type = NULL,
      file_path = NULL, meta = ? WHERE id = ?
  `).run(JSON.stringify(by ? { was, by } : { was }), id);
  removeFile(r.file_path);
  db.prepare('DELETE FROM reactions WHERE message_id = ?').run(id);
  db.prepare('DELETE FROM message_mentions WHERE message_id = ?').run(id);
  db.prepare('DELETE FROM pins WHERE message_id = ?').run(id);
}

// Gone without a trace: a deleted note (in your notes, there's no "you removed a message").
function deleteMessage(id) {
  const r = getRow(id);
  if (!r) return;
  db.prepare('DELETE FROM messages WHERE id = ?').run(id); // (its reactions go with it)
  db.prepare('DELETE FROM message_mentions WHERE message_id = ?').run(id);
  removeFile(r.file_path);
}

// How full someone's notes are: how many there are, and how much their files take up.
function notesUsage(dmId) {
  const r = db.prepare(`
    SELECT COUNT(*) AS count, COALESCE(SUM(file_size), 0) AS bytes FROM messages
    WHERE dm_id = ? AND kind IN ('text', 'file', 'gif')
  `).get(dmId);
  return { count: r.count, bytes: r.bytes };
}

// Changes what a text message says (its sender edited it).
function editMessage(id, text, at = Date.now()) {
  db.prepare('UPDATE messages SET text = ?, edited_at = ? WHERE id = ?').run(text, at, id);
}

// ---------- Replies ----------

// Who and what a reply is answering, as it is now (edited, or removed since). A message that
// wasn't saved isn't here: the apps fill that in from what's on screen.
function withReplies(messages) {
  const ids = [...new Set(messages.filter((m) => m.replyTo).map((m) => m.replyTo.id))];
  if (!ids.length) return messages;
  const rows = db.prepare(`SELECT rowid, id, dm_id, author_id, kind, text, file_name FROM messages WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids);
  const byId = new Map(rows.map((r) => [r.id, r]));
  for (const m of messages) {
    if (!m.replyTo) continue;
    const r = byId.get(m.replyTo.id);
    if (!r || r.dm_id !== m.dm) continue;
    m.replyTo = {
      id: r.id,
      author: r.author_id,
      kind: r.kind,
      text: r.kind === 'text' ? r.text.slice(0, 200) : '',
      fileName: r.kind === 'file' ? r.file_name : null,
      seq: r.rowid, // (where it is, to jump to)
    };
  }
  return messages;
}

// Whether a new message can answer this one: something said in this same conversation (saved,
// or passing through). Returns its id, or null.
function replyTarget(dmId, id) {
  id = String(id || '');
  if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) return null;
  const r = getRow(id);
  if (r) return r.dm_id === dmId && ['text', 'file', 'gif'].includes(r.kind) ? id : null;
  const p = passingById.get(id);
  return p && p.dm === dmId ? id : null;
}

// ---------- Reactions ----------

// The three quick reactions before someone has favourites of their own.
const DEFAULT_QUICK = ['👍', '❤️', '😄'];
const MAX_EMOJI_PER_MESSAGE = 20;

// Each message's reactions: [{ emoji, users: [ids] }], in the order they were first used.
function reactionsFor(ids) {
  const out = new Map();
  if (!ids.length) return out;
  const rows = db.prepare(`SELECT message_id, user_id, emoji FROM reactions WHERE message_id IN (${ids.map(() => '?').join(',')}) ORDER BY created_at`).all(...ids);
  for (const r of rows) {
    const list = out.get(r.message_id) || [];
    let entry = list.find((e) => e.emoji === r.emoji);
    if (!entry) list.push((entry = { emoji: r.emoji, users: [] }));
    entry.users.push(r.user_id);
    out.set(r.message_id, list);
  }
  return out;
}

// Who each channel message mentions: { mentions: [user ids] } and { everyone: true }, when
// there are any.
function withMentions(messages) {
  const ids = messages.filter((m) => m.seq).map((m) => m.id);
  if (!ids.length) return messages;
  const rows = db.prepare(`SELECT message_id, user_id FROM message_mentions WHERE message_id IN (${ids.map(() => '?').join(',')})`).all(...ids);
  const byMessage = new Map();
  for (const r of rows) {
    if (!byMessage.has(r.message_id)) byMessage.set(r.message_id, []);
    byMessage.get(r.message_id).push(r.user_id);
  }
  for (const m of messages) {
    const who = byMessage.get(m.id);
    if (!who) continue;
    const people = who.filter((id) => id !== '*');
    if (people.length) m.mentions = people;
    if (who.includes('*')) m.everyone = true;
  }
  return messages;
}

function withReactions(messages) {
  const map = reactionsFor(messages.filter((m) => m.seq).map((m) => m.id));
  for (const m of messages) m.reactions = map.get(m.id) || [];
  return messages;
}

const reactionsOf = (messageId) => reactionsFor([messageId]).get(messageId) || [];

// false if the message already has as many different emoji as it may.
function react(messageId, userId, emoji, on) {
  if (!on) {
    db.prepare('DELETE FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?').run(messageId, userId, emoji);
    return true;
  }
  const kinds = db.prepare('SELECT COUNT(DISTINCT emoji) n, SUM(emoji = ?) mine FROM reactions WHERE message_id = ?').get(emoji, messageId);
  if (kinds.n >= MAX_EMOJI_PER_MESSAGE && !kinds.mine) return false;
  db.prepare('INSERT OR IGNORE INTO reactions (message_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?)').run(messageId, userId, emoji, Date.now());
  return true;
}

// Someone's three quick reactions: the ones they use most, then the defaults.
function quickReactions(userId) {
  const top = db.prepare(`
    SELECT emoji FROM reactions WHERE user_id = ? GROUP BY emoji ORDER BY COUNT(*) DESC, MAX(created_at) DESC LIMIT 3
  `).all(userId).map((r) => r.emoji);
  for (const e of DEFAULT_QUICK) if (top.length < 3 && !top.includes(e)) top.push(e);
  return top;
}

// ---------- Pinned messages ----------
// A conversation's, to keep in sight (50 at most), newest pinned first: each as a message, with
// when it was pinned and by whom.

const PINS_MAX = 50;

function pinsOf(dmId) {
  const rows = db.prepare(`
    SELECT p.pinned_at, p.pinned_by, m.rowid, m.* FROM pins p JOIN messages m ON m.id = p.message_id
    WHERE p.dm_id = ? ORDER BY p.pinned_at DESC
  `).all(dmId);
  return decorate(rows.map(messageJson)).map((m, i) => ({ ...m, pinnedAt: rows[i].pinned_at, pinnedBy: rows[i].pinned_by }));
}

const pinnedIds = (dmId) => db.prepare('SELECT message_id FROM pins WHERE dm_id = ?').all(dmId).map((r) => r.message_id);

// 'pinned', 'already' or 'full'.
function pin(dmId, messageId, userId) {
  if (db.prepare('SELECT 1 FROM pins WHERE dm_id = ? AND message_id = ?').get(dmId, messageId)) return 'already';
  if (db.prepare('SELECT COUNT(*) n FROM pins WHERE dm_id = ?').get(dmId).n >= PINS_MAX) return 'full';
  db.prepare('INSERT INTO pins (dm_id, message_id, pinned_by, pinned_at) VALUES (?, ?, ?, ?)').run(dmId, messageId, userId, Date.now());
  return 'pinned';
}

// (false: it wasn't pinned.)
function unpin(dmId, messageId) {
  return db.prepare('DELETE FROM pins WHERE dm_id = ? AND message_id = ?').run(dmId, messageId).changes > 0;
}

// ---------- Messages that aren't being saved ----------
//
// Kept in memory for a day, only so their sender can still remove them.

const passingById = new Map();

function passing({ id, dm, author = null, kind, text = '', meta = null, replyTo = null, at = Date.now() }) {
  passingById.set(id, { dm, author, kind, at, replyTo });
  return withReplies([{ id, dm, author, kind, text, meta, file: null, at, replyTo: replyTo ? { id: replyTo } : null, seq: null, saved: false }])[0];
}

function passingMessage(id) {
  return passingById.get(String(id)) || null;
}

function forgetPassing(id) {
  passingById.delete(String(id));
}

setInterval(() => {
  const old = Date.now() - 86_400_000;
  for (const [id, m] of passingById) if (m.at < old) passingById.delete(id);
}, 3600_000).unref();

// ---------- Reading ----------

function markRead(dmId, userId, at) {
  db.prepare(`
    INSERT INTO dm_reads (dm_id, user_id, read_at) VALUES (?, ?, ?)
    ON CONFLICT (dm_id, user_id) DO UPDATE SET read_at = MAX(read_at, excluded.read_at)
  `).run(dmId, userId, at);
}

// Unread again from a message on (its menu's Mark unread): read up to just before it, whatever was
// read after. What's unread for them then: { at, unread, mentions, unreadAt: [{ at, mention }] }
// (the newest 500, for their apps: see onDmRead there).
function markUnreadFrom(dmId, userId, row) {
  const at = row.created_at - 1;
  db.prepare(`
    INSERT INTO dm_reads (dm_id, user_id, read_at) VALUES (?, ?, ?)
    ON CONFLICT (dm_id, user_id) DO UPDATE SET read_at = excluded.read_at
  `).run(dmId, userId, at);
  const rows = db.prepare(`
    SELECT m.created_at AS at,
      EXISTS (SELECT 1 FROM message_mentions mm WHERE mm.message_id = m.id AND (mm.user_id = ? OR mm.user_id = '*')) AS mention
    FROM messages m
    WHERE m.dm_id = ? AND m.author_id IS NOT ? AND m.kind IN ('text', 'file', 'gif') AND m.created_at > ?
    ORDER BY m.created_at
  `).all(userId, dmId, userId, at);
  return {
    at, unread: rows.length, mentions: rows.filter((r) => r.mention).length,
    unreadAt: rows.slice(-500).map((r) => ({ at: r.at, mention: Boolean(r.mention) })),
  };
}

function readAt(dmId, userId) {
  const r = db.prepare('SELECT read_at FROM dm_reads WHERE dm_id = ? AND user_id = ?').get(dmId, userId);
  return r ? r.read_at : 0;
}

// For each of your conversations: whether it's saving, how many unread messages
// from them, and when the last message was. Keyed by the other person's id.
function summariesFor(userId) {
  const rows = db.prepare(`
    SELECT d.id, d.save, COALESCE(r.read_at, 0) AS read_at,
      (SELECT COUNT(*) FROM messages m
        WHERE m.dm_id = d.id AND m.author_id IS NOT ? AND m.kind IN ('text', 'file', 'gif')
          AND m.created_at > COALESCE(r.read_at, 0)) AS unread,
      (SELECT MAX(created_at) FROM messages m WHERE m.dm_id = d.id) AS last_at
    FROM dms d LEFT JOIN dm_reads r ON r.dm_id = d.id AND r.user_id = ?
    WHERE d.user_a = ? OR d.user_b = ?
  `).all(userId, userId, userId, userId);
  const out = {};
  for (const r of rows) {
    const other = r.id.split(':').find((id) => id !== userId);
    out[other] = { id: r.id, save: Boolean(r.save), unread: r.unread, readAt: r.read_at, lastAt: r.last_at || 0 };
  }
  return out;
}

module.exports = {
  FILES_DIR, SHOWABLE_TYPES, fileUrl, fileJson, previewOf, removeFile, dmIdOf, inDm, getDm, setSave,
  messageJson, decorate, addMessage, getRow, getMessage, history, since, around, removeMessage, deleteMessage, notesUsage, editMessage, react, reactionsOf, quickReactions,
  withReplies, replyTarget, PINS_MAX, pinsOf, pinnedIds, pin, unpin,
  passing, passingMessage, forgetPassing, markRead, markUnreadFrom, readAt, summariesFor,
};
