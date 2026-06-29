const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getBalance, addCoins, setBalance, loadJSON } = require('../../utils/database');

// BALANCE
const balance = {
  data: new SlashCommandBuilder()
    .setName('balance')
    .setDescription('Check your coin balance')
    .addUserOption(o => o.setName('user').setDescription('Check another user')),
  async execute(interaction) {
    const target = interaction.options.getUser('user') || interaction.user;
    const user = getBalance(target.id);
    const embed = new EmbedBuilder()
      .setColor('#f1c40f')
      .setTitle('💰 Coin Balance')
      .setThumbnail(target.displayAvatarURL())
      .addFields(
        { name: 'User', value: target.username, inline: true },
        { name: 'Coins', value: `${user.coins} 🪙`, inline: true },
        { name: 'W/L', value: `${user.wins}W / ${user.losses}L`, inline: true }
      )
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  },
};

// DAILY
const daily = {
  data: new SlashCommandBuilder()
    .setName('daily')
    .setDescription('Claim your daily coins!'),
  cooldown: 3,
  async execute(interaction) {
    const user = getBalance(interaction.user.id);
    const now = Date.now();
    const cooldown = 24 * 60 * 60 * 1000;

    if (now - user.lastDaily < cooldown) {
      const remaining = cooldown - (now - user.lastDaily);
      const h = Math.floor(remaining / 3600000);
      const m = Math.floor((remaining % 3600000) / 60000);
      return interaction.reply({ content: `⏳ Daily already claimed! Come back in **${h}h ${m}m**.`, ephemeral: true });
    }

    const amount = parseInt(process.env.DAILY_COINS) || 500;
    const streak = (user.streak || 0) + 1;
    const bonus = Math.min(streak * 50, 500);
    const total = amount + bonus;

    setBalance(interaction.user.id, { ...user, coins: user.coins + total, lastDaily: now, streak });

    const embed = new EmbedBuilder()
      .setColor('#2ecc71')
      .setTitle('✅ Daily Reward Claimed!')
      .addFields(
        { name: 'Base Reward', value: `${amount} 🪙`, inline: true },
        { name: 'Streak Bonus', value: `+${bonus} 🪙`, inline: true },
        { name: '🔥 Streak', value: `${streak} days`, inline: true },
        { name: '💰 New Balance', value: `${user.coins + total} 🪙` }
      )
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  },
};

// GIVE COINS (staff only)
const give = {
  data: new SlashCommandBuilder()
    .setName('give')
    .setDescription('Give coins to a player (Staff only)')
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true))
    .addIntegerOption(o => o.setName('amount').setDescription('Amount').setRequired(true)),
  async execute(interaction) {
    const { requireRank } = require('../../utils/permissions');
    if (!requireRank(interaction, 'STAFF')) return;
    const target = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');
    const newBal = addCoins(target.id, amount);
    return interaction.reply({ content: `✅ Gave **${amount}** 🪙 to **${target.username}**. Their balance: **${newBal}** 🪙` });
  },
};

// TRANSFER
const transfer = {
  data: new SlashCommandBuilder()
    .setName('transfer')
    .setDescription('Send coins to another player')
    .addUserOption(o => o.setName('user').setDescription('Recipient').setRequired(true))
    .addIntegerOption(o => o.setName('amount').setDescription('Amount').setRequired(true).setMinValue(1)),
  cooldown: 5,
  async execute(interaction) {
    const target = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');
    if (target.id === interaction.user.id) return interaction.reply({ content: "❌ You can't send coins to yourself.", ephemeral: true });
    const sender = getBalance(interaction.user.id);
    if (sender.coins < amount) return interaction.reply({ content: `❌ Not enough coins! You have **${sender.coins}** 🪙`, ephemeral: true });
    addCoins(interaction.user.id, -amount);
    const newRecipient = addCoins(target.id, amount);
    return interaction.reply({ content: `✅ Sent **${amount}** 🪙 to **${target.username}**. Their balance: **${newRecipient}** 🪙` });
  },
};

// LEADERBOARD
const leaderboard = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Top coin holders'),
  cooldown: 10,
  async execute(interaction) {
    const db = loadJSON('economy.json');
    const sorted = Object.entries(db)
      .sort(([, a], [, b]) => b.coins - a.coins)
      .slice(0, 10);

    const medals = ['🥇', '🥈', '🥉'];
    const lines = await Promise.all(sorted.map(async ([id, data], i) => {
      let name;
      try { const u = await interaction.client.users.fetch(id); name = u.username; }
      catch { name = `User ${id.slice(-4)}`; }
      return `${medals[i] || `**${i + 1}.**`} ${name} — **${data.coins}** 🪙`;
    }));

    const embed = new EmbedBuilder()
      .setColor('#f1c40f')
      .setTitle('🏆 Coin Leaderboard')
      .setDescription(lines.join('\n'))
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  },
};

module.exports = [balance, daily, give, transfer, leaderboard];
