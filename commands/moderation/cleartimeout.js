import { Command } from '../../handlers/commandHandler.js';
import { PermissionFlagsBits } from 'discord.js';
import { expireTimeout } from '../../database/moderationDB.js';
import { emoji } from '../../utils/emojis.js';

export default new class ClearTimeoutCommand extends Command {
  constructor() {
    super({
      name: 'cleartimeout',
      aliases: ['untimeout', 'ct'],
      description: 'Uklanja timeout korisniku',
      category: 'moderation',
      permissions: [PermissionFlagsBits.ModerateMembers],

      slashOptions: [
        { type: 'user', name: 'user', required: true, description: 'Korisnik' }
      ]
    });

    this.data.addUserOption(o =>
      o.setName('user').setDescription('Korisnik').setRequired(true)
    );
  }

  async execute(interaction) {
    const isSlash = interaction.isChatInputCommand?.() ?? false;

    const targetUser = isSlash
      ? interaction.options.getUser('user')
      : interaction.mentions.users.first();

    if (!targetUser)
      return interaction.reply({ content: `${emoji('error')} Moraš označiti korisnika!`, ephemeral: isSlash });

    const member = await interaction.guild.members.fetch(targetUser.id).catch(() => null);

    if (!member?.isCommunicationDisabled())
      return interaction.reply({ content: `${emoji('error')} Taj korisnik nema timeout.`, ephemeral: isSlash });

    await member.timeout(null);

    // označi poslednji timeout kao istekao
    await expireTimeout(interaction.guild.id, targetUser.id);

    return interaction.reply({
      content: `${emoji('success')} Timeout uklonjen za **${targetUser.tag}**`
    });
  }
};
