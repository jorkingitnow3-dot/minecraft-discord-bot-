const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

function loadJSON(filename) {
  const file = path.join(DATA_DIR, filename);
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, '{}');
    return {};
  }
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return {}; }
}

function saveJSON(filename, data) {
  fs.writeFileSync(path.join(DATA_DIR, filename), JSON.stringify(data, null, 2));
}

// Economy
function getBalance(userId) {
  const db = loadJSON('economy.json');
  if (!db[userId]) db[userId] = { coins: parseInt(process.env.STARTING_COINS) || 1000, lastDaily: 0, wins: 0, losses: 0 };
  return db[userId];
}

function setBalance(userId, data) {
  const db = loadJSON('economy.json');
  db[userId] = { ...getBalance(userId), ...data };
  saveJSON('economy.json', db);
}

function addCoins(userId, amount) {
  const user = getBalance(userId);
  user.coins = Math.max(0, user.coins + amount);
  setBalance(userId, user);
  return user.coins;
}

// Warnings
function getWarnings(guildId, userId) {
  const db = loadJSON('warnings.json');
  return db[guildId]?.[userId] || [];
}

function addWarning(guildId, userId, warning) {
  const db = loadJSON('warnings.json');
  if (!db[guildId]) db[guildId] = {};
  if (!db[guildId][userId]) db[guildId][userId] = [];
  db[guildId][userId].push(warning);
  saveJSON('warnings.json', db);
  return db[guildId][userId];
}

function clearWarnings(guildId, userId) {
  const db = loadJSON('warnings.json');
  if (db[guildId]) db[guildId][userId] = [];
  saveJSON('warnings.json', db);
}

// Rules
function getRules(guildId) {
  const db = loadJSON('rules.json');
  return db[guildId] || [];
}

function setRules(guildId, rules) {
  const db = loadJSON('rules.json');
  db[guildId] = rules;
  saveJSON('rules.json', db);
}

// Events
function getEvents(guildId) {
  const db = loadJSON('events.json');
  return db[guildId] || [];
}

function saveEvent(guildId, event) {
  const db = loadJSON('events.json');
  if (!db[guildId]) db[guildId] = [];
  db[guildId].push(event);
  saveJSON('events.json', db);
}

function deleteEvent(guildId, eventId) {
  const db = loadJSON('events.json');
  if (!db[guildId]) return;
  db[guildId] = db[guildId].filter(e => e.id !== eventId);
  saveJSON('events.json', db);
}

// Minecraft link
function getMCLink(discordId) {
  const db = loadJSON('mclinks.json');
  return db[discordId] || null;
}

function setMCLink(discordId, mcUsername) {
  const db = loadJSON('mclinks.json');
  db[discordId] = mcUsername;
  saveJSON('mclinks.json', db);
}

// Suggestions
function addSuggestion(guildId, suggestion) {
  const db = loadJSON('suggestions.json');
  if (!db[guildId]) db[guildId] = [];
  db[guildId].push(suggestion);
  saveJSON('suggestions.json', db);
}

function getSuggestions(guildId) {
  const db = loadJSON('suggestions.json');
  return db[guildId] || [];
}

module.exports = {
  getBalance, setBalance, addCoins,
  getWarnings, addWarning, clearWarnings,
  getRules, setRules,
  getEvents, saveEvent, deleteEvent,
  getMCLink, setMCLink,
  addSuggestion, getSuggestions,
  loadJSON, saveJSON,
};
