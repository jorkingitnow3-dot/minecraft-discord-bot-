const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { requireRank } = require('../../utils/permissions');
const { getEvents, saveEvent, deleteEvent } = require('../../utils/database');
const { randomUUID } = require('crypto');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('event')
    .setDescription('Manage server events')
    .addSubcommand(sub => sub.setName('create')
      .setDescription('Create a new event')
      .addStringOption(o => o.setName('name').setDescription('Event name').setRequired(true))
      .addStringOption(o => o.setName('description').setDescription('Event description').setRequired(true))
      .addStringOption(o => o.setName('date').setDescription('Date and time (e.g. 2024-12-25 18:00 UTC)').setRequired(true))
      .addStringOption(o => o.setName('prize').setDescription('Prize for winners'))
      .addIntegerOption(o => o.setName('maxplayers').setDescription('Max participants')))
    .addSubcommand(sub => sub.setName('list').setDescription('List upcoming events'))
    .addSubcommand(sub => sub.setName('cancel')
      .setDescription('Cancel an event')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true)))
    .addSubcommand(sub => sub.setName('announce')
      .setDescription('Announce an event to the events channel')
      .addStringOption(o => o.setName('id').setDescription('Event ID').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === 'create') {
      if (!requireRank(interaction, 'STAFF')) return;
      const event = {
        id: randomUUID().slice(0, 8),
        name: interaction.options.getString('name'),
        description: interaction.options.getString('description'),
        date: interaction.options.getString('date'),
        prize: interaction.options.getString('prize') || 'None',
        maxPlayers: interaction.options.getInteger('maxplayers') || 'Unlimited',
        host: interaction.user.tag,
        participants: [],
        createdAt: new Date().toISOString(),
      };
      saveEvent(guildId, event);
      const embed = new EmbedBuilder()
        .setColor('#9b59b6')
        .setTitle(`🎉 Event Created: ${event.name}`)
        .addFields(
          { name: '📋 Description', value: event.description },
          { name: '📅 Date', value: event.date, inline: true },
          { name: '🏆 Prize', value: event.prize, inline: true },
          { name: '👥 Max Players', value: `${event.maxPlayers}`, inline: true },
          { name: '🆔 Event ID', value: event.id, inline: true },
          { name: '👤 Host', value: event.host, inline: true }
        )
        .setFooter({ text: 'Use /event announce <id> to post it publicly!' })
        .setTimestamp();
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === 'list') {
      const events = getEvents(guildId);
      if (!events.length) return interaction.reply({ content: '📅 No upcoming events.', ephemeral: true });
      const embed = new EmbedBuilder()
        .setColor('#3498db')
        .setTitle('📅 Upcoming Events')
        .setDescription(events.map(e =>
          `**[${e.id}] ${e.name}**\n📅 ${e.date} | 🏆 ${e.prize} | 👥 ${e.maxPlayers} | by ${e.host}`
        ).join('\n\n'))
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'cancel') {
      if (!requireRank(interaction, 'STAFF')) return;
      const id = interaction.options.getString('id');
      const events = getEvents(guildId);
      const event = events.find(e => e.id === id);
      if (!event) return interaction.reply({ content: '❌ Event not found.', ephemeral: true });
      deleteEvent(guildId, id);

      // Announce cancellation
      const eventChannel = interaction.guild.channels.cache.get(process.env.EVENT_CHANNEL_ID);
      if (eventChannel) {
        eventChannel.send({ embeds: [new EmbedBuilder().setColor('#e74c3c').setTitle(`❌ Event Cancelled: ${event.name}`).setDescription(`The event has been cancelled by ${interaction.user.tag}.`).setTimestamp()] });
      }
      return interaction.reply({ content: `✅ Cancelled event **${event.name}**.` });
    }

    if (sub === 'announce') {
      if (!requireRank(interaction, 'STAFF')) return;
      const id = interaction.options.getString('id');
      const events = getEvents(guildId);
      const event = events.find(e => e.id === id);
      if (!event) return interaction.reply({ content: '❌ Event not found.', ephemeral: true });

      const channelId = process.env.EVENT_CHANNEL_ID;
      const channel = channelId ? interaction.guild.channels.cache.get(channelId) : interaction.channel;
      if (!channel) return interaction.reply({ content: '❌ Set EVENT_CHANNEL_ID in .env', ephemeral: true });

      const embed = new EmbedBuilder()
        .setColor('#f1c40f')
        .setTitle(`🎉 UPCOMING EVENT: ${event.name}`)
        .setDescription(event.description)
        .addFields(
          { name: '📅 When', value: event.date, inline: true },
          { name: '🏆 Prize', value: event.prize, inline: true },
          { name: '👥 Max Players', value: `${event.maxPlayers}`, inline: true },
          { name: '🎮 Hosted by', value: event.host, inline: true }
        )
        .setFooter({ text: `Event ID: ${event.id}` })
        .setTimestamp();

      await channel.send({ content: '@everyone 🎉 New event announced!', embeds: [embed] });
      return interaction.reply({ content: `✅ Event announced in <#${channel.id}>.`, ephemeral: true });
    }
  },
};
