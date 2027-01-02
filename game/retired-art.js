// Game-relative paths excluded from current packed releases.
// Keep licenses, named illustrations and the equipment icon atlas available.
const retired = [
  /^art\/(?:skiff|workboats)\//,
  /^art\/(?:ship\/deck\.webp|t\/J0[245]\.jpg)$/,
  /^art\/(?:b[1-8]|bc|hm)\.webp$/,
  /^art\/estates\/[1-8]-(?:cottage|homestead|great-house|manor|castle)(?:-walk-in(?:-open)?)?\.webp$/,
  /^art\/estates\/(?:fence-kit|fence-post|fence-side|stable-kit)\.webp$/,
  /^art\/(?:bk|dj\/(?:dx|fs)|dun\/gates)\.webp$/,
  /^art\/(?:dj\/I[1-8]|bg\/(?:DJ0[12]|S04))\.jpg$/,
  /^art\/dun\/expeditions\/\d-(?:front|back|keeper|link-\d+)\.webp$/,
  /^art\/(?:chars|folk|atk|diag)\.webp$/,
  /^art\/w8\/L[0-7]\.webp$/,
  /^art\/human\/C(?:[1-9]|10)\.webp$/,
  /^art\/hb\/(?:[CP](?:[1-9]|10)|hair)\.webp$/,
  /^art\/p\/(?:DG|G|P)\d+_\d+\.webp$/,
  /^art\/heads\/(?:man|woman)\.webp$/,
  /^art\/painted-(?:fitted|standard)-heads\//,
  /^art\/painted\/(?:heads-(?:man|woman)|(?:body|doll)-\d+(?:-[a-z]+)?)\.webp$/,
  /^art\/painted-two-body\/tunic-action-head-[01]-0\.webp$/,
  /^art\/mount\/horse\.webp$/,
];

function isRetiredArt(file) {
  const url = file.replaceAll('\\','/');
  return retired.some(pattern => pattern.test(url));
}

module.exports = {isRetiredArt};
