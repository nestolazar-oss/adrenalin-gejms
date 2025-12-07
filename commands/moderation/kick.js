import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { emoji } from '../../utils/emojis.js';
import { addKick } from '../../handlers/kicksHandler.js';

export const data = new SlashCommandBuilder()
  .setName('kick')
  .setDescription('Ukloni korisnika sa servera')
  .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
  .addUserOption(option =>
    option
      .setName('korisnik')
      .setDescription('Korisnik koji će biti uklonjen')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('razlog')
      .setDescription('Razlog za kick')
      .setRequired(false)
  );

export async function execute(interaction) {
  if (!interaction.member.permissions.has(PermissionFlagsBits.KickMembers)) {
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xE74C3C)
          .setTitle(`${emoji('reject')} Pristup Odbijen`)
          .setDescription('Nemaš dozvolu za kick!')
      ],
      ephemeral: true
    });
  }

  const target = interaction.options.getUser('korisnik');
  const reason = interaction.options.getString('razlog') || 'Bez razloga';

  if (target.id === interaction.user.id) {
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xE74C3C)
          .setTitle(`${emoji('error')} Greška`)
          .setDescription('Ne možeš kickati sam sebe!')
      ],
      ephemeral: true
    });
  }

  try {
    const member = await interaction.guild.members.fetch(target.id);

    if (member.roles.highest.position >= interaction.member.roles.highest.position) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xE74C3C)
            .setTitle(`${emoji('reject')} Pristup Odbijen`)
            .setDescription('Korisnik ima veći ili isti role od tebe!')
        ],
        ephemeral: true
      });
    }

    if (!member.kickable) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xE74C3C)
            .setTitle(`${emoji('reject')} Greška`)
            .setDescription('Ne mogu kickati ovog korisnika!')
        ],
        ephemeral: true
      });
    }

    // Pošalji DM
    try {
      await target.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xF39C12)
            .setTitle(`${emoji('tada')} Uklonjen/na si`)
            .setDescription(`Sa servera: **${interaction.guild.name}**`)
            .addFields(
              { name: `${emoji('info')} Razlog`, value: reason, inline: false },
              { name: `${emoji('stats')} Moderator`, value: interaction.user.tag, inline: true }
            )
        ]
      });
    } catch (e) {
      console.log('Nije moguće poslati DM');
    }

    // Kickuj korisnika
    await member.kick(reason);

    // Spremi u bazu
    await addKick(
      interaction.guildId,
      target.id,
      reason,
      interaction.user.tag,
      interaction.user.id
    );

    const kickEmbed = new EmbedBuilder()
      .setColor(0xF39C12)
      .setTitle(`${emoji('tada')} Korisnik Uklonjen`)
      .addFields(
        { name: `${emoji('info')} Korisnik`, value: `${target.tag}`, inline: true },
        { name: `${emoji('stats')} Moderator`, value: `${interaction.user.tag}`, inline: true },
        { name: `${emoji('warning')} Razlog`, value: reason, inline: false }
      )
      .setFooter({ text: interaction.user.id })
      .setTimestamp();

    return interaction.reply({
      embeds: [kickEmbed]
    });

  } catch (error) {
    console.error('Kick error:', error);
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xE74C3C)
          .setTitle(`${emoji('error')} Greška`)
          .setDescription(`Greška pri kicku: ${error.message}`)
      ],
      ephemeral: true
    });
  }
}