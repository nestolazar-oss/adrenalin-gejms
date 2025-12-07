import {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits
} from 'discord.js';
import { emoji } from '../utils/emojis.js';

/**
 * UNIFIED COMMAND CLASS
 * Svaka komanda se nasljeđuje od ove klase i automatski dobija slash + prefix posku
 */
export class Command {
  constructor(data) {
    this.name = data.name;
    this.description = data.description || 'Nema opisa';
    this.aliases = data.aliases || [];
    this.category = data.category || 'general';
    this.permissions = data.permissions || [];
    this.ownerOnly = data.ownerOnly || false;
    this.cooldown = data.cooldown || 0;
    
    // Slash builder
    this.data = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description);
      
    if (data.slashOptions) {
      data.slashOptions.forEach(opt => this.data.addSubcommandGroup(opt));
    }
  }

  /**
   * Kada se komanda pozove (prefix ili slash)
   */
  async execute(interaction) {
    throw new Error('execute() metoda nije implementirana');
  }

  /**
   * Za slash komande
   */
  async handleSlash(interaction) {
    await interaction.deferReply();
    return this.execute(interaction);
  }

  /**
   * Za prefix komande
   */
  async handlePrefix(message, args) {
    // Konvertuj message u interaction-like objekat
    const fakeInteraction = {
      isCommand: () => true,
      isChatInputCommand: () => true,
      user: message.author,
      member: message.member,
      guild: message.guild,
      channel: message.channel,
      client: message.client,
      
      // Options
      options: {
        getString: (name) => args[0] || null,
        getInteger: (name) => parseInt(args[0]) || 0,
        getUser: (name) => message.mentions.users.first() || null,
        getRole: (name) => message.mentions.roles.first() || null,
        getChannel: (name) => message.mentions.channels.first() || null,
        get: (name) => args[0] || null,
        getSubcommand: () => args[0] || null,
        _getString: (name) => args[0] || null
      },
      
      // Reply
      reply: async (options) => {
        return await message.reply(options);
      },
      
      editReply: async (options) => {
        return await message.edit(options);
      },
      
      followUp: async (options) => {
        return await message.channel.send(options);
      },
      
      deferReply: async () => {
        // Prefix nema defer, samo vrati praznu poruku
        return { update: () => {} };
      }
    };

    return this.execute(fakeInteraction, args);
  }
}

// =========================================
// COMMAND MANAGER
// =========================================

export class CommandManager {
  constructor(client) {
    this.client = client;
    this.commands = new Map();
    this.prefixCommands = new Map();
    this.slashCommands = [];
    this.cooldowns = new Map();
  }

  /**
   * Registriraj komandu
   */
  register(command) {
    if (!(command instanceof Command)) {
      throw new Error('Komanda mora biti instancija Command klase');
    }

    // Prefix verzija
    this.prefixCommands.set(command.name, command);
    
    // Aliases
    command.aliases.forEach(alias => {
      this.prefixCommands.set(alias, command);
    });

    // Slash verzija
    this.slashCommands.push(command.data.toJSON());

    console.log(`✅ Komanda registrirana: ${command.name}`);
  }

  /**
   * Učitaj sve komande iz foldera
   */
  async loadCommands(commandsDir) {
    const fs = require('fs').promises;
    const path = require('path');

    const categories = await fs.readdir(commandsDir);

    for (const category of categories) {
      const categoryPath = path.join(commandsDir, category);
      const stat = await fs.stat(categoryPath);
      
      if (!stat.isDirectory()) continue;

      const files = await fs.readdir(categoryPath);

      for (const file of files) {
        if (!file.endsWith('.js')) continue;

        const filePath = path.join(categoryPath, file);

        try {
          const module = await import(`file://${filePath}`);
          
          if (module.default && module.default instanceof Command) {
            this.register(module.default);
          }
        } catch (e) {
          console.error(`❌ Greška pri učitavanju ${filePath}:`, e.message);
        }
      }
    }
  }

  /**
   * Registriraj slash komande na Discord API
   */
  async registerSlashCommands() {
    try {
      console.log('🔄 Registrujem slash komande...');
      
      await this.client.application.commands.set(this.slashCommands);
      
      console.log(`✅ ${this.slashCommands.length} slash komandi registrirano!`);
    } catch (e) {
      console.error('❌ Greška pri registraciji slash komandi:', e);
    }
  }

  /**
   * Provjeri cooldown
   */
  hasCooldown(userId, commandName) {
    const key = `${userId}-${commandName}`;
    const now = Date.now();
    const cooldownTime = this.cooldowns.get(key);

    if (cooldownTime && now < cooldownTime) {
      return Math.ceil((cooldownTime - now) / 1000);
    }

    return null;
  }

  /**
   * Postavi cooldown
   */
  setCooldown(userId, commandName, seconds) {
    const key = `${userId}-${commandName}`;
    const expiresAt = Date.now() + seconds * 1000;
    this.cooldowns.set(key, expiresAt);

    // Obriši nakon isteka
    setTimeout(() => this.cooldowns.delete(key), seconds * 1000);
  }

  /**
   * Izvršavanje komande
   */
  async execute(commandName, interaction, args = []) {
    const command = this.prefixCommands.get(commandName);

    if (!command) {
      return null;
    }

    // Permisije
    if (command.permissions && command.permissions.length > 0) {
      if (!interaction.member?.permissions.has(command.permissions)) {
        const embed = new EmbedBuilder()
          .setColor(0xE74C3C)
          .setTitle(`${emoji('reject')} Pristup odbijen`)
          .setDescription(`Nemaš dozvolu za ovu komandu!`)
          .setTimestamp();

        return await interaction.reply({ embeds: [embed], ephemeral: true });
      }
    }

    // Owner Only
    const OWNER_ID = process.env.OWNER_ID;
    if (command.ownerOnly && interaction.user.id !== OWNER_ID) {
      const embed = new EmbedBuilder()
        .setColor(0xE74C3C)
        .setTitle(`${emoji('reject')} Samo vlasnik!`)
        .setDescription(`Samo vlasnik bota može koristiti ovu komandu!`)
        .setTimestamp();

      return await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // Cooldown
    if (command.cooldown > 0) {
      const remaining = this.hasCooldown(interaction.user.id, command.name);
      
      if (remaining) {
        const embed = new EmbedBuilder()
          .setColor(0xF39C12)
          .setTitle(`${emoji('clock')} Cooldown`)
          .setDescription(`Pokušaj ponovo za **${remaining}** sekundi`)
          .setTimestamp();

        return await interaction.reply({ embeds: [embed], ephemeral: true });
      }

      this.setCooldown(interaction.user.id, command.name, command.cooldown);
    }

 // Izvršavanje
try {
  // Ako je slash komanda
  if (interaction.isChatInputCommand?.()) {
    return await command.handleSlash(interaction);
  }

  // Ako je prefix
  return await command.handlePrefix(interaction, args);

} catch (e) {
  console.error(`❌ Greška u komandi ${command.name}:`, e);

  const embed = new EmbedBuilder()
    .setColor(0xE74C3C)
    .setTitle(`${emoji('error')} Greška`)
    .setDescription(`\`${e.message}\``)
    .setTimestamp();

  try {
    return await interaction.reply({ embeds: [embed] });
  } catch (err) {
    console.error('Greška pri slanju error embeda:', err);
  }
}
    }
}  
    

// =========================================
// EVENT LISTENERS ZA BOT
// =========================================

export function setupCommandHandlers(client, commandManager) {
  const PREFIX = process.env.PREFIX || '&';

  // SLASH KOMANDE
  client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = commandManager.prefixCommands.get(interaction.commandName);

    if (!command) return;

    try {
      await command.handleSlash(interaction);
    } catch (e) {
      console.error(`❌ Greška u slash komandi ${interaction.commandName}:`, e);

      const embed = new EmbedBuilder()
        .setColor(0xE74C3C)
        .setTitle(`${emoji('error')} Greška`)
        .setDescription(`\`${e.message}\``)
        .setTimestamp();

      try {
        if (interaction.deferred) {
          await interaction.editReply({ embeds: [embed] });
        } else {
          await interaction.reply({ embeds: [embed], ephemeral: true });
        }
      } catch (err) {
        console.error('Greška pri slanju error embeda:', err);
      }
    }
  });

  // PREFIX KOMANDE
  client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;

    if (!message.content.startsWith(PREFIX)) return;

    const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
    const commandName = args.shift()?.toLowerCase();

    if (!commandName) return;

    await commandManager.execute(commandName, message, args);
  });
}

// EXPORT
export default {
  Command,
  CommandManager,
  setupCommandHandlers
};