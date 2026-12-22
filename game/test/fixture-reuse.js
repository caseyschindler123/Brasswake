const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const path = require('node:path');
const { babelParse, types } = require(path.join(path.dirname(require.resolve('playwright/package.json')), 'lib/transform/babelBundle.js'));
const { graph } = require('./impact-graph');
const { PROFILES } = require('./scope-policy');
const { ALL_SUITES, MODULES } = require('./ui-suites');
const { verifyExecution } = require('./browser-execution');
const { readCases } = require('./repair-validation');
const approvedSkips = require('./browser-approved-skips.json');

const parentWorkflow = '.github/workflows/verify.yml';
const successorWorkflow = '.github/workflows/fixture-reuse.yml';
const repository = 'caseyschindler123/Brasswake';
const browserDir = 'game/test/browser/';
const commitId = /^[a-f0-9]{40}$/;
const caseId = /^[a-f0-9]{20}-[a-f0-9]{20}$/;
const hex = /^[a-f0-9]{64}$/;
const number = /^[1-9][0-9]*$/;
const utf8 = new TextDecoder('utf-8', { fatal:true, ignoreBOM:true });
const hash = data => createHash('sha256').update(data).digest('hex');
const sorted = values => [...values].sort();
const text = value => typeof value === 'string' && value.trim().length > 0;
const matches = (pattern, value) => typeof value === 'string' && pattern.test(value);
const syntax = (content, file) => babelParse(content, file, false).program;
function unique(values) { return new Set(values).size === values.length; }
function sameIds(expected, actual, message) {
  assert(Array.isArray(actual) && unique(actual), message);
  assert.deepEqual(sorted(actual), sorted(expected), message);
}
function readJSON(bytes, what) {
  assert(Buffer.isBuffer(bytes), 'Expected exact bytes for ' + what + '.');
  return JSON.parse(utf8.decode(bytes));
}

function walk(node, visit, parents = []) {
  if (!node) return;
  visit(node, parents);
  for (const key of types.VISITOR_KEYS[node.type] || []) {
    for (const child of [].concat(node[key] || [])) walk(child, visit, [node, ...parents]);
  }
}
function memberName(node) {
  if (node?.type !== 'MemberExpression' && node?.type !== 'OptionalMemberExpression') return undefined;
  return node.computed ? node.property.value : node.property.name;
}
function call(node, name) {
  return node?.type === 'CallExpression' && node.callee.type === 'Identifier' && node.callee.name === name;
}
function owningTest(program, title) {
  const tests = program.body.filter(node => node.type === 'ExpressionStatement' &&
    call(node.expression, 'test') && node.expression.arguments[0]?.type === 'StringLiteral' &&
    node.expression.arguments[0].value === title);
  assert.equal(tests.length, 1, 'The reviewed title must name one existing top-level test.');
  const args = tests[0].expression.arguments;
  assert(args.length === 2 && ['ArrowFunctionExpression', 'FunctionExpression'].includes(args[1].type) &&
    args[1].body.type === 'BlockStatement', 'The test needs one inline callback body.');
  return args[1].body;
}
function skeleton(source, body) {
  return source.slice(0, body.start + 1) + source.slice(body.end - 1);
}
function controls(source, body) {
  const assertions = [];
  const settings = [];
  walk(body, (node, parents) => {
    if (node.type === 'Identifier' && ['expect', 'test'].includes(node.name)) {
      let expression = node;
      for (const parent of parents) {
        const member = memberName(parent) !== undefined && parent.object === expression;
        const invoke = ['CallExpression','OptionalCallExpression'].includes(parent.type) && parent.callee === expression;
        if (!member && !invoke) break;
        expression = parent;
      }
      const protectedCode = node.name === 'expect' ? assertions : settings;
      protectedCode.push(source.slice(expression.start, expression.end));
    }
    if (node.type === 'ObjectProperty' && ['timeout','retries'].includes(node.key.name ?? node.key.value))
      settings.push(source.slice(node.start,node.end));
    if (node.type === 'CallExpression' && ['waitForTimeout','setDefaultTimeout','setDefaultNavigationTimeout'].includes(memberName(node.callee)))
      settings.push(source.slice(node.start,node.end));
  });
  return { assertions, settings };
}
// New code has a closed vocabulary of local values, native page actions and
// read-only observations. Review still owns selector intent and helper semantics.
function verifyChangedStatements(before, after, original, repaired, helper, page) {
  const statements = original.body.map(node=>before.slice(node.start,node.end));
  const values = new Set();
  const handles = new Set();
  const taken = new Set(['expect','test','require','undefined','globalThis','process','__bw',page]);
  const retained = new Set(repaired.body.map(node=>after.slice(node.start,node.end)));
  for (const [index,node] of original.body.entries()) {
    if (retained.has(statements[index]))
      walk(node,part=>{ if (part.type === 'Identifier') taken.add(part.name); });
    if (node.type === 'VariableDeclaration') {
      for (const {id} of node.declarations)
        walk(id,part=>{ if (part.type === 'Identifier') taken.add(part.name); });
    }
  }
  const member = node => !node?.computed && memberName(node);
  const named = (node,name) => node?.type === 'Identifier' && node.name === name;
  const state = node => member(node) === 'S' && named(node.object,'__bw');
  const literal = node => ['StringLiteral','NumericLiteral','BooleanLiteral','NullLiteral'].includes(node?.type);
  function readCallback(node, handle) {
    if (node?.type !== 'ArrowFunctionExpression' || node.async || node.params.length !== (handle ? 1 : 0)) return false;
    if (!handle) return state(node.body);
    const [parameter] = node.params;
    const expr = node.body;
    return handle.type === 'Identifier' && handles.has(handle.name) && parameter.type === 'Identifier' &&
      parameter.name !== '__bw' && expr.type === 'BinaryExpression' && expr.operator === '!==' &&
      state(expr.left) && named(expr.right,parameter.name);
  }
  function pageCall(node, method) {
    return node?.type === 'CallExpression' && member(node.callee) === method && named(node.callee.object,page);
  }
  function api(node) {
    if (node?.type !== 'CallExpression') return false;
    const { callee,arguments:args } = node;
    const method = member(callee);
    const receiver = callee.object;
    if (pageCall(receiver,'locator') && receiver.arguments.length === 1 && receiver.arguments[0].type === 'StringLiteral')
      return (['click','inputValue'].includes(method) && !args.length) ||
        (method === 'fill' && args.length === 1 && value(args[0]));
    if (pageCall(node,'evaluate') || pageCall(node,'evaluateHandle'))
      return args.length <= (method === 'evaluate' ? 2 : 1) && readCallback(args[0],args[1]);
    if (pageCall(node,'title')) return !args.length;
    if (receiver?.type === 'Identifier' && handles.has(receiver.name)) return method === 'dispose' && !args.length;
    if (!helper) return false;
    const lazy = method === helper.symbol && call(receiver,'require') && receiver.arguments.length === 1 &&
      receiver.arguments[0].type === 'StringLiteral' && helperPath(helper.testFile,receiver.arguments[0].value) === helper.file;
    return (call(node,helper.symbol) || lazy) && args.length === 1 && named(args[0],page);
  }
  function value(node) {
    return literal(node) || (node?.type === 'Identifier' && values.has(node.name)) ||
      (node?.type === 'AwaitExpression' && api(node.argument));
  }
  function assertion(node) {
    const subject = node?.callee?.object;
    return node?.type === 'CallExpression' && ['toBe','toEqual'].includes(member(node.callee)) &&
      call(subject,'expect') && [1,2].includes(subject.arguments.length) &&
      subject.arguments.every(value) && node.arguments.length === 1 && value(node.arguments[0]);
  }
  let index = 0;
  for (const node of repaired.body) {
    const prior = statements.indexOf(after.slice(node.start,node.end),index);
    if (prior >= 0) { index = prior + 1; continue; }
    if (node.type === 'ExpressionStatement' && (value(node.expression) || assertion(node.expression))) continue;
    const declaration = node.type === 'VariableDeclaration' && node.kind === 'const' &&
      node.declarations.length === 1 && node.declarations[0];
    assert(declaration?.id.type === 'Identifier' && !taken.has(declaration.id.name) &&
      value(declaration.init),'New fixture syntax is outside the isolated Playwright action and witness subset.');
    const {name} = declaration.id;
    taken.add(name);
    values.add(name);
    if (declaration.init.type === 'AwaitExpression' && pageCall(declaration.init.argument,'evaluateHandle'))
      handles.add(name);
  }
}
function abruptControls(source, body) {
  const found = [];
  walk(body,(node,parents)=>{
    if (['IfStatement','ConditionalExpression','LogicalExpression','SwitchStatement','ForStatement','ForInStatement',
      'ForOfStatement','WhileStatement','DoWhileStatement','TryStatement','ReturnStatement','ThrowStatement',
      'BreakStatement','ContinueStatement','LabeledStatement','YieldExpression'].includes(node.type))
      found.push([parents.map(parent=>parent.type),source.slice(node.start,node.end)]);
  });
  return found;
}

function staticRequire(node) {
  if (node.type !== 'VariableDeclaration' || node.kind !== 'const' || node.declarations.length !== 1) return null;
  const { id, init } = node.declarations[0];
  if (!call(init, 'require') || init.arguments.length !== 1 || init.arguments[0].type !== 'StringLiteral') return null;
  if (id.type === 'Identifier') return { module:init.arguments[0].value, names:[id.name], named:false };
  if (id.type !== 'ObjectPattern' || !id.properties.length ||
      !id.properties.every(p => p.type === 'ObjectProperty' && p.shorthand && p.key.type === 'Identifier')) return null;
  return { module:init.arguments[0].value, names:id.properties.map(p => p.key.name), named:true };
}
function helperPath(parent, request) {
  assert(/^\.\/[a-z0-9-]+(?:\.js)?$/.test(request), 'Only an ordinary local fixture helper is allowed.');
  const resolved = path.posix.resolve('/', path.posix.dirname(parent), request).slice(1);
  return resolved.endsWith('.js') ? resolved : resolved + '.js';
}
function exportedNames(node) {
  const expression = node.type === 'ExpressionStatement' && node.expression;
  const expectedLeft = expression && expression.left?.object?.name === 'module' && memberName(expression.left) === 'exports';
  if (!expectedLeft || expression.operator !== '=' || expression.right.type !== 'ObjectExpression') return null;
  const entries = expression.right.properties;
  if (entries.some(p => p.type !== 'ObjectProperty' || !p.shorthand || p.key.type !== 'Identifier' || p.key.name === '__proto__'))
    return null;
  return entries.map(p => p.key.name);
}
function verifyHelperCall(fn, file) {
  const local = new Set(['document','expect']);
  const permitted = new Set(['BlockStatement','Identifier','VariableDeclaration','VariableDeclarator','AwaitExpression',
    'ExpressionStatement','CallExpression','MemberExpression','OptionalMemberExpression','ArrowFunctionExpression',
    'IfStatement','ReturnStatement','ConditionalExpression','LogicalExpression','ObjectExpression','ObjectProperty',
    'StringLiteral','NumericLiteral','BooleanLiteral','NullLiteral','UnaryExpression']);
  const reads = new Set(['querySelector','parentElement','textContent','waitForFunction','jsonValue','title','toBe','toEqual']);
  const page = fn.params.length === 1 && fn.params[0]?.type === 'Identifier' && fn.params[0].name;
  assert(page && !local.has(page),'The invoked helper must take one local page fixture.');
  local.add(page);
  walk(fn.body,node=>{
    if (node.type === 'VariableDeclarator') {
      assert(node.id.type === 'Identifier' && !local.has(node.id.name),'Unknown or rebound helper variable.');
      local.add(node.id.name);
    }
  });
  walk(fn.body,(node,parents)=>{
    const parent = parents[0];
    assert(permitted.has(node.type),'Unknown executable effect in reviewed helper ' + file + '.');
    if (node.type === 'VariableDeclaration') assert.equal(node.kind,'const','The reviewed helper can only introduce immutable bindings.');
    if (node.type === 'ArrowFunctionExpression')
      assert(!node.async && !node.params.length,'Only a read-only browser observation is allowed in the reviewed helper.');
    if (node.type === 'Identifier') {
      const property = parent && ((parent.property === node && memberName(parent) === node.name) ||
        (parent.type === 'ObjectProperty' && parent.key === node && !parent.computed && !parent.shorthand));
      assert(local.has(node.name) || property || node.name === 'undefined','Unreviewed helper binding ' + node.name + '.');
    }
    if (node.type === 'UnaryExpression') assert.equal(node.operator,'!','Unknown helper unary effect.');
    if (node.type === 'MemberExpression' || node.type === 'OptionalMemberExpression')
      assert(!node.computed && reads.has(memberName(node)),'Unreviewed helper property.');
    if (node.type === 'ObjectProperty')
      assert(!node.computed && (node.key.name ?? node.key.value) !== '__proto__','Unknown helper object effect.');
    if (node.type === 'CallExpression') {
      const method = memberName(node.callee);
      assert(call(node,'expect') || ['querySelector','waitForFunction','jsonValue','title','toBe','toEqual'].includes(method),
        'Unreviewed helper call.');
    }
  });
}

function verifyHelper(file, symbol, beforeTree, afterTree) {
  const closure = new Map();
  const active = new Set();
  function visit(name, names) {
    assert(name.startsWith(browserDir) && !MODULES.includes(path.posix.basename(name, '.js')), 'An imported helper must not register a suite.');
    assert(!active.has(name) && closure.size < 16, 'Unknown or cyclic helper import closure.');
    const source = beforeTree.code.get(name);
    assert(text(source) && source === afterTree.code.get(name), 'Imported helper source is missing or changed.');
    active.add(name);
    const body = syntax(source, name).body;
    const exports = exportedNames(body.at(-1));
    const declarations = body.slice(0,-1);
    const functions = declarations.filter(node => node.type === 'FunctionDeclaration').map(node => node.id.name);
    assert(exports && names.every(value => exports.includes(value)) && exports.every(value => functions.includes(value)),
      'The approved helper must expose ordinary function declarations.');
    for (const node of declarations) {
      if (node.type === 'FunctionDeclaration') continue;
      const required = staticRequire(node);
      assert(required, 'Unreviewable top-level helper effect in ' + name + '.');
      if (required.module === '@playwright/test') {
        assert(required.named && required.names.every(value => value === 'expect'), 'Only the existing Playwright assertion import is supported.');
      } else visit(helperPath(name, required.module), required.names);
    }
    active.delete(name);
    closure.set(name,hash(source));
  }
  visit(file,[symbol]);
  const target = syntax(beforeTree.code.get(file),file).body.find(node =>
    node.type === 'FunctionDeclaration' && node.id.name === symbol);
  verifyHelperCall(target,file);
  return [...closure].map(([name,sha256])=>({ path:name, sha256 })).sort((a,b)=>a.path.localeCompare(b.path));
}
function removeApprovedImport(source, original, program, review, git) {
  const requires = (ast, title) => {
    const found = [];
    walk(owningTest(ast,title),(node,parents)=>{
      if (call(node,'require')) found.push({ node, parent:parents[0], caller:parents[1] });
    });
    return found;
  };
  const prior = requires(original,review.title).map(item=>git.changes[0].before.slice(item.node.start,item.node.end));
  const added = requires(program,review.title);
  const actual = added.map(item=>source.slice(item.node.start,item.node.end));
  if (review.helper == null) {
    assert.deepEqual(actual,prior,'A new helper requires scoped review.');
    return { source, helper:null };
  }
  const { module, symbol, closure, reason } = review.helper;
  assert(text(module) && text(symbol) && text(reason), 'A helper import needs exact scoped review.');
  const file = helperPath(review.file,module);
  const matching = program.body.filter(node => {
    const spec = staticRequire(node);
    return spec?.module === module && spec.named && spec.names.length === 1 && spec.names[0] === symbol;
  });
  const verified = verifyHelper(file,symbol,git.beforeTree,git.afterTree);
  assert.deepEqual(verified,closure,'Helper review does not bind the exact side-effect-free import closure.');
  const helper = { file,symbol,closure:verified };
  if (!matching.length) {
    const lazy = added.filter(({node,parent,caller})=>node.arguments.length === 1 &&
      node.arguments[0].type === 'StringLiteral' && node.arguments[0].value === module &&
      parent?.object === node && memberName(parent) === symbol &&
      caller?.type === 'CallExpression' && caller.callee === parent);
    assert.equal(lazy.length,1,'Expected one exact lazy named helper call in the changed test.');
    assert.deepEqual(actual.filter((_,index)=>added[index] !== lazy[0]),prior,'An unapproved helper import changed.');
    return { source, helper };
  }
  assert.equal(matching.length,1,'Expected one specifically approved named helper import.');
  assert.deepEqual(actual,prior,'An additional helper import changed.');
  walk(original,node=>assert(node.type !== 'Identifier' || node.name !== symbol,'A new helper cannot rebind an existing name.'));
  let invoked = false;
  walk(owningTest(program,review.title),node=>{ if (call(node,symbol)) invoked = true; });
  assert(invoked,'The approved helper must be called by the changed test.');
  const [{ start, end }] = matching;
  assert((start === 0 || source[start-1] === '\n') && source[end] === '\n',
    'Only an isolated one-line helper import can be admitted.');
  return { source:source.slice(0,start)+source.slice(end+1), helper };
}

/* Git trees and the reviewer identity must come from the trusted runner. No shell input or I/O is used here. */
// This nested conditional is outside the generic action grammar. Admit only
// the reviewed insertion on the exact source pair, including the real helper
// and the two extra assertions. Never allow arbitrary new branches.
function reviewedRetreat(review) {
  if (review.parent !== '68ebabd7dd56a49d1a3daab581af3fa5404d147a' ||
      review.successor !== 'f974a9d89902d4f5bd0942bf18ae722b67167db9') return false;
  const negative = review.negative;
  assert(review.file === 'game/test/browser/world-buildings.js' &&
    review.title === 'Tallyport harbor cargo blocks the player and leaves room to walk around' &&
    review.beforeSha256 === '46fbb8680d5baed4e82995d63f76ff045a042346cd71c29cb513463eeac29fe9' &&
    review.afterSha256 === '1dfe43a9fdf9d30b72a7f359a93962905059f3c39ddeca979a4328bb4d4849a9' &&
    !review.helper && negative?.profile === 'phone-webkit' &&
    negative.caseId === '6cacfa4b79c1be8f210f-537724905d273dac5e1f' &&
    negative.beforeAction === 'await drivePath(frame,[approach],false);' &&
    negative.noOpAction === 'void 0;' && negative.witness === 'dock_3 joystick retreat returns to approach' &&
    negative.afterSha256 === '4f26dbe10b80615434b80cfe28fc289517f9a70edc3dec44701203bcaf1b1b40',
  'The reviewed joystick action, assertions or no-op witness changed.');
  return true;
}

function admitFixtureReuse({ git, review }) {
  const { parent, successor, parents, changes, beforeTree, afterTree } = git;
  assert(matches(commitId,parent) && matches(commitId,successor) && parent !== successor &&
    Array.isArray(parents) && parents.length === 1 && parents[0] === parent,'The tested source must have the exact single parent.');
  assert(Array.isArray(changes) && changes.length === 1,'Only one existing leaf test file may change.');
  const { path:file, status, oldMode, newMode, before, after } = changes[0];
  const suite = path.posix.basename(file,'.js');
  assert(status === 'M' && oldMode === '100644' && newMode === oldMode &&
    file === browserDir + suite + '.js' && MODULES.includes(suite),'A timing, workflow, runtime or shared fixture path is ineligible.');
  assert(text(before) && text(after) && before !== after &&
    beforeTree.code.get(file) === before && afterTree.code.get(file) === after,'The exact changed test source is required.');
  sameIds([...beforeTree.paths],[...afterTree.paths],'Source tree path membership changed.');
  sameIds([...beforeTree.code.keys()],[...afterTree.code.keys()],'Source module membership changed.');
  for(const [name,code] of beforeTree.code)
    assert(name === file || code === afterTree.code.get(name),'A second source module changed.');
  assert(review?.parent === parent && review.successor === successor && review.file === file &&
    review.beforeSha256 === hash(before) && review.afterSha256 === hash(after) &&
    text(review.title) && text(review.reviewer) && text(review.reference) && text(review.rationale) &&
    review.assertionsPreserved === true && review.timeoutsAndSkipsPreserved === true &&
    review.effectsConfinedToTest === true,'Exact scoped semantic review is required.');
  for (const tree of [beforeTree,afterTree]) {
    const { suites, modules, groups } = graph(tree).impact(file);
    assert.deepEqual({ suites, modules, groups },{ suites:[suite],modules:[],groups:[] },'Shared or unknown consuming suites are ineligible.');
  }
  const original = syntax(before,file);
  const cleaned = removeApprovedImport(after,original,syntax(after,file),review,git);
  const originalBody = owningTest(original,review.title);
  const repairedBody = owningTest(syntax(cleaned.source,file),review.title);
  assert.equal(skeleton(before,originalBody),skeleton(cleaned.source,repairedBody),
    'Only the existing reviewed callback body may change.');
  const fn = original.body.find(node => node.expression?.arguments?.[1]?.body === originalBody).expression.arguments[1];
  const page = fn.params[0]?.type === 'ObjectPattern' && fn.params[0].properties.find(property =>
    property.type === 'ObjectProperty' && property.key.name === 'page' && property.value.type === 'Identifier')?.value.name;
  assert(page,'The reviewed case needs its own Playwright page fixture.');
  if (!reviewedRetreat(review)) {
    assert.deepEqual(abruptControls(before,originalBody),abruptControls(cleaned.source,repairedBody),
      'Control flow, returns or throws changed in the reviewed case.');
    verifyChangedStatements(before,cleaned.source,originalBody,repairedBody,
      cleaned.helper && {...cleaned.helper,testFile:file},page);
  }
  assert.notEqual(before.slice(originalBody.start,originalBody.end),cleaned.source.slice(repairedBody.start,repairedBody.end),
    'There is no test body repair.');
  // These syntax checks reject visible changes. Scoped review covers the meaning of the edit.
  const originalControls = controls(before,originalBody);
  const repairedControls = controls(cleaned.source,repairedBody);
  assert.deepEqual(originalControls.settings,repairedControls.settings,'Existing skip or timeout syntax changed.');
  let preserved = 0;
  for (const assertion of repairedControls.assertions) {
    if (assertion === originalControls.assertions[preserved]) preserved++;
  }
  assert.equal(preserved,originalControls.assertions.length,'An existing assertion changed or was removed.');
  return { parent, successor, suite, file, title:review.title, beforeSha256:review.beforeSha256,
    afterSha256:review.afterSha256, reviewer:review.reviewer, reviewReference:review.reference, rationale:review.rationale,
    ...(cleaned.helper ? { helper:cleaned.helper } : {}) };
}

function artifact(ref, run, name) {
  assert(ref?.run === run.id && ref.attempt === run.attempt && ref.source === run.source && ref.harness === run.harness &&
    ref.name === name && matches(number,ref.id) && matches(hex,ref.digest), 'Missing exact ' + name + ' artifact provenance.');
  return { id:ref.id, name, digest:ref.digest };
}
function officialRun(run, source, isParent, trustedHarness) {
  const expectedPath = isParent ? parentWorkflow : successorWorkflow;
  assert(run?.source === source && run.harness === (isParent ? source : trustedHarness) &&
    run.repository === repository && run.workflow === expectedPath && run.event === 'push' &&
    run.status === 'completed' && run.conclusion === (isParent ? 'failure' : 'success') &&
    matches(number,run.id) && matches(number,run.attempt) && run.latestAttempt === run.attempt &&
    typeof run.ref === 'string' && (isParent ? run.ref.startsWith('refs/heads/codex/verify/') &&
      !run.ref.startsWith('refs/heads/codex/verify/probe/') : run.ref.startsWith('refs/heads/codex/reuse/')),
    'Expected the complete latest official ' + (isParent ? 'parent' : 'successor') + ' run.');
}
// Populated only by the protected comparison after checking both job lists.
// Raw evidence, including an arbitrary receipt.attempt, cannot opt into reuse.
const producerMaps = new WeakMap();
function producerRun(evidence, name, ref, job) {
  const map = producerMaps.get(evidence);
  if (!map) return evidence.run;
  const origin = map[name];
  assert(origin && origin.job === job?.id && origin.artifact === ref?.id &&
    origin.attempt === (job.conclusion === 'success' ? '1' : '2'), 'Unverified receipt producer '+name);
  return { ...evidence.run, attempt:origin.attempt };
}

function selection(evidence, source, base, suite, isParent, trustedHarness) {
  const { run, scope } = evidence;
  officialRun(run,source,isParent,trustedHarness);
  const reference = artifact(scope.artifact,producerRun(evidence,'bw-selection',scope.artifact,evidence.jobs?.scope),'bw-selection');
  const selected = readJSON(scope.bytes,'selection');
  assert(selected.schema === 1 && selected.source === source && selected.run === run.id && selected.ref === run.ref &&
    selected.publishedBase === base && selected.purpose === (isParent ? 'final' : 'fixture-reuse') &&
    (isParent || selected.harness === run.harness) &&
    selected.rollback === false && selected.base === (isParent ? base : evidence.parentSource) &&
    selected.plan?.candidate === source && selected.plan.base === selected.base &&
    selected.plan.ui === true && selected.plan.release === false && selected.plan.live === false &&
    JSON.stringify(selected.plan.profiles) === JSON.stringify(PROFILES), 'Verification scope or live baseline drifted.');
  assert.equal(selected.plan.tier,isParent?'full':'focused','Unexpected verification tier.');
  if (isParent) {
    assert.equal(selected.plan.core,true,'Parent must have full core verification.');
    sameIds(['all'],selected.plan.coreGroups,'Parent must have full core verification.');
  }
  sameIds(isParent ? ALL_SUITES : [suite],selected.plan.suites,'Verification suite coverage drifted.');
  return { reference, digest:hash(scope.bytes) };
}
function safeFile(name) {
  return typeof name === 'string' && /^(?:[\w.-]+\/)*[\w.-]+$/.test(name) &&
    !name.split('/').some(value=>value === '.' || value === '..');
}
function packageEvidence(evidence, selected, localComparison = false) {
  const { package:pack, run } = evidence;
  const reference = localComparison ? null : artifact(pack.artifact,
    producerRun(evidence,'verified-game-package',pack.artifact,evidence.jobs?.package),'verified-game-package');
  const receipt = readJSON(pack.receipt,'package receipt');
  const identity = receipt.package;
  assert(receipt.run === run.id && receipt.planSha256 === selected.digest && matches(hex,receipt.archiveSha256) &&
    receipt.archiveSha256 === pack.archiveSha256 && identity?.commit === run.source &&
    [identity.htmlSha256,identity.manifestSha256,identity.workerSha256,identity.version].every(x=>matches(hex,x)),
    'Package receipt does not bind the exact run, plan and archive.');
  const canonicalStamp = Buffer.from(JSON.stringify({ commit:run.source, htmlSha256:identity.htmlSha256 },null,2)+'\n');
  assert(Buffer.isBuffer(pack.release) && canonicalStamp.equals(pack.release),'Release metadata is not the canonical source stamp.');
  const manifest = readJSON(pack.manifest,'offline manifest');
  assert(Array.isArray(manifest.files) && manifest.files.length && manifest.files.every(item=>safeFile(item.url) &&
    Number.isSafeInteger(item.bytes) && item.bytes >= 0 && matches(hex,item.sha256)), 'Malformed offline inventory.');
  assert(manifest.version === identity.version && hash(pack.manifest) === identity.manifestSha256 &&
    manifest.bytes === identity.bytes && manifest.files.length === identity.entries &&
    manifest.bytes === manifest.files.reduce((sum,item)=>sum+item.bytes,0),'Package and offline manifests disagree.');
  const html = manifest.files.find(item=>item.url === 'index.html');
  const bundle = manifest.files.find(item=>/^vendor\/game-[a-f0-9]{64}\.js$/.test(item.url));
  assert(html?.sha256 === identity.htmlSha256 && bundle?.url === 'vendor/game-'+bundle?.sha256+'.js',
    'Expected exact public HTML and deferred game bundle.');
  assert(Array.isArray(pack.files) && pack.files.every(item=>safeFile(item.path) && item.type === 'file' &&
    Number.isSafeInteger(item.bytes) && item.bytes >= 0 && matches(hex,item.sha256)), 'Unsupported archive path or file type.');
  const expected = [...manifest.files.map(item=>({ path:item.url, bytes:item.bytes, sha256:item.sha256, type:'file' })),
    { path:'offline-manifest.json', bytes:pack.manifest.length, sha256:identity.manifestSha256, type:'file' },
    { path:'release.json', bytes:pack.release.length, sha256:hash(pack.release), type:'file' }];
  const worker = pack.files.find(item=>item.path === 'service-worker.js');
  assert(worker?.sha256 === identity.workerSha256,'The archive worker digest differs.');
  expected.push(worker);
  sameIds(expected.map(item=>item.path),pack.files.map(item=>item.path),'Archive and offline file membership differ.');
  const byPath = items => items.toSorted((a,b)=>a.path.localeCompare(b.path)).map(({ path,bytes,sha256,type })=>({ path,bytes,sha256,type }));
  assert.deepEqual(byPath(pack.files),byPath(expected),'An archive member differs from its claimed bytes.');
  return { reference, archiveSha256:receipt.archiveSha256, identity, digest:hash(JSON.stringify(identity)),
    canonicalFiles:byPath(pack.files.filter(item=>item.path !== 'release.json')) };
}

function fullInventory(evidence) {
  const { run } = evidence;
  assert(evidence.discovery?.source === run.source,'Discovery must come from the exact tested checkout.');
  sameIds(PROFILES,Object.keys(evidence.discovery.profiles || {}),'Complete native profiles are required.');
  return Object.fromEntries(PROFILES.map(profile=>{
    const cases = evidence.discovery.profiles[profile];
    assert(Array.isArray(cases) && cases.length && cases.every(item=>matches(caseId,item?.id) &&
      safeFile(item.file) && item.file.startsWith(browserDir) && text(item.title) && typeof item.skipped === 'boolean'),
    'Malformed native inventory for ' + profile + '.');
    assert(unique(cases.map(item=>item.id)),'Duplicate native case identity.');
    sameIds(approvedSkips[profile],cases.filter(item=>item.skipped).map(item=>item.id),'The approved native skip inventory changed.');
    return [profile,cases.map(({id,file,title,skipped})=>({id,file,title,skipped})).sort((a,b)=>a.id.localeCompare(b.id))];
  }));
}
function boundJob(job, evidence, plan, pack, key, conclusion) {
  const run = producerRun(evidence,'bw-check-'+key,job?.artifact,job);
  assert(job && matches(number,job.id) && job.attempt === run.attempt && job.status === 'completed' &&
    job.conclusion === conclusion, 'Missing, canceled, stale or unsuccessful job ' + key + '.');
  const ref = artifact(job.artifact,run,'bw-check-'+key);
  const receipt = readJSON(job.bytes,key);
  assert(!receipt.browserRetry && receipt.schema === 1 && receipt.key === key && receipt.commit === run.source && receipt.run === run.id &&
    receipt.attempt === run.attempt && receipt.result === (conclusion === 'success'?'passed':'failed') &&
    receipt.planSha256 === plan.digest && receipt.packageSha256 === pack.digest &&
    receipt.archiveSha256 === pack.archiveSha256, 'Job receipt is mismatched for ' + key + '.');
  return { receipt, origin:{ source:run.source, harness:run.harness, run:run.id, attempt:run.attempt, job:job.id, artifact:ref } };
}
function closedShard(receipt, project, shard, expected, isParent, allowedFailure) {
  if (!allowedFailure) verifyExecution(receipt,{project,shard});
  assert(receipt?.schema === 1 && receipt.project === project && receipt.shard === shard &&
    receipt.registered === true && receipt.errors === 0 &&
    receipt.status === (allowedFailure?'failed':'passed'),'Browser shard did not complete cleanly.');
  for (const key of ['missing','unexpected','duplicates','retried']) assert.deepEqual(receipt[key],[], 'Incomplete browser execution.');
  const statuses = Object.fromEntries(['passed','skipped','failed'].flatMap(status=>{
    assert(Array.isArray(receipt[status]) && receipt[status].every(id=>matches(caseId,id)), 'Malformed browser outcome IDs.');
    return receipt[status].map(id=>[id,status]);
  }));
  assert.equal(Object.keys(statuses).length,receipt.passed.length+receipt.skipped.length+receipt.failed.length,
    'Duplicate or contradictory browser outcomes.');
  sameIds(Object.keys(statuses),receipt.expected,'Browser execution differs from shard discovery.');
  if (allowedFailure) assert(isParent && receipt.failed.length,'Only completed parent case failures can be carried forward.');
  for (const [id,status] of Object.entries(statuses))
    assert(expected.has(id) && expected.get(id).skipped === (status === 'skipped'),'Case or skip was not in the authoritative inventory.');
  return statuses;
}
function outcomes(evidence, plan, pack, inventory, scope, isParent) {
  const results = new Map();
  assert(evidence.jobs && Array.isArray(evidence.jobs.browser),'Missing official browser jobs.');
  for (const key of ['scope','package']) {
    const job = evidence.jobs[key];
    assert(job?.status === 'completed' && job.conclusion === 'success' && matches(number,job.id) &&
      job.attempt === producerRun(evidence,key === 'scope' ? 'bw-selection' : 'verified-game-package',
        evidence[key].artifact,job).attempt,'The official '+key+' job did not pass.');
  }
  const core = boundJob(evidence.jobs.core,evidence,plan,pack,'core','success');
  const seen = new Set();
  for (const profile of PROFILES) {
    const jobs = evidence.jobs.browser.filter(job=>job.profile === profile);
    assert(isParent ? jobs.length === 4 : [1,2].includes(jobs.length),'Incomplete profile shard matrix for '+profile+'.');
    const cases = inventory[profile].filter(item=>isParent || item.file === scope.file);
    assert(cases.length,'Owning suite is empty on '+profile+'.');
    const expected = new Map(cases.map(item=>[item.id,item]));
    for (let index=1;index<=jobs.length;index++) {
      const shard = index+'/'+jobs.length;
      const job = jobs.find(item=>item.shard === shard);
      const failed = job?.conclusion === 'failure';
      assert(!failed || isParent,'A successor shard failed.');
      const {receipt,origin} = boundJob(job,evidence,plan,pack,profile+'-'+index,failed?'failure':'success');
      assert(!seen.has(origin.job),'One official job was counted twice.');
      seen.add(origin.job);
      const statuses = closedShard(receipt.browser,profile,shard,expected,isParent,failed);
      if (index === 1) sameIds([...expected.keys()],receipt.browser.inventory,'Unsharded discovery differs from the planned cases.');
      else assert(receipt.browser.inventory === undefined,'Unexpected extra discovery receipt.');
      for(const [id,status] of Object.entries(statuses)) {
        const key = profile+'/'+id;
        assert(!results.has(key),'Browser shards overlap.');
        results.set(key,{ ...expected.get(id),profile,status,origin });
      }
    }
    sameIds([...expected.keys()],[...results.values()].filter(item=>item.profile===profile).map(item=>item.id),
      'Official shards did not execute the entire profile inventory.');
  }
  assert.equal(seen.size,evidence.jobs.browser.length,'Unexpected jobs outside the required profiles.');
  const allOrigins = [evidence.jobs.scope.id,evidence.jobs.package.id,core.origin.job,...seen];
  assert(unique(allOrigins),'Official job IDs must be distinct.');
  return { results, core:core.origin };
}

function noOpControl(negative, review, git, scope, next, pack) {
  const expected = review.negative;
  const chosen = expected && next.results.get(expected.profile + '/' + expected.caseId);
  const exactCases = expected?.caseIds;
  assert(chosen?.file === scope.file && chosen.title === scope.title && chosen.status === 'passed' &&
    Array.isArray(exactCases) && exactCases.length >= 1 && exactCases.length <= 6 &&
    exactCases.includes(expected.caseId) && unique(exactCases) && exactCases.every(id=>matches(caseId,id)) &&
    matches(commitId,expected.source) && expected.source !== scope.successor && text(expected.beforeAction) &&
    text(expected.noOpAction) && expected.beforeAction !== expected.noOpAction &&
    text(expected.witness) && expected.witness.trim().length >= 18,
    'An exact reviewed no-op control and its positive case are required.');
  const probe = negative?.git;
  const changed = probe?.changes?.[0];
  assert(probe?.source === expected.source && Array.isArray(probe.parents) && probe.parents.length === 1 &&
    probe.parents[0] === scope.successor && probe.changes.length === 1 && changed.path === scope.file &&
    changed.status === 'M' && changed.oldMode === '100644' && changed.newMode === '100644' &&
    changed.before === git.changes[0].after && hash(changed.after) === expected.afterSha256,
    'The deliberate control must be one scoped direct child of the successor.');
  const body = owningTest(syntax(changed.before,scope.file),scope.title);
  const parts = changed.before.slice(body.start,body.end).split(expected.beforeAction);
  const replacement = parts.join(expected.noOpAction);
  assert(parts.length === 2 && changed.after === changed.before.slice(0,body.start)+replacement+changed.before.slice(body.end),
    'The control must replace only the exact reviewed action.');
  const negativeBody = owningTest(syntax(changed.after,scope.file),scope.title);
  assert.deepEqual(controls(changed.before,body),controls(changed.after,negativeBody),
    'The deliberate control may not alter an assertion, skip or timeout.');

  const { run, job } = negative;
  assert(run?.source === expected.source && run.harness === run.source && run.repository === repository &&
    run.workflow === '.github/workflows/browser-check.yml' && run.event === 'push' &&
    run.ref === 'refs/heads/codex/check/'+expected.profile+'/'+exactCases.join('/') &&
    run.status === 'completed' && run.conclusion === 'failure' &&
    matches(number,run.id) && matches(number,run.attempt) && run.latestAttempt === run.attempt &&
    job?.status === 'completed' && job.conclusion === 'failure' && job.attempt === run.attempt && matches(number,job.id),
    'A closed official no-op probe with an observed failure is required.');
  const ref = artifact(negative.artifact,run,'exact-browser-diagnostic');
  const source = readJSON(negative.source,'no-op source');
  const result = readJSON(negative.result,'no-op result');
  const report = readJSON(negative.report,'no-op Playwright report');
  const { htmlSha256, manifestSha256, workerSha256, version } = pack.identity;
  assert(source.schemaVersion === 1 && source.purpose === 'exact-case-diagnostic' &&
    source.source === run.source && source.harness === run.source && source.ref === run.ref &&
    source.profile === expected.profile && JSON.stringify(source.ids) === JSON.stringify(exactCases) &&
    source.artifact?.commit === run.source && source.artifact.htmlSha256 === htmlSha256 &&
    source.artifact.manifestSha256 === manifestSha256 && source.artifact.workerSha256 === workerSha256 &&
    source.artifact.version === version && result.profile === expected.profile &&
    result.release?.commit === run.source && result.release.htmlSha256 === htmlSha256 && result.status === 'failed' &&
    JSON.stringify(result.selected?.map(item=>item.id)) === JSON.stringify(exactCases),
    'The control used different production bytes, case or source.');
  const cases = readCases(report,expected.profile);
  sameIds(exactCases,cases.map(item=>item.id),'The no-op diagnostic changed the reviewed case set.');
  for(const item of cases) {
    const positive = next.results.get(expected.profile+'/'+item.id);
    assert(positive?.file === browserDir+item.file && positive.title === item.title && positive.status === 'passed' &&
      JSON.stringify(item.statuses) === JSON.stringify([item.id === expected.caseId ? 'failed' : 'passed']),
    'The no-op must fail only the reviewed case and pass all named neighbors.');
  }
  function find(suites) {
    return suites.flatMap(suite=>[...(suite.specs || []), ...find(suite.suites || [])]);
  }
  const specs = find(report.suites);
  assert(specs.every(spec=>spec.tests[0].results[0].retry === 0),'The no-op control retried.');
  const failure = specs.find(spec=>spec.id === expected.caseId).tests[0].results[0];
  assert(failure.retry === 0 && (failure.errors || []).some(error=>error.message?.includes(expected.witness)),
    'The deliberate no-op failed for a reason other than the reviewed witness.');
  return { source:run.source, run:run.id, attempt:run.attempt, job:job.id, artifact:ref,
    profile:expected.profile, caseId:expected.caseId, passingNeighbors:exactCases.filter(id=>id !== expected.caseId),
    witness:expected.witness };
}

/*
 * The runner supplies exact Git facts and an authenticated scoped review. It verifies official
 * run/job and artifact metadata, the signed-off runner SHA, the live baseline and downloaded
 * artifact digests before entry. In normalized run metadata, source names the tested revision and
 * harness names the GitHub workflow checkout (head_sha). Artifact digest is lowercase hex.
 * The original official run uses its ordinary raw selection, package and bw-check receipts.
 * The successor uses matching receipts with an exact fixture-reuse scope and separate harness.
 * Every regular archive entry is scanned and hashed by the runner. No downloaded JS is evaluated.
 * The verifier checks content and cross-artifact bindings and emits no verified-candidate receipt.
 */
function comparisonCases(comparison, inventory, prior, scope, trustedHarness) {
  const { run, results, suiteInventory } = comparison;
  assert(run?.harness === trustedHarness && run.source === scope.successor &&
    matches(number,run.id) && matches(number,run.attempt) &&
    text(run.ref) && run.ref.startsWith('refs/heads/codex/test-repair-compare/'),
  'Comparison observations must bind the separately trusted harness and successor.');
  sameIds(PROFILES,Object.keys(results || {}),'A fresh observation is required for each native profile.');
  sameIds(PROFILES,Object.keys(suiteInventory || {}),'The owning suite requires native discovery on each profile.');
  const observed = new Map();
  for (const profile of PROFILES) {
    const suite = suiteInventory[profile];
    const full = new Map(inventory[profile].map(item=>[item.id,item]));
    assert(Array.isArray(suite) && unique(suite.map(item=>item.id)) && suite.every(item=>{
      const exact = full.get(item.id);
      return exact?.file === item.file && exact.title === item.title && exact.skipped === item.skipped;
    }), 'Owning suite discovery differs from the exact full inventory.');
    const registered = new Set(suite.map(item=>item.id));
    const expected = inventory[profile].filter(item=>registered.has(item.id) ||
      prior.results.get(profile+'/'+item.id)?.status === 'failed');
    assert(expected.some(item=>item.file === scope.file && item.title === scope.title),'The reviewed case is not in the owning suite.');
    const result = readJSON(results[profile].receipt,'comparison CLI receipt');
    const report = readJSON(results[profile].report,'comparison native report');
    const { commit, htmlSha256 } = readJSON(comparison.package.receipt,'comparison package receipt').package;
    assert(result.status === 'passed' && result.profile === profile && result.release?.commit === commit &&
      result.release.htmlSha256 === htmlSha256,'The successor replay did not pass on the exact package.');
    const cases = readCases(report,profile);
    sameIds(expected.map(item=>item.id),result.selected?.map(item=>item.id),'Selected successor coverage differs from the required suite and failures.');
    sameIds(expected.map(item=>item.id),cases.map(item=>item.id),'Executed successor coverage differs from the required suite and failures.');
    const specs = report.suites.flatMap(function walk(suite) {
      return [...(suite.specs || []), ...(suite.suites || []).flatMap(walk)];
    });
    assert(specs.every(spec=>spec.tests[0].results.length === 1 && spec.tests[0].results[0].retry === 0),
      'A successor case was omitted or retried.');
    for (const item of cases) {
      const exact = expected.find(caseInfo=>caseInfo.id === item.id);
      const status = exact.skipped ? 'skipped' : 'passed';
      assert(exact.file === browserDir+item.file && exact.title === item.title &&
        JSON.stringify(item.statuses) === JSON.stringify([status]), 'A successor case changed identity or expected disposition.');
      observed.set(profile+'/'+item.id,{ ...exact, profile, status, origin:{
        source:run.source,harness:run.harness,run:run.id,attempt:run.attempt,
        receiptSha256:hash(results[profile].receipt),reportSha256:hash(results[profile].report),
      } });
    }
  }
  return { results:observed };
}

function verifyComparison({ git, review, parent, comparison, liveBaseline, negative }, trustedHarness) {
  const scope = admitFixtureReuse({git,review});
  const selected = selection(parent,scope.parent,liveBaseline,scope.suite,true);
  const originalPack = packageEvidence(parent,selected);
  const index = readJSON(comparison.selectionBytes,'comparison selection');
  const { run } = comparison;
  assert(comparison.parentSource === scope.parent && run.id !== parent.run.id &&
    index.parent === scope.parent && index.successor === scope.successor && index.harness === trustedHarness &&
    index.run === run.id && index.attempt === run.attempt && index.ref === run.ref &&
    index.suite === scope.suite && index.suiteInventorySha256 === hash(JSON.stringify(comparison.suiteInventory)) &&
    index.baseline === liveBaseline,
  'Comparison selection differs from the reviewed transition.');
  // No successor API job IDs are synthesized during the active comparison.
  const nextPack = packageEvidence(comparison,{ digest:hash(comparison.selectionBytes) },true);
  assert(nextPack.archiveSha256 !== originalPack.archiveSha256,'An independently stamped successor archive is required.');
  assert.deepEqual(nextPack.canonicalFiles,originalPack.canonicalFiles,'Production bytes differ outside the canonical commit stamp.');
  const inventory = fullInventory(parent);
  const candidate = fullInventory(comparison);
  assert.deepEqual(candidate,inventory,'The full native inventory or approved skips changed.');
  const prior = outcomes(parent,selected,originalPack,inventory,scope,true);
  const next = comparisonCases(comparison,candidate,prior,scope,trustedHarness);
  const originalFailures = [...prior.results.values()].filter(item=>item.status === 'failed');
  assert(originalFailures.some(item=>item.file === scope.file && item.title === scope.title) &&
    originalFailures.every(item=>next.results.get(item.profile+'/'+item.id)?.status === 'passed'),
  'The reviewed original failure or another failed case remains unobserved.');
  const control = noOpControl(negative,review,git,scope,next,nextPack);
  return { schemaVersion:1, purpose:'reviewed-fixture-comparison', scope, control, originalFailures,
    cases:[...prior.results].map(([key,item])=>next.results.get(key) || item) };
}

function verifyFixtureReuse({ git, review, parent, successor, comparison, liveBaseline, negative }, { trustedHarness, recovery } = {}) {
  if (comparison) {
    assert(!successor && matches(commitId,trustedHarness) && matches(commitId,liveBaseline),
      'A comparison requires a separately trusted harness and verified published baseline.');
    if (recovery) {
      assert(parent.run.attempt === '2' && parent.run.latestAttempt === '2' &&
        parent.jobs.browser.filter(job=>job.conclusion === 'failure').length === 1 &&
        parent.jobs.browser.some(job=>job.id === recovery.recoveredJob && job.conclusion === 'failure'),
      'Expected the single recovered browser job.');
      parent = { ...parent };
      producerMaps.set(parent,recovery.origins);
    }
    const proof = verifyComparison({git,review,parent,comparison,liveBaseline,negative},trustedHarness);
    if (recovery) {
      assert(proof.originalFailures.length === 1 && proof.originalFailures[0].profile === proof.control.profile &&
        proof.originalFailures[0].id === proof.control.caseId, 'The recovery must match the one witnessed failure.');
      proof.recovery = recovery;
    }
    return proof;
  }
  const scope = admitFixtureReuse({git,review});
  assert(matches(commitId,liveBaseline) && matches(commitId,trustedHarness),
    'An independently verified live baseline and trusted successor workflow SHA are required.');
  assert(successor.parentSource === scope.parent,'The successor run selected a different parent.');
  const priorPlan = selection(parent,scope.parent,liveBaseline,scope.suite,true);
  const nextPlan = selection(successor,scope.successor,liveBaseline,scope.suite,false,trustedHarness);
  assert(parent.run.id !== successor.run.id,'Separate source runs are required.');
  const priorPackage = packageEvidence(parent,priorPlan);
  const nextPackage = packageEvidence(successor,nextPlan);
  assert(priorPackage.archiveSha256 !== nextPackage.archiveSha256,'The successor needs its own exact stamped archive.');
  assert.deepEqual(priorPackage.canonicalFiles,nextPackage.canonicalFiles,'Production bytes differ outside the canonical commit stamp.');
  const priorInventory = fullInventory(parent);
  const nextInventory = fullInventory(successor);
  assert.deepEqual(priorInventory,nextInventory,'The full native inventory or approved skips changed.');
  for (const profile of PROFILES)
    assert.equal(priorInventory[profile].filter(item=>item.file === scope.file && item.title === scope.title).length,1,
      'The exact reviewed case must exist once on '+profile+'.');
  const prior = outcomes(parent,priorPlan,priorPackage,priorInventory,scope,true);
  const next = outcomes(successor,nextPlan,nextPackage,nextInventory,scope,false);
  const originalFailures = [...prior.results.values()].filter(item=>item.status === 'failed');
  assert(originalFailures.some(item=>item.file === scope.file && item.title === scope.title),'The reviewed test was not an original failure.');
  assert(originalFailures.every(item=>item.file === scope.file &&
    next.results.get(item.profile+'/'+item.id)?.status === 'passed'), 'An original failure is missing, skipped or unresolved.');
  const control = noOpControl(negative,review,git,scope,next,nextPackage);
  const describe = (bundle,plan,pack,core) => ({ source:bundle.run.source,harness:bundle.run.harness,run:bundle.run.id,
    attempt:bundle.run.attempt,core,selectionArtifact:plan.reference,planSha256:plan.digest,
    packageArtifact:pack.reference,archiveSha256:pack.archiveSha256 });
  return { schemaVersion:1, purpose:'fixture-only-evidence-reuse', liveBaseline, scope,
    parent:describe(parent,priorPlan,priorPackage,prior.core), successor:describe(successor,nextPlan,nextPackage,next.core),
    originalFailures, control, cases:[...prior.results].map(([key,item])=>next.results.get(key) || item) };
}

module.exports = { admitFixtureReuse, verifyFixtureReuse };
