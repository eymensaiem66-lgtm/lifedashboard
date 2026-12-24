// Themes change the words as well as the look. Add a theme here and in src/styles to make a new one.
export const THEMES = [
  { id: 'ember', family: 'glass', name: 'Glass Ember', note: 'Warm room, frosted cards' },
  { id: 'tide', family: 'glass', name: 'Glass Tide', note: 'Teal and blue haze' },
  { id: 'corp', family: 'rpg', name: 'ENMA Corp', note: 'Megacorp RPG: XP, bosses, rewards' },
];
export const familyOf = (id) => THEMES.find((t) => t.id === id)?.family || 'glass';
const W = {
  glass: {
    home: 'Dashboard', tasks: 'Tasks', calendar: 'Calendar', goals: 'Goals', boss: 'Challenges', hero: 'Profile', shop: 'Rewards', logs: 'Wellbeing', fitness: 'Fitness', money: 'Money', settings: 'Settings',
    task: 'task', Task: 'Task', habit: 'Habit', once: 'One-off', newTask: 'New task', today: 'Today’s tasks', done: 'Done', fail: 'Didn’t do it', failed: 'Missed',
    hp: 'Health', energy: 'Energy', xp: 'XP', level: 'Level', coins: 'Coins', streak: 'Day streak', Boss: 'Challenge', dmg: 'progress', beaten: 'Completed', noboss: 'No challenge running', startBoss: 'Start a challenge',
    body: 'Body', mind: 'Mind', craft: 'Craft', social: 'Social', wealth: 'Wealth', spirit: 'Spirit',
    toastDone: 'Done', toastFail: 'Marked as missed', levelUp: 'Level up', buy: 'Redeem', role: 'What you do', motto: 'Motto', checkin: 'Daily check-in', goal: 'goal', reward: 'reward',
  },
  rpg: {
    home: 'Command', tasks: 'Gigs', calendar: 'Timeline', goals: 'Campaigns', boss: 'Bosses', hero: 'Character', shop: 'Black Market', logs: 'Biolink', fitness: 'Combat Training', money: 'Ledger', settings: 'System',
    task: 'gig', Task: 'Gig', habit: 'Daily', once: 'One-off', newTask: 'New gig', today: 'Today’s gigs', done: 'Cleared', fail: 'Fail gig', failed: 'Failed',
    hp: 'Integrity', energy: 'Charge', xp: 'XP', level: 'LV', coins: 'Creds', streak: 'Day streak', Boss: 'Boss', dmg: 'damage', beaten: 'Defeated', noboss: 'The streets are quiet', startBoss: 'Pick a fight',
    body: 'Chassis', mind: 'Intellect', craft: 'Tech', social: 'Charisma', wealth: 'Hustle', spirit: 'Resolve',
    toastDone: 'Gig cleared', toastFail: 'Gig failed', levelUp: 'Level up', buy: 'Buy', role: 'Class', motto: 'Catchphrase', checkin: 'System check', goal: 'campaign', reward: 'item',
  },
};
export const wordsFor = (family) => (k) => W[family][k] ?? k;

export function headline(family, g, list) {
  const total = list.length, done = list.filter((x) => x.log?.type === 'done').length, left = list.filter((x) => !x.log).length;
  if (family === 'rpg') {
    if (!total) return ['No gigs on the board. Go find some ', 'trouble', '.'];
    if (!left) return ['Board cleared. ENMA has nothing on ', 'you', ' tonight.'];
    if (g.hp < 35) return ['You’re running on ', 'fumes', '. Take an easy one.'];
    if (!done) return [`${left} ${left === 1 ? 'gig' : 'gigs'} on the board. `, 'Suit up', '.'];
    return ['Nice work. ', `${left} more`, ' and we’re clear.'];
  }
  if (!total) return ['A clear day. Make it ', 'yours', ''];
  if (!left) return ['Everything’s done. ', 'Enjoy', ' the evening'];
  if (!done) return ['Today is ready when ', 'you', ' are'];
  if (done >= total / 2) return ['You’re on a ', 'roll', ' today'];
  return ['Good start. Keep it ', 'moving', ''];
}
