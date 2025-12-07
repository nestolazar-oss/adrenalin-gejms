import { Command } from '../../handlers/commandHandler.js';
import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { emoji } from '../../utils/emojis.js';
import { addBan } from '../../handlers/bansHandler.js';

// ==========================
// SLASH DEFINICIJA
// ==========================
const slashData = new SlashCommandBuilder()
  .setName('ban')
  .setDescription('Banuj korisnika sa servera')
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
  .addUserOption(option =>
    option
      .setName('korisnik')
      .setDescription('Korisnik koji će biti banovan')
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName('razlog')
      .setDescription('Razlog za ban')
      .setRequired(false)
  )
  .addBooleanOption(option =>
    option
      .setName('obavijesti')
      .setDescription('Pošalji DM korisniku')
      .setRequired(false)
  );

// ==========================
// DEFAULT COMMAND EXPORT
// (ovo loader prepoznaje!)
// ==========================
export default new Command({
  name: 'ban',
  description: 'Banuj korisnika sa servera',
  category: 'moderation',
  permissions: [PermissionFlagsBits.BanMembers],
  
  // najbitnije – registrujemo tvoj SlashCommandBuilder
  slashOptions: [], // mora postojati, ali ne koristimo ga
  data: slashData     // ručno postavljamo data = tvoja definicija
});

// ==========================
// EXECUTE FUNKCIJA
// (Tvoj originalni kod — NIJE MENJAN!)
// ==========================
export async function execute(interaction) {
  if (!interaction.member.permissions.has(PermissionFlagsBits.BanMembers)) {
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xE74C3C)
          .setTitle(`${emoji('reject')} Pristup Odbijen`)
          .setDescription('Nemaš dozvolu za ban!')
      ],
      ephemeral: true
    });
  }

  const target = interaction.options.getUser('korisnik');
  const reason = interaction.options.getString('razlog') || 'Bez razloga';
  const notify = interaction.options.getBoolean('obavijesti') ?? true;

  if (target.id === interaction.user.id) {
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xE74C3C)
          .setTitle(`${emoji('error')} Greška`)
          .setDescription('Ne možeš baniti sam sebe!')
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
          .setDescription('Ne možeš baniti botove!')
      ],
      ephemeral: true
    });
  }

  try {
    const member = await interaction.guild.members.fetch(target.id).catch(() => null);
    
    if (member) {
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

      if (!member.bannable) {
        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0xE74C3C)
              .setTitle(`${emoji('reject')} Greška`)
              .setDescription('Ne mogu baniti ovog korisnika!')
          ],
          ephemeral: true
        });
      }

      if (notify) {
        try {
          await target.send({
            embeds: [
              new EmbedBuilder()
                .setColor(0xE74C3C)
                .setTitle(`${emoji('reject')} Banovan/na si`)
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
      }
    }

    await interaction.guild.members.ban(target, { reason });

    await addBan(
      interaction.guildId,
      target.id,
      reason,
      interaction.user.tag,
      interaction.user.id
    );

    const banEmbed = new EmbedBuilder()
      .setColor(0xE74C3C)
      .setTitle(`${emoji('reject')} Korisnik Banovan`)
      .addFields(
        { name: `${emoji('info')} Korisnik`, value: `${target.tag}`, inline: true },
        { name: `${emoji('stats')} Moderator`, value: `${interaction.user.tag}`, inline: true },
        { name: `${emoji('warning')} Razlog`, value: reason, inline: false }
      )
      .setFooter({ text: interaction.user.id })
      .setTimestamp();

    return interaction.reply({
      embeds: [banEmbed]
    });

  } catch (error) {
    console.error('Ban error:', error);
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xE74C3C)
          .setTitle(`${emoji('error')} Greška`)
          .setDescription(`Greška pri banu: ${error.message}`)
      ],
      ephemeral: true
    });
  }
}
