# Shallow-draft riverboat

Planned for the combined Eightfold release. Complex because the same physical boundary governs route planning, manual helming, recovery from old saves and paid fishing. Start at the surveyed delta and sandbar source `21e98f3a4157658394d47a1c426bdfda42c40635`.

## Rules

- The 6.15 × 1.89 m shallow-draft riverboat holds 100 kg of exact-mass cargo. The [boat purchase and charter plan](2026-12-08-starter-skiff-charter.md#shop-and-terms) records the combined release prices. Inland drift is 0.42 tiles per second, guided by the downstream survey tangent. Active riverboat speed is 3.8 tiles per second in rivers and 3.4 in open water versus the current 4.4 sea-boat speed.
- Waterways with river current require this class. Central Lake, accessible sea water and the lower tidal estuaries keep their existing hulls. Set restrictions from the inland river survey rather than the colour, bank decoration or fish profile. Apply the restriction to the tapered moving hull, including its bow and stern.
- A sea hull meeting the river threshold stops at the last valid position and shows “Your hull touches bottom.” Holding a direction produces one notice per attempt. The confirmed launch or safe visible berth remains a valid recovery destination for historical hulls stranded by the new rule.
- Drop and raise anchor using the ordinary boat controls. Anchor position and choice belong to the particular hull. An unanchored riverboat can drift during the bite wait. The tap reserves the original validated water and boat ID once. Passive drift leaves the reserved cast, bait, catch and settlement destination intact. Modal pause and reload never advance drift for elapsed offline time.
- Establish the silhouette with a low freeboard, broad flat working floor, squared shallow stern, forward upturned sheer, side-set oarlocks and a full continuous painted rail. Follow the approved skiff's materials, original standalone hull views and exact-pixel foreground masks. Submit a native directional proof for Casey’s art review before scaling the new silhouette across the full set.

Casey selected **Use this riverboat** after inspecting the native 390 × 720 Four Fords proof. The reviewed heading 0 master is `b87a920b627f8c8e493d9a770eb9d60c2018c54f7ad03bf1fde297935173b084`. The other bearings use the same shallow hull, continuous green strake, original harbour timber and exact-pixel foreground masks. The source and mask for the two original proof bearings are byte-identical after packing.

## Tallyport return audit

The `f6d741a9` economy voyage found that a valid water tap at (985, 2129) could stall after river current carried the boat away from the centre of its starting tile at (990, 2128). The tap reached the canvas and set a path. The helm had chosen a different bearing from the one tested by the route. Use the physical position to check the first leg and retain each leg's checked bearing throughout the move.

The stall reproduced on desktop before the fix. All eight native retests passed with the fix, including the same fractional starting position that had stalled. A complete desktop voyage from the harbour to the upper river and back retained the 972 g Grayling used in the return fixture. The dock transaction moved it from the original boat to the pack and paid its locked quote of 135 gold at the Tallyport fish market.

## Verification

1. Verify the new hull, price, capacity, correct sea and lake permissions of existing hulls, both sides of three actual mouth thresholds and a full upstream and downstream route through each river. Exercise ordinary shoreline landings and purchase berths with the surveyed deltas and sandbars installed.
2. Measure natural drift and powered speed. Show that each anchored hull stays in place during casting and reopens with the same anchor state, owner, chart identity and cargo. Reopen a historic sea hull parked inside the new river restriction with a legal wet position and the same cargo. Preserve reserved fishing receipts, other characters and world scopes.
3. Test purchase, load and unload, sale, native boating feedback and anchored and drifting fishing in Chromium desktop and WebKit at 390 × 720. Open the accepted directional in-game art at both viewports. Retain exact tested source, receipts and release dependencies in the local queue.

## Local verification

- The candidate layered on `ff121fe0619f93f23f917cb6ad1576e6be188785` has paired launch and return berths for all four hulls at each coastal seller and the lake launch. All surveyed river legs pass both ways for the riverboat. Tallyport’s continuous river route has 119 nodes each way. Real lake transitions exist at all three reaches, and the other hulls stop at the surveyed river boundary.
- Chromium desktop steering demonstrated the offshore hull can approach the threshold in Kell, Haverly and Four Fords, receive one grounding notice, and reverse away with its same hold. An old offshore hull inside the restricted Haverly reach recovered to a legal berth and reopened with its original ID and 24,000 mg of cargo.
- A native purchase, holding at the pier, release into the current, anchor and reopen passed on desktop and the 390 × 720 WebKit profile. The desktop dock loaded three coins, unloaded one and sold a locally prepared salvage oyster at its recorded price. Actual taps reserved the same paid cast throughout the observation window at anchor on desktop and while drifting on WebKit.
- All eight packed directions were exercised in the phone scene. The exact-pixel empty composition produced zero pixel differences across all eight master and foreground pairs. The later ripple and estuary render was also opened in both browser profiles on the immutable water preview.
- The packaged `c86206f1e1d603778385e07784d1d2993217dca3` has the same Git tree as the combined riverboat source `37be8a13e67c95f9339a369fdbf0e4067f887580`. The world owner verified native helm trips from the river to the sea and back at all three mouths. An exact 390 × 720 WebKit measurement confirmed 4.40 tiles per second for the skiff and 3.40 for the riverboat on the same sea course, plus 3.80 for the riverboat on the upstream reach. The desktop and phone screenshots also show the revised broken caps fading into calm river water and the wave texture and colour blending at the three estuaries.
- The exact WebKit replay stopped the offshore hull with a single grounding notice at each threshold, reversed into legal water, and reopened a historical hull with its 24,000 mg hold intact. The skiff landed and reboarded on the new sandbars at Kell, Haverly and Tallyport.
