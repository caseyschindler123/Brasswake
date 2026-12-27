# Open issues

Keep one entry per unresolved finding. Name the owning guide, affected behavior, evidence and closure check. Remove the entry when verified. Put lasting rules and rationale in the guide. See [the topic index](README.md#current-game-references) for ownership.

## Dungeon entrance copy

[Dungeon guide](world/dungeons.md) · [Entrance menu](../src/game.js) · Checked 2026-12-27

The multiple-choice entrance menu in dungeonEntranceFacts can still promise a keeper’s travel note. Ordinary floors no longer have that pedestal. Direct descent bypasses this menu. Verify the offered choices and the ordinary floor together, then check direct descent and existing story readings. Keep puzzle details private.

## Art reference gaps

The [template register](character-assets/template-recovery.md) owns the remaining recovery gaps. Revisit the relevant entry before the next affected art or fitting change. Preserve the reviewed measurements and confirm each recovered template against the fitted result.

## Stallkeeper sale on narrow phones

[Vendor guide](guides/menus.md) · [Existing stall](../src/interface/menu_market.js) · Reproduced 2026-12-27

In the isolated 390 × 720 WebKit preview, select two hides under Sell. The Review sale label overflows the final button while the quantity actions are visible. In the same example the 844 × 390 and 1280 × 800 Chromium captures fit. The component preview uses sample data. Confirm the actual NPC route and physical device behavior before changing the menu. Preserve the existing layout pending a separate decision. Verify all five actions remain readable, reachable and aligned.

## Decision log

- 2026-12-27. Record the narrow sale control finding separately from any future menu changes.

- 2026-12-27. Keep unresolved work visible across workspace retirement. Use the owning guide for accepted limitations and deliberately deferred features.
