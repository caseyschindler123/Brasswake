// Shared by the packager and the effects loader. Keep the approved PCM bit-for-bit.
const EffectFiles = (() => {
  const compressed = id => /^s_(call|wound|fall)_/.test(id) || id==='s_ambient_cave' || id==='s_ambient_market';
  const path = id => id.startsWith('field_') ? 'art/field/' + id + '.mp3'
    : 'art/fx/' + id + (compressed(id) ? '.bin' : '.wav');
  async function bytes(id, response) {
    if (!response.ok) throw new Error(response.status);
    if (!compressed(id)) return response.arrayBuffer();
    const pcm = response.body.pipeThrough(new DecompressionStream('deflate'));
    return new Response(pcm).arrayBuffer();
  }
  return { compressed, path, bytes };
})();
if (typeof module !== 'undefined') module.exports = EffectFiles;
