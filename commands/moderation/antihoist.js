import { Command } from '../../handlers/commandHandler.js';
import { PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { Moderation } from '../../database/models/Moderation.js';
import { emoji } from '../../utils/emojis.js';
export async function handleAntihoistMember(member) {
  try {
    const guildId = member.guild.id;
    const keyUser = '___guildsettings';
    const doc = await Moderation.findOne({ guildId, userId: keyUser });

    if (!doc || !doc.antihoistEnabled) return;

    const pattern = /^[!#\$%&\*\-_\+=]/;
    const nick = member.nickname || member.user.username;

    if (pattern.test(nick)) {
      await member.setNickname(nick.replace(pattern, ''), 'Anti-hoist auto-clean');
    }
  } catch (err) {
    // ignore
  }
}


export default new class AntiHoistCommand extends Command {
  constructor() {
    super({
      name: 'antihoist',
      aliases: [],
      description: 'Toggle anti-hoist (uklanja hoist nicknameove)',
      category: 'moderation',
      permissions: [PermissionFlagsBits.ManageNicknames]
    });
  }

  async execute(interaction) {
    const isSlash = interaction.isChatInputCommand?.() ?? false;
    const guildId = interaction.guild.id;

    // toggle flag in Moderation collection (we'll store in a special doc with userId = '___guildsettings')
    const keyUser = '___guildsettings';
    let doc = await Moderation.findOne({ guildId, userId: keyUser });
    if (!doc) {
      doc = new Moderation({ guildId, userId: keyUser });
    }

    doc.antihoistEnabled = !doc.antihoistEnabled;
    await doc.save();

    const embed = new EmbedBuilder()
      .setColor(doc.antihoistEnabled ? 0x2ECC71 : 0xE74C3C)
      .setTitle(`${doc.antihoistEnabled ? emoji('accept') : emoji('reject')} Anti-hoist ${doc.antihoistEnabled ? 'uključen' : 'isključen'}`)
      .setDescription(doc.antihoistEnabled ? 'Sada će bot pokušavati da uklanja hoist nickove (scan).' : 'Anti-hoist isključen.')
      .setTimestamp();

    // if enabling, do a quick scan and remove hoist from matching members (careful)
    if (doc.antihoistEnabled) {
      const pattern = /^[!#\$%&\*\-_\+=]/; // example: starts with punctuation
      const members = await interaction.guild.members.fetch().catch(()=>null);
      if (members) {
        let changed = 0;
        for (const m of members.values()) {
          try {
            const nick = m.nickname || m.user.username;
            if (pattern.test(nick)) {
              await m.setNickname(nick.replace(pattern, ''), 'Anti-hoist auto-clean');
              changed++;
            }
          } catch (e) { /* ignore per-member errors */ }
        }
        embed.addFields({ name: 'Scan results', value: `Modifikovano: ${changed} nickova` });
      }
    }

    return interaction.reply({ embeds: [embed] });
  }
};
