const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getBalance, addCoins } = require('../../utils/database');

const RED = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
const BLACK = [2,4,6,8,10,11,13,15,17,20,22,24,26,28,29,31,33,35];

function spinRoulette() {
  return Math.floor(Math.random() * 37); // 0-36
}

function getColor(n) {
  if (n === 0) return '🟢 Green';
  if (RED.includes(n)) return '🔴 Red';
  return '⚫ Black';
}

function calcPayout(bet, type, num, result) {
  const color = getColor(result);
  switch (type) {
    case 'red': return color === '🔴 Red' ? bet : -bet;
    case 'black': return color === '⚫ Black' ? bet : -bet;
    case 'green': return color === '🟢 Green' ? bet * 35 : -bet;
    case 'odd': return result !== 0 && result % 2 !== 0 ? bet : -bet;
    case 'even': return result !== 0 && result % 2 === 0 ? bet : -bet;
    case 'low': return result >= 1 && result <= 18 ? bet : -bet;
    case 'high': return result >= 19 && result <= 36 ? bet : -bet;
    case 'number': return result === num ? bet * 35 : -bet;
    default: return -bet;
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('roulette')
    .setDescription('Spin the roulette wheel!')
    .addIntegerOption(o => o.setName('bet').setDescription('Amount to bet').setRequired(true).setMinValue(1))
    .addStringOption(o => o.setName('type').setDescription('What to bet on').setRequired(true)
      .addChoices(
        { name: '🔴 Red', value: 'red' },
        { name: '⚫ Black', value: 'black' },
        { name: '🟢 Green (0) — 35x payout', value: 'green' },
        { name: '⬜ Odd', value: 'odd' },
        { name: '⬜ Even', value: 'even' },
        { name: '🔵 Low (1-18)', value: 'low' },
        { name: '🔵 High (19-36)', value: 'high' },
        { name: '🎯 Specific Number — 35x payout', value: 'number' },
      ))
    .addIntegerOption(o => o.setName('number').setDescription('If betting on number, which one? (0-36)').setMinValue(0).setMaxValue(36)),
  cooldown: 5,
  async execute(interaction) {
    const bet = interaction.options.getInteger('bet');
    const type = interaction.options.getString('type');
    const numberBet = interaction.options.getInteger('number');

    if (type === 'number' && numberBet === null) {
      return interaction.reply({ content: '❌ Specify a number to bet on (0-36).', ephemeral: true });
    }

    const user = getBalance(interaction.user.id);
    if (user.coins < bet) {
      return interaction.reply({ content: `❌ Not enough coins! You have **${user.coins}** 🪙`, ephemeral: true });
    }

    const result = spinRoulette();
    const color = getColor(result);
    const change = calcPayout(bet, type, numberBet, result);
    const newBal = addCoins(interaction.user.id, change);
    const won = change > 0;

    const embed = new EmbedBuilder()
      .setColor(won ? '#2ecc71' : '#e74c3c')
      .setTitle('🎰 Roulette')
      .addFields(
        { name: '🎡 Result', value: `**${result}** — ${color}`, inline: true },
        { name: '🎯 Your Bet', value: `${type === 'number' ? `Number ${numberBet}` : type.toUpperCase()} — ${bet} 🪙`, inline: true },
        { name: won ? '✅ Won' : '❌ Lost', value: `${won ? '+' : ''}${change} 🪙`, inline: true },
        { name: '💰 Balance', value: `${newBal} 🪙` }
      )
      .setFooter({ text: 'Green pays 35x | Specific number pays 35x' })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};
