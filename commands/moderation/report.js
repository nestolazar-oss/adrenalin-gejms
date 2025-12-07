// commands/moderation/report.js
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import Embeds from '../../utils/embeds.js';
import { emoji } from '../../utils/emojis.js';
import { addReport } from '../../handlers/reportsHandler.js';

export const meta = {
  name: 'report',
  aliases: ['prijavi'],
  description: 'Prijavi korisnika ili poruku',
  // Opcije koje će tvoj loader prepoznati za registraciju slash komande
  slashOptions: [
    { type: 'user', name: 'user', description: 'Korisnik kojeg želiš prijaviti', required: false },
    { type: 'message', name: 'message', description: 'Poruka koju želiš prijaviti', required: false },
    { type: 'string', name: 'reason', description: 'Razlog prijave', required: false }
  ]
};

async function sendToReportChannel(client, report, embeds) {
  const reportChannelId = process.env.REPORT_CHANNEL_ID;
  if (!reportChannelId) throw new Error('Report kanal nije konfigurisan (REPORT_CHANNEL_ID)');

  const reportChannel = client.guilds.cache
    .get(report.guildId)
    ?.channels.cache.get(reportChannelId);

  // Fallback ako reportChannel nije u cache-u (npr. bot nije u guildu?) — pokušaj pronaći preko guild
  if (!reportChannel) {
    // try find by id on all guilds (sa caution)
    for (const guild of client.guilds.cache.values()) {
      const ch = guild.channels.cache.get(reportChannelId);
      if (ch) {
        reportChannel = ch;
        break;
      }
    }
  }

  if (!reportChannel) throw new Error('Report kanal nije pronađen na serveru.');

  // Build embed
  const reportEmbed = embeds.custom({
    title: `${emoji('warning')} Nova Prijava ${report.type === 'message' ? '- Poruka' : '- Korisnik'}`,
    description: report.type === 'message'
      ? `Korisnik ${report.reporter} je prijavio poruku od ${report.reportedUser}`
      : `Korisnik ${report.reporter} je prijavio ${report.reportedUser}`,
    color: 0xE74C3C,
    fields: [
      { name: `${emoji('info')} Prijavljivač`, value: report.reporter, inline: true },
      { name: `${emoji('stats')} Prijavljeni korisnik`, value: report.reportedUser, inline: true },
      ...(report.reason ? [{ name: `${emoji('warning')} Razlog`, value: report.reason, inline: false }] : []),
      ...(report.messageContent ? [{ name: `${emoji('chat')} Sadržaj poruke`, value: `\`\`\`${report.messageContent}\`\`\``, inline: false }] : []),
      { name: `${emoji('tacka')} ID Prijave`, value: report.id, inline: true },
      { name: '📊 Status', value: report.status || 'PENDING', inline: true }
    ]
  });

  // Buttons (include delete if message report)
  const buttons = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`report_approve_${report.id}`)
      .setLabel('Odobri')
      .setStyle(ButtonStyle.Success)
      .setEmoji(emoji('success')),
    new ButtonBuilder()
      .setCustomId(`report_reject_${report.id}`)
      .setLabel('Odbij')
      .setStyle(ButtonStyle.Danger)
      .setEmoji(emoji('reject')),
    ...(report.type === 'message' ? [ new ButtonBuilder()
      .setCustomId(`report_delete_${report.id}`)
      .setLabel('Obriši Poruku')
      .setStyle(ButtonStyle.Secondary) ] : [])
  );

  await reportChannel.send({ embeds: [reportEmbed], components: [buttons] });
}

/**
 * Main command handler - works for:
 * - prefix mode: execute(message, args)
 * - slash mode: execute(interaction)
 *
 * Many of your loaders call `execute(message, args)` for prefix.
 * When called with an Interaction, this function detects it and behaves accordingly.
 */
export async function execute(context, args = []) {
  // Determine if this is an Interaction or a Message (prefix)
  const isInteraction = !!(context && typeof context?.isChatInputCommand === 'function');
  const isMessageContextMenu = !!(context && typeof context?.isMessageContextMenuCommand === 'function' && context.isMessageContextMenuCommand());
  const embeds = new Embeds(isInteraction ? context.client : context.client);

  try {
    // -----------------------------
    // SLASH MODE (chat input)
    // -----------------------------
    if (isInteraction && context.isChatInputCommand && context.isChatInputCommand()) {
      const interaction = context;

      const selectedUser = interaction.options.getUser('user');
      const selectedMessage = interaction.options.getMessage('message');
      const reason = interaction.options.getString('reason') || 'Bez razloga';

      // Prepare report object
      const reportId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const guildId = interaction.guildId || (interaction.guild && interaction.guild.id);

      if (selectedMessage) {
        // message report
        const messageContentShort = selectedMessage.content ? selectedMessage.content.slice(0, 200) : '[Nema tekstualnog sadržaja]';

        const report = {
          id: reportId,
          type: 'message',
          messageId: selectedMessage.id,
          messageContent: messageContentShort,
          reportedUser: selectedMessage.author.tag,
          reportedUserId: selectedMessage.author.id,
          reporter: interaction.user.tag,
          reporterId: interaction.user.id,
          reason,
          timestamp: new Date().toISOString(),
          status: 'PENDING',
          guildId
        };

        await addReport(report);
        await sendToReportChannel(interaction.client, report, embeds);

        return interaction.reply({ embeds: [embeds.success('Prijava poslana!', `Prijavili ste poruku od ${selectedMessage.author.tag}.`)], ephemeral: true });
      }

      if (selectedUser) {
        // user report
        const report = {
          id: reportId,
          type: 'user',
          reportedUser: selectedUser.tag,
          reportedUserId: selectedUser.id,
          reporter: interaction.user.tag,
          reporterId: interaction.user.id,
          reason,
          timestamp: new Date().toISOString(),
          status: 'PENDING',
          guildId
        };

        await addReport(report);
        await sendToReportChannel(interaction.client, report, embeds);

        return interaction.reply({ embeds: [embeds.success('Prijava poslana!', `Prijavili ste korisnika ${selectedUser.tag}.`)], ephemeral: true });
      }

      // No target provided
      return interaction.reply({ embeds: [embeds.error('Greška', `${emoji('error')} Moraš izabrati korisnika ili poruku!`)], ephemeral: true });
    }

    // -----------------------------
    // MESSAGE CONTEXT MENU (right-click on message)
    // If your loader registers context menu commands and calls execute(interaction).
    // -----------------------------
    if (isInteraction && isMessageContextMenu) {
      const interaction = context;
      const targetMessage = interaction.targetMessage;
      const reason = 'Prijavljeno preko context menu';

      const reportId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const guildId = interaction.guildId || (interaction.guild && interaction.guild.id);

      const messageContentShort = targetMessage.content ? targetMessage.content.slice(0, 200) : '[Nema tekstualnog sadržaja]';

      const report = {
        id: reportId,
        type: 'message',
        messageId: targetMessage.id,
        messageContent: messageContentShort,
        reportedUser: targetMessage.author.tag,
        reportedUserId: targetMessage.author.id,
        reporter: interaction.user.tag,
        reporterId: interaction.user.id,
        reason,
        timestamp: new Date().toISOString(),
        status: 'PENDING',
        guildId
      };

      await addReport(report);
      await sendToReportChannel(interaction.client, report, embeds);

      return interaction.reply({ content: `${emoji('success')} Prijava je poslata moderatorima.`, ephemeral: true });
    }

    // -----------------------------
    // PREFIX MODE (message)
    // execute(context, args) is the shape your loader uses
    // -----------------------------
    // context is a Message object
    const message = context;
    const guildId = message.guild?.id;

    // Ensure report channel configured
    const reportChannelId = process.env.REPORT_CHANNEL_ID;
    if (!reportChannelId) {
      return message.reply({ embeds: [embeds.error('Greška', `${emoji('error')} Report kanal nije konfigurisan!`)] });
    }

    // SCENARIO 1: Reply on a message
    if (message.reference) {
      try {
        const repliedTo = await message.channel.messages.fetch(message.reference.messageId);
        const reason = args.join(' ') || 'Bez razloga';
        const reportId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        const messageContentShort = repliedTo.content ? repliedTo.content.slice(0, 200) : '[Nema tekstualnog sadržaja]';

        const report = {
          id: reportId,
          type: 'message',
          messageId: repliedTo.id,
          messageContent: messageContentShort,
          reportedUser: repliedTo.author.tag,
          reportedUserId: repliedTo.author.id,
          reporter: message.author.tag,
          reporterId: message.author.id,
          reason,
          timestamp: new Date().toISOString(),
          status: 'PENDING',
          guildId
        };

        await addReport(report);
        await sendToReportChannel(message.client, report, embeds);

        const userEmbed = embeds.custom({
          title: `${emoji('success')} Prijava Poslana`,
          description: `Prijavili ste poruku od ${repliedTo.author.tag}`,
          color: 0x2ECC71,
          fields: [
            { name: `${emoji('warning')} Razlog`, value: reason, inline: false },
            { name: `${emoji('tacka')} ID Prijave`, value: reportId, inline: true }
          ]
        });

        return message.reply({ embeds: [userEmbed] });
      } catch (e) {
        console.error('Report (reply) error:', e);
        return message.reply({ embeds: [embeds.error('Greška', `${emoji('error')} Nisam mogao učitati poruku!`)] });
      }
    }

    // SCENARIO 2: -report @user/ID reason
    if (!args[0]) {
      return message.reply({ embeds: [embeds.error('Greška', `${emoji('error')} Koristi: \`-report <@user ili ID> [razlog]\` ili reply na poruku sa \`-report\``)] });
    }

    const userInput = args[0];
    const reason = args.slice(1).join(' ') || 'Bez razloga';
    const reportId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Resolve user (mention or ID)
    let reportedUser = null;
    const mention = userInput.match(/<@!?(\d+)>/);
    if (mention) {
      try {
        reportedUser = await message.client.users.fetch(mention[1]);
      } catch (err) {
        return message.reply({ embeds: [embeds.error('Greška', `${emoji('error')} Korisnik nije pronađen!`)] });
      }
    } else if (/^\d+$/.test(userInput)) {
      try {
        reportedUser = await message.client.users.fetch(userInput);
      } catch (err) {
        return message.reply({ embeds: [embeds.error('Greška', `${emoji('error')} Korisnik nije pronađen!`)] });
      }
    } else {
      return message.reply({ embeds: [embeds.error('Greška', `${emoji('error')} Koristi mention ili ID korisnika!`)] });
    }

    const report = {
      id: reportId,
      type: 'user',
      reportedUser: reportedUser.tag,
      reportedUserId: reportedUser.id,
      reporter: message.author.tag,
      reporterId: message.author.id,
      reason,
      timestamp: new Date().toISOString(),
      status: 'PENDING',
      guildId
    };

    await addReport(report);
    await sendToReportChannel(message.client, report, embeds);

    const userEmbed = embeds.custom({
      title: `${emoji('success')} Prijava Poslana`,
      description: `Prijavili ste korisnika ${reportedUser.tag}`,
      color: 0x2ECC71,
      fields: [
        { name: `${emoji('warning')} Razlog`, value: reason, inline: false },
        { name: `${emoji('tacka')} ID Prijave`, value: reportId, inline: true }
      ]
    });

    return message.reply({ embeds: [userEmbed] });

  } catch (err) {
    console.error('Report command error:', err);
    if (isInteraction && !context.replied) {
      try { await context.reply({ embeds: [embeds.error('Greška', `${emoji('error')} Dogodila se greška.`)], ephemeral: true }); } catch {}
    } else if (!isInteraction) {
      try { await context.reply({ embeds: [embeds.error('Greška', `${emoji('error')} Dogodila se greška.`)] }); } catch {}
    }
  }
}

export default { meta, execute };
