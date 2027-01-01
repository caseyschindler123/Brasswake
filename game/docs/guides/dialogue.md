# Write and review dialogue and scripted scenes

[All guides](README.md) · [Playable dialogue](../story/pilgrimage.md#dialogue) · [NPCs](npcs.md) · [Quests](quests.md) · [Release evidence](../05_CODING_WORKFLOW.md#dialogue-review)

## Choose a starting point

Read the [writing rules](../04_WRITING_STYLE.md), [examples](../WRITING_EXAMPLES.md), [speaker briefs](../CHARACTER_PERSONALITIES.md) and [story bible](../STORY_BIBLE.md). Trace the [playable route](../pilgrimage/README.md#checking-a-playable-scene) and what the speaker witnessed on this visit. Give each new named speaker a brief. Use the current game to resolve differences between the manuscript and the screen.

| Player experience | Shipped example | What to preserve |
| --- | --- | --- |
| Read a fixed exchange | Crossing M-01 in [scene assembly](../../src/pilgrimage_campaign_scenes.js), [arrival](../../src/story/prologue.js) and [spoken lines](../../src/pilgrimage_campaign_text.js) | Show the scripted reply once under **You**. Reading advances the passage. |
| Choose a route | Tallyport landing in the [campaign](../../src/pilgrimage_campaign.js) | Present the question with its answers. Save the selected answer once. A tap to read cannot choose. |
| Meet someone, trade or return | [Town dialogue](../../src/town_dialogue.js), [campaign contacts](../../src/pilgrimage_campaign_towns.js), [conversation menu](../../src/interface/menu_dialogue.js) and [town jobs](../../src/town_quests.js) | Identify the speaker and the correct greeting, refusal, retry or return. Keep costs and confirmations separate. |
| Watch or interrupt a scene | [Ilva text](../../src/story/ilva_text.js), [Ilva sequence](../../src/story/ilva_story.js), [stage](../../src/story/pilgrimage_stage.js) and [performance](../../src/story/pilgrimage_performance.js) | Match visible action to words. Preserve the saved position, skip rules, reduced motion and return route. |

Proceed with routine writing. Before introducing consequential lore, changing an established personality or resolving a genuinely ambiguous narrative or template choice, check Casey’s existing decisions. If still open, ask Casey one specific question describing the player-visible difference. Hold the affected writing and publication until answered. Keep the answer privately and record lasting canon in its owner. Continue independent work.

## Worked example

At the Tallyport landing Bram welcomes the player. At `line:143`, Tamsin offers to show the player around on the way to Odalys. Show both replies with the offer. The [same wording](../STORY_BIBLE.md#characters-and-continuity) applies to both appearances of Tamsin. In the second reply, “her” refers to Odalys.

- **Show me around** saves `together`. Tamsin offers to stop on request. Begin the walk when their reply finishes.
- **I’ll meet her there** saves `alone`. Tamsin stays with the ship. Direct the player to Odalys.

A tap to read cannot choose. Save the answer under `choice:walk` once and advance to `line:reply-walk-<answer>`. Returning before the handoff restores that reply. Recheck owner, revision and cursor on every tap. An old save from the removed preliminary question goes straight to the walk choice.

In M-07, Hesper’s “I don’t know yet” and the player’s question about control form a fixed exchange. Reading it leaves the player with Odalys. The next query, tipping the block and stopping it are separate actions. Finishing the scene starts The Pilgrimage automatically. Keep optional guidance separate from that permanent result.

## Template

```text
[ ] Scene <ID and playable source> / shipped example <file and interaction> / purpose <what changes for the player>
[ ] Speaker <brief, relationship, knowledge and limits> / entry <prerequisites, route, prior line and visible action>
[ ] Script <assembled words, substitutions, fixed replies, real choices, consequences and next action>
[ ] Branches <early, alternate, refusal, defer, repeat, interruption, resume and deliberate exclusions>
[ ] State <owner, saved cursor, one-time effects, skip and reduced motion> / authority <routine or confirmed>
[ ] Independent reader <separate agent, revision, findings, corrections and final verdict>
[ ] Play <actions, routes, profiles, results and gaps> / coverage <new register entry>
```

## Verification

1. Read the complete exchange aloud in play order with real substitutions. Use ordinary connected speech, answer the preceding line and show personality through choices. Remove written jokes and decorative phrasing. Verify numbers, task instructions and physical events against what the player sees. Keep the shared conversation panel, portrait, readable scroll cue and reachable replies.
2. Assign a **different agent** who wrote none of the change to read the final script independently. Give them the revision, examples, speaker briefs, route prerequisites and assembled scenes, including alternate and interrupted paths. Ask them to report what the player knows, can choose and sees next, with specific findings on naturalness, voice, continuity and consent. Have the writer repair issues and the independent agent reread the affected exchange. Hold publication for missing review, open findings or a changed revision. Preserve the actual review and identities privately.
3. Extend the [writing checks](../../qa/rules/writing.test.cjs) for changed behavior. Prove a bad input fails. Play the affected conversation in the game before release. Use the [dialogue consent journey](../../qa/journey/dialogue.cjs) for the landing and M-07. From `game/` on a current managed build run `npm run play -- phone-webkit dialogue-consent` and `npm run play -- desktop-chromium dialogue-consent`. These exercise different choices from a prepared state. For other scenes use the relevant journey or add one. Inspect 390 × 720 and desktop, touch and keyboard, Back or Return later, reload and repeated taps. Check the normal entry path when prerequisites, teaching or progression change.
4. Record scope, outcomes and gaps in [story coverage](../STORY_COVERAGE.md). Complete the [review record](../05_CODING_WORKFLOW.md#dialogue-review). The release owner compares the final diff, independent report and play evidence before publication. A passing test cannot establish voice or authenticity.

## Decision log

- 2027-01-01. Use the landing to test real choices and M-07 for fixed speech and separate lesson actions.

- 2026-12-27. Require independent reading, player verification and a current review before releasing dialogue or scripted scenes. Keep narrative decisions with Casey when authority is unclear.
