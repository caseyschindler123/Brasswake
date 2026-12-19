'use strict';
const legacy=/^art\/(?:character-poses|human-actions|human|mount|painted(?:-cuts|-identities|-release|-two-body)?|paintedgear|fishing\/(?:actions|rod-pilot))(?:\/|$)/;
const characterAsset=p=>!legacy.test(p);
module.exports={characterAsset};
