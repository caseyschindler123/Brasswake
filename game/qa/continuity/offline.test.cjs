'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {readFileSync}=require('node:fs');
const source=readFileSync(require.resolve('../../src/persistence/offline.js'),'utf8');
const a='a'.repeat(64), b='b'.repeat(64);

// Exercise the shipped browser event handlers. The separate worker tests check
// what is written to storage, and the browser journey exercises real controls.
function client(installed) {
  const window=new EventTarget(), document=new EventTarget(), serviceWorker=new EventTarget();
  document.querySelector=()=>({content:a});
  window.caches={};
  const calls=[], server={version:b,bytes:123}, connection={};
  const active={
    postMessage(data,[port]){
      calls.push(data.type);
      if(data.type==='prepare' || data.type==='download')installed=server.version;
      port.postMessage({type:'done',version:installed,ready:!!installed,bytes:installed?123:0,canPrepare:true});
      port.close();
    }
  };
  serviceWorker.ready=Promise.resolve({active});
  serviceWorker.register=()=>serviceWorker.ready;
  const fetch=async (_,options)=>{
    calls.push(options.cache);
    return Response.json(server);
  };
  const api=vm.runInNewContext(source+'\nOffline;',{
    window,document,navigator:{serviceWorker,connection},isSecureContext:true,
    location:{href:'https://example.test/game/'},fetch,URL,MessageChannel,CustomEvent,
    AbortSignal,setTimeout,clearTimeout
  });
  api.init();
  return {api,window,document,server,connection,calls};
}

test('Online-only play offers a refresh and never opts into a download on its own',async()=>{
  const {api,calls}=client(null);
  await api.refresh();
  assert.deepEqual(calls,['status','no-store']);
  assert.equal(api.status().refreshOnline,true);
  assert.equal(api.status().label,'Download for offline play');
  await api.download();
  assert.equal(calls.at(-1),'download');
  assert.equal(api.status().reopen,true);
  assert.equal(api.status().versions,'Playing aaaaaaaa · Offline bbbbbbbb · Latest bbbbbbbb');
});

test('Launch, reconnection and visible resume stage only changed installations on eligible links',async()=>{
  const {api,window,document,connection,calls,server}=client(a);
  connection.saveData=true;
  await api.refresh();
  assert.deepEqual(calls,['status','no-store']);
  assert.equal(api.status().label,'Update offline copy');
  connection.saveData=false;
  window.dispatchEvent(new Event('online'));
  await api.refresh();
  assert.deepEqual(calls,['status','no-store','status','no-store','prepare']);
  assert.equal(api.status().reopen,true);
  assert.equal(api.status().badge,'Version aaaaaaaa · Update ready in Offline play');
  document.hidden=true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(calls.length,5);
  document.hidden=false;
  document.dispatchEvent(new Event('visibilitychange'));
  await api.refresh();
  assert.deepEqual(calls.slice(5),['status','no-store']);
  server.version='c'.repeat(64);
  document.dispatchEvent(new Event('visibilitychange'));
  await api.refresh();
  assert.deepEqual(calls.slice(7),['status','no-store','prepare']);
  assert.equal(api.status().versions,'Playing aaaaaaaa · Offline cccccccc · Latest cccccccc');
});
