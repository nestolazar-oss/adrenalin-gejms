import { Command } from '../../handlers/commandHandler.js';
import { PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { emoji } from '../../utils/emojis.js';

export default new class PurgeCommand extends Command {
  constructor() {
    super({
      name: 'purge',
      aliases: ['clear'],
      description: 'Obriši poruke (do 100)',
      category: 'moderation',
      permissions: [PermissionFlagsBits.ManageMessages],
      slashOptions: [
        { type: 'integer', name: 'amount', description: 'Broj poruka (1-100)', required: true }
      ]
    });

    this.data.addIntegerOption(o => o.setName('amount').setDescription('Broj poruka').setRequired(true));
  }

  async execute(interaction) {
    const isSlash = interaction.isChatInputCommand?.() ?? false;
    const amount = isSlash ? interaction.options.getInteger('amount') : parseInt((interaction.content||'').split(/\s+/)[1] || '0', 10);

    if (!amount || amount < 1 || amount > 100) return interaction.reply?.({ content: `${emoji('error')} Unesi broj između 1 i 100.`, ephemeral: true });

    try {
      const fetched = await interaction.channel.messages.fetch({ limit: amount });
      await interaction.channel.bulkDelete(fetched, true);

      const embed = new EmbedBuilder()
        .setColor(0x2ECC71)
        .setDescription(`${emoji('tada')} Obrišano ${fetched.size} poruka.`)
        .setTimestamp();

      return interaction.reply?.({ embeds: [embed], ephemeral: true });
    } catch (e) {
      console.error('purge error', e);
      return interaction.reply?.({ content: `${emoji('error')} Greška pri brisanju poruka.`, ephemeral: true });
    }
  }
};
