'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const History = require('../src/learning_history');

test('an independent repair can apply a concept without erasing the initial failure', () => {
  const world = History.fresh();
  const attempt = { kind: 'attempt', actor: 'c1', profession: 'farming', activity: 'harvest',
    role: 'ordinary', targets: ['sum'], at: 86400000 };
  assert.equal(History.record(world, { ...attempt, id: 'p1:1', verdict: 'error' }), true);
  const repair = { ...attempt, id: 'p1:2', verdict: 'correct', demonstrated: ['sum'], retry: true, rpg: 'failure' };
  assert.equal(History.record(world, repair), true);
  assert.equal(History.record(world, repair), false);
  assert.equal(History.record(world, { ...repair, id: 'p1:3', assisted: true, alreadyApplied: true }), true);
  const totals = History.concept(world, 'sum').totals;
  assert.deepEqual([totals.attempts, totals.error, totals.correct, totals.applied, totals.rpgFailed], [3, 1, 2, 1, 2]);
  assert.equal(History.concept(History.fresh(), 'sum').totals.attempts, 0);
  assert.deepEqual(History.normalize(JSON.parse(JSON.stringify(world))), world);
});

test('a correct smith query and failed craft share one stored attempt', () => {
  const world=History.fresh();
  const event={id:'p2:1:sum',kind:'attempt',actor:'smith-1',profession:'smith',activity:'craft',
    targets:['sum'],demonstrated:['sum'],verdict:'correct',at:86400000,role:'ordinary',sql:'SELECT sum(amount) FROM batch'};
  History.record(world,event);
  assert.equal(History.resolveRpg(world,'p2',1,'failure'),true);
  assert.equal(History.resolveRpg(world,'p2',1,'failure'),false);
  const {attempts,correct,applied,rpgFailed}=History.concept(world,'sum').totals;
  assert.deepEqual([attempts,correct,applied,rpgFailed],[1,1,1,1]);
  assert.equal(world.history[0].sql,event.sql);
  assert.equal(world.history[0].rpg,'failure');
});

test('progressive assistance is stored without mastery or readiness evidence, independently of work success',()=>{
  const Learning=require('../src/profession_learning');
  const world={};
  const scope={actorId:'smith-1',worldId:0};
  const identity={...scope,presentationId:'forge:1',attempt:1,sequence:1};
  const task=Learning.buildTask({conceptId:'sort',profession:'smith',variantId:'dispatch',seed:42});
  const result=Learning.recordSubmission(world,{scope,identity,task,sql:task.sql,at:86400000,
    grade:{ok:true,demonstratedConceptIds:['sort']},assistTier:2,awaitsRpg:true});
  assert.equal(result.accepted,true);
  assert.equal(result.masteryRecorded,false);
  assert.deepEqual(result.newlyReady,[]);
  assert.deepEqual(result.applied,[]);
  assert.equal(Learning.resolveRpg(world,{scope,identity,result:'success'}),true);
  const row=History.normalize(JSON.parse(JSON.stringify(world.learningHistory))).history[0];
  assert.deepEqual([row.verdict,row.assisted,row.assistTier,row.rpg],['correct',true,2,'success']);
});
