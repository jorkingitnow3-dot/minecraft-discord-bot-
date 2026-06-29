const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getBalance, addCoins } = require('../../utils/database');

const SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣'];
const WEIGHTS  = [30,   25,   20,   15,   6,    3,    1]; // out of 100

function weightedRandom() {
  const total = WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SYMBOLS.length; i++) {
    r -= WEIGHTS[i];
    if (r <= 0) return SYMBOLS[i];
  }
  return SYMBOLS[0];
}

function spin() {
  return [weightedRandom(), weightedRandom(), weightedRandom()];
}

function getPayout(reels, bet) {
  const [a, b, c] = reels;
  if (a === b && b === c) {
    if (a === '7️⃣') return { mult: 100, msg: '🎰 JACKPOT! TRIPLE SEVEN! 🎰' };
    if (a === '💎') return { mult: 50,  msg: '💎 TRIPLE DIAMONDS!' };
    if (a === '⭐') return { mult: 20,  msg: '⭐ TRIPLE STARS!' };
    return { mult: 10, msg: `${a} Triple Match!` };
  }
  if (a === b || b === c || a === c) {
    if (a === '💎' || b === '💎' || c === '💎') return { mult: 3, msg: '💎 Diamond pair!' };
    return { mult: 2, msg: 'Pair! Small win!' };
  }
  if (reels.includes('💎')) return { mult: 1.5, msg: '💎 Diamond bonus!' };
  return { mult: 0, msg: 'No match. Better luck next time!' };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('slots')
    .setDescription('Pull the slot machine!')
    .addIntegerOption(o => o.setName('bet').setDescription('Coins to bet').setRequired(true).setMinValue(1)),
  cooldown: 5,
  async execute(interaction) {
    const bet = interaction.options.getInteger('bet');
    const user = getBalance(interaction.user.id);
    if (user.coins < bet) return interaction.reply({ content: `❌ Not enough coins! You have **${user.coins}** 🪙`, ephemeral: true });

    const reels = spin();
    const { mult, msg } = getPayout(reels, bet);
    const winAmount = Math.floor(bet * mult);
    const change = mult > 0 ? winAmount - bet : -bet;
    const newBal = addCoins(interaction.user.id, change);
    const won = change > 0;

    const embed = new EmbedBuilder()
      .setColor(mult >= 10 ? '#f1c40f' : won ? '#2ecc71' : '#e74c3c')
      .setTitle('🎰 Slot Machine')
      .setDescription(`╔══════════════╗\n║  ${reels.join('  │  ')}  ║\n╚══════════════╝\n\n**${msg}**`)
      .addFields(
        { name: 'Multiplier', value: `${mult}x`, inline: true },
        { name: won ? '✅ Won' : '❌ Lost', value: `${change > 0 ? '+' : ''}${change} 🪙`, inline: true },
        { name: '💰 Balance', value: `${newBal} 🪙`, inline: true }
      )
      .setFooter({ text: '7️⃣7️⃣7️⃣ = 100x | 💎💎💎 = 50x | ⭐⭐⭐ = 20x | Any triple = 10x' })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};
