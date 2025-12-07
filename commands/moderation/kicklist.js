import { Command } from '../../handlers/commandHandler.js';
import { PermissionFlagsBits } from 'discord.js';
import { addKick } from '../../database/moderationDB.js';
import { emoji } from '../../utils/emojis.js';

export default new class KickCommand extends Command {
  constructor() {
    super({
      name: 'kick',
      aliases: ['k'],
      description: 'Izbacuje korisnika',
      category: 'moderation',
      permissions: [PermissionFlagsBits.KickMembers],

      slashOptions: [
        { type: 'user', name: 'user', description: 'Korisnik', required: true },
        { type: 'string', name: 'reason', description: 'Razlog', required: false }
      ]
    });

    this.data
      .addUserOption(o => o.setName('user').setDescription('Korisnik').setRequired(true))
      .addStringOption(o => o.setName('reason').setDescription('Razlog'));
  }

  async execute(interaction) {
    const isSlash = interaction.isChatInputCommand?.() ?? false;

    let targetUser, reason;

    if (isSlash) {
      targetUser = interaction.options.getUser('user');
      reason = interaction.options.getString('reason') || 'Nije naveden razlog';
    } else {
      targetUser = interaction.mentions.users.first();
      reason = interaction.content.split(" ").slice(2).join(" ") || 'Nije naveden razlog';
    }

    if (!targetUser)
      return interaction.reply({ content: `${emoji('error')} Moraš označiti korisnika!`, ephemeral: isSlash });

    const member = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
    if (!member)
      return interaction.reply({ content: `${emoji('error')} Taj korisnik nije na serveru!`, ephemeral: isSlash });

    await member.kick(reason);

    await addKick(
      interaction.guild.id,
      targetUser.id,
      reason,
      interaction.user.tag,
      interaction.user.id
    );

    return interaction.reply({
      content: `${emoji('success')} Izbačen **${targetUser.tag}** | Razlog: **${reason}**`
    });
  }
};
