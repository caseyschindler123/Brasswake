// Game-relative paths of artwork superseded by the reviewed painted actors.
// Keep licenses, named illustrations and the equipment icon atlas available.
const retired = [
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
