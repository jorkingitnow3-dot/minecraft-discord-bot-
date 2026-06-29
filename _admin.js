// Staff hierarchy: Owner > Staff > Mod > Jr.Mod
const HIERARCHY = ['JR_MOD', 'MOD', 'STAFF', 'OWNER'];

function getRoleEnv(rank) {
  const map = {
    OWNER: process.env.OWNER_ROLE_ID,
    STAFF: process.env.STAFF_ROLE_ID,
    MOD: process.env.MOD_ROLE_ID,
    JR_MOD: process.env.JR_MOD_ROLE_ID,
  };
  return map[rank];
}

function hasRank(member, minRank) {
  const minIndex = HIERARCHY.indexOf(minRank);
  for (let i = minIndex; i < HIERARCHY.length; i++) {
    const roleId = getRoleEnv(HIERARCHY[i]);
    if (roleId && member.roles.cache.has(roleId)) return true;
  }
  return false;
}

function isOwner(member) { return hasRank(member, 'OWNER'); }
function isStaff(member) { return hasRank(member, 'STAFF'); }
function isMod(member)   { return hasRank(member, 'MOD'); }
function isJrMod(member) { return hasRank(member, 'JR_MOD'); }

function requireRank(interaction, minRank) {
  if (!hasRank(interaction.member, minRank)) {
    interaction.reply({ content: `❌ You need **${minRank}** or higher to use this command.`, ephemeral: true });
    return false;
  }
  return true;
}

module.exports = { hasRank, isOwner, isStaff, isMod, isJrMod, requireRank };
