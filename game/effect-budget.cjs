'use strict';

// Count the shipped representation, including field recording credits.
module.exports = function publishedEffectBytes(files) {
  const bytes = files.filter(f => /^art\/(fx|field)\//.test(f.url)).reduce((n,f) => n + f.bytes, 0);
  if (bytes >= 10*1024*1024) throw new Error('Effects must be under 10 MiB: ' + bytes);
  return bytes;
};
