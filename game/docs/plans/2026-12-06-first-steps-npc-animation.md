# First Steps NPC combat animation

Completed and published December 7, 2026 UTC. [First Steps release record](../RELEASE_HISTORY.md#first-steps)

- Keep the 24 students' appearance indices independent of the retired fighter sheet. Preserve the three students per dojo, named portraits, tournament indices and guide progression.
- Play ambient and scored exchanges with the human attack and reaction frames. Choose world facing before projecting the scene, keep the actors' ground positions fixed, and let the existing body and equipment frames supply the weight shift. Use the guard action as a closing salute. The human asset bank has no bow.
- Use `playSparStrike(attacker, defender, action, onLand)` for timed exchanges. The returned function cancels contact and clears poses owned by that exchange. Use `pauseSparring(boolean)` to suspend the ambient pair during a lesson. `strike` remains available to existing callers.
- Remove the legacy packaged atlas and its current build references. The earlier standalone character studies and baseline art reports remain historical references. The SQL and Arrival changes supply the updated Odalys and Marigold cues in the combined build.

## Review

Check both attackers and all eight headings, distinct painted attack phases, contact and recovery, cancellation, and drawing order over the training mats. Review Tallyport and Haverly on phone and desktop. During integration, repeat the ship and Odalys scenes and check the teaching bout's contact and ambient pause. Check that the legacy atlas stays absent from the packaged game.

Chromium passed the dojo exercise at 390 × 720 and 1280 × 800. The exercise visited all eight halls, checked all world headings and sampled rendered attack frames. It also checked single contact, cancellation and mats below fighters. The baseline comparison matched all 37 former fighter identities, portraits and appearance records. The packaged game excludes the fighter atlas. Haverly's foreground wall partly obscures one student's feet from the entry position. Phone evidence is from browser emulation.
