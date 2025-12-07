import { Moderation } from "./models/Moderation.js";
import { randomUUID } from "crypto";

// ============================
//  GET OR CREATE ENTRY
// ============================

async function getOrCreate(guildId, userId) {
  let doc = await Moderation.findOne({ guildId, userId });
  if (!doc) {
    doc = new Moderation({ guildId, userId });
    await doc.save();
  }
  return doc;
}

// =============================================================
//                         BANS
// =============================================================

export async function addBan(guildId, userId, reason, moderatorTag, moderatorId) {
  const doc = await getOrCreate(guildId, userId);

  const ban = {
    id: randomUUID(),
    reason,
    moderator: moderatorTag,
    moderatorId,
    timestamp: new Date(),
    active: true
  };

  doc.bans.push(ban);
  await doc.save();

  return ban;
}

export async function getBans(guildId, userId) {
  const doc = await getOrCreate(guildId, userId);
  return doc.bans;
}

export async function getActiveBans(guildId, userId) {
  const doc = await getOrCreate(guildId, userId);
  return doc.bans.filter(b => b.active);
}

export async function removeBan(guildId, userId) {
  const doc = await getOrCreate(guildId, userId);

  const lastBan = doc.bans.findLast(b => b.active);
  if (!lastBan) return false;

  lastBan.active = false;
  await doc.save();
  return true;
}

export async function getGuildActiveBans(guildId) {
  return Moderation.find({ guildId, "bans.active": true });
}

// =============================================================
//                         WARNS
// =============================================================

export async function addWarn(guildId, userId, reason, moderatorTag, moderatorId) {
  const doc = await getOrCreate(guildId, userId);

  const warn = {
    id: doc.warns.length + 1,
    reason,
    moderator: moderatorTag,
    moderatorId,
    timestamp: new Date()
  };

  doc.warns.push(warn);
  await doc.save();

  return warn;
}

export async function getWarns(guildId, userId) {
  const doc = await getOrCreate(guildId, userId);
  return doc.warns;
}

export async function removeWarn(guildId, userId, warnId) {
  const doc = await getOrCreate(guildId, userId);

  const index = doc.warns.findIndex(w => w.id === warnId);
  if (index === -1) return false;

  doc.warns.splice(index, 1);
  await doc.save();

  return true;
}

// =============================================================
//                         KICKS
// =============================================================

export async function addKick(guildId, userId, reason, moderatorTag, moderatorId) {
  const doc = await getOrCreate(guildId, userId);

  const kick = {
    id: randomUUID(),
    reason,
    moderator: moderatorTag,
    moderatorId,
    timestamp: new Date()
  };

  doc.kicks.push(kick);
  await doc.save();
  return kick;
}

export async function getKicks(guildId, userId) {
  const doc = await getOrCreate(guildId, userId);
  return doc.kicks;
}

// =============================================================
//                       TIMEOUTS
// =============================================================

export async function addTimeout(guildId, userId, reason, duration, moderatorTag, moderatorId) {
  const doc = await getOrCreate(guildId, userId);

  const now = new Date();

  const timeout = {
    id: randomUUID(),
    reason,
    duration,
    moderator: moderatorTag,
    moderatorId,
    timestamp: now,
    expiresAt: new Date(now.getTime() + duration)
  };

  doc.timeouts.push(timeout);
  await doc.save();

  return timeout;
}

export async function getTimeouts(guildId, userId) {
  const doc = await getOrCreate(guildId, userId);
  return doc.timeouts;
}

export async function expireTimeout(guildId, userId, timeoutId) {
  const doc = await getOrCreate(guildId, userId);

  const t = doc.timeouts.find(t => t.id === timeoutId);
  if (!t) return false;

  t.expiresAt = new Date(); // mark as expired
  await doc.save();

  return true;
}

// =============================================================
//              CLEANUP / AUTO CLEAR EXPIRED TIMEOUTS
// =============================================================

export async function cleanupExpiredTimeouts(guildId) {
  const docs = await Moderation.find({ guildId });

  for (const doc of docs) {
    doc.timeouts = doc.timeouts.filter(t => t.expiresAt > new Date());
    await doc.save();
  }
}
