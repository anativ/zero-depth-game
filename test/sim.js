// Loads the simulation half of the game (no DOM, no three.js) into Node.
const fs = require('fs'), vm = require('vm'), path = require('path'), dir = path.join(__dirname, '..', 'js');
for (const f of ['core', 'player', 'entities', 'game', 'levels']) vm.runInThisContext(fs.readFileSync(path.join(dir, f + '.js'), 'utf8'), { filename: f + '.js' });
module.exports = globalThis.DZ;
