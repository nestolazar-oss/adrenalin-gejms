import { PermissionFlagsBits } from "discord.js";
import { addTimeout } from "../../database/moderationDB.js";
import { emoji } from "../../utils/emojis.js";

export default {
    name: "timeout",
    description: "Daje timeout korisniku",
    category: "moderation",
    aliases: ["to"],

    // SLASH VARIJANTA
    type: 1,
    options: [
        {
            type: 6, // USER
            name: "user",
            description: "Korisnik",
            required: true
        },
        {
            type: 4, // INTEGER
            name: "duration",
            description: "Trajanje u minutima",
            required: true
        },
        {
            type: 3, // STRING
            name: "reason",
            description: "Razlog timeouta"
        }
    ],

    permissions: [PermissionFlagsBits.ModerateMembers],

    /**
     * SLASH handler
     */
    run: async (client, interaction) => {
        const targetUser = interaction.options.getUser("user");
        const durationMinutes = interaction.options.getInteger("duration");
        const reason = interaction.options.getString("reason") || "Nije naveden razlog";

        const member = await interaction.guild.members.fetch(targetUser.id).catch(() => null);

        if (!member)
            return interaction.reply({
                content: `${emoji("error")} Taj korisnik nije na serveru!`,
                ephemeral: true
            });

        const ms = durationMinutes * 60 * 1000;

        await member.timeout(ms, reason);

        await addTimeout(
            interaction.guild.id,
            targetUser.id,
            reason,
            ms,
            interaction.user.tag,
            interaction.user.id
        );

        return interaction.reply({
            content: `${emoji("success")} Timeout za **${targetUser.tag}** | ${durationMinutes} minuta`
        });
    },

    /**
     * PREFIX handler
     */
    prefixRun: async (client, message, args) => {
        const targetUser = message.mentions.users.first();
        const durationMinutes = Number(args[1]);
        const reason = args.slice(2).join(" ") || "Nije naveden razlog";

        if (!targetUser || !durationMinutes)
            return message.reply(`${emoji("error")} Format: timeout @user 10 razlog`);

        const member = await message.guild.members.fetch(targetUser.id).catch(() => null);

        if (!member)
            return message.reply(`${emoji("error")} Taj korisnik nije na serveru!`);

        const ms = durationMinutes * 60 * 1000;

        await member.timeout(ms, reason);

        await addTimeout(
            message.guild.id,
            targetUser.id,
            reason,
            ms,
            message.author.tag,
            message.author.id
        );

        return message.reply(
            `${emoji("success")} Timeout za **${targetUser.tag}** | ${durationMinutes} minuta`
        );
    }
};
