import { Command } from '../../handlers/commandHandler.js';
import { PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { emoji } from '../../utils/emojis.js';

export default new class NukeCommand extends Command {
  constructor() {
    super({
      name: 'nuke',
      aliases: [],
      description: 'Obriši i rekreiraj kanal (nuke)',
      category: 'moderation',
      permissions: [PermissionFlagsBits.ManageChannels],
      slashOptions: []
    });
  }

  async execute(interaction) {
    const isSlash = interaction.isChatInputCommand?.() ?? false;

    const channel = interaction.channel;
    if (!channel || !channel.isTextBased?.()) return interaction.reply?.({ content: `${emoji('error')} Ova komanda radi samo u kanalima.`, ephemeral: true });

    try {
      const clone = await channel.clone({ reason: `Nuked by ${interaction.user.tag}` });
      await channel.delete(`Nuked by ${interaction.user.tag}`);
      const embed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setTitle(`${emoji('bomb')} Kanal je nuked`)
        .setDescription(`Kanal je rekreiran: ${clone.toString()}`)
        .setTimestamp();

      return clone.send({ embeds: [embed] });
    } catch (e) {
      console.error('nuke error', e);
      return interaction.reply?.({ content: `${emoji('error')} Greška pri nukingu kanala.`, ephemeral: true });
    }
  }
};
