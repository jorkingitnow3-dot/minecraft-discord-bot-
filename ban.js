const all = require('./_admin');
const c = all.find(x => x.data.name === 'announcement');
module.exports = { data: c.data, execute: c.execute, cooldown: c.cooldown };
