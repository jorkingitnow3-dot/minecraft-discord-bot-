const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { requireRank } = require('../../utils/permissions');

// ANNOUNCEMENT
const announcement = {
  data: new SlashCommandBuilder()
    .setName('announcement')
    .setDescription('Send a server announcement')
    .addStringOption(o => o.setName('title').setDescription('Title').setRequired(true))
    .addStringOption(o => o.setName('message').setDescription('Message').setRequired(true))
    .addChannelOption(o => o.setName('channel').setDescription('Target channel'))
    .addStringOption(o => o.setName('ping').setDescription('Who to ping')
      .addChoices({ name: '@everyone', value: '@everyone' }, { name: '@here', value: '@here' }, { name: 'None', value: 'none' })),
  async execute(interaction) {
    if (!requireRank(interaction, 'STAFF')) return;
    const title = interaction.options.getString('title');
    const message = interaction.options.getString('message');
    const channel = interaction.options.getChannel('channel') || interaction.channel;
    const ping = interaction.options.getString('ping') || 'none';

    const embed = new EmbedBuilder()
      .setColor('#e74c3c')
      .setTitle(`📢 ${title}`)
      .setDescription(message)
      .setFooter({ text: `Announced by ${interaction.user.tag}` })
      .setTimestamp();

    const content = ping !== 'none' ? ping : undefined;
    await channel.send({ content, embeds: [embed] });
    return interaction.reply({ content: `✅ Announcement sent to <#${channel.id}>.`, ephemeral: true });
  },
};

// POLL
const poll = {
  data: new SlashCommandBuilder()
    .setName('poll')
    .setDescription('Create a poll')
    .addStringOption(o => o.setName('question').setDescription('Poll question').setRequired(true))
    .addStringOption(o => o.setName('option1').setDescription('Option 1').setRequired(true))
    .addStringOption(o => o.setName('option2').setDescription('Option 2').setRequired(true))
    .addStringOption(o => o.setName('option3').setDescription('Option 3'))
    .addStringOption(o => o.setName('option4').setDescription('Option 4'))
    .addIntegerOption(o => o.setName('duration').setDescription('Duration in minutes (default: 60)').setMinValue(1).setMaxValue(10080)),
  async execute(interaction) {
    if (!requireRank(interaction, 'JR_MOD')) return;
    const question = interaction.options.getString('question');
    const options = [1, 2, 3, 4].map(i => interaction.options.getString(`option${i}`)).filter(Boolean);
    const duration = (interaction.options.getInteger('duration') || 60) * 60000;
    const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣'];

    const embed = new EmbedBuilder()
      .setColor('#9b59b6')
      .setTitle(`📊 Poll: ${question}`)
      .setDescription(options.map((o, i) => `${emojis[i]} ${o}`).join('\n\n'))
      .setFooter({ text: `Poll by ${interaction.user.tag} | Ends in ${interaction.options.getInteger('duration') || 60} minutes` })
      .setTimestamp();

    const msg = await interaction.reply({ embeds: [embed], fetchReply: true });
    for (let i = 0; i < options.length; i++) await msg.react(emojis[i]);

    setTimeout(async () => {
      const updated = await msg.fetch();
      const results = options.map((o, i) => {
        const count = (updated.reactions.cache.get(emojis[i])?.count || 1) - 1;
        return `${emojis[i]} **${o}**: ${count} votes`;
      });
      const total = results.reduce((s, _, i) => s + ((updated.reactions.cache.get(emojis[i])?.count || 1) - 1), 0);

      const resultEmbed = new EmbedBuilder()
        .setColor('#2ecc71')
        .setTitle(`📊 Poll Ended: ${question}`)
        .setDescription(results.join('\n\n') + `\n\n**Total votes:** ${total}`)
        .setTimestamp();

      interaction.channel.send({ embeds: [resultEmbed] });
    }, duration);
  },
};

// GIVEAWAY
const giveaway = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Start a giveaway')
    .addStringOption(o => o.setName('prize').setDescription('Prize').setRequired(true))
    .addIntegerOption(o => o.setName('duration').setDescription('Duration in minutes').setRequired(true).setMinValue(1).setMaxValue(10080))
    .addIntegerOption(o => o.setName('winners').setDescription('Number of winners (default: 1)').setMinValue(1).setMaxValue(10)),
  async execute(interaction) {
    if (!requireRank(interaction, 'STAFF')) return;
    const prize = interaction.options.getString('prize');
    const duration = interaction.options.getInteger('duration');
    const winnerCount = interaction.options.getInteger('winners') || 1;
    const endsAt = Date.now() + duration * 60000;

    const embed = new EmbedBuilder()
      .setColor('#f1c40f')
      .setTitle('🎉 GIVEAWAY!')
      .setDescription(`**Prize:** ${prize}\n\nReact with 🎉 to enter!\n\n**Ends:** <t:${Math.floor(endsAt / 1000)}:R>\n**Winners:** ${winnerCount}\n**Hosted by:** ${interaction.user.tag}`)
      .setTimestamp(endsAt);

    const msg = await interaction.reply({ embeds: [embed], fetchReply: true });
    await msg.react('🎉');

    setTimeout(async () => {
      const updated = await msg.fetch();
      const reaction = updated.reactions.cache.get('🎉');
      if (!reaction) return interaction.channel.send('❌ Giveaway failed — no reactions found.');

      const users = (await reaction.users.fetch()).filter(u => !u.bot);
      if (!users.size) {
        return interaction.channel.send('❌ No valid entries. Giveaway cancelled.');
      }

      const winners = users.random(Math.min(winnerCount, users.size));
      const winnerMentions = (Array.isArray(winners) ? winners : [winners]).map(u => `<@${u.id}>`).join(', ');

      const endEmbed = new EmbedBuilder()
        .setColor('#2ecc71')
        .setTitle('🎉 Giveaway Ended!')
        .setDescription(`**Prize:** ${prize}\n**Winner(s):** ${winnerMentions}`)
        .setTimestamp();

      await msg.edit({ embeds: [endEmbed] });
      interaction.channel.send(`🎉 Congratulations ${winnerMentions}! You won **${prize}**!`);
    }, duration * 60000);
  },
};

// STAFF PROMOTE
const staffpromote = {
  data: new SlashCommandBuilder()
    .setName('staffpromote')
    .setDescription('Promote a member to a staff role')
    .addUserOption(o => o.setName('user').setDescription('User to promote').setRequired(true))
    .addStringOption(o => o.setName('role').setDescription('Staff role').setRequired(true)
      .addChoices(
        { name: 'Jr. Mod', value: 'JR_MOD' },
        { name: 'Mod', value: 'MOD' },
        { name: 'Staff', value: 'STAFF' },
      )),
  async execute(interaction) {
    if (!requireRank(interaction, 'OWNER')) return;
    const target = interaction.options.getMember('user');
    const roleKey = interaction.options.getString('role');
    const roleId = process.env[`${roleKey}_ROLE_ID`];

    if (!roleId) return interaction.reply({ content: `❌ ${roleKey}_ROLE_ID not set in .env`, ephemeral: true });
    const role = interaction.guild.roles.cache.get(roleId);
    if (!role) return interaction.reply({ content: '❌ Role not found.', ephemeral: true });

    await target.roles.add(role);
    const embed = new EmbedBuilder()
      .setColor('#2ecc71')
      .setTitle('⬆️ Staff Promotion')
      .setDescription(`**${target.user.tag}** has been promoted to **${role.name}**!`)
      .setThumbnail(target.user.displayAvatarURL())
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
    await target.send(`🎉 Congratulations! You have been promoted to **${role.name}** in **${interaction.guild.name}**!`).catch(() => {});
  },
};

// MINECRAFT STATUS CHECK
const mcstatus = {
  data: new SlashCommandBuilder()
    .setName('mcstatus')
    .setDescription('Check the Minecraft server status'),
  async execute(interaction) {
    await interaction.deferReply();
    const host = process.env.MC_HOST;
    if (!host) return interaction.editReply('❌ MC_HOST not set in .env');

    try {
      const res = await fetch(`https://api.mcstatus.io/v2/status/java/${host}`);
      const data = await res.json();

      const embed = new EmbedBuilder()
        .setColor(data.online ? '#2ecc71' : '#e74c3c')
        .setTitle('⛏️ Minecraft Server Status')
        .addFields(
          { name: 'Status', value: data.online ? '🟢 Online' : '🔴 Offline', inline: true },
          { name: 'Players', value: data.online ? `${data.players?.online}/${data.players?.max}` : 'N/A', inline: true },
          { name: 'Version', value: data.version?.name_clean || 'Unknown', inline: true },
          { name: 'MOTD', value: data.motd?.clean || 'N/A' },
          { name: 'Host', value: host }
        )
        .setTimestamp();
      return interaction.editReply({ embeds: [embed] });
    } catch (err) {
      return interaction.editReply(`❌ Could not reach server: ${err.message}`);
    }
  },
};

module.exports = [announcement, poll, giveaway, staffpromote, mcstatus];
