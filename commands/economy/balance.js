import { EmbedBuilder } from 'discord.js';
import { initUser, getAllUsers } from '../../database/userDB.js';
import { emoji } from '../../utils/emojis.js';

export default {
    name: "balance",
    description: "Prikaži svoj ili tuđi balans",
    category: "economy",

    options: [
        {
            type: 6, // USER
            name: "user",
            description: "Korisnik čiji balans želiš videti",
            required: false
        }
    ],

    run: async (client, interaction) => {

        // target user (slash)
        const targetUser = interaction.options.getUser("user") || interaction.user;

        // user data
        const userData = initUser(targetUser.id);
        const allUsers = getAllUsers();

        const sorted = Object.entries(allUsers)
            .sort((a, b) => (b[1].cash + b[1].bank) - (a[1].cash + a[1].bank));

        const rank = sorted.findIndex(([id]) => id === targetUser.id) + 1;

        const embed = new EmbedBuilder()
            .setColor(0x2596BE)
            .setTitle(`${emoji("bank")} ${targetUser.username} - Balans`)
            .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
            .addFields(
                { name: `${emoji("cash")} Gotovina`, value: `$${userData.cash.toLocaleString()}`, inline: true },
                { name: `${emoji("bank")} Banka`, value: `$${userData.bank.toLocaleString()}`, inline: true },
                { name: `${emoji("wallet")} Ukupno`, value: `$${(userData.cash + userData.bank).toLocaleString()}`, inline: true },
                { name: `${emoji("trophy")} Rang`, value: `#${rank} od ${Object.keys(allUsers).length}`, inline: true }
            )
            .setFooter({ text: "Adrenalin Banka" })
            .setTimestamp();

        return interaction.reply({ embeds: [embed] });
    }
};
