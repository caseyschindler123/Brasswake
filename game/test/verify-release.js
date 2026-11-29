const { createHash } = require('node:crypto');

async function verifyRelease({ baseURL, expectedCommit, timeoutMs = 90000, intervalMs = 3000, fetchImpl = fetch }) {
  if (!/^https?:\/\//.test(baseURL || '') || !/^[a-f0-9]{40}$/.test(expectedCommit || ''))
    throw new Error('A site URL and full expected commit SHA are required.');
  const base = baseURL.replace(/\/?$/, '/');
  const deadline = Date.now() + timeoutMs;
  let last = 'No release received';
  do {
    try {
      const response = await fetchImpl(new URL('release.json?commit=' + expectedCommit + '&t=' + Date.now(), base), { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error('release.json returned HTTP ' + response.status);
      const release = await response.json();
      if (release.commit !== expectedCommit) throw new Error('Expected commit ' + expectedCommit + ', received ' + release.commit);
      const html = await fetchImpl(new URL('index.html?commit=' + expectedCommit, base), { signal: AbortSignal.timeout(15000) });
      if (!html.ok) throw new Error('index.html returned HTTP ' + html.status);
      const bytes=Buffer.from(await html.arrayBuffer());
      const actual = createHash('sha256').update(bytes).digest('hex');
      if (actual !== release.htmlSha256) throw new Error('Live HTML hash does not match release.json');
      const bundle=bytes.toString('utf8').match(/<script defer src="(vendor\/game-([a-f0-9]{64})\.js)"><\/script>/);
      if(bundle){
        const script=await fetchImpl(new URL(bundle[1],base),{signal:AbortSignal.timeout(15000)});
        if(!script.ok)throw new Error('Game script returned HTTP '+script.status);
        const scriptHash=createHash('sha256').update(Buffer.from(await script.arrayBuffer())).digest('hex');
        if(scriptHash!==bundle[2])throw new Error('Live game script hash does not match the HTML');
      }
      return { site: base, ...release, verifiedAt: new Date().toISOString() };
    } catch (error) {
      last = error.message;
    }
    if (Date.now() >= deadline) break;
    await new Promise(resolve => setTimeout(resolve, Math.min(intervalMs, Math.max(0, deadline - Date.now()))));
  } while (Date.now() <= deadline);
  throw new Error('Live release verification failed: ' + last);
}

module.exports = { verifyRelease };
