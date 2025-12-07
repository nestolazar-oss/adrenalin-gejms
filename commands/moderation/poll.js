import { Command } from '../../handlers/commandHandler.js';
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { emoji } from '../../utils/emojis.js';

export default new class PollCommand extends Command {
  constructor() {
    super({
      name: 'poll',
      aliases: [],
      description: 'Kreiraj anketu: pitanje | opcija1 | opcija2 | ...',
      category: 'moderation',
      slashOptions: [
        { type: 'string', name: 'input', description: 'Pitanje i opcije razdvojene sa |', required: true }
      ]
    });

    this.data.addStringOption(o => o.setName('input').setDescription('Pitanje | opcija1 | opcija2').setRequired(true));
  }

  async execute(interaction) {
    const isSlash = interaction.isChatInputCommand?.() ?? false;
    const input = isSlash ? interaction.options.getString('input') : interaction.content?.slice(process.env.PREFIX?.length || 1).trim().split(/\s+/).slice(1).join(' ');
    if (!input) return interaction.reply?.({ content: 'Navedite pitanje i opcije.', ephemeral: true });

    const parts = input.split('|').map(p=>p.trim()).filter(Boolean);
    if (parts.length < 2) return interaction.reply?.({ content: 'Format: pitanje | opcija1 | opcija2', ephemeral: true });

    const question = parts[0];
    const options = parts.slice(1).slice(0, 10); // max 10

    const embed = new EmbedBuilder()
      .setTitle(`📊 ${question}`)
      .setDescription(options.map((o,i)=>`${i+1}. ${o}`).join('\n'))
      .setColor(0x3498DB)
      .setTimestamp();

    const row = new ActionRowBuilder();
    for (let i=0;i<options.length;i++) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`poll_${Date.now()}_${i}`)
          .setLabel(String(i+1))
          .setStyle(ButtonStyle.Primary)
      );
    }

    const msg = await interaction.reply?.({ embeds: [embed], components: [row], fetchReply: true }) || await interaction.channel.send({ embeds: [embed], components: [row] });
    return msg;
  }
};
