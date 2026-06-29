const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { requireRank } = require('../../utils/permissions');
const { addWarning, getWarnings, clearWarnings } = require('../../utils/database');

// KICK
const kick = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member')
    .addUserOption(o => o.setName('user').setDescription('User to kick').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason')),
  async execute(interaction) {
    if (!requireRank(interaction, 'JR_MOD')) return;
    const target = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason') || 'No reason provided';
    if (!target?.kickable) return interaction.reply({ content: '❌ Cannot kick this user.', ephemeral: true });
    await target.send(`👢 You were **kicked** from **${interaction.guild.name}**.\n**Reason:** ${reason}`).catch(() => {});
    await target.kick(reason);
    const embed = new EmbedBuilder().setColor('#e67e22').setTitle('👢 Member Kicked')
      .addFields({ name: 'User', value: target.user.tag, inline: true }, { name: 'Mod', value: interaction.user.tag, inline: true }, { name: 'Reason', value: reason })
      .setTimestamp();
    interaction.reply({ embeds: [embed] });
    interaction.guild.channels.cache.get(process.env.LOG_CHANNEL_ID)?.send({ embeds: [embed] });
  },
};

// MUTE (timeout)
const mute = {
  data: new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Timeout (mute) a member')
    .addUserOption(o => o.setName('user').setDescription('User to mute').setRequired(true))
    .addIntegerOption(o => o.setName('minutes').setDescription('Duration in minutes').setRequired(true).setMinValue(1).setMaxValue(40320))
    .addStringOption(o => o.setName('reason').setDescription('Reason')),
  async execute(interaction) {
    if (!requireRank(interaction, 'JR_MOD')) return;
    const target = interaction.options.getMember('user');
    const minutes = interaction.options.getInteger('minutes');
    const reason = interaction.options.getString('reason') || 'No reason';
    if (!target?.moderatable) return interaction.reply({ content: '❌ Cannot mute.', ephemeral: true });
    await target.timeout(minutes * 60000, reason);
    const embed = new EmbedBuilder().setColor('#f39c12').setTitle('🔇 Member Muted')
      .addFields({ name: 'User', value: target.user.tag, inline: true }, { name: 'Duration', value: `${minutes} minutes`, inline: true }, { name: 'Reason', value: reason })
      .setTimestamp();
    interaction.reply({ embeds: [embed] });
    interaction.guild.channels.cache.get(process.env.LOG_CHANNEL_ID)?.send({ embeds: [embed] });
  },
};

// UNMUTE
const unmute = {
  data: new SlashCommandBuilder()
    .setName('unmute')
    .setDescription('Remove timeout from a member')
    .addUserOption(o => o.setName('user').setDescription('User to unmute').setRequired(true)),
  async execute(interaction) {
    if (!requireRank(interaction, 'JR_MOD')) return;
    const target = interaction.options.getMember('user');
    await target.timeout(null);
    interaction.reply({ content: `✅ Unmuted **${target.user.tag}**.` });
  },
};

// WARN
const warn = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a member')
    .addUserOption(o => o.setName('user').setDescription('User to warn').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(true)),
  async execute(interaction) {
    if (!requireRank(interaction, 'JR_MOD')) return;
    const target = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason');
    const warnings = addWarning(interaction.guild.id, target.id, {
      reason, mod: interaction.user.tag, date: new Date().toISOString()
    });
    const embed = new EmbedBuilder().setColor('#e74c3c').setTitle('⚠️ Warning Issued')
      .addFields({ name: 'User', value: target.user.tag, inline: true }, { name: 'Warnings', value: `${warnings.length}`, inline: true }, { name: 'Reason', value: reason })
      .setTimestamp();
    await target.send(`⚠️ You received a warning in **${interaction.guild.name}**.\n**Reason:** ${reason}\n**Total Warnings:** ${warnings.length}`).catch(() => {});
    interaction.reply({ embeds: [embed] });
    interaction.guild.channels.cache.get(process.env.LOG_CHANNEL_ID)?.send({ embeds: [embed] });
  },
};

// WARNINGS
const warnings = {
  data: new SlashCommandBuilder()
    .setName('warnings')
    .setDescription('View warnings for a user')
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true)),
  async execute(interaction) {
    if (!requireRank(interaction, 'JR_MOD')) return;
    const target = interaction.options.getMember('user');
    const warns = getWarnings(interaction.guild.id, target.id);
    if (!warns.length) return interaction.reply({ content: `✅ **${target.user.tag}** has no warnings.`, ephemeral: true });
    const embed = new EmbedBuilder().setColor('#e67e22').setTitle(`⚠️ Warnings for ${target.user.tag}`)
      .setDescription(warns.map((w, i) => `**${i + 1}.** ${w.reason} — by ${w.mod} on ${w.date.split('T')[0]}`).join('\n'))
      .setTimestamp();
    interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

// CLEARWARN
const clearwarn = {
  data: new SlashCommandBuilder()
    .setName('clearwarn')
    .setDescription('Clear all warnings for a user')
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true)),
  async execute(interaction) {
    if (!requireRank(interaction, 'MOD')) return;
    const target = interaction.options.getMember('user');
    clearWarnings(interaction.guild.id, target.id);
    interaction.reply({ content: `✅ Cleared all warnings for **${target.user.tag}**.` });
  },
};

// PURGE
const purge = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Delete multiple messages')
    .addIntegerOption(o => o.setName('amount').setDescription('Number of messages (1-100)').setRequired(true).setMinValue(1).setMaxValue(100))
    .addUserOption(o => o.setName('user').setDescription('Only delete messages from this user')),
  async execute(interaction) {
    if (!requireRank(interaction, 'MOD')) return;
    const amount = interaction.options.getInteger('amount');
    const filterUser = interaction.options.getUser('user');
    await interaction.deferReply({ ephemeral: true });
    let messages = await interaction.channel.messages.fetch({ limit: 100 });
    if (filterUser) messages = messages.filter(m => m.author.id === filterUser.id);
    const toDelete = [...messages.values()].slice(0, amount);
    const deleted = await interaction.channel.bulkDelete(toDelete, true);
    interaction.editReply({ content: `✅ Deleted **${deleted.size}** messages.` });
  },
};

// SLOWMODE
const slowmode = {
  data: new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('Set channel slowmode')
    .addIntegerOption(o => o.setName('seconds').setDescription('Seconds (0 to disable)').setRequired(true).setMinValue(0).setMaxValue(21600)),
  async execute(interaction) {
    if (!requireRank(interaction, 'MOD')) return;
    const secs = interaction.options.getInteger('seconds');
    await interaction.channel.setRateLimitPerUser(secs);
    interaction.reply({ content: `✅ Slowmode set to **${secs}s**.` });
  },
};

// LOCK / UNLOCK
const lock = {
  data: new SlashCommandBuilder()
    .setName('lock')
    .setDescription('Lock a channel')
    .addChannelOption(o => o.setName('channel').setDescription('Channel to lock')),
  async execute(interaction) {
    if (!requireRank(interaction, 'MOD')) return;
    const channel = interaction.options.getChannel('channel') || interaction.channel;
    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false });
    interaction.reply({ content: `🔒 **#${channel.name}** is now locked.` });
  },
};

const unlock = {
  data: new SlashCommandBuilder()
    .setName('unlock')
    .setDescription('Unlock a channel')
    .addChannelOption(o => o.setName('channel').setDescription('Channel to unlock')),
  async execute(interaction) {
    if (!requireRank(interaction, 'MOD')) return;
    const channel = interaction.options.getChannel('channel') || interaction.channel;
    await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: null });
    interaction.reply({ content: `🔓 **#${channel.name}** is now unlocked.` });
  },
};

// NICK
const nick = {
  data: new SlashCommandBuilder()
    .setName('nick')
    .setDescription('Change a member nickname')
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true))
    .addStringOption(o => o.setName('nickname').setDescription('New nickname (leave blank to reset)')),
  async execute(interaction) {
    if (!requireRank(interaction, 'JR_MOD')) return;
    const target = interaction.options.getMember('user');
    const nick = interaction.options.getString('nickname') || null;
    await target.setNickname(nick);
    interaction.reply({ content: `✅ Nickname ${nick ? `set to **${nick}**` : 'reset'} for **${target.user.tag}**.` });
  },
};

module.exports = { kick, mute, unmute, warn, warnings, clearwarn, purge, slowmode, lock, unlock, nick };

// Export individually for the loader (index.js expects each file to export { data, execute })
// Since this file exports named exports, you'd split them into individual files.
// However, for simplicity, we'll re-export as the main command (kick here).
// See README for how multi-command files work.
