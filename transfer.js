const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { requireRank } = require('../../utils/permissions');
const { getMCLink, setMCLink } = require('../../utils/database');

// Map of in-game ranks to Discord role env keys
const RANK_MAP = {
  owner:  'RANK_OWNER_ROLE_ID',
  admin:  'RANK_ADMIN_ROLE_ID',
  'vip+': 'RANK_VIP_PLUS_ROLE_ID',
  vip:    'RANK_VIP_ROLE_ID',
  member: 'RANK_MEMBER_ROLE_ID',
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Minecraft rank management')
    .addSubcommand(sub => sub.setName('set')
      .setDescription('Set a player\'s in-game rank role')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true))
      .addStringOption(o => o.setName('rank').setDescription('In-game rank').setRequired(true)
        .addChoices(
          { name: 'Owner', value: 'owner' },
          { name: 'Admin', value: 'admin' },
          { name: 'VIP+', value: 'vip+' },
          { name: 'VIP', value: 'vip' },
          { name: 'Member', value: 'member' },
        )))
    .addSubcommand(sub => sub.setName('check')
      .setDescription('Check a user\'s linked rank')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true)))
    .addSubcommand(sub => sub.setName('remove')
      .setDescription('Remove all rank roles from a user')
      .addUserOption(o => o.setName('user').setDescription('Discord user').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'set') {
      if (!requireRank(interaction, 'STAFF')) return;
      const target = interaction.options.getMember('user');
      const rankKey = interaction.options.getString('rank');
      const roleId = process.env[RANK_MAP[rankKey]];

      if (!roleId) {
        return interaction.reply({ content: `❌ Role ID for **${rankKey}** not set in .env. Add ${RANK_MAP[rankKey]}=<roleID>`, ephemeral: true });
      }

      // Remove all rank roles first
      for (const envKey of Object.values(RANK_MAP)) {
        const rid = process.env[envKey];
        if (rid && target.roles.cache.has(rid)) await target.roles.remove(rid).catch(() => {});
      }

      // Add new rank
      const role = interaction.guild.roles.cache.get(roleId);
      if (!role) return interaction.reply({ content: '❌ Role not found in server.', ephemeral: true });
      await target.roles.add(role);

      const embed = new EmbedBuilder()
        .setColor('#2ecc71')
        .setTitle('⛏️ Rank Updated')
        .addFields(
          { name: 'Player', value: target.user.tag, inline: true },
          { name: 'Rank', value: rankKey.toUpperCase(), inline: true },
          { name: 'Role', value: role.name, inline: true }
        )
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'check') {
      const target = interaction.options.getMember('user');
      const mcName = getMCLink(target.id);
      const rankRoles = [];

      for (const [rank, envKey] of Object.entries(RANK_MAP)) {
        const rid = process.env[envKey];
        if (rid && target.roles.cache.has(rid)) rankRoles.push(rank.toUpperCase());
      }

      const embed = new EmbedBuilder()
        .setColor('#3498db')
        .setTitle('⛏️ Player Info')
        .addFields(
          { name: 'Discord', value: target.user.tag, inline: true },
          { name: 'MC Username', value: mcName || 'Not linked', inline: true },
          { name: 'Rank Roles', value: rankRoles.length ? rankRoles.join(', ') : 'None', inline: true }
        );
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === 'remove') {
      if (!requireRank(interaction, 'STAFF')) return;
      const target = interaction.options.getMember('user');
      for (const envKey of Object.values(RANK_MAP)) {
        const rid = process.env[envKey];
        if (rid && target.roles.cache.has(rid)) await target.roles.remove(rid).catch(() => {});
      }
      return interaction.reply({ content: `✅ Removed all rank roles from **${target.user.tag}**.` });
    }
  },
};
