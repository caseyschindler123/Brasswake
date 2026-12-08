# Ambient dojo partner contact

Released December 8, 2026 with the [progression and human combat batch](../RELEASE_HISTORY.md#level-based-progression-and-illustrated-human-combat).

## Gameplay

The ambient partners in all eight dojos used to stand three tiles apart and swing into the open floor. They now face each other on adjacent ring tiles and alternate controlled, unarmed jabs. The roster selects a clear alternate pair of ring cells if the player occupies a preferred cell.

The drill uses the existing painted thrust and hit poses. The jab reaches the defender on zero-based thrust frame 3, when the hit pose starts. The arm retracts as the pair returns to guard. The visual shift follows the attack and recoil while both blocking cells stay occupied. Scripted lessons, spectated bouts and player challenges use their existing actions.

## Local verification

The browser regression checks both attack directions in all eight halls. It measures the rendered upper-body separation at windup, contact and recovery and checks the contact and recoil frames, facing and floor occupancy. Portrait Chromium, landscape WebKit and desktop captures of Clara and Ambrose in Haverly corroborated the contact and retraction. Haverly's normal joystick route from the street to the study and back was also replayed. Physical phone behavior remains unverified.

[Gameplay](../02_GAMEPLAY.md) · [Character motion](../character-assets/motion.md)
