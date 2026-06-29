const { Client, Collection, GatewayIntentBits } = require('discord.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
});

client.commands = new Collection();

// Load commands from root directory
const commandFiles = fs.readdirSync(__dirname).filter(file => file.endsWith('.js') && !file.startsWith('_') && file !== 'index.js' && file !== 'database.js' && file !== 'logger.js' && file !== 'permissions.js');

for (const file of commandFiles) {
  const filePath = path.join(__dirname, file);
  try {
    const command = require(filePath);
    if (command.data && command.execute) {
      client.commands.set(command.data.name, command);
    }
  } catch (error) {
    console.error(`Error loading command ${file}:`, error);
  }
}

client.once('ready', () => {
  console.log(`✅ Bot logged in as ${client.user.tag}`);
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(`Error executing command ${interaction.commandName}:`, error);
    await interaction.reply({ content: '❌ An error occurred while executing this command.', ephemeral: true }).catch(() => {});
  }
});

client.login(process.env.DISCORD_TOKEN);

