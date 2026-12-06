# First Steps world placement and collision

Status: Local implementation for the coordinated First Steps release.

## Scope

Use the projected tile center when checking surveyed foundations against the player’s feet. Keep each surveyed wall, door opening and angled recess in its existing outline. Check the Haverly bank wall from the street and walk through the registered door in both directions.

Place Odalys on Quay Street near the guildhall. Keep her outdoor chapter-master key `1.0` and her indoor `odalys` interaction. Keep one presentation active while the dojo is occupied. Show her indoor nameplate while the player is nearby, including after the normal label timeout.

Label Haverly’s bank Wool Bank. Identify bank service on the public signs and chart while retaining the other towns’ Counting House names and existing destination and venue keys.

## Verification

- Passed 37 focused movement, estate, town-plan, architecture and First Day unit checks.
- Passed native walking against Wool Bank’s wall and through its doorway in both directions. Passed opening practice from Odalys’s persistent nameplate. Reviewed the Quay Street, dojo, wall and doorway captures in Chromium at 390 × 720 and 1280 × 800.
- Passed the existing eight-town audit of 189 entrances and the Kell stairs in phone and desktop Chromium. A surface placement scan found a clear adjacent approach for the stationary chapter and service actors it checked.
- Passed the phone Chromium checks for Haverly’s walk-in landmarks, displaced saved-house recovery and dojo practice re-entry.

The phone captures use a browser viewport. Physical devices and the complete integrated first day remain outside this local verification.

The Coordinator owns the integrated playthrough and release verification.
