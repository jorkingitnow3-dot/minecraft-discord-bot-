const { EmbedBuilder, Events, AuditLogEvent } = require('discord.js');

async function sendLog(guild, client, embed) {
  const channelId = process.env.LOG_CHANNEL_ID;
  if (!channelId) return;
  const channel = guild.channels.cache.get(channelId);
  if (channel) channel.send({ embeds: [embed] }).catch(() => {});
}

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member, client) {
    // Welcome message
    const welcomeChannel = member.guild.channels.cache.get(process.env.WELCOME_CHANNEL_ID);
    if (welcomeChannel) {
      const embed = new EmbedBuilder()
        .setColor('#2ecc71')
        .setTitle('⛏️ New Player Joined!')
        .setDescription(`Welcome **${member.user.username}** to the server!\nPlease read <#${process.env.RULES_CHANNEL_ID || 'rules'}> and enjoy your stay!\nUse \`/link\` to sync your Minecraft account.`)
        .setThumbnail(member.user.displayAvatarURL())
        .setFooter({ text: `Member #${member.guild.memberCount}` })
        .setTimestamp();
      welcomeChannel.send({ content: `<@${member.id}>`, embeds: [embed] });
    }

    // Log join
    const logEmbed = new EmbedBuilder()
      .setColor('#3498db')
      .setTitle('📥 Member Joined')
      .setDescription(`**${member.user.tag}** (${member.id})`)
      .setTimestamp();
    sendLog(member.guild, client, logEmbed);
  },
};
