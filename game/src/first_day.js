/* Static SQL examples shared by the deck demonstration and Odalys’s lesson. */
const FirstDay = (() => {
  const columns = ['name', 'mass', 'colour'];
  const rows = [['Aster', 12, 'White'], ['Clover', 4, 'Purple'], ['Moss', 6, 'Green']];
  const script = `CREATE TABLE specimens (name TEXT, mass INTEGER, colour TEXT);
INSERT INTO specimens VALUES ('Aster',12,'White'),('Clover',4,'Purple'),('Moss',6,'Green');
CREATE TABLE tiles (name TEXT, colour TEXT);
INSERT INTO tiles VALUES ('Glaze','Blue'),('Slate','Gray'),('Ochre','Yellow'),('Jade','Green');
CREATE VIEW forms AS SELECT name, mass AS quantity, colour AS destination FROM specimens;
CREATE VIEW manifest AS SELECT * FROM forms;
CREATE VIEW stance_cards AS SELECT name, mass AS reach, colour AS grip FROM specimens;
CREATE VIEW footwork_cards AS SELECT name, colour AS foot FROM tiles;
CREATE VIEW items AS SELECT name, colour AS category, mass AS unit_price FROM specimens;`;
  const starter = tasks => tasks.map(task => ({
    kind:'read', r:1, kw:['SELECT','FROM'], practiceSetup:script, schemaOnly:true,
    columns:{specimens:columns, tiles:['name','colour']}, ...task
  }));
  const tasks = starter([
    {ask:'Show every name in specimens.', ret:'name', sql:'SELECT name FROM specimens', tables:['specimens']},
    {ask:'Show the colour of every specimen.', ret:'colour', sql:'SELECT colour FROM specimens', tables:['specimens'],
      tip:'Use SELECT to choose colour, then use FROM to name the specimens table.'},
    {ask:'Show the name and mass of every specimen.', ret:'name, mass', sql:'SELECT name, mass FROM specimens', tables:['specimens']},
    {ask:'Show every column in specimens.', ret:'all columns', sql:'SELECT * FROM specimens', tables:['specimens']},
    {ask:'Show every name in tiles.', ret:'name', sql:'SELECT name FROM tiles', tables:['tiles']},
    {ask:'Show the name and colour of every tile.', ret:'name, colour', sql:'SELECT name, colour FROM tiles', tables:['tiles']}
  ]);
  const techniqueRounds = [tasks[0], tasks[5], {...tasks[0],
    ask:'Show every name in specimens from A to Z.', sql:'SELECT name FROM specimens ORDER BY name',
    order:[0], kw:['SELECT','FROM','ORDER BY'], model:'SELECT name FROM tiles ORDER BY name'
  }];
  const deckTask = tasks[0];
  const techniqueRound = wins => techniqueRounds[wins] || null;
  const dummyTask = () => techniqueRound(0);

  function grade(db, task, sql, engine) {
    const got = db.read(sql), want = db.read(task.sql);
    if (got.err) return { ok: false, err: got.err, want };
    const judged = engine.judge(got, want, null);
    return Object.assign(judged, { got, want, used: ['select'], grade: judged.ok ? 'correct' : 'wrong' });
  }
  function dialogue(line) {
    if (Array.isArray(line)) return line.map(String).filter(Boolean);
    return String(line).split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
  }
  return { columns, rows, script, tasks, deckTask, techniqueRound, dummyTask, grade, dialogue };
})();
if (typeof module !== 'undefined') module.exports = FirstDay;
