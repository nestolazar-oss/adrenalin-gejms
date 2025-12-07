import { Command } from '../../handlers/commandHandler.js';
import { PermissionFlagsBits } from 'discord.js';
import { removeWarn } from '../../database/moderationDB.js';
import { emoji } from '../../utils/emojis.js';

export default new class UnwarnCommand extends Command {
  constructor() {
    super({
      name: 'unwarn',
      aliases: ['uw'],
      description: 'Briše warn korisniku',
      category: 'moderation',
      permissions: [PermissionFlagsBits.ModerateMembers],

      slashOptions: [
        { type: 'user', name: 'user', description: 'Korisnik', required: true },
        { type: 'integer', name: 'id', description: 'ID warna', required: true }
      ]
    });

    this.data
      .addUserOption(o => o.setName('user').setDescription('Korisnik').setRequired(true))
      .addIntegerOption(o => o.setName('id').setDescription('ID warna').setRequired(true));
  }

  async execute(interaction) {
    const isSlash = interaction.isChatInputCommand?.() ?? false;

    let targetUser, warnId;

    if (isSlash) {
      targetUser = interaction.options.getUser('user');
      warnId = interaction.options.getInteger('id');
    } else {
      targetUser = interaction.mentions.users.first();
      warnId = Number(interaction.content.split(" ")[2]);
    }

    if (!targetUser || !warnId)
      return interaction.reply({ content: `${emoji('error')} Format: unwarn @user ID`, ephemeral: isSlash });

    const removed = await removeWarn(interaction.guild.id, targetUser.id, warnId);

    if (!removed)
      return interaction.reply({ content: `${emoji('error')} Taj warn ne postoji.`, ephemeral: isSlash });

    return interaction.reply({ content: `${emoji('success')} Obrisan warn.` });
  }
};
