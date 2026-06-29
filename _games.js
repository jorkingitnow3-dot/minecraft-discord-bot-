const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getBalance, addCoins } = require('../../utils/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('crash')
    .setDescription('Bet and cash out before the multiplier crashes!')
    .addIntegerOption(o => o.setName('bet').setDescription('Amount to bet').setRequired(true).setMinValue(1))
    .addNumberOption(o => o.setName('cashout').setDescription('Auto cash-out multiplier (e.g. 2.0)').setRequired(true).setMinValue(1.1).setMaxValue(100)),
  cooldown: 5,
  async execute(interaction) {
    const bet = interaction.options.getInteger('bet');
    const cashoutAt = interaction.options.getNumber('cashout');
    const user = getBalance(interaction.user.id);

    if (user.coins < bet) return interaction.reply({ content: `❌ Not enough coins! You have **${user.coins}** 🪙`, ephemeral: true });

    // Crash point using provably fair-style formula
    const rand = Math.random();
    const crashPoint = rand < 0.01 ? 1.0 : Math.max(1.0, 1 / (1 - rand * 0.95));
    const actualCrash = Math.floor(crashPoint * 100) / 100;

    const won = cashoutAt <= actualCrash;
    const mult = won ? cashoutAt : actualCrash;
    const change = won ? Math.floor(bet * cashoutAt) - bet : -bet;
    const newBal = addCoins(interaction.user.id, change);

    // Animated crash display
    const steps = [];
    let cur = 1.0;
    while (cur < Math.min(actualCrash, cashoutAt) + 0.5) {
      steps.push(cur.toFixed(2));
      cur += cur < 2 ? 0.1 : cur < 5 ? 0.25 : 0.5;
    }

    const embed = new EmbedBuilder()
      .setColor(won ? '#2ecc71' : '#e74c3c')
      .setTitle('🚀 Crash Game')
      .setDescription(
        `📈 Multiplier went: **1.00x → ${steps.slice(-5).join('x → ')}x**\n` +
        `💥 Crashed at: **${actualCrash}x**\n` +
        (won
          ? `✅ Cashed out at **${cashoutAt}x** — Won **+${change}** 🪙`
          : `❌ Crashed before your **${cashoutAt}x** cashout — Lost **${bet}** 🪙`)
      )
      .addFields({ name: '💰 Balance', value: `${newBal} 🪙` })
      .setFooter({ text: 'Higher cashout = higher risk of crashing!' })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};
