# Nursery employment and rural earnings

**Complex · Published 22 December 2026 UTC · [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods)**

On the integrated source at `60f7756a`, both nursery jobs could mature while a rank-95 character was idle. A two-hour replay with immediate prompts paid 2,040 gold per productive hour across the nursery roles. Adding one genuine master town order in the walking replay raised the combined rate to 2,440. The base allowed all three jobs to be active together.

## Terms

- The nursery provides 25-gold apprentice work in farming and taming during the first session. The character can hold one paid nursery job or one town order. The town desk remains the route to rank-based contract terms. Nursery jobs can be cancelled.
- Each nursery stage requires local walking credited to the character who accepted the job. Waiting, sleeping, changing characters, and visiting another region do not fulfill that requirement. Walking credited toward the nursery stage also cannot count toward another paid order.
- In-progress nursery jobs in existing saves keep their rank, stage, season and wage. Where both roles are already in progress, the earlier job resumes first. A town order already accepted continues first. A legacy stage with no saved walking credit requires fresh walking.
- Nursery wages use the same household buyer purse as crop deliveries and training premiums. A previously accepted wage above the ceiling consumes the full purse for the period. A documented crop reserved by an order still settles once. Hand-cared crops receive a higher local delivery premium within the existing purse. Staffed and irrigated rates stay the same.

## Verification

The revised two-hour replay gives no idle pay. The walking case pays the master order the same 800 gold, then lets the character earn 425 gold through separate apprentice shifts. The replay uses minute steps and immediate prompts. It compares contention and wages, without simulating approach and SQL time or ordinary commodity sales.

The annual operating replay covers three weather and SQL seeds and includes travel, feed, seed, paid labor and rent. In gold per productive hour, the active farmer rises from 1,031.9 to 1,156.8 and the active tamer remains at 1,163.5. The passive garden remains at 60.6, staffed farm at 82.3, and irrigated estate at 248.5. Staffed and active mixed routes earn 835.6 and 1,039.8. After charging startup capital, the active farmer earns 1,074.8 and the active tamer 1,156.8. These prepared schedules measure operating rates. Employer wages are excluded from the annual replay.

Focused verification covers idle time, another character or region, competing jobs, saved legacy terms, replayed completion, the shared buyer purse, the native nursery screen and the native order desk. Final integrated and hosted verification belongs to the coordinator.
