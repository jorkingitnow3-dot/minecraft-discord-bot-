const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { requireRank } = require('../../utils/permissions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member from the server')
    .addUserOption(o => o.setName('user').setDescription('User to ban').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason for ban').setRequired(false))
    .addIntegerOption(o => o.setName('days').setDescription('Delete messages (days, 0-7)').setMinValue(0).setMaxValue(7)),
  cooldown: 5,
  async execute(interaction) {
    if (!requireRank(interaction, 'MOD')) return;
    const target = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const days = interaction.options.getInteger('days') || 0;

    if (!target) return interaction.reply({ content: '❌ User not found.', ephemeral: true });
    if (!target.bannable) return interaction.reply({ content: '❌ I cannot ban this user.', ephemeral: true });

    try {
      await target.send(`🔨 You have been **banned** from **${interaction.guild.name}**.\n**Reason:** ${reason}`).catch(() => {});
      await target.ban({ deleteMessageDays: days, reason: `${interaction.user.tag}: ${reason}` });

      const embed = new EmbedBuilder()
        .setColor('#e74c3c')
        .setTitle('🔨 Member Banned')
        .addFields(
          { name: 'User', value: `${target.user.tag} (${target.id})`, inline: true },
          { name: 'Moderator', value: interaction.user.tag, inline: true },
          { name: 'Reason', value: reason }
        )
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });

      const logChannel = interaction.guild.channels.cache.get(process.env.LOG_CHANNEL_ID);
      if (logChannel) logChannel.send({ embeds: [embed] });
    } catch (err) {
      interaction.reply({ content: `❌ Failed to ban: ${err.message}`, ephemeral: true });
    }
  },
};
