'use strict';

// Your data, to take with you (GET /api/me/export): a .zip of what's yours on this server. Your
// account and profile (its picture too), every message you've sent (your notes too), the reactions
// you've given, your friends and who you've blocked, your spaces and groups, your homepage with its
// pictures and songs, what you've written on other people's pages, your pet and its room, the
// feedback you've sent, and a list of your files. The files themselves are saved one by one, from
// Your files: all of them at once could be gigabytes.
//
// And each conversation on its own, in conversations/: a folder for each person you've talked with,
// with both sides of it (as in a record of your time with a friend, lib/record.js: it's your
// conversation), your calls with them, and a record to print; your notes; and in spaces/ and
// groups/, what you sent in each. Other than in your own conversations, what other people sent
// isn't in it: that's theirs.

const zlib = require('zlib');
const fs = require('fs');
const { db } = require('./db');
const blobs = require('./blobs');
const spaces = require('./spaces');
const homepages = require('./homepages');
const pets = require('./pets');
const dew = require('./dew');
const events = require('./events');
const callrecord = require('./callrecord');
const record = require('./record');
const { callsBetween } = record;
const dms = require('./dms');
const { cleanTz } = require('./people');

// ---------- A .zip, written out whole ----------
// (Stored as they are, or squeezed: pictures and songs are already as small as they'll get.)

function dosTime(d) {
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
    date: ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

function zip(entries, at = new Date()) {
  const { time, date } = dosTime(at);
  const parts = [];
  const central = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name, 'utf8');
    const raw = Buffer.isBuffer(e.data) ? e.data : Buffer.from(String(e.data), 'utf8');
    const squeezed = e.store ? null : zlib.deflateRawSync(raw, { level: 9 });
    const deflate = Boolean(squeezed && squeezed.length < raw.length);
    const body = deflate ? squeezed : raw;
    const crc = zlib.crc32(raw) >>> 0;
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(0x0800, 6); // (names in UTF-8)
    head.writeUInt16LE(deflate ? 8 : 0, 8);
    head.writeUInt16LE(time, 10);
    head.writeUInt16LE(date, 12);
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(body.length, 18);
    head.writeUInt32LE(raw.length, 22);
    head.writeUInt16LE(name.length, 26);
    head.writeUInt16LE(0, 28);
    parts.push(head, name, body);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE(20, 4);
    dir.writeUInt16LE(20, 6);
    dir.writeUInt16LE(0x0800, 8);
    dir.writeUInt16LE(deflate ? 8 : 0, 10);
    dir.writeUInt16LE(time, 12);
    dir.writeUInt16LE(date, 14);
    dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(body.length, 20);
    dir.writeUInt32LE(raw.length, 24);
    dir.writeUInt16LE(name.length, 28);
    dir.writeUInt32LE(offset, 42);
    central.push(dir, name);
    offset += head.length + name.length + body.length;
  }
  const dirSize = central.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(dirSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, ...central, end]);
}

// ---------- What's in it ----------

const when = (ms) => (ms ? new Date(ms).toISOString() : null);
const json = (s) => { try { return JSON.parse(s); } catch { return null; } };
const ext = (name) => (/\.([a-z0-9]{2,5})$/i.exec(name || '') || [])[1] || 'bin';

// A folder's name, as every computer allows it (Windows the fussiest), each one once.
function folderNamer() {
  const used = new Set();
  return (base) => {
    let n = String(base || '').replace(/[\u0000-\u001f<>:"/\\|?*]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80).replace(/[. ]+$/, '') || 'conversation';
    if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n)) n += '_';
    let name = n;
    for (let i = 2; used.has(name.toLowerCase()); i++) name = `${n} (${i})`;
    used.add(name.toLowerCase());
    return name;
  };
}
const label = (p) => (p.username ? `${p.name || p.username} (@${p.username})` : p.name);

function who(id, cache) {
  if (!cache.has(id)) {
    const u = db.prepare('SELECT username, display_name FROM users WHERE id = ?').get(id);
    cache.set(id, u ? { username: u.username, name: u.display_name } : { username: null, name: 'someone whose account is gone' });
  }
  return cache.get(id);
}

// Where a message was: your notes, a DM with someone, a group, or a channel in a space.
function whereOf(dmId, me, cache) {
  if (String(dmId).includes(':')) {
    const [a, b] = String(dmId).split(':');
    if (a === b) return { kind: 'notes' };
    return { kind: 'dm', with: who(a === me ? b : a, cache) };
  }
  const channel = spaces.channel(dmId);
  const space = channel && spaces.getSpace(channel.space_id);
  if (!space) return { kind: 'channel', gone: true };
  if (space.kind === 'group') return { kind: 'group', group: space.name || null, groupId: space.id };
  return { kind: 'channel', space: space.name, spaceId: space.id, channel: channel.name };
}

async function build(userId) {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!u) return null;
  const cache = new Map();
  const files = [];
  const entries = [];
  const put = (name, value) => entries.push({ name, data: `${JSON.stringify(value, null, 2)}\n` });

  // Your account.
  const badges = db.prepare('SELECT badge, given_at, count FROM user_badges WHERE user_id = ?').all(userId)
    .map((b) => ({ badge: b.badge, given: when(b.given_at), ...(b.count > 1 ? { times: b.count } : {}) }));
  const devices = db.prepare('SELECT created_at, last_seen FROM sessions WHERE user_id = ? ORDER BY last_seen DESC').all(userId).map((s) => ({ signedIn: when(s.created_at), lastUsed: when(s.last_seen) }));
  const tips = db.prepare('SELECT cents, at FROM tips WHERE user_id = ? ORDER BY at').all(userId).map((t) => ({ amount: `$${(t.cents / 100).toFixed(2)}`, at: when(t.at) }));
  put('account.json', {
    username: u.username, displayName: u.display_name, email: u.email, emailConfirmed: when(u.email_confirmed_at),
    joined: when(u.created_at), status: u.status_text, presence: u.presence, theme: u.theme || null,
    birthday: u.birthday ? { day: u.birthday, celebratedWhereOthersSee: Boolean(u.birthday_shown), timeZone: u.tz || null } : null,
    card: json(u.card), over18Since: when(u.adult_at), badges,
    glow: u.supporter_since ? { plan: u.supporter_plan || null, since: when(u.supporter_since), until: when(u.supporter_until), cancels: Boolean(u.supporter_cancels) } : null,
    tips, signedInDevices: devices,
  });
  if (u.avatar) {
    const src = await blobs.localCopy('avatars', u.avatar);
    if (src) entries.push({ name: `profile-picture.${ext(u.avatar)}`, data: fs.readFileSync(src), store: true });
  }

  // Your friends (and requests), and who you've blocked.
  const friends = db.prepare('SELECT * FROM friendships WHERE user_a = ? OR user_b = ?').all(userId, userId).map((f) => ({
    ...who(f.user_a === userId ? f.user_b : f.user_a, cache),
    status: f.status === 'accepted' ? 'friends' : f.requested_by === userId ? 'you asked' : 'they asked',
    since: when(f.created_at),
  }));
  const blocked = db.prepare('SELECT blocked_id, created_at FROM blocks WHERE user_id = ?').all(userId).map((b) => ({ ...who(b.blocked_id, cache), since: when(b.created_at) }));
  put('friends.json', { friends, blocked });

  // Your spaces and groups.
  put('spaces.json', db.prepare('SELECT s.id, s.name, s.kind, m.role, m.joined_at FROM space_members m JOIN spaces s ON s.id = m.space_id WHERE m.user_id = ? ORDER BY m.joined_at').all(userId).map((s) => {
    const me = spaces.memberOf(s.id, userId);
    return {
      kind: s.kind === 'group' ? 'group' : 'space', name: s.name || null, id: s.id, joined: when(s.joined_at),
      ...(s.kind === 'group' ? {} : { owner: s.role === 'owner', roles: (me ? me.roleIds : []).map((id) => (spaces.role(id) || {}).name).filter(Boolean) }),
    };
  }));

  // Everything you've sent, oldest first, and your reactions. (With what your record kept of yours
  // from a conversation or channel that's gone: lib/keep.js.)
  const GONE = { account: 'the friend deleted their account', channel: 'the channel was deleted', space: 'the space was deleted' };
  const entry = (m, where, kept) => {
    const meta = m.kind === 'gif' ? json(m.meta) : null;
    const out = { id: m.id, at: when(m.created_at), where, text: m.text || '' };
    if (kept) out.kept = { gone: when(m.gone_at), because: GONE[m.gone_why] || null };
    if (m.kind === 'file') {
      out.file = { name: m.file_name, size: m.file_size, type: m.file_type };
      files.push({ name: m.file_name, size: m.file_size, type: m.file_type, sent: out.at, where, ...(kept ? { kept: true } : {}) });
    }
    if (meta) out.gif = { title: meta.title || '', url: meta.mp4 || meta.img || '' };
    if (m.reply_to) out.replyTo = m.reply_to;
    if (m.edited_at) out.edited = when(m.edited_at);
    return out;
  };
  const keptWhere = (m) => {
    const place = json(m.place) || {};
    return place.kind === 'dm' ? { kind: 'dm', with: { username: null, name: 'someone whose account is gone' }, gone: true } : { ...place, gone: true };
  };
  const messages = [
    ...db.prepare(`
      SELECT id, dm_id, kind, text, file_name, file_size, file_type, meta, reply_to, created_at, edited_at FROM messages
      WHERE author_id = ? AND kind IN ('text', 'file', 'gif') ORDER BY created_at, rowid
    `).all(userId).map((m) => entry(m, whereOf(m.dm_id, userId, cache), false)),
    ...db.prepare(`
      SELECT id, dm_id, kind, text, file_name, file_size, file_type, meta, reply_to, created_at, edited_at, place, gone_at, gone_why FROM kept_messages
      WHERE user_id = ? AND author_id = ? AND kind IN ('text', 'file', 'gif') ORDER BY created_at
    `).all(userId, userId).map((m) => entry(m, keptWhere(m), true)),
  ].sort((a, b) => a.at.localeCompare(b.at));
  files.sort((a, b) => a.sent.localeCompare(b.sent));
  put('messages.json', messages);
  put('reactions.json', db.prepare('SELECT message_id, emoji, created_at FROM reactions WHERE user_id = ? ORDER BY created_at').all(userId)
    .map((r) => ({ message: r.message_id, emoji: r.emoji, at: when(r.created_at) })));
  put('files.json', { note: 'Your files themselves are saved from Your profile, then Your files, in Rainlit.', files });

  // Your calls: with each friend (from your conversations, and your own call record if you keep
  // one), and the rest of your record (voice channels and group calls).
  const calls = [];
  const missed = [];
  // (Everyone you've talked with: your friends, and those whose accounts are gone that your record
  // has calls with, or kept your conversation with.)
  const others = new Set(db.prepare('SELECT user_a, user_b FROM dms WHERE (user_a = ? OR user_b = ?) AND user_a != user_b').all(userId, userId)
    .map((d) => (d.user_a === userId ? d.user_b : d.user_a)));
  for (const r of db.prepare("SELECT DISTINCT friend_id FROM call_log WHERE user_id = ? AND kind = 'call' AND friend_id IS NOT NULL").all(userId)) others.add(r.friend_id);
  for (const r of db.prepare("SELECT DISTINCT dm_id FROM kept_messages WHERE user_id = ? AND gone_why = 'account'").all(userId)) others.add(r.dm_id.split(':').find((id) => id !== userId));
  others.delete(userId);
  others.delete(undefined);
  const callsWith = new Map();
  for (const other of others) {
    const between = callsBetween(userId, other);
    callsWith.set(other, between);
    for (const c of between.calls) {
      calls.push({
        with: who(other, cache), started: when(c.start), ended: when(c.end),
        minutes: c.end ? Math.round((c.end - c.start) / 6000) / 10 : null, rang: c.by ? who(c.by, cache).username : null,
        ...(c.going ? { ongoing: true } : {}),
        // (Rainlit didn't note its end: its server restarted during it. It had ended by then.)
        ...(!c.end && !c.going ? { endNotNoted: true, endedBy: when(c.endedBy) } : {}),
        ...(c.restarts ? { pickedUpAgainAfterUpdates: c.restarts } : {}),
      });
    }
    for (const m of between.missed) missed.push({ with: who(other, cache), at: when(m.at), rang: m.by ? who(m.by, cache).username : null });
  }
  calls.sort((a, b) => String(a.started).localeCompare(String(b.started)));
  put('calls.json', {
    calls, missed,
    yourCallRecord: { keptSince: when(callrecord.since(userId)), visits: callrecord.all(userId).filter((r) => r.kind === 'voice').map((r) => ({
      where: r.place, started: when(r.start), ended: when(r.end),
      together: Object.fromEntries(Object.entries(r.together).map(([id, ms]) => [who(id, cache).username || id, Math.round(ms / 6000) / 10])),
    })) },
  });

  // Each conversation on its own (conversations/, spaces/, groups/).
  conversations(userId, u, { cache, entries, messages, callsWith, others });

  // Your homepage (its pictures, videos and songs beside it), and what you've written on other people's.
  const page = homepages.get(userId);
  const pageFiles = db.prepare('SELECT id, kind, file, bytes, created_at FROM homepage_files WHERE user_id = ? ORDER BY created_at').all(userId);
  for (const f of pageFiles) {
    const src = await blobs.localCopy('homepages', f.file);
    if (src) entries.push({ name: `homepage/${f.file}`, data: fs.readFileSync(src), store: true });
  }
  put('homepage.json', {
    page: page.doc, visibility: page.visibility, views: page.views, updated: when(page.updatedAt),
    files: pageFiles.map((f) => ({ id: f.id, kind: f.kind, file: `homepage/${f.file}`, bytes: f.bytes, added: when(f.created_at) })),
    answered: db.prepare('SELECT text, answer, created_at, answered_at FROM questions WHERE owner_id = ? AND answer IS NOT NULL ORDER BY answered_at').all(userId)
      .map((q) => ({ question: q.text, asked: when(q.created_at), answer: q.answer, answered: when(q.answered_at) })),
    yourGuestbookEntries: db.prepare('SELECT owner_id, text, created_at FROM guestbook WHERE author_id = ? ORDER BY created_at').all(userId)
      .map((g) => ({ on: who(g.owner_id, cache), text: g.text, at: when(g.created_at) })),
    yourQuestions: db.prepare('SELECT owner_id, text, anonymous, answer, created_at, answered_at FROM questions WHERE asker_id = ? ORDER BY created_at').all(userId)
      .map((q) => ({ to: who(q.owner_id, cache), text: q.text, anonymous: Boolean(q.anonymous), asked: when(q.created_at), answer: q.answer || null, answered: when(q.answered_at) })),
  });

  // Your pet, and its room.
  const pet = pets.get(userId);
  {
    const favs = [];
    for (const r of db.prepare('SELECT gif, created_at, file_path FROM gif_favorites WHERE user_id = ? ORDER BY created_at DESC').all(userId)) {
      try {
        // (One kept from an upload: its address here, and the message it was kept from, are Rainlit's own.)
        const { url, from, ...gif } = JSON.parse(r.gif);
        favs.push({ ...gif, ...(r.file_path ? { kept: 'a copy on Rainlit: save it from Your files' } : {}), added: when(r.created_at) });
      } catch {}
    }
    put('gif-favorites.json', { gifs: favs });
  }
  put('pet.json', { pet: pet ? { ...pet, since: when(pet.since), fedAt: when(pet.fedAt), capsules: pet.capsules.map((c) => ({ ...c, since: when(c.since) })) } : null, room: json(u.pet_room), dew: dew.exported(userId) });

  // Your free times, and the events you've planned and said you're going to (or not).
  put('events.json', events.exported(userId));

  // The feedback you've sent, and the replies.
  put('feedback.json', db.prepare('SELECT f.kind, f.text, f.created_at, f.reply, f.replied_at, f.done_at, EXISTS(SELECT 1 FROM feedback_images i WHERE i.feedback_id = f.id) AS shot FROM feedback f WHERE f.user_id = ? ORDER BY f.created_at').all(userId)
    .map((f) => ({ kind: f.kind, text: f.text, sent: when(f.created_at), screenshot: Boolean(f.shot), reply: f.reply || null, replied: when(f.replied_at), dealtWith: when(f.done_at) })));

  // Your notifications (the last 30 days of them).
  put('notifications.json', require('./notices').exported(userId));

  const day = new Date().toISOString().slice(0, 10);
  entries.unshift({ name: 'README.txt', data: [
    `Your Rainlit data, @${u.username}, as it was on ${day}.`,
    '',
    'account.json      your account and profile (and profile-picture, if you have one)',
    'friends.json      your friends, friend requests, and who you\'ve blocked',
    'spaces.json       the spaces and groups you\'re in, and your roles',
    'messages.json     every message you\'ve sent, oldest first, and where (your notes too, and what your call',
    '                  record kept of yours from a conversation or channel that\'s gone, marked "kept")',
    'reactions.json    the reactions you\'ve given',
    'calls.json        your calls with each friend (when, how long, who rang) and missed calls, and your own',
    '                  call record\'s visits to voice channels and group calls, if you keep one (in minutes).',
    '                  rang is null when nobody rang (one of you joined the other, already in it). A call',
    '                  still going says ongoing; one Rainlit didn\'t note the end of says when it had ended by.',
    'files.json        the files you\'ve sent (save the files themselves from Your files, in Rainlit)',
    'gif-favorites.json  your favorite GIFs (KLIPY\'s, their links; those kept from uploads: save them from Your files)',
    'homepage.json     your homepage (its pictures, videos and songs are in homepage/), the questions you\'ve',
    '                  answered, and what you\'ve written on other people\'s pages',
    'pet.json          your pet, its room, and its dew',
    'events.json       your free times, the events you\'ve planned, and what you\'ve said about others',
    'feedback.json     the feedback you\'ve sent, and the replies',
    'notifications.json  what\'s behind the bell: guestbook entries, questions, answers and your pet petted',
    '                  (the last 30 days)',
    '',
    'conversations/    each conversation on its own: a folder for each person you\'ve talked with, with',
    '                  chat.txt (both sides of it, to read, with your calls), messages.json (the same, as',
    '                  data), calls.json (your calls with them) and record.html (to print or save as a PDF);',
    '                  and Your notes',
    'spaces/           a folder for each space, with what you sent in it, channel by channel',
    'groups/           a folder for each group, with what you sent in it',
    '',
    'Times are in UTC, but in chat.txt and record.html, where they\'re in your time zone. Other than in',
    'your own conversations, what other people sent isn\'t here: that\'s theirs.',
    '',
  ].join('\r\n') });
  return { name: `rainlit-${u.username}-${day}.zip`, buf: zip(entries) };
}

// ---------- Each conversation on its own ----------

// What a message says, in a line: its words, or what it was.
function said(m) {
  const meta = json(m.meta) || {};
  if (m.kind === 'file') return `[sent a file: ${m.file_name || 'a file'}]${meta.spoiler ? ' (as a spoiler)' : ''}${m.text ? ` ${m.text}` : ''}`;
  if (m.kind === 'gif') return `[sent a GIF${meta.title ? `: ${meta.title}` : ''}]`;
  return m.text || '';
}

function conversations(userId, u, { cache, entries, messages, callsWith, others }) {
  const tz = cleanTz(u.tz) || 'UTC';
  const dayFmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const clock = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' });
  const keyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  const text = (name, lines) => entries.push({ name, data: `${lines.join('\r\n')}\r\n` });
  const put = (name, value) => entries.push({ name, data: `${JSON.stringify(value, null, 2)}\n` });
  // (Lines, a day's heading before each new day: "Tuesday, November 4, 2026", then "2:03 PM  Siren: hi".)
  const readable = (head, items) => {
    const out = [...head, ''];
    let day = '';
    for (const it of items) {
      const k = keyFmt.format(it.at);
      if (k !== day) {
        if (day) out.push('');
        out.push(`--- ${dayFmt.format(it.at)} ---`);
        day = k;
      }
      out.push(`${clock.format(it.at).padStart(8)}  ${it.line}`);
    }
    if (!items.length) out.push('(Nothing kept here.)');
    return out;
  };
  const length = (ms) => record.length(ms);

  // ----- With each person: both sides, and your calls -----
  const folder = folderNamer();
  const dmIds = new Set();
  for (const other of others) dmIds.add(other);
  for (const other of dmIds) {
    const dmId = dms.dmIdOf(userId, other);
    const rows = [
      ...db.prepare("SELECT id, author_id, kind, text, file_name, file_size, file_type, meta, reply_to, created_at, edited_at FROM messages WHERE dm_id = ? AND kind IN ('text', 'file', 'gif', 'saving') ORDER BY created_at, rowid").all(dmId),
      ...db.prepare("SELECT id, author_id, kind, text, file_name, file_size, file_type, meta, reply_to, created_at, edited_at FROM kept_messages WHERE user_id = ? AND dm_id = ? AND kind IN ('text', 'file', 'gif', 'saving') ORDER BY created_at").all(userId, dmId),
    ].sort((a, b) => a.created_at - b.created_at);
    const between = callsWith.get(other) || { calls: [], missed: [], voice: [] };
    if (!rows.some((r) => r.kind !== 'saving') && !between.calls.length && !between.missed.length) continue;
    const them = who(other, cache);
    const me = who(userId, cache);
    const nameOf = (id) => (id === userId ? me.name || me.username : id === other ? them.name || them.username : who(id, cache).name);
    const dir = `conversations/${folder(label(them))}`;

    put(`${dir}/messages.json`, rows.filter((r) => r.kind !== 'saving').map((m) => {
      const meta = json(m.meta) || {};
      const out = { id: m.id, at: when(m.created_at), from: who(m.author_id, cache), text: m.text || '' };
      if (m.kind === 'file') out.file = { name: m.file_name, size: m.file_size, type: m.file_type, ...(meta.spoiler ? { spoiler: true } : {}) };
      if (m.kind === 'gif') out.gif = { title: meta.title || '', url: meta.mp4 || meta.img || '' };
      if (m.reply_to) out.replyTo = m.reply_to;
      if (m.edited_at) out.edited = when(m.edited_at);
      return out;
    }));
    const callRows = between.calls.map((c) => ({
      started: when(c.start), ended: when(c.end), minutes: c.end ? Math.round((c.end - c.start) / 6000) / 10 : null,
      rang: c.by ? who(c.by, cache).username : null,
      ...(c.going ? { ongoing: true } : {}),
      ...(!c.end && !c.going ? { endNotNoted: true, endedBy: when(c.endedBy) } : {}),
      ...(c.restarts ? { pickedUpAgainAfterUpdates: c.restarts } : {}),
    }));
    put(`${dir}/calls.json`, {
      with: them, calls: callRows,
      missed: between.missed.map((m) => ({ at: when(m.at), rang: m.by ? who(m.by, cache).username : null })),
      togetherInVoiceChannelsAndGroupCalls: (between.voice || []).map((v) => ({ where: v.place || null, started: when(v.start), minutes: Math.round(v.together / 6000) / 10 })),
    });
    const items = [
      ...rows.map((r) => ({ at: r.created_at, line: r.kind === 'saving'
        ? `(${nameOf(r.author_id)} turned saving ${(json(r.meta) || {}).on ? 'on: messages from here are kept' : 'off: messages from here weren\'t kept'})`
        : `${nameOf(r.author_id)}: ${said(r)}${r.edited_at ? ' (edited)' : ''}` })),
      ...between.calls.map((c) => ({ at: c.start, line: `(A call${c.by ? `, ${nameOf(c.by)} rang` : ''}: ${c.end ? length(c.end - c.start) : c.going ? 'still going' : 'its end not noted'})` })),
      ...between.missed.map((m) => ({ at: m.at, line: `(A missed call${m.by ? ` from ${nameOf(m.by)}` : ''})` })),
    ].sort((a, b) => a.at - b.at);
    text(`${dir}/chat.txt`, readable([
      `${me.name || me.username} and ${label(them)}, on Rainlit. Times are ${tz} time.`,
      `${rows.filter((r) => r.kind !== 'saving').length.toLocaleString('en-US')} messages, ${between.calls.length.toLocaleString('en-US')} calls.${them.username ? '' : ' Their account is gone: this is what your record kept, your side of it.'}`,
    ], items));
    try {
      entries.push({ name: `${dir}/record.html`, data: record.build(userId, other, { withMessages: true, tz }).html });
    } catch {}
  }

  // ----- Your notes -----
  const notes = db.prepare("SELECT kind, text, file_name, meta, created_at, edited_at FROM messages WHERE dm_id = ? AND kind IN ('text', 'file', 'gif') ORDER BY created_at, rowid").all(dms.dmIdOf(userId, userId));
  if (notes.length) {
    const dir = `conversations/${folder('Your notes')}`;
    put(`${dir}/messages.json`, messages.filter((m) => m.where.kind === 'notes'));
    text(`${dir}/chat.txt`, readable(['Your notes, on Rainlit. Times are ' + tz + ' time.'], notes.map((m) => ({ at: m.created_at, line: `${said(m)}${m.edited_at ? ' (edited)' : ''}` }))));
  }

  // ----- Spaces and groups: what you sent in each -----
  const places = new Map();
  for (const m of messages) {
    const w = m.where;
    if (w.kind !== 'channel' && w.kind !== 'group') continue;
    const key = w.kind === 'group' ? `g:${w.groupId || w.group || 'gone'}` : `s:${w.spaceId || w.space || 'gone'}`;
    if (!places.has(key)) places.set(key, { kind: w.kind, where: w, list: [] });
    places.get(key).list.push(m);
  }
  const spaceFolder = folderNamer();
  const groupFolder = folderNamer();
  for (const { kind, where, list } of places.values()) {
    let name;
    if (kind === 'group') {
      const people = where.groupId ? spaces.members(where.groupId).filter((p) => p.id !== userId).map((p) => p.displayName || p.username) : [];
      name = groupFolder(where.group || (people.length ? people.slice(0, 4).join(', ') + (people.length > 4 ? ` and ${people.length - 4} more` : '') : 'A group that\'s gone'));
    } else {
      name = spaceFolder(where.space || 'A space that\'s gone');
    }
    const dir = `${kind === 'group' ? 'groups' : 'spaces'}/${name}`;
    put(`${dir}/messages.json`, list);
    const line = (m) => {
      const what = m.file ? `[sent a file: ${m.file.name || 'a file'}]${m.text ? ` ${m.text}` : ''}` : m.gif ? `[sent a GIF${m.gif.title ? `: ${m.gif.title}` : ''}]` : m.text;
      return `${kind === 'channel' ? `#${m.where.channel || 'a channel that\'s gone'}  ` : ''}${what}${m.edited ? ' (edited)' : ''}${m.kept ? ' (kept by your record)' : ''}`;
    };
    text(`${dir}/chat.txt`, readable([
      `What you sent in ${kind === 'group' ? `the group ${name}` : name}, on Rainlit (others' messages are theirs). Times are ${tz} time.`,
    ], list.map((m) => ({ at: Date.parse(m.at), line: line(m) }))));
  }
}

module.exports = { build, zip };
