
import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { emoji } from '../../utils/emojis.js';
import { addWarn } from '../../handlers/warnsHandler.js';

export const data = new SlashCommandBuilder()
  .setName('warn')
  .setDescription('Upozori korisnika')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
  .addUserOption(option =>
    option
      .setName('korisnik')
      .setDescription('Korisnik koji će biti upozoren')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('razlog')
      .setDescription('Razlog za upozorenje')
      .setRequired(false)
  );

export async function execute(interaction) {
  if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xE74C3C)
          .setTitle(`${emoji('reject')} Pristup Odbijen`)
          .setDescription('Nemaš dozvolu za warn!')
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
          .setDescription('Ne možeš upozoriti sam sebe!')
      ],
      ephemeral: true
    });
  }

  if (target.bot) {
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xE74C3C)
          .setTitle(`${emoji('error')} Greška`)
          .setDescription('Ne možeš upozoriti botove!')
      ],
      ephemeral: true
    });
  }

  try {
    const warn = await addWarn(
      interaction.guildId,
      target.id,
      reason,
      interaction.user.tag
    );

    // Pošalji DM
    try {
      await target.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xFFD700)
            .setTitle(`${emoji('warn')} Upozoren/na si`)
            .setDescription(`Na serveru: **${interaction.guild.name}**`)
            .addFields(
              { name: `${emoji('info')} Razlog`, value: reason, inline: false },
              { name: `${emoji('stats')} Moderator`, value: interaction.user.tag, inline: true },
              { name: `${emoji('tacka')} Upozorenje #`, value: `${warn.id}`, inline: true }
            )
        ]
      });
    } catch (e) {
      console.log('Nije moguće poslati DM');
    }

    const warnEmbed = new EmbedBuilder()
      .setColor(0xFFD700)
      .setTitle(`${emoji('warn')} Korisnik Upozoren`)
      .addFields(
        { name: `${emoji('info')} Korisnik`, value: `${target.tag}`, inline: true },
        { name: `${emoji('stats')} Moderator`, value: `${interaction.user.tag}`, inline: true },
        { name: `${emoji('tacka')} Upozorenje #`, value: `${warn.id}`, inline: true },
        { name: `${emoji('warning')} Razlog`, value: reason, inline: false }
      )
      .setFooter({ text: interaction.user.id })
      .setTimestamp();

    return interaction.reply({
      embeds: [warnEmbed]
    });

  } catch (error) {
    console.error('Warn error:', error);
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xE74C3C)
          .setTitle(`${emoji('error')} Greška`)
          .setDescription(`Greška pri upozorenju: ${error.message}`)
      ],
      ephemeral: true
    });
  }
}