import { Command } from '../../handlers/commandHandler.js';
import { PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { getWarns } from '../../database/moderationDB.js';
import { emoji } from '../../utils/emojis.js';

export default new class WarnListCommand extends Command {
  constructor() {
    super({
      name: 'warnlist',
      aliases: ['wl'],
      description: 'Prikazuje warnove korisnika',
      category: 'moderation',
      permissions: [PermissionFlagsBits.ModerateMembers],

      slashOptions: [
        { type: 'user', name: 'user', description: 'Korisnik', required: true }
      ]
    });

    this.data.addUserOption(o => o.setName('user').setDescription('Korisnik').setRequired(true));
  }

  async execute(interaction) {
    const isSlash = interaction.isChatInputCommand?.() ?? false;
    let targetUser;

    if (isSlash) targetUser = interaction.options.getUser('user');
    else targetUser = interaction.mentions.users.first();

    if (!targetUser)
      return interaction.reply({ content: `${emoji('error')} Moraš označiti korisnika!`, ephemeral: isSlash });

    const warns = await getWarns(interaction.guild.id, targetUser.id);

    const embed = new EmbedBuilder()
      .setColor(0xF1C40F)
      .setTitle(`${emoji('warn')} Warnovi za ${targetUser.tag}`);

    if (warns.length === 0) {
      embed.setDescription('Nema warnova.');
      return interaction.reply({ embeds: [embed], ephemeral: isSlash });
    }

    for (const w of warns) {
      embed.addFields({
        name: `ID: ${w.id}`,
        value: `Razlog: **${w.reason}**\nModerator: **${w.moderator}**`
      });
    }

    return interaction.reply({ embeds: [embed] });
  }
};
