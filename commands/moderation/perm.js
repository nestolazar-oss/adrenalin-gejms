import { Command } from '../../handlers/commandHandler.js';
import { PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { emoji } from '../../utils/emojis.js';

export default new class PermCommand extends Command {
  constructor() {
    super({
      name: 'perm',
      aliases: [],
      description: 'Proveri da li korisnik ima određenu permisiju',
      category: 'moderation',
      slashOptions: [
        { type: 'user', name: 'user', description: 'Korisnik', required: false },
        { type: 'string', name: 'perm', description: 'Permisija (npr. BanMembers)', required: true }
      ]
    });

    this.data.addUserOption(o => o.setName('user').setDescription('Korisnik').setRequired(false))
      .addStringOption(o => o.setName('perm').setDescription('Permisija, npr. BanMembers').setRequired(true));
  }

  async execute(interaction) {
    const isSlash = interaction.isChatInputCommand?.() ?? false;
    let user = isSlash ? interaction.options.getUser('user') || interaction.user : interaction.mentions?.users?.first?.() || interaction.user;
    let permName = isSlash ? interaction.options.getString('perm') : (interaction.content?.split(/\s+/)[2] || '');

    if (!permName) return interaction.reply?.({ content: `${emoji('error')} Navedite permisiju.`, ephemeral: true });

    const member = await interaction.guild.members.fetch(user.id).catch(()=>null);
    if (!member) return interaction.reply?.({ content: `${emoji('error')} Korisnik nije na serveru.`, ephemeral: true });

    const has = member.permissions.has(PermissionFlagsBits[permName]) || false;

    const embed = new EmbedBuilder()
      .setColor(has ? 0x2ECC71 : 0xE74C3C)
      .setTitle(`${emoji(has ? 'accept' : 'reject')} Permisija`)
      .setDescription(`${user.tag} ${has ? 'ima' : 'nema'} permisiju \`${permName}\``)
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }
};
