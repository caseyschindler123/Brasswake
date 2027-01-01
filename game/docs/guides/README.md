# Choose the existing template first

[Development](../DEVELOPMENT.md) · [Source map](../MODULES.md) · [Current rules](../README.md#current-game-references) · [Release](../RELEASE.md)

## Before building or deploying

1. Describe the player action, data owner and result. Look up the closest **shipped example** below. Inspect the implementation, its caller, the owning guide and checks. A template can be an existing page, data row, fitting record or tested interaction.
2. If one fits, reuse it. Record the file, example and reason in the handoff. Keep existing layouts and behavior unless Casey asks to change them. For a mixed feature, select each applicable pattern separately.
3. **Ask Casey if the choice remains unclear.** This includes two plausible templates, no matching template, or a change that would require a new design. Ask one concrete question showing how the choices differ for the player. Hold the affected implementation and deployment until answered. Continue independent work. Keep the decision with the private project record and carry any lasting rule into the owning guide.
4. At release intake, compare the recorded choice with the actual integrated change. Reuse a clear decision. Resolve missing context by inspecting the game first. If ambiguity remains, ask Casey before review or publication. A failed check never authorizes a redesign.

## Start from a working example

| Task | Existing example | What to carry forward |
| --- | --- | --- |
| [Menus and vendors](menus.md) | Stallkeeper, travelling merchant, Offer | Page family, list, tabs, guards and receipts |
| [Equipment](equipment.md) | Steel Longsword and Travelling Robe | Stats, effects, identity, weight and fitting |
| [Dialogue and scripted scenes](dialogue.md) | Tamsin’s walk offer at the Tallyport landing | Voice, knowledge, consent, saved reactions and independent reading |
| [NPCs](npcs.md) | Nell Vesper in the Crystal Archive | Appearance, contact, hours, dialogue and service |
| [Creatures](creatures.md) | Plains Bison | Habitat, group behavior, combat, loot and motion |
| [Buildings](buildings.md) | Harbour Monastery | Footprint, usable doors, levels, stairs and collision |
| [Quests](quests.md) | Secure the landing stage | Actors, choices, saved progress and one-time payment |
| [Assets and animation](assets.md) | Bellwarden Longsword | Registered source, pose, fit, approval and packing |

Run `node game/qa/guides.cjs menus equipment npcs assets` at the repository root to print the matching instructions and reusable checklists. Supply any combination of the eight filenames without extensions. Use the relevant fields in the active task. Keep temporary notes in the [managed plan](../05_CODING_WORKFLOW.md#temporary-plans). The command only prints text.

Start a retail vendor with the [stallkeeper](menus.md#worked-example), even if the seller travels or has a single item. Stock, prices and services belong to the vendor. Keep the shared Buy, Sell and Services controls for the actions that seller supports. Inspect equipment from Buy and return to that counter after review. Keep purpose-built screens for treatment, stabling and the household market.

## Verify and hand off

Include `dialogue` for any scripted speech, scene or changed choice, including work inside another feature. Apply [independent review](../05_CODING_WORKFLOW.md#dialogue-review) before handoff and verify it again on the integrated revision.

Run the [required checks](../05_CODING_WORKFLOW.md#scope-based-criteria). Compare the control and the new case in the actual game. Record any changed assumptions, accepted differences, negative cases and device limits. The [example tests](../../qa/system/guides.test.cjs) protect reference behavior. They cannot decide which player experience Casey intended.

The [release review](../05_CODING_WORKFLOW.md#documentation-before-publication) records choices for production changes. Keep rules in the linked system guides. Update the worked example, check and [catalog validator](../../qa/guides.cjs) together when a template changes.

## Decision log

- 2027-01-01. Use Monastery for the public venue and keep the existing building and lesson identifiers.

- 2027-01-01. Use the Tallyport landing choice to illustrate a saved answer and a resumable reaction.

- 2026-12-29. Choose the shared retail counter by action, including for travelling sellers and equipment inspection.

- 2026-12-27. Include dialogue across features and require a separate reader.

- 2026-12-27. Reuse shipped patterns for development and publication. Ask Casey only when the template choice remains ambiguous.
