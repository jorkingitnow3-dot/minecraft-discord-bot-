const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getMCLink, setMCLink } = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('link')
    .setDescription('Link your Minecraft account to Discord')
    .addStringOption(o => o.setName('username').setDescription('Your Minecraft username').setRequired(true)),
  cooldown: 10,
  async execute(interaction) {
    const username = interaction.options.getString('username').trim();

    // Basic username validation
    if (!/^[a-zA-Z0-9_]{3,16}$/.test(username)) {
      return interaction.reply({ content: '❌ Invalid Minecraft username. Must be 3-16 characters (letters, numbers, underscores).', ephemeral: true });
    }

    // Fetch Mojang API to validate
    await interaction.deferReply({ ephemeral: true });
    try {
      const res = await fetch(`https://api.mojang.com/users/profiles/minecraft/${username}`);
      if (!res.ok) return interaction.editReply({ content: `❌ Minecraft account **${username}** not found. Check spelling.` });
      const data = await res.json();

      const existing = getMCLink(interaction.user.id);
      setMCLink(interaction.user.id, data.name);

      const embed = new EmbedBuilder()
        .setColor('#2ecc71')
        .setTitle('⛏️ Account Linked!')
        .setDescription(`Your Discord is now linked to **${data.name}**`)
        .setThumbnail(`https://mc-heads.net/avatar/${data.id}`)
        .addFields(
          { name: 'Discord', value: interaction.user.tag, inline: true },
          { name: 'Minecraft', value: data.name, inline: true },
          { name: 'UUID', value: data.id }
        )
        .setFooter({ text: existing ? `Previously linked to: ${existing}` : 'New link created' })
        .setTimestamp();

      return interaction.editReply({ embeds: [embed] });
    } catch (err) {
      return interaction.editReply({ content: `❌ Failed to verify: ${err.message}` });
    }
  },
};
