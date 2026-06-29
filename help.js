const all = require('./_economy');
const c = all.find(x => x.data.name === 'leaderboard');
module.exports = { data: c.data, execute: c.execute, cooldown: c.cooldown };
