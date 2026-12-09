const {before,test}=require('node:test');
const assert=require('node:assert/strict');
const init=require('sql.js/dist/sql-wasm-inline.js');
const Engine=require('../src/engine');
const World=require('../src/world');
const Poker=require('../src/poker');
const Capital=require('../src/capital_poker');

before(async()=>Engine.init(await init(),World));

test('poker SQL grades rehearsal rows across room types without accepting a live-card source',()=>{
  for(const guard of ['open','keyed','coded','logged'])for(let street=0;street<4;street++){
    const form=Poker.readForm(guard,street);
    assert.equal(Engine.grade(form,'/* rehearsal */ '+form.sql).grade,'correct');
    const unordered=form.sql.replace('ORDER BY move','ORDER BY move DESC');
    assert.equal(Engine.grade(form,unordered).grade,'close');
    assert.equal(Engine.grade(form,form.sql+' LIMIT 1').grade,'partial');
    assert.equal(Engine.grade(form,'SELECT 999 AS move, 0 AS n').grade,'wrong');
    assert.ok(Engine.grade(form,'SELECT FROM').err);
    if(guard==='keyed'){
      assert.equal(Engine.grade(form,form.sql.replace('USING (signal)','ON rehearsal.signal = signals.signal')).grade,'correct');
    }else if(guard==='coded'){
      assert.equal(Engine.grade(form,form.sql.replace('SUBSTR(rehearsal.mark,1,1)','SUBSTR(mark,1,1)')).grade,'correct');
      assert.notEqual(Engine.grade(form,form.sql.replace('SUBSTR(rehearsal.mark,1,1)','rehearsal.mark')).grade,'correct');
    }else if(guard==='logged'){
      assert.equal(Engine.grade(form,form.sql.replace('SELECT MAX(block_no) FROM rehearsal','SELECT block_no FROM rehearsal ORDER BY block_no DESC LIMIT 1')).grade,'correct');
      assert.notEqual(Engine.grade(form,form.sql.replace('block_no = (SELECT MAX(block_no) FROM rehearsal) AND ','')).grade,'correct');
    }
    for(const table of ['hands','my_hand','your_hand','board','deal_log','seats','cards','shoe_log','seen']){
      assert.ok(Engine.grade(form,`SELECT * FROM ${table}`).err,table);
    }
  }
});

test('a tell can reference only publicly observed action, and changes in either pocket hand have no effect',()=>{
  const names=['You','Ash','Dove'];
  const moves=[{street:0,seat:2,type:'raise',amount:6,call:2},{street:1,seat:0,type:'raise',amount:9,call:0},
    {street:1,seat:1,type:'call',call:9},{street:1,seat:2,type:'fold'}];
  const reading={street:1,moves,names,hole:[[0,2],[1,3],[48,49]]};
  assert.equal(Poker.readTell(reading,'correct'),'Ash matched the wager and left the rest of their chips in place.');
  reading.hole=[[48,49],[13,15],[14,16]];
  assert.equal(Poker.readTell(reading,'correct'),'Ash matched the wager and left the rest of their chips in place.');
  assert.equal(Poker.readTell({...reading,street:0},'correct'),'Dove counted out more than the call.');
  assert.equal(Poker.readTell(reading,'partial'),'You have seen only checks or calls this street.');
  assert.equal(Poker.readTell(reading,'wrong'),'');
  const checkedThenRaised={street:2,names,moves:[
    {street:2,seat:2,type:'check'},
    {street:2,seat:1,type:'raise',amount:12,call:0,stack:42},
    {street:2,seat:2,type:'raise',amount:30,call:12,stack:55},
  ]};
  assert.equal(Poker.readTell(checkedThenRaised,'correct'),'Dove checked, then raised when the wager came back around.');
  assert.equal(Poker.readTell({...reading,street:3},'correct'),'No opponent has made a voluntary move on this street yet.');
});

test('old Capital snapshots keep their consumed read without restoring legacy SQL or bot filters',()=>{
  const old={readSt:2,askSt:2,reading:false,reads:[{sql:'SELECT COUNT(*) FROM hands',ans:'6',st:2}],past:[[1,24]],theirs:[{ans:1}],
    bots:[null,{f:[new Uint8Array(2)],asked:{1:1},tilt:1}]};
  const restored=Capital.unpack(Capital.pack(old));
  assert.deepEqual(restored.reads,[{st:2}]);
  assert.equal(restored.readSt,2);
  assert.equal(restored.streetSeen,2);
  assert.deepEqual(restored.moves,[]);
  assert.equal(restored.past,undefined);
  assert.equal(restored.theirs,undefined);
  assert.deepEqual(restored.bots[1],{tilt:1});
});
