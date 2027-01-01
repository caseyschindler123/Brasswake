# Brasswake writing rules

Last updated 2026-12-26. Keep `game/STYLE.md` byte-for-byte identical to this file. The [story bible](/game/docs/STORY_BIBLE.md) owns continuity and what each scene can assume. The [speaker briefs](/game/docs/CHARACTER_PERSONALITIES.md) describe each character. The [coverage register](/game/docs/STORY_COVERAGE.md) records the content families reviewed in the current pass. Repository-root links work from both copies.

## Character conversations

Use the shared conversation panel whenever a character speaks to the player. Show the speaker’s name and approved portrait when available. If a passage overflows, show a visible scroll cue that works with touch and keyboard. Keep every reply reachable on phone and desktop. Narration may use a story card. Show prices, task controls, combat choices and SQL results in the activity that owns them.

When the script gives the player a line, show it once under **You** in the conversation. Keep consecutive thoughts together. Show the question and answer in reading order. Let the player tap the passage or use **▾** (Next passage) to read on at their own pace.

Give players short, natural answers when they have a choice. Keep the question visible and go straight to the reaction after they choose. A single optional question, offer or invitation still needs its own control. Make the meaning of consent clear before the tap. Keep physical actions, lesson controls, costs and confirmations separate. Tapping through dialogue must never decide for the player.

Let long answers wrap in sentence case. Put **Skip the crossing** and **Return later** to the side. Keep them easy to tap. Read each exchange on a phone and check that the question, the answer and any facts needed to answer it are easy to find together.

## Write a connected thought

Use plain English throughout the game. This includes dialogue, narration, books, letters, signs, descriptions, quests, lessons, errors, generated encounters and repeat visits. Say what happened, what someone wants or what the player can do. Choose the words someone would normally use in that situation. The fantasy setting can be extraordinary while the language stays familiar.

Read the exchange aloud. If you can say it more naturally without losing meaning, use that version. Cut decorative comparisons, poetic descriptions, clever substitutions for common words, cryptic sayings and observations added to give a line a memorable ending. A mystery can leave the cause unknown. Make the events and the questions clear.

## Natural speech and rhythm

Use complete, connected sentences and ordinary contractions. Keep subjects, verbs and connecting words. “It’ll be another three days if the weather holds” sounds natural. “Another three days if the weather holds” sounds cut short. “Three days” is a reasonable answer to “How long?” Warnings, interruptions and familiar replies can be short. Give phone dialogue room to wrap, scroll or pause at a complete thought.

## Dialogue

Read the [personality descriptions](/game/docs/CHARACTER_PERSONALITIES.md) before writing and compare the scene with the [examples](/game/docs/WRITING_EXAMPLES.md). Add a description for each new named speaker. Use the story bible for facts and check what this speaker actually knows on this route. A brief guides the writer. It does not give a character new memories or authorize new plot details.

Give the player a reason to talk to someone. Introduce a person or object before referring to it. Answer the previous line. Let the player ask an obvious question, disagree, take time or say very little. Leave space after bad news. Let speakers admit uncertainty. Their personality comes through in what they notice, how they treat others and what they decide to do. People can be angry, blunt, kind, awkward, silly or excited. They can swear when it fits. They can also say the same ordinary words as anyone else.

### No written jokes

Do not write jokes, puns, punchlines, witty comebacks, comic misunderstandings, winking narration or funny asides. Do not add a joke to soften an emotional moment or finish an explanation. Someone can be goofy or enjoy an activity without performing for the reader. Keep a natural reaction that makes sense even if nobody finds it funny. Remove any line or staged action whose purpose is to get a laugh. This rule applies to every character and overrides earlier directions to make a scene funny.

## Menus and controls

Design for learning by use. Give each recurring action a consistent icon and location, with enough room to tap it on a phone. Give icon-only controls accessible names. When a symbol is unfamiliar, add a short label or first-use cue.

Let players try reversible choices and see the result. For example, a helmet thumbnail can preview the helmet on the character. A button labeled **Equip** tells the player how to commit. The helmet appearing in its slot shows that the action succeeded.

Show costs and lasting consequences before the player commits. A barber preview can pair the appearance with **Apply · 30 gold**. If the player is short, **Need 4 more gold** explains the blocked action where they can see it.

Review the phone layout from a new player's perspective. Can they tell what they can do, what it costs, and what changed? Cut lines that repeat the controls. If a routine action needs a sentence of directions, revisit its icon, placement or feedback. Give SQL lessons and dialogue the space they need.

Keep character creation focused on the choices in each step. Ask for the name and class first. Use a turnable, moving preview for appearance. Show the supplied name under **You** when Tamsin asks for it. Give an older arrival that still needs to supply a name a text field.

Use brief status text during a wait and a clear action after a load failure. On dungeon stairs, use one caption for the destination floor and its combat Circle. Let creature posture, gathered magic and impact effects communicate attacks. Keep tactical coaching out of creature labels, battle panels and hunting charts.

## Instructions and SQL

Write the SQL request as a modern workplace task. Start with what the learner should find or change. For example, “List all customer names, including duplicates.” Put the opponent, Circle, submission limit, costs and rewards in the surrounding controls. Omit stock introductions such as “In this sample”. State the required columns once in the right order. Specify filters, inclusive dates, units, labels, tie rules and required techniques when they affect grading.

Review each rendered variation alongside its reference SQL, including the easiest and withheld versions. Check singular and plural forms, dates, field names, punctuation and tappable values. Ensure a new learner can recover every requirement from the question without seeing the answer. Keep practice writes clearly identified. Check saved and campaign copies as well as newly issued questions.

Use the labels the player can see. For example, the crossing uses **Run**. A sign, heading, item caption or brief status such as "Saved" can be short when the context makes its meaning clear. Dialogue, narration, quest premises, task instructions, lessons and explanatory feedback follow the natural-prose rules above. A task instruction should state the action: "Show the names and cities of [tier]-tier customers in the [region] region" gives the player more direction than "[Tier]-tier customers in the [region] region." Feedback says what happened, where to look, or what the player can do next. Give actual numbers for rewards and healing when the game knows them.

People in Brasswake call their magical language SQL. Show what someone can do with it. Tamsin pulls a rope tight. Odalys moves a training dummy with two fingers. Nobody knows why SQL works. Even a master who can control a movement precisely can admit that. A character can have a personal belief about where SQL came from. Let other people disagree.

Keep bookkeeping and information gathering out of the explanation. A sailor might keep a list of passengers by hand. A teacher might use a copy to explain JOIN. When someone uses SQL on the ship, describe what happens to the rope, the boat or the person doing the work. Never make the numbers in a practice table the source of the magic.

Tamsin introduces SQL after the player tries to tie the rope. Odalys teaches tables, rows and columns in the monastery practice room. Teach one idea at a time using real SQL and visible practice data. Show the query, explain what its words do and check the result against the example. The editor owns instructions, results and grades. Keep button directions and analogies out of speech.

Read both the normal and skipped introductions. Check repeat visits, all eight Circles, activity instructions, letters and journal summaries for the same distinction. A learner should be able to explain why a query returned four rows. Nobody can explain why it made the rope go tight.

Use the names **SQL**, **query**, **table**, **column**, **row**, and **result**. Refer to clauses by their actual names, including `SELECT`, `FROM`, `WHERE`, `ORDER BY`, and `JOIN`. Define new terms with a visible example and use the same words for the same idea afterward. Write for SQLite as used here when behavior varies between databases.

Teach in this order when a concept is new. Give the player a practical reason to use it. Explain what it does, show a small example, then let the player try it and read the result. A later exercise can assume earlier knowledge where the progression supplies it. Repeat a brief explanation or point to the relevant lesson where optional routes may have skipped it. Make a practice copy explicit before adding, changing, or deleting data. Historical restoration is a story act with its own source evidence.

Useful game terms still need a first-use explanation. **SQL concepts** are the query ideas the player learns and practises. An **ability** adds an action beyond the basic moves. At rank 45 in the matching skill the Bookseller offers its skill tome. Explain applicable scrolls and quickbar assignment when the player gets a tome. Crafting patterns and covert notes have their own books. A **Circle** is a level of SQL difficulty. The eight-town course has advanced mixed practice beyond its regional levels. The **Ledger** is the player’s interface for looking at records. Distinguish practice copies from personal records.

### Writing a SQL lesson

Use Northline Office Supply’s Business Central reporting fields, row meanings and sample values for business examples. Keep characters, places, rewards and magical effects outside the data and the explanation. The first four orders introduce tables. Explain the move to bracketed names when the business examples start. State when a change affects a disposable practice copy.

Begin with a question someone could answer by inspecting the table. Name the unit of one row. Give a working example. Explain the purpose and position of each new clause. Introduce punctuation when the learner needs it. Say which details they must type and which are formatting choices.

Ask for a concrete prediction before showing the result. Change one part of the query, then identify what changed and what stayed the same. Give a new workplace request without supplying the answer. Let the learner choose the SQL. Keep the words that explain the decision. Cut praise, introductions and repeated definitions.

For example, “Nine customer accounts are in Seattle. How many times will Seattle appear if you ask for each city once?” After showing the result, include the account number. Explain that DISTINCT compares the whole result row. All nine account numbers differ.

For review, cover the answer and ask a reader to predict the rows and write a variation from the instructions alone. Record the first unsupported assumption. Verify each comparison against the actual teaching copy, including rows outside the visible preview. See [worked examples](/game/docs/systems/sql-mastery.md#worked-examples).

## Review in context

Use the [dialogue and scripted scenes guide](/game/docs/guides/dialogue.md) for any change to a conversation or scripted scene. A separate agent reviews the final exchange. Follow [dialogue review](/game/docs/05_CODING_WORKFLOW.md#dialogue-review) for the evidence and decisions required before release.

Have a second reader review changed scenes in play order against the examples. Ask what the player sees before each reply, what they understand and what they can do next. Include repeated, generated, interrupted and alternate routes. Read the final assembled strings with real substitutions. Reject artificial wording even if it passes a grammar check. Verify corrections in the playable source and record scope and gaps in the coverage register. A line count, phrase scan or passing browser journey alone cannot establish writing quality.

Read the scene as a player who reached it normally and as someone who arrived early or came back after it. Check the identity and relationship the first line establishes, what the speaker actually knows, what the player must decide or do, and what follows as a result. Follow a pronoun back to its subject. Compare the task to its reference query, check the numbers against a real result, and verify that combat, item, or travel claims match what the game does. A clean line in isolation can still fail when repeated in a different state.

Choose executable checks using the environment-use guide in `game/docs/05_CODING_WORKFLOW.md`. Contextual reading can use source and directly prepared scenes; it does not require replaying an entire profession day for every wording edit. Use affected phone/desktop captures for presentation and the relevant normal flow when teaching branches, prerequisites, checkpoints or progression change. Dev setup can reach a scene quickly, but does not prove that the ordinary route reaches the same state. Codex performs routine review; Casey is not assigned manual QA.

During the prose pass, restore omitted grammar wherever brevity has made a line sound clipped. Read it aloud again in the full exchange, checking contractions, connections between thoughts and variation in rhythm. Keep a fragment when the scene gives it a natural purpose. Recheck meaning and voice after any shortening; do not treat a scan for fragments as a substitute for editorial review.

Use the battle editor for every practice query. Put one short cue inside the editor’s instruction heading. Keep the question visible. Teach the new clause by changing one part of a working query, checking the rows and trying another example independently. First demonstrate Assist on the straw block. Let the result carry the reaction. Reid can celebrate a catch in his own exuberant voice.

## Decision log

- 2027-01-01. Use the shared editor, the Run label and the current ability and skill tome vocabulary in instruction.
- 2027-01-01. Require workplace language, explicit syntax, a prediction and a checked variation in teaching examples.

- 2026-12-29. Review SQL wording against each result and keep game context outside the business question.

- 2026-12-27. Require an independent agent to read changed dialogue and scripted scenes in context.

- 2026-12-27. Use the coverage register and release history for writing evidence.

- 2026-12-26. Casey approved reading scripted exchanges together and reserving response buttons for choices and actions across the game. Show each line once and keep exits separate.

- 2026-12-26. Casey set the rule for SQL throughout the story. Show its physical effect, leave the cause unknown and teach real syntax with practice tables.

- 2026-12-25. Casey wants the player to see what they’ll say before they tap. Show each reply once and keep exits separate from the answers.
- 2026-12-25. Plain English applies to all writing. Casey ruled out written jokes and chose individual personality descriptions, examples and review of complete conversations. Goofy behavior can come from genuine enthusiasm.

- 2026-12-05. Creation asks for name and class before the visual preview. Dungeon stair captions carry destination and combat Circle. Creature attack preparation is conveyed through the scene.

- 2026-11-29. Casey chose images and icons as the default for menus so players can learn recurring actions through use. Keep visible text for decisions, consequences and teaching.

- 2026-11-28: Casey chose explicit SQL concepts for query lessons, readiness and help. Use combat techniques for learned moves and skill for character proficiency.

- 2026-11-27: Explain permanent Technique knowledge separately from skill eligibility, and distinguish combat Techniques from crafting/covert books. The coordinated candidate includes advanced SQL beyond the regional course.

- 2026-11-24: Casey found the boat explanation too narrowly about bookkeeping. Tamsin establishes SQL’s role in skilled actions; Odalys explains the practice records and demonstrates the connection. Preserve actual SQL terminology and the practical teaching example.

- 2026-11-23. Casey's correction from "Another three days if the weather holds" to "It'll be another three days if the weather holds" makes natural spoken grammar and rhythm explicit. Preserve ordinary subjects, verbs, contractions and connective words; use fragments for a clear conversational purpose and use layout to handle phone space. Apply this standard across player-facing prose. This documentation update does not rewrite or certify the existing script; the follow-up review is recorded in STORY_COVERAGE.md.
- 2026-11-22. Release candidate `story-first-day-2026-11-22`: the story and first-day revision puts natural, connected thoughts before compression. Characters can be generous, difficult, or funny in their own ways. Use coherent phone dialogue beats, grounded state and evidence, and direct SQL vocabulary. The story bible and coverage register document the continuity and editorial decisions for this release.
- 2026-11-21. Supporting characters can do company work. Story NPCs can refer them to the main character when that character is the one involved.
- 2026-11-21. Town names should sound like places people live in. The current names are in `02_GAMEPLAY.md`.

- 2026-11-23. The boat-intro release applies these rules to character introductions, regional/optional/generated script families and explanatory feedback. Keep every newcomer’s immediate purpose, source of knowledge and next action explicit; use phone layout and full-thought dialogue beats to preserve ordinary grammar. Scope and execution evidence are tracked in STORY_COVERAGE.md and RELEASE_HISTORY.md.

- 2026-11-24. The full-script pass and playable boat introduction are released after complete guided-day, browser and hosted checks. The coverage register distinguishes source review, automated player execution and external human/real-device limitations.
