// index.js
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  Client,
  GatewayIntentBits,
  Collection,
  Partials,
  EmbedBuilder,
  SlashCommandBuilder
} from 'discord.js';
import { connectDB } from "./database/mongo.js";
connectDB();

// utils
import { initUser, getUser, updateUser } from "./database/userDB.js";
import Embeds from './utils/embeds.js';
import { getGiveaways, saveGiveaways } from './utils/giveaways.js';
import { trackInviter } from './utils/trackInviter.js';
import { loadTickets, saveTickets } from './utils/ticketUtils.js';

// games
import { startGuessGameScheduler, handleGuessGame } from './commands/games/guess.js';
import { startWordGameScheduler, handleWordGame } from './commands/games/word.js';

// moderation (command-level handlers)
import { handleAntihoistMember } from './commands/moderation/antihoist.js';

// tickets (command-level)
import { handleTicketCreate } from './commands/tickets/tcreate.js';
import { handleTpanel } from './commands/tickets/tpanel.js';
import { handleTclose } from './commands/tickets/tclose.js';
import { handleTicketDelete } from './commands/tickets/deleteTicket.js';
import { handleTtranscript } from './commands/tickets/transcript.js';
import { handleTicketAddUser } from './commands/tickets/addUser.js';
import { handleTicketRemoveUser } from './commands/tickets/removeUser.js';
import { handleTpriority } from './commands/tickets/tpriority.js';
import { handleTrename } from './commands/tickets/trename.js';
import { handleTalert } from './commands/tickets/talert.js';
import { handleTstats } from './commands/tickets/tstats.js';

// reminders
import { checkReminders } from './commands/general/reminders.js';

// handlers (button/select/modal handlers)
import { handleGiveawayButton } from './handlers/giveawayButtonHandler.js';
import { handleLeaderboardButton } from './handlers/leaderboardButtonHandler.js';
import { setupTracking } from './handlers/trackingHandler.js';
import { handleTicketButton } from './handlers/ticketButtonHandler.js';

// REPORT / MOD HANDLERS (important: from handlers, not from commands)
import { handleReportButtons, handleModInteraction } from './handlers/reportButtonHandler.js';
import { handleModalSubmit } from './handlers/modalsHandler.js';

// TikTok i Quote handlers
import { handleTikTokLinks } from './handlers/tiktokHandler.js';
import { handleQuoteReplies } from './handlers/quoteHandler.js';

// leaderboard - import entire module from commands/general
import * as lbmod from './commands/general/leaderboard.js';

// giveaway selector (optional)
let selectGiveawayWinners = null;
try {
  const mod = await import('./utils/giveawaySelector.js');
  if (mod && typeof mod.selectWinners === 'function')
    selectGiveawayWinners = mod.selectWinners;
} catch (e) {
  // optional, ignore
}

// basics
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildVoiceStates
  ],
  partials: [Partials.Channel, Partials.Message, Partials.User, Partials.Reaction]
});

const PREFIX = process.env.PREFIX || '-';
client.commands = new Collection();

 

global.emoji = (k) => CUSTOM_EMOJIS[k] || '❓';

// ========== DATABASE ==========

// ========== LOAD COMMANDS (PREFIX + detection for various export shapes) ==========
async function loadCommands() {
  const commandsDir = path.join(__dirname, 'commands');
  if (!fs.existsSync(commandsDir)) return;

  const categories = fs.readdirSync(commandsDir);

  for (const category of categories) {
    const categoryPath = path.join(commandsDir, category);
    if (!fs.statSync(categoryPath).isDirectory()) continue;

    const files = fs
      .readdirSync(categoryPath)
      .filter((f) => f.endsWith('.js'));

    for (const file of files) {
      // Skip leaderboard here - registrujemo je posebno ispod
      if (file === 'leaderboard.js' && category === 'general') continue;

      const filePath = path.join(categoryPath, file);

      try {
        const raw = await import(`file://${filePath}`);

        // Normalize exported module to a single object we can inspect
        // Prefer default export if present, otherwise use named exports object
        const exported = raw.default || raw;

        let commandObj = null;

        // CASE 1: old-style meta + execute (named exports)
        if (exported.meta && typeof exported.execute === 'function') {
          commandObj = exported;
        }

        // CASE 2: default export is an instance/object with .name and .execute
        else if (exported.name && typeof exported.execute === 'function') {
          // Wrap into a consistent shape so other code can access meta-ish fields
          // If module has meta property in nested object, prefer that
          commandObj = exported;
        }

        // CASE 3: fallback if module has meta under default (e.g., default = { meta: {...}, execute: fn })
        else if (raw.meta && typeof raw.execute === 'function') {
          commandObj = raw;
        }

        if (!commandObj) {
          console.warn(`⚠️ Ignored command file (unknown shape): ${filePath}`);
          continue;
        }

        // Determine command key/name
        const cmdName = (commandObj.meta && commandObj.meta.name) || commandObj.name;
        if (!cmdName) {
          console.warn(`⚠️ Ignored command (no name): ${filePath}`);
          continue;
        }

        // Save module in client.commands under its main name
        client.commands.set(cmdName, commandObj);

        // Aliases: check both meta.aliases and commandObj.aliases
        const aliases = (commandObj.meta && commandObj.meta.aliases) || commandObj.aliases;
        if (Array.isArray(aliases)) {
          for (const a of aliases) {
            client.commands.set(a, commandObj);
          }
        }

        console.log(`✅ Loaded command: ${cmdName} (${filePath})`);
      } catch (err) {
        console.error(`❌ Error loading ${filePath}:`, err && err.message ? err.message : err);
      }
    }
  }
}


// Register leaderboard explicitly
function registerLeaderboard() {
  try {
    if (lbmod && lbmod.meta && lbmod.execute) {
      client.commands.set(lbmod.meta.name, lbmod);
      if (Array.isArray(lbmod.meta.aliases)) {
        for (const a of lbmod.meta.aliases) {
          client.commands.set(a, lbmod);
        }
      }
      console.log(`✅ Loaded: ${lbmod.meta.name}`);
    }
  } catch (e) {
    console.error('❌ Error registering leaderboard:', e.message);
  }
}

// ========== READY EVENT ==========
client.once('ready', async () => {
  console.log(`\n🤖 Bot online as ${client.user.tag}\n`);

  client.user.setActivity(`${PREFIX}help`, { type: 'WATCHING' });

  try { 
    setupTracking(client);
    console.log('✅ Tracking enabled (voice + messages)');
  } catch (e) { 
    console.error('❌ Tracking error:', e.message); 
  }

  try { 
    startGuessGameScheduler(client);
    console.log('✅ Guess Game Scheduler started');
  } catch (e) { 
    console.error('❌ Guess Game error:', e.message); 
  }

  try { 
    startWordGameScheduler(client);
    console.log('✅ Word Game Scheduler started');
  } catch (e) { 
    console.error('❌ Word Game error:', e.message); 
  }

  setInterval(() => {
    try { 
      checkReminders(client); 
    } catch (e) { 
      console.error('❌ Reminders error:', e.message); 
    }
  }, 60_000);

   // ------- SLASH COMMANDS REGISTRATION FROM THE SAME /commands FOLDER -------
  try {
    // Build unique list of command "modules" (avoid duplicates from aliases)
    const seen = new Set();
    const slashCommands = [];

    for (const [key, cmd] of client.commands) {
      // We want the canonical module object for each command name (not for aliases)
      const moduleObj = cmd;

      // Determine canonical name (meta.name || name)
      const metaName = (moduleObj.meta && moduleObj.meta.name) || moduleObj.name;
      if (!metaName) continue;
      const lower = metaName.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);

      // Skip if explicitly opted-out
      const noSlash = (moduleObj.meta && moduleObj.meta.noSlash) || moduleObj.noSlash;
      if (noSlash) {
        console.log(`ℹ️ Skipping slash registration for ${metaName} (noSlash flag)`);
        continue;
      }

      // Build SlashCommandBuilder
      const description = (moduleObj.meta && moduleObj.meta.description) || moduleObj.description || 'Nema opisa';
      const builder = new SlashCommandBuilder()
        .setName(lower)
        .setDescription(description);

      // Collect options from meta.slashOptions OR top-level slashOptions
      const options = (moduleObj.meta && moduleObj.meta.slashOptions) || moduleObj.slashOptions || [];
      if (Array.isArray(options)) {
        for (const opt of options) {
          try {
            if (opt.type === 'user') builder.addUserOption(o => o.setName(opt.name).setDescription(opt.description || 'user').setRequired(!!opt.required));
            else if (opt.type === 'string') builder.addStringOption(o => o.setName(opt.name).setDescription(opt.description || '...').setRequired(!!opt.required));
            else if (opt.type === 'integer') builder.addIntegerOption(o => o.setName(opt.name).setDescription(opt.description || '...').setRequired(!!opt.required));
            else if (opt.type === 'role') builder.addRoleOption(o => o.setName(opt.name).setDescription(opt.description || '...').setRequired(!!opt.required));
            else if (opt.type === 'channel') builder.addChannelOption(o => o.setName(opt.name).setDescription(opt.description || '...').setRequired(!!opt.required));
            else console.warn(`Unknown option type for ${metaName}: ${opt.type}`);
          } catch (err) {
            console.warn(`Couldn't add slash option for ${metaName}:`, err && err.message ? err.message : err);
          }
        }
      } else {
        // Backwards compatible quick flag: addUserOption
        const addUser = (moduleObj.meta && moduleObj.meta.addUserOption) || moduleObj.addUserOption;
        if (addUser) {
          builder.addUserOption(o => o.setName('user').setDescription('Korisnik').setRequired(false));
        }
      }

      // Push json
      slashCommands.push(builder.toJSON());
      console.log(`🔧 Prepared slash command: /${lower}`);
    }

    if (slashCommands.length > 0) {
      try {
        await client.application.commands.set(slashCommands);
        console.log(`✅ ${slashCommands.length} slash komandi registrovano!`);
      } catch (e) {
        console.error('❌ Greška pri registraciji slash komandi:', e && e.message ? e.message : e);
      }
    } else {
      console.log('ℹ️ Nema slash komandi za registraciju (nema meta/name ili loadCommands nije pozvan).');
    }
  } catch (e) {
    console.error('❌ Greška pri izgradnji slash komandi:', e && e.message ? e.message : e);
  }

  console.log('✅ All systems online!\n');
});

// ========== MESSAGE COMMAND HANDLER ==========
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  // TikTok i Quote handleri
  try { await handleTikTokLinks(message); } catch (e) { console.error('TikTok error:', e.message); }
  try { await handleQuoteReplies(message); } catch (e) { console.error('Quote error:', e.message); }

  // Game handlers
  try { await handleGuessGame(message); } catch (e) { /* ignore */ }
  try { await handleWordGame(message); } catch (e) { /* ignore */ }

  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const cmdName = args.shift()?.toLowerCase();

  if (!cmdName) return;

  const command = client.commands.get(cmdName);

  if (!command) return;

  try {
    await command.execute(message, args);
  } catch (err) {
    console.error(`❌ Error in ${cmdName}:`, err.message);

    const errEmbed = new EmbedBuilder()
      .setColor(0xE74C3C)
      .setTitle(`${emoji('error')} Greška`)
      .setDescription(`Dogodila se greška:\n\`${err.message}\``)
      .setFooter({ text: message.author.tag, iconURL: message.author.displayAvatarURL({ dynamic: true }) })
      .setTimestamp();

    try { 
      await message.reply({ embeds: [errEmbed] }); 
    } catch (e) { 
      console.error('Error sending error embed:', e.message); 
    }
  }
});

// ========== INTERACTION HANDLER ==========
client.on('interactionCreate', async (interaction) => {
  try {
    // MODAL SUBMITS MUST BE HANDLED FIRST
if (interaction.isModalSubmit()) {
      try {
        return await handleModalSubmit(interaction);
      } catch (e) {
        console.error('Modal handler error:', e);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({ content: `${emoji('error')} Greška u modalu.`, ephemeral: true });
        }
        return;
      }
    }

    // Chat input (slash) commands
 if (interaction.isChatInputCommand()) {
      const cmdName = interaction.commandName;
      const command = client.commands.get(cmdName);

      if (!command) {
        // No mapped prefix module — reply ephemeral
        try {
          return await interaction.reply({ content: `${emoji('error')} Komanda nije pronađena.`, ephemeral: true });
        } catch (e) {
          console.error('Error replying to unknown slash command:', e);
          return;
        }
      }

      // Try to execute. Some modules' execute expect (message, args), some expect (interaction)
      try {
        // First try: call with interaction (modern handlers)
        if (command.execute.length <= 2) {
          // Many command modules accept (interaction) or (message, args). We'll attempt interaction first.
          const maybePromise = command.execute(interaction, []); // pass empty args array for compatibility
          if (maybePromise && typeof maybePromise.catch === 'function') {
            await maybePromise;
            return;
          }
        } else {
          // fallback to calling as old-style message command: build fake message
          throw new Error('Forcing fallback to message-style execute');
        }
      } catch (err) {
        // Fallback: create a fake message-like object that proxies reply -> interaction.reply
        try {
         const fakeMessage = {
  author: interaction.user,
  member: interaction.member,
  guild: interaction.guild,
  channel: interaction.channel,
  client: client,

  mentions: {
    users: {
      map: new Map(),
      first() {
        const next = this.map.values().next();
        return next.done ? null : next.value;
      },
      get(id) {
        return this.map.get(id);
      },
      set(id, user) {
        this.map.set(id, user);
      }
    }
  },

  content: '',
  reply: async (options) => {
    if (interaction.replied || interaction.deferred) {
      return interaction.followUp(options);
    } else {
      return interaction.reply(options);
    }
  }
};

// puni mentions za slash komandu
const userOpt = interaction.options.getUser?.('user');
if (userOpt) fakeMessage.mentions.users.set(userOpt.id, userOpt);

          // Call execute as old-style
          await command.execute(fakeMessage, []);
          return;
        } catch (err2) {
          console.error(`❌ Error executing slash/prefix command ${cmdName}:`, err2);
          if (!interaction.replied && !interaction.deferred) {
            try {
              await interaction.reply({ content: `${emoji('error')} Greška pri izvršenju komande.`, ephemeral: true });
            } catch (e) {
              console.error('Error sending fallback slash error reply:', e);
            }
          }
          return;
        }
      }
    }

    // String select menu (timeout select) - prefer check
if (interaction.isStringSelectMenu()) { 
      const customId = interaction.customId || '';
      if (customId.startsWith('mod_timeout_select_')) {
        try {
          return await handleModInteraction(interaction);
        } catch (e) {
          console.error('Mod interaction (select) error:', e);
          if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ content: `${emoji('error')} Greška u selektu.`, ephemeral: true });
          }
          return;
        }
      }
    }

    // Buttons
if (interaction.isButton()) {
      const customId = interaction.customId || '';

      // REPORTS (approve/reject/delete)
      if (customId.startsWith('report_')) {
        try { 
          return await handleReportButtons(interaction); 
        } catch (e) { 
          console.error('handleReportButtons error:', e); 
          if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ content: `${emoji('error')} Greška pri obradi report dugmeta.`, ephemeral: true });
          }
          return;
        }
      }

      // MOD ACTIONS (ban/kick/warn) - buttons
      if (customId.startsWith('mod_')) {
        try {
          return await handleModInteraction(interaction);
        } catch (e) {
          console.error('handleModInteraction error:', e);
          if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ content: `${emoji('error')} Greška pri obradi mod dugmeta.`, ephemeral: true });
          }
          return;
        }
      }

      // GIVEAWAY JOIN
      if (customId.startsWith('giveaway_join_')) {
        return await handleGiveawayButton(interaction);
      }

      // TICKETS
      if (customId.startsWith('ticket_') || customId.startsWith('t.')) {
        return await handleTicketButton(interaction, client);
      }

      // LEADERBOARD
      if (customId.startsWith('lb_') || 
          customId === 'lb-prev' || 
          customId === 'lb-next' || 
          customId === 'lb-refresh' || 
          customId === 'lb-end') {
        return await handleLeaderboardButton(interaction);
      }
    }
  } catch (e) {
    console.error('❌ Interaction error:', e);
    
    if (!interaction.replied && !interaction.deferred) {
      try { 
        await interaction.reply({ 
          content: `${emoji('error')} Greška u interakciji.`, 
          ephemeral: true 
        }); 
      } catch (err) { 
        console.error('Error replying to interaction:', err.message); 
      }
    }
  }
});

// ========== BOT LOGIN ==========
(async () => {
  console.log('🔄 Loading commands...');
  await loadCommands();
  registerLeaderboard();

  console.log('🔗 Connecting to Discord...');
  await client.login(process.env.DISCORD_TOKEN || '');
})();

export { client };
