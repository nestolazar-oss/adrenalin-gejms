import { Command } from '../../handlers/commandHandler.js';
import { PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { removeBan } from '../../database/moderationDB.js';
import Embeds from '../../utils/embeds.js';
import { emoji } from '../../utils/emojis.js';

export default new class UnbanCommand extends Command {
  constructor() {
    super({
      name: 'unban',
      aliases: ['ub'],
      description: 'Debanuje korisnika',
      category: 'moderation',
      permissions: [PermissionFlagsBits.BanMembers],

      slashOptions: [
        {
          type: 'string',
          name: 'userid',
          description: 'ID korisnika',
          required: true
        }
      ]
    });

    this.data.addStringOption(opt =>
      opt.setName('userid')
        .setDescription('ID korisnika za unban')
        .setRequired(true)
    );
  }

  async execute(interaction) {
    const isSlash = interaction.isChatInputCommand?.() ?? false;

    let userId;

    if (isSlash) {
      userId = interaction.options.getString('userid');
    } else {
      userId = interaction.content.split(" ")[1];
    }

    if (!userId) {
      return interaction.reply({
        content: `${emoji('error')} Moraš navesti ID korisnika.`,
        ephemeral: isSlash
      });
    }

    try {
      await interaction.guild.members.unban(userId);
    } catch {
      return interaction.reply({
        content: `${emoji('error')} Taj korisnik nije banovan.`,
        ephemeral: isSlash
      });
    }

    await removeBan(interaction.guild.id, userId);

    return interaction.reply({
      content: `${emoji('success')} Korisnik **${userId}** je uspešno debanovan!`
    });
  }
};
