const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { requireRank } = require('../../utils/permissions');
const { getRules, setRules } = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rules')
    .setDescription('Manage server rules')
    .addSubcommand(sub => sub.setName('list').setDescription('Show all rules'))
    .addSubcommand(sub => sub.setName('add').setDescription('Add a rule')
      .addStringOption(o => o.setName('rule').setDescription('Rule text').setRequired(true)))
    .addSubcommand(sub => sub.setName('remove').setDescription('Remove a rule by number')
      .addIntegerOption(o => o.setName('number').setDescription('Rule number').setRequired(true).setMinValue(1)))
    .addSubcommand(sub => sub.setName('edit').setDescription('Edit a rule')
      .addIntegerOption(o => o.setName('number').setDescription('Rule number').setRequired(true))
      .addStringOption(o => o.setName('text').setDescription('New text').setRequired(true)))
    .addSubcommand(sub => sub.setName('post').setDescription('Post rules to rules channel')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === 'list') {
      const rules = getRules(guildId);
      if (!rules.length) return interaction.reply({ content: '📋 No rules set yet. Use `/rules add` to add some.', ephemeral: true });
      const embed = new EmbedBuilder()
        .setColor('#2ecc71')
        .setTitle('📋 Server Rules')
        .setDescription(rules.map((r, i) => `**${i + 1}.** ${r}`).join('\n\n'))
        .setFooter({ text: interaction.guild.name })
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'add') {
      if (!requireRank(interaction, 'STAFF')) return;
      const rule = interaction.options.getString('rule');
      const rules = getRules(guildId);
      rules.push(rule);
      setRules(guildId, rules);
      return interaction.reply({ content: `✅ Rule **${rules.length}** added: ${rule}`, ephemeral: true });
    }

    if (sub === 'remove') {
      if (!requireRank(interaction, 'STAFF')) return;
      const num = interaction.options.getInteger('number');
      const rules = getRules(guildId);
      if (num > rules.length) return interaction.reply({ content: '❌ Rule not found.', ephemeral: true });
      const removed = rules.splice(num - 1, 1);
      setRules(guildId, rules);
      return interaction.reply({ content: `✅ Removed rule: ${removed[0]}`, ephemeral: true });
    }

    if (sub === 'edit') {
      if (!requireRank(interaction, 'STAFF')) return;
      const num = interaction.options.getInteger('number');
      const text = interaction.options.getString('text');
      const rules = getRules(guildId);
      if (num > rules.length) return interaction.reply({ content: '❌ Rule not found.', ephemeral: true });
      rules[num - 1] = text;
      setRules(guildId, rules);
      return interaction.reply({ content: `✅ Rule **${num}** updated.`, ephemeral: true });
    }

    if (sub === 'post') {
      if (!requireRank(interaction, 'STAFF')) return;
      const rules = getRules(guildId);
      if (!rules.length) return interaction.reply({ content: '❌ No rules to post.', ephemeral: true });
      const channelId = process.env.RULES_CHANNEL_ID;
      const channel = channelId ? interaction.guild.channels.cache.get(channelId) : interaction.channel;
      if (!channel) return interaction.reply({ content: '❌ Rules channel not found. Set RULES_CHANNEL_ID in .env', ephemeral: true });
      const embed = new EmbedBuilder()
        .setColor('#e74c3c')
        .setTitle(`📋 ${interaction.guild.name} — Server Rules`)
        .setDescription(rules.map((r, i) => `**Rule ${i + 1}:** ${r}`).join('\n\n'))
        .setFooter({ text: 'Breaking rules may result in mutes, kicks, or bans.' })
        .setTimestamp();
      await channel.send({ embeds: [embed] });
      return interaction.reply({ content: `✅ Rules posted to <#${channel.id}>.`, ephemeral: true });
    }
  },
};
