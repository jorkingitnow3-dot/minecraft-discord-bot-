const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { requireRank, hasRank } = require('../../utils/permissions');
const { addWarning, getWarnings, clearWarnings } = require('../../utils/database');
const all = require('./_all_mod');
const c = all.clearwarn;
module.exports = { data: c.data, execute: c.execute };
