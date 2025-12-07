import { Moderation } from "../database/models/Moderation.js";
import { randomUUID } from "crypto";

// =======================================================
//  ADD BAN
// =======================================================
export async function addBan(guildId, userId, reason, moderatorTag, moderatorId) {
    let doc = await Moderation.findOne({ guildId, userId });

    if (!doc) {
        doc = await Moderation.create({
            guildId,
            userId,
            bans: []
        });
    }

    const banData = {
        id: randomUUID(),
        reason,
        moderator: moderatorTag,
        moderatorId,
        timestamp: new Date(),
        active: true
    };

    doc.bans.push(banData);
    await doc.save();

    return banData;
}

// =======================================================
//  GET BANS FOR USER
// =======================================================
export async function getBans(guildId, userId) {
    const doc = await Moderation.findOne({ guildId, userId });
    return doc?.bans || [];
}

// =======================================================
//  GET ALL BANS IN GUILD
// =======================================================
export async function getAllBans(guildId) {
    const docs = await Moderation.find({ guildId });

    // flatten
    return docs.flatMap(doc =>
        doc.bans.map(ban => ({
            guildId,
            userId: doc.userId,
            ...ban
        }))
    );
}

// =======================================================
//  REMOVE BAN (SET ACTIVE = FALSE)
// =======================================================
export async function deactivateBan(guildId, userId, banId) {
    const doc = await Moderation.findOne({ guildId, userId });
    if (!doc) return false;

    const ban = doc.bans.find(b => b.id === banId);
    if (!ban) return false;

    ban.active = false;
    await doc.save();
    return true;
}
