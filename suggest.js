const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { getBalance, addCoins } = require('../../utils/database');

const SUITS = ['♠️', '♥️', '♦️', '♣️'];
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function newDeck() {
  return SUITS.flatMap(s => VALUES.map(v => ({ suit: s, value: v })));
}

function shuffle(deck) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function cardVal(card) {
  if (['J', 'Q', 'K'].includes(card.value)) return 10;
  if (card.value === 'A') return 11;
  return parseInt(card.value);
}

function handValue(hand) {
  let total = hand.reduce((s, c) => s + cardVal(c), 0);
  let aces = hand.filter(c => c.value === 'A').length;
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

function formatHand(hand) {
  return hand.map(c => `${c.value}${c.suit}`).join(' ');
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('blackjack')
    .setDescription('Play Blackjack!')
    .addIntegerOption(o => o.setName('bet').setDescription('Coins to bet').setRequired(true).setMinValue(1)),
  cooldown: 10,
  async execute(interaction) {
    const bet = interaction.options.getInteger('bet');
    const user = getBalance(interaction.user.id);
    if (user.coins < bet) return interaction.reply({ content: `❌ Not enough coins! You have **${user.coins}** 🪙`, ephemeral: true });

    const deck = shuffle(newDeck());
    let playerHand = [deck.pop(), deck.pop()];
    let dealerHand = [deck.pop(), deck.pop()];

    const buildEmbed = (showDealer = false) => {
      const pVal = handValue(playerHand);
      const dVal = handValue(dealerHand);
      return new EmbedBuilder()
        .setColor('#2c3e50')
        .setTitle('🃏 Blackjack')
        .addFields(
          { name: `Dealer's Hand ${showDealer ? `(${dVal})` : ''}`, value: showDealer ? formatHand(dealerHand) : `${dealerHand[0].value}${dealerHand[0].suit} ❓` },
          { name: `Your Hand (${pVal})`, value: formatHand(playerHand) },
          { name: 'Bet', value: `${bet} 🪙`, inline: true }
        );
    };

    // Natural blackjack check
    if (handValue(playerHand) === 21) {
      const payout = Math.floor(bet * 1.5);
      const newBal = addCoins(interaction.user.id, payout);
      return interaction.reply({ embeds: [buildEmbed(true).setColor('#f1c40f').setDescription(`🎉 **BLACKJACK!** You win **${payout}** 🪙!\nBalance: **${newBal}** 🪙`)] });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('hit').setLabel('Hit').setStyle(ButtonStyle.Primary).setEmoji('🃏'),
      new ButtonBuilder().setCustomId('stand').setLabel('Stand').setStyle(ButtonStyle.Secondary).setEmoji('🛑'),
      new ButtonBuilder().setCustomId('double').setLabel('Double Down').setStyle(ButtonStyle.Danger).setEmoji('💰'),
    );

    const msg = await interaction.reply({ embeds: [buildEmbed()], components: [row], fetchReply: true });

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: i => i.user.id === interaction.user.id,
      time: 60000,
    });

    let currentBet = bet;

    collector.on('collect', async (btn) => {
      await btn.deferUpdate();

      if (btn.customId === 'hit' || btn.customId === 'double') {
        if (btn.customId === 'double') {
          const bal = getBalance(interaction.user.id);
          if (bal.coins >= currentBet) { currentBet *= 2; }
        }
        playerHand.push(deck.pop());

        if (handValue(playerHand) > 21) {
          collector.stop('bust');
          const newBal = addCoins(interaction.user.id, -currentBet);
          return btn.editReply({
            embeds: [buildEmbed(true).setColor('#e74c3c').setDescription(`💥 **BUST!** You lose **${currentBet}** 🪙\nBalance: **${newBal}** 🪙`)],
            components: []
          });
        }

        if (handValue(playerHand) === 21 || btn.customId === 'double') {
          collector.stop('stand');
          return await resolveGame(btn, playerHand, dealerHand, deck, currentBet);
        }

        await btn.editReply({ embeds: [buildEmbed()], components: [row] });
      }

      if (btn.customId === 'stand') {
        collector.stop('stand');
        await resolveGame(btn, playerHand, dealerHand, deck, currentBet);
      }
    });

    collector.on('end', (_, reason) => {
      if (reason === 'time') {
        interaction.editReply({ embeds: [buildEmbed().setDescription('⏰ Game timed out.')], components: [] });
        addCoins(interaction.user.id, -currentBet);
      }
    });

    async function resolveGame(btn, player, dealer, deck, bet) {
      while (handValue(dealer) < 17) dealer.push(deck.pop());
      const pVal = handValue(player), dVal = handValue(dealer);
      let result, change;

      if (dVal > 21 || pVal > dVal) { result = '🏆 You Win!'; change = bet; }
      else if (pVal === dVal) { result = '🤝 Push (Tie)'; change = 0; }
      else { result = '💀 Dealer Wins'; change = -bet; }

      const newBal = addCoins(interaction.user.id, change);
      await btn.editReply({
        embeds: [buildEmbed(true).setColor(change > 0 ? '#2ecc71' : change < 0 ? '#e74c3c' : '#f39c12')
          .setDescription(`**${result}**\nPlayer: ${pVal} | Dealer: ${dVal}\n${change > 0 ? '+' : ''}${change} 🪙 | Balance: **${newBal}** 🪙`)],
        components: []
      });
    }
  },
};
