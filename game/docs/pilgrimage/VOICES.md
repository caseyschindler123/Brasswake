# Pilgrimage town dialogue

Pilgrimage manuscript. See the [writing guide](../04_WRITING_STYLE.md) for the plain English standard. [Main story](MAIN.md) owns private plot beats and personal scenes. [Tournaments](ARENAS.md) owns registration, results, eligibility and practice.

### V-00 — Reading the scenes

- Talk opens the named exchange. Only the player lines shown as choices are selectable. A reply under a choice plays once and returns to the contact, unless it opens an existing service or advances a job. **Leave** closes any exchange. Paired speakers appear together for their exchanges. If one is absent, offer the initiating speaker’s neutral line or “Can I help you with anything while we wait?” and keep the exchange for another time. Job and service controls remain available independently at every contact, with a substitute clerk while a teacher is in the ring.
- An ordinary first greeting works in any arrival order and on any character. On a known repeat, use the contact’s return line where supplied. A callback to a particular exchange requires that this character finished it. If no return line applies, repeat the ordinary greeting. Never infer an encounter from time, a location, a sibling character’s progress or a mark.
- After M-07 the outer introduction must actually name the main for any letter greeting by a resident, including Calloway, Mikel, Marrow and Asa. A private disclosure to a master does not change the introduction or permit the master to share it. No other resident opens the master’s sealed account. A letter with the player’s name withheld leads to an ordinary welcome. A resident who received only a named visitor briefing from the letter’s recipient can welcome that visitor by name. A later public result or personal introduction lets the recipient use the main character’s name, while the letter’s subject still stays private unless the main character has authorized that link. Town rumours use independent local hearsay and address the listener as a stranger. Locals who recognize a pilgrim need a public sighting, introduction or report that identifies the active main character. Where evidence is missing, use the ordinary or explicitly neutral line. Supports get the same service and town work as the main and their own relationship callbacks.
- Spectator scenes occur outside official bouts. Preparation means the speaker has a tournament in view. Result lines require that the speaker saw or heard the specified public result. Date and eligibility questions go to the notice or registration conversation. Tournaments fall on local days 2, 5 and 8 of each ten-day season, with daylight registration until dusk. Daily exhibitions have their own rules. Season or weather lines require the stated local condition. A traveller arriving in another season can pick up wherever they left off.
- Town jobs keep their named contacts, meeting places and two routes from [town work](../../src/town_quests.js), including skill and SQL handling, odds, supplies and existing payments. Job conversations are per character. After accepting, talk to the worker to select either route. A query that doesn’t run stays in the editor. A failed work attempt gets its route’s failure speech and leaves both routes open. Closing the editor keeps the accepted job with no new outcome. Report text requires a saved success and uses the saved route. Claiming pays once. Completed text is ordinary conversation with the giver. If a valid older save resumes without having seen the offer, resume at its current phase. Use the completed return as a neutral acknowledgement where success is known and the precise route is unavailable. The town job’s saved phase still controls whether payment is available. Seasonal dressing leaves both paths available.
- Sleeve linen is personal. Seeing someone sew a strip or asking about one adds no item, record or requirement. The names people share belong to their own journeys.

## Tallyport

### V-01A — A leak by the bench

*Talk to Pim Underhill with Brother Iven at the monastery. Pim catches water in a bowl at the end of the bench.*

**Pim Underhill** “Hi, I’m Pim. Mind the puddle by the bench. The roof’s leaking again, so I borrowed a bowl from the kitchen.”

**Brother Iven** “We need that bowl for lunch, Pim. I’ll bring you a bucket and see if I can fix the leak.”

**Player** “Is there somewhere I can sit?”

**Pim Underhill** “Sure, there’s room beside me. Just watch your coat. It can get caught under the short leg of the bench.”

**Player** “What are you studying, Brother Iven?”

**Brother Iven** “I’m practising with a query that gives me three rows. I’m trying to work out why it kept those three. I used to rush through this part.”

*Once the lesson is recorded and Iven has received the account, offer this private exchange to the named main character in a quiet place.*

**Brother Iven** “Odalys asked me to save you a place to study in private. You can use the bench by the wall.”

**Player** “Did she tell you what happened?”

**Brother Iven** “She told me how to set up the room safely. You can tell me the rest if you want to. I put up a screen for you, but I can take it down if you’d like more light.”

**Player** “Could you leave it up for now?” / **Player** “I’d like a bit more light, thanks.”

*Iven leaves or folds the screen for this visit.*

*Return after the bench conversation.*

**Pim Underhill** “Iven fixed the roof. I’m keeping the bucket here until we’ve had a good rain, just in case.”

### V-01B — The name in the cuff

*Talk to Varrick Stone by the quay outside tournament hours. He props his elbow on a bollard and threads a needle.*

**Varrick Stone** “I’m trying to sew a name inside my sleeve. The wind keeps blowing the thread out of my fingers.”

**Player** “Whose name is it?”

**Varrick Stone** “Nell’s. She was my sister. She’d leave her boots by my bed so I could get to my morning classes. When she died, I made sure she was buried in a pair that fit her.”

*Varrick turns his sleeve over to find the inside seam.*

**Varrick Stone** “When you witness a pilgrimage here, you can sew a strip of cloth inside your sleeve with the name of someone who helped you. This is my second try. I made a mess of the first one.”

**Player** “Want me to hold the thread?”

**Varrick Stone** “Yes, please. Could you hold it near the end? That’s perfect.”

*Return after the player helped around the docks. They may have missed the offer to hold the thread.*

**Varrick Stone** “I finished sewing my sister’s name inside my sleeve. The stitches are much neater this time.”

*Other repeat.*

**Varrick Stone** “Are you waiting for someone? You’ll get a better look at the passengers once the boat turns.”

### V-01C — A seat at the Brass Anchor

*Talk at the Brass Anchor.*

**Brass Anchor Innkeeper** “There’s a free seat by the stove. Would you like to see the menu?”

**Player** “Yes, please.” *Open food service.* / **Player** “Can I sit by the window?”

**Brass Anchor Innkeeper** “Of course. Marr usually sits there, but he hasn’t been in yet.”

*Hearsay topic after a dockworker has mentioned the first lesson in town. The speaker has no confirmed identity. Available to any listener.*

**Player** “What’s everyone talking about down at the docks?”

**Brass Anchor Innkeeper** “I heard a student broke a training dummy with one query. Another fellow said it just fell over. I wasn’t there, so I couldn’t tell you which is true.”

*During Tallyport’s light snowfall.*

**Brass Anchor Innkeeper** “It’s starting to snow. Come on in and warm up by the stove. We hardly ever get snow in Tallyport.”

### V-01D — Secure the landing stage

*Harbour Exchange and Guildhall. Wex Carrow offers the job. Pim Underhill runs landing-stage.*

**Wex Carrow** “I’m Wex Carrow, the harbourmaster. Every time a loaded boat pulls in, one end of the floating dock tips up. I’m worried someone’s going to get hurt. Could you help Pim fix it?”

**Player** “Sure, I’ll help.” / **Player** “I can’t right now.”

*Accept.*

**Wex Carrow** “Thanks. You’ll find Pim Underhill at the Guildhall. He’s got the rope and spare parts you’ll need.”

*Defer or return to Wex while accepted.*

**Wex Carrow** “Pim’s at the Guildhall if you have time to help. I’m sending the heavier boats to another dock for now.”

*Worker menu.*

**Pim Underhill** “Did Wex send you? We need to keep the dock level as the tide changes. We can bolt on another cleat, a metal fitting for tying up boats. Or we can tie the dock to a post on shore.”

**Player** “Let’s bolt on another cleat.” *brace.* / **Player** “I’ll tie the dock to the shore.” *line.*

*Brace failure. The cleat twists against the planks.*

**Pim Underhill** “The bolt’s loose. I’ll take the weight off the rope so we can tighten it.”

*Brace success. Pim pulls hard and the cleat holds.*

**Pim Underhill** “That cleat held when I pulled on it. Let Wex know it’s safe to bring the boats back.”

*Line failure. The line eases around the post.*

**Pim Underhill** “The rope slipped around the post. I’ll hold this end while you untie it.”

*Line success. The quay line takes the strain and the stage settles level.*

**Pim Underhill** “The dock’s staying level now. Tell Wex we’re ready for the boats.”

*Retry menu.*

**Pim Underhill** “I’ve got spare bolts and plenty of rope. Want to try again or do it the other way?”

*Report and claim. Brace.*

**Wex Carrow** “Pim showed me the new cleat. It’s strong enough for our heaviest boats. Thanks for helping him.”

*Report and claim. Line.*

**Wex Carrow** “I watched the last boat come in. That rope you tied to the shore kept the dock level. Thanks for your help.”

*Completed return or neutral report where success is known.*

**Wex Carrow** “The dock’s still level, even when the big boats come in. Thanks again.”


### V-01E — Bosun Marr’s parcels

*Talk to Bosun Marr on the quay when the Marigold is in port. He has two bundles, one tied with tarred cord.*

**Bosun Marr** “I put my lunch and a parcel for the ship down to tie my shoe. Now there’s a gull standing on them, and I’m afraid it’ll tear the paper.”

**Player** “Can I help?”

**Bosun Marr** “Would you stand over there? Thanks, that got the gull’s attention. I can pick these up now.”

*The gull hops away. Marr checks the knots on both bundles.*

**Bosun Marr** “The one with the tarred cord is for the crew. I need to get it aboard soon.”

*Return after helping, when Marr is off shift and the tavern is open.*

**Bosun Marr** “I’m heading to the Brass Anchor. I like to sit by the window so I can keep an eye on the boats.”

*If Wex is setting aside time to watch the next tournament, offer this independent topic.*

**Player** “Does the dock crew get to watch the tournament?”

**Wex Carrow** “We take turns once the boats are tied up. I stand at the back so I can get out quickly if another boat comes in.”

## Brackwater

### V-02A — The sick house window

*Talk to Sister Calloway with Hob Sedge at the monastery. She is mending a window sash. Hob has his elbow on the sill.*

**Sister Calloway** “I’m Sister Calloway. I’m fixing a window from the sick house. Hob’s going to take it back for me when I’m done.”

**Hob Sedge** “The fellow in that room likes to have his window open. The cord broke, so he hasn’t been able to open it himself.”

**Player** “Why does he like it open?”

**Sister Calloway** “He’s been sick for a while. He misses his friends out in the reeds, and they stop to talk to him through the window.”

**Player** “Can I sit here for a while?”

**Hob Sedge** “Sure. Take my seat. I’ll help Sister Calloway with the window.”

*Private variation after Calloway receives the first-lesson letter and recognizes the current main character. Offer this optional subject only with the two alone.*

**Sister Calloway** “We got a letter from Tallyport. Would you like me to show you a quiet place to study?”

**Player** “Yes, please.” / **Player** “I’ll stay here, thanks.”

**Sister Calloway** “There’s a bench under the little window at the far end of the room. You can use it whenever you like.”

*Use the reply only for the first choice. On the second Calloway returns to her work.*

*Return after the window conversation.*

**Hob Sedge** “I got the window back to the sick house safely. I was a bit nervous after I dropped the last one.”

### V-02B — Tad and the frogs

*Talk to Tad Mossop on the boardwalk. During mist, use the alternate opening. He leaves room for people passing.*

**Tad Mossop** “I’m Tad. Are you waiting for the ferry? I’ve been listening to the frogs under the boards.”

*Start here in mist. Otherwise continue from Tad’s introduction.*

**Tad Mossop** “Hear that frog across the channel? It always sounds closer when it’s misty. I’m trying to copy the sound it makes.”

**Player** “Why are you calling to the frogs?”

**Tad Mossop** “I want to see if they’ll answer me. Dad thinks they’ll only answer another frog.”

*When attending the next announced tournament.*

**Player** “Are you entering the tournament?”

**Tad Mossop** “I am. Between fights I’ll be helping my aunt by the rail. She has a bad knee, so I’m finding her a seat where she can see.”

*If Tad beat the player, use this once instead of the witness line.*

**Tad Mossop** “I didn’t get a chance to thank you for the fight. Do you want to sit here for a while?”

*If Tad saw this main character leave after losing to somebody else, offer this once after the result.*

**Tad Mossop** “I saw you leave the ring. My aunt’s moved her basket if you want to come and sit with us.”

*Return after the frog conversation.*

**Tad Mossop** “I can hear the frogs on the other side of the channel now. I had to sit still for quite a while.”

### V-02C — The rail at the Sunken Reed

**Sunken Reed Innkeeper** “You can sit outside by the rail or come in where it’s dry. Would you like something to eat?”

**Player** “Can I see the menu?” *Open food service.* / **Player** “Does the water ever come in?”

**Sunken Reed Innkeeper** “Once it came right over the windowsill. We had to take everyone upstairs until the water went down.”

*Neutral return.*

**Sunken Reed Innkeeper** “There’s a cloth by the door if you need to wipe the mud off your boots.”

### V-02D — Free the stranded punt

*Reedworkers’ Hall and Guildhall. Tam Osk offers the job. Hob Sedge runs stranded-punt.*

**Tam Osk** “I’m Tam Osk. I look after the paths through the reeds. A punt, one of our flat-bottomed boats, is stuck in the mud with people on board. Could you help Hob get them back?”

**Player** “I’ll go find him.” / **Player** “I can’t help right now.”

*Accept or return while accepted.*

**Tam Osk** “Thanks. You’ll find Hob Sedge at the Guildhall. Stick to the boardwalk on your way over.”

*Defer.*

**Tam Osk** “All right. Be careful if you’re going out into the reeds.”

*Worker menu.*

**Hob Sedge** “I’m Hob. Everyone’s safe for now. We can cut a path through the reeds so they can get the boat out. Or we can walk them back along the bank and come back for the boat later.”

**Player** “Let’s clear a channel.” *channel.* / **Player** “I’ll walk the passengers back.” *escort.*

*Channel failure. The hull catches as the punt backs toward the gap.*

**Hob Sedge** “I’ll ask everyone to sit down while we clear that root.”

*Channel success. The punt clears the reeds. Its passengers raise their pole.*

**Hob Sedge** “They can get back to the dock from here. Let Tam know they’re coming in by boat.”

*Escort failure. Mud gives under your heel before the passengers set out.*

**Hob Sedge** “The mud’s too soft there. Come back over here where the ground’s firm and we’ll find another way.”

*Escort success. The last passenger steps onto the boardwalk and checks the basket.*

**Hob Sedge** “Everyone’s back on the boardwalk. Tell Tam we’ll get the boat when the water rises.”

*Retry menu.*

**Hob Sedge** “Everyone’s safe. We’ve got time to try again or switch to the other plan. What do you think?”

*Report and claim. Channel.*

**Tam Osk** “I can see them bringing the boat in now. Thanks for getting them out of there.”

*Report and claim. Escort.*

**Tam Osk** “Everyone’s back. I’ll mark the spot where the boat got stuck so we don’t lose another one. Thanks for helping.”

*Completed return or neutral report where success is known.*

**Tam Osk** “I saw everyone get back safely. Thanks again for going out there.”

## Haverly

### V-03A — An empty bowl

*At the monastery common table, Abbot Fenwright puts down one more bowl than there are people. Sister Rill has the ladle.*

**Abbot Fenwright** “Have a seat. There’s a spare bowl of soup if you’re hungry. I always save some in case anyone’s running late.”

**Sister Rill** “We usually have plenty left over. When did you start putting out an extra bowl?”

**Abbot Fenwright** “Do you remember when Clara’s mother used to sit here knitting while she waited for her husband? One night he came down from the hills after supper and I’d already put the bowls away.”

**Player** “Did he get anything to eat?”

**Abbot Fenwright** “Yes. I found him a cup of soup. He was so cold he could barely hold it.”

**Player** “I can wait until everyone’s here.”

**Sister Rill** “That’s kind of you. Come and sit with me while the abbot serves the soup.”

*Show one beat of the abbot realising he is still standing. He serves Rill first.*

*Neutral repeat at the common table.*

**Abbot Fenwright** “Can I get you some soup? We’ve got plenty today.”

### V-03B — Sela’s spare scarf

*Talk to Sela Marrow at the training hall entrance when no lesson or bout is active. She drapes a plain scarf over the rail.*

**Sela Marrow** “You’re welcome to borrow that scarf. A little girl wore it last week when it turned cold. It’s made from an old sweater sleeve.”

**Player** “Was it your sweater?”

**Sela Marrow** “It was. I caught the sleeve on a nail climbing over a fence. My grandmother showed me how to use the wool to make a scarf.”

*After Sela has awarded Haverly’s mark to this main character, offer on a later visit.*

**Sela Marrow** “Did you hear those children cheering when I gave you your mark? They were right at the back. Next time I’ll make sure they can see.”

*Neutral, including visitors with marks earned elsewhere.*

**Sela Marrow** “If you’re here to watch the tournament, leave a little room for the children at the front, please.”

### V-03C — Clara’s coat

*Talk to Clara Penn near the Wool Market. In spring use both lines. Otherwise use the second.*

**Clara Penn** “I wrapped the first lamb of the spring in my coat to keep it warm. I made the coat myself from the flock’s wool.”

**Clara Penn** “I used to take my pay in wool. These days I only take as much as I need for knitting.”

**Player** “What do you knit?”

**Clara Penn** “Mostly hats for my three nephews. They spend a lot of time outdoors.”

*At the Golden Fleece, independent of Clara’s exchange.*

**Golden Fleece Innkeeper** “There’s room at the table. I’m just finishing a repair on the cook’s coat, then I can take your order.”

**Player** “What’s on the menu?” *Open food service.* / **Player** “Do you do much sewing?”

**Golden Fleece Innkeeper** “Whenever I have time. I’ve just sewn his initials inside the coat so he can tell which one’s his.”

### V-03D — Bring in the fell flock

*Wool Market and Guildhall. Tessaly Roe offers the job. Abbot Fenwright runs fell-flock.*

**Tessaly Roe** “I’m Tessaly. One of my sheep has hurt her leg, and her lambs are still out on the hillside in the wind. I need someone to help the abbot look after them. Can you spare a little time?”

**Player** “I’ll go.” / **Player** “I can’t today.”

*Accept or resume with Tessaly.*

**Tessaly Roe** “You’ll find Abbot Fenwright at the Guildhall. He knows the ewe well. He’s been feeding her apples for years.”

*Defer.*

**Tessaly Roe** “All right. Please shut the gate behind you if you go up the hill.”

*Worker menu.*

**Abbot Fenwright** “I’ve got the ewe in the pen. You can help me put a splint on her leg or bring the lambs down from the hill. They’ll come closer if they can hear her.”

**Player** “I’ll help with the splint.” *ewe.* / **Player** “I’ll bring the lambs in.” *lambs.*

*Ewe failure. The wrap slips when the ewe shifts.*

**Abbot Fenwright** “She’s pulling away. Give her a moment to settle. I’ll hold the cloth for you.”

*Ewe success. The ewe finds her feet with the padded splint in place.*

**Abbot Fenwright** “The splint’s in place. Tell Tessaly I’ll stay with the ewe while the other shepherds bring in the lambs.”

*Lambs failure. The lambs bunch and then run uphill.*

**Abbot Fenwright** “We’re scaring the lambs. Let’s step back so they can hear their mother.”

*Lambs success. The lambs trot through the gate toward the ewe.*

**Abbot Fenwright** “That’s the last one. Could you close the gate? I’ll see to the ewe’s leg while you tell Tessaly the lambs are safe.”

*Retry menu.*

**Abbot Fenwright** “The ewe’s resting by the fence. Do you want to help me with her leg or go up the hill for the lambs?”

*Report and claim. Ewe.*

**Tessaly Roe** “I saw her stand up. I’ve asked one of the other shepherds to bring the lambs down. Thank you for helping her.”

*Report and claim. Lambs.*

**Tessaly Roe** “I saw the last lamb come through the gate. I’ll help the abbot with their mother now. Thank you.”

*Completed return or neutral report where success is known.*

**Tessaly Roe** “She’s resting now. I’ve put her food and water close by so she can stay off that leg.”

## Four Fords

### V-04A — Keeping track of river crossings

*At the monastery, Brother Mikel reads a chalk board from left to right. Corwin Dale checks the river crew names.*

**Brother Mikel** “I’m showing Corwin how I record river crossings. This wagon crossed in the morning and came back in the afternoon, so I wrote it down twice.”

**Corwin Dale** “I helped that driver on both trips, but I stayed on this side of the river. That’s why I’m on the crew list and you won’t see my name on the crossing list.”

**Player** “Why do you use those lists in your lessons?”

**Brother Mikel** “It’s easier to practise joining two tables when you know the people in them. We make copies of both lists for the lesson. Then you can tell if you’ve paired the right driver with each crew.”

**Player** “Do the drivers eat here too?”

**Corwin Dale** “They’re welcome to. I usually save a plate for Bly because she’s out working through supper.”

*Private main conversation after a letter addressed to the monastery reaches Mikel.*

**Brother Mikel** “I read Odalys’s letter. I’m happy to study with you here. If you want to talk about what she wrote, we can meet in private after supper.”

**Player** “I’d just like to study for now.”

**Brother Mikel** “Of course. We’re practising with a copy of the crossing list. See if you can find my name.”

*If the player hasn’t had the first exchange, use the sample line with the board visible and no claim that a previous lesson took place.*

### V-04B — Bly’s tally

*Talk to Bly Hobb outside Carters’ Rest when not choosing town work.*

**Bly Hobb** “Could you step back a bit? There’s a wagon coming through. Thanks. I’m Bly, the wagonmaster.”

**Player** “I’m just passing through.”

**Bly Hobb** “I’d take the bridge if I were you. The water’s deeper than it looks.”

**Player** “I’m planning to watch the tournament.” *Offer when preparing for the next tournament.*

**Bly Hobb** “I’ll be there as soon as the last cart’s across. I still have to write down which wagons came through today.”

*After Bly has been publicly told that the main character earned this town’s mark.*

**Bly Hobb** “Congratulations! One of the drivers came straight to Carters’ Rest to tell me you’d won.”

*Ordinary repeat during rain.*

**Bly Hobb** “You can wait under the roof here until the rain lets up. The road gets slippery when it’s this wet.”

### V-04C — The way to Cinderwick

*At the Cinderwick ferry’s Four Fords landing, use the line while the crossing is available.*

**Ferry Hand** “This ferry goes straight to Cinderwick. Is that where you’re headed?”

**Player** “I’d like to cross.” *Open the ferry service.* / **Player** “I’ll come back later.”

**Ferry Hand** “All right. Could you step back a little so I can bring the boat in?”

*At the Waystone when no seasonal or personal subject applies.*

**Waystone Innkeeper** “You’re just in time for a quiet meal. It gets busy in here when the drivers come in.”

**Player** “Could I see the menu?” *Open food service.*

### V-04D — Open the wagon crossing

*Carters’ Rest, both contacts. Bly Hobb offers the job. Corwin Dale runs wagon-crossing.*

**Bly Hobb** “A wagon’s stuck in the river. The pin that holds one of the wheels on broke. We got the horses out, but I need to get the wagon clear before anyone else can cross. Can you help Corwin?”

**Player** “Where can I find him?” / **Player** “I can’t right now.”

*Accept or return while accepted.*

**Bly Hobb** “Corwin Dale’s here at Carters’ Rest. He has a spare pin and can show you what needs doing.”

*Defer.*

**Bly Hobb** “All right. Please keep clear of the crossing until we get the wagon out.”

*Worker menu.*

**Corwin Dale** “Bly’s got another team of horses ready. I can hold the wheel while you put the spare pin in. Or you can watch the water and tell the driver when to stop and when to pull. I’ll keep the wheel straight.”

**Player** “I’ll fit the spare pin.” *pin.* / **Player** “I’ll watch the water and guide the driver.” *guard.*

*Pin failure. The wheel turns and the pin shifts.*

**Corwin Dale** “Let’s lower the wagon and see what’s keeping the pin from locking into place.”

*Pin success. The wheel turns smoothly and the wagon reaches the bank.*

**Corwin Dale** “The wheel’s turning again. I’ll have the driver check it on dry ground. Tell Bly she can let the next wagon through.”

*Guard failure. Your footing slips and the team stops under tension.*

**Corwin Dale** “Stop there. Let’s get you back onto the dry stones before we try again.”

*Guard success. The team hears your call and pulls the wagon onto dry ground.*

**Corwin Dale** “You stopped the driver just in time. That rock could’ve broken the axle. Tell Bly the crossing’s clear. I’ll get the wheel fixed.”

*Retry menu.*

**Corwin Dale** “We can try again. Would you rather fit the pin or guide the driver?”

*Report and claim. Pin.*

**Bly Hobb** “I had the driver check the new pin before he left. It’s holding well. Thanks for getting him back on the road.”

*Report and claim. Guard.*

**Bly Hobb** “We’ve got the wagon out of the way, and I can let the horses rest. Thanks for guiding them across.”

*Completed return or neutral report where success is known.*

**Bly Hobb** “The wagon made it across in one piece. Thanks for helping us get the ford open again.”


### V-04E — Storage space

*Talk to Edith Ford at her architect’s office in autumn. She stands on a sheet of paper that has come loose.*

**Edith Ford** “Can you hold that corner down with your foot? Thanks. I’m drawing plans for a house. Every autumn my mother reminds me to leave space for the apple baskets.”

**Player** “Did you do that for her house?”

**Edith Ford** “I put in two cupboards. She keeps apples in one and dry blankets in the other for anyone who gets caught in the rain.”

*Other seasons, including a first visit.*

**Edith Ford** “I’m Edith. I design houses here by the lake. Would you like to see some plans?”

**Player** “Show me the plans.” *Open house blueprints.* / **Player** “I’ll leave you to it.”

**Edith Ford** “All right. Could you close the door behind you? The wind blows my papers around.”

## Cinderwick

### V-05A — Washing up after work

*Talk to Sister Vela at the monastery. Sefa Lund is rinsing soot off her hands.*

**Sister Vela** “I’ll put out some more water so you can wash up when Sefa’s finished. She’s just come from the forge.”

**Sefa Lund** “I barely have time to get here before the evening bell. Sometimes I’m still covered in soot when it rings.”

**Sister Vela** “My father worked at a furnace for twenty years. I know how hard it is to finish on time. Hang the cloth on the rail when you’re done and come sit with me.”

**Player** “What happens when the bell rings?”

**Sister Vela** “We sit quietly for a bit. Then we each talk about what’s on our minds. I’ve been thinking all day about what to say to someone I’m upset with.”

**Player** “Do visitors have to speak?”

**Sefa Lund** “No, you can just shake your head when it’s your turn. I do that sometimes.”

*Return after the washing conversation.*

**Sefa Lund** “I had time to wash up at the forge today. It’s nice to get here early for once.”

### V-05B — Ysolt’s workbench

*Talk to Ysolt Karn from outside the chalk line, away from the job menu.*

**Ysolt Karn** “I made that little stool for a girl who can’t reach my workbench. We’ve tried several buckles and they all rub when she wears them. I want to let her make one that fits.”

**Player** “Did you have a stool when you were learning?”

**Ysolt Karn** “I used to stand on a barrel until my foot went through the bottom. That’s why I made sure this stool was sturdy.”

*Talk to Ness Corrigan at the training hall between activities.*

**Ness Corrigan** “I sewed Hedd’s name inside my sleeve. He taught me to sit down with my students. He had trouble hearing me when I walked around the room.”

**Player** “Can I see it?”

**Ness Corrigan** “Of course. Let me turn my sleeve inside out. It’s been six years and I still haven’t fixed the spelling of his name.”

### V-05C — Ash at the door

*At the Crucible food service.*

**Crucible Innkeeper** “Please shake the ash off your clothes into the bowl by the door. Then you’re welcome to sit anywhere.”

**Player** “Could I see the menu?” *Open food service.* / **Player** “Does a lot of ash get in here?”

**Crucible Innkeeper** “It does, especially after a shift at the forge. We try to keep it out of the kitchen.”

*In ash weather, Kit Spindle speaks from shelter by the forge yard.*

**Kit Spindle** “I keep my good coat inside on days like this. The ash is hard to wash out.”

*At the same contact in clear weather on an announced tournament day before the bouts.*

**Kit Spindle** “I’ll take the cover off the rail when the gates open. I’ve marked the dusty side so I can fold it in and keep the seats clean.”

*Neutral.*

**Kit Spindle** “If you need directions, ask someone in the yard. Watch where you set your pack down. They put hot iron on the benches.”

### V-05D — Make the forge hoist safe

*Guildhall and Copper Assay House. Sefa Lund offers the job. Ysolt Karn runs forge-hoist.*

**Sefa Lund** “I’m Sefa. The brake on our hoist slipped this morning. Ysolt lowered the load and set the empty hook down on blocks. She needs someone to help her test the hoist. Can you help?”

**Player** “I’ll help with the test.” / **Player** “I’m busy right now.”

*Accept or resume with Sefa.*

**Sefa Lund** “Thanks. Ysolt’s at the Copper Assay House. Stay behind the chalk line until she tells you where to stand.”

*Defer.*

**Sefa Lund** “All right. I’ll leave the warning sign up so nobody uses the hoist.”

*Worker menu.*

**Ysolt Karn** “We’ll test the hoist with the hook empty. You can fit the new brake while I work the lever. Or I can fit it and you can keep the water flowing to cool the bearing while I test it.”

**Player** “I’ll fit the new brake.” *brake.* / **Player** “I’ll keep the water flowing.” *cooling.*

*Brake failure. The empty hook settles onto the blocks.*

**Ysolt Karn** “Wait until I’ve checked the hook before you touch the brake.”

*Brake success. The new brake stops the hook at Ysolt’s chalk mark.*

**Ysolt Karn** “The brake held. Stay behind the line while I lower the hook, then tell Sefa we’re done.”

*Cooling failure. Steam swells above the cooling station and Ysolt stops the test.*

**Ysolt Karn** “Step back. There’s too much steam to see the lever or the valve. Let’s wait until it clears.”

*Cooling success. Water runs steadily along the bearing. Ysolt tests her new brake twice and lowers the hook.*

**Ysolt Karn** “You kept the water flowing steadily through the whole test. Tell Sefa it’s safe to use the hoist again next shift.”

*Retry menu.*

**Ysolt Karn** “The hook’s back on the blocks. Shall we try again? You can fit the brake or handle the cooling.”

*Report and claim. Brake.*

**Sefa Lund** “Ysolt told me the new brake held the hook in place. Thanks for helping her test it.”

*Report and claim. Cooling.*

**Sefa Lund** “Ysolt says the bearing stayed cool through the whole test. Thanks for taking care of that.”

*Completed return or neutral report where success is known.*

**Sefa Lund** “We’re using the hoist again. It makes a big difference when we’re moving heavy iron.”


### V-05E — A door that sticks

*Talk to Sefa at the forge after the day shift in summer, outside the job menu. She is propping a glazed door open.*

**Sefa Lund** “Could you hold the door for me? It sticks every summer. My first year here, I shaved some wood off the edge to make it fit.”

**Player** “Did that work?”

**Sefa Lund** “It did until winter. Then the wood shrank and left a gap big enough to let the cold air in.”

**Player** “Try the wedge by my foot.”

**Sefa Lund** “That works. I’ll leave it here for whoever opens up tomorrow.”

*Neutral at the forge off shift.*

**Sefa Lund** “I’m Sefa. I work for Ysolt. If you need her, call her from the doorway and give her a moment to put her tools down.”

## Kell

### V-06A — The supper bell

*In the monastery at dusk, talk to Marrow Pike and Sister Edra by the inner door. He is waiting for the last note of the work bell to die away.*

**Marrow Pike** “I’m Marrow. I ring the supper bell. Edra likes me to wait a minute after the cutters ring theirs at the end of a shift.”

**Sister Edra** “I worked down there for fourteen years. It’s good to hear that bell and have a minute to sit quietly.”

**Player** “Why did you stop working down there?”

**Sister Edra** “I used to give up my seat at supper for a cutter who was too tired to stand. One evening I sat down beside him and realized I was just as tired. I wanted to work up here.”

**Player** “Are we waiting to eat?”

**Marrow Pike** “Just for a minute. You can leave your pack here and take a seat.”

*Private recognition on receipt of the letter, main only. Marrow waits to be alone with the player.*

**Marrow Pike** “I read the letter from Tallyport. If you’d like somewhere quiet to practise, we can use the table where Edra and I fix the lamps.”

**Player** “I’d like to look around first.”

**Marrow Pike** “Take your time. If you want to know more about any of the stones, just ask.”

*Neutral repeat.*

**Marrow Pike** “I rang the supper bell a little early the other night. I could still hear the cutters’ bell. Edra told me she used to do that too.”

### V-06B — A loose hinge

*Talk to Aurel Dunn at the training hall entrance between activities. A lamp shutter clicks.*

**Aurel Dunn** “Can you hear the door rattle when it closes? The hinge is loose. One of my students noticed it when we were trying to work out why the door kept sticking.”

**Player** “Would you like me to take a look?”

**Aurel Dunn** “Yes, please. Try closing it again. Hear that click? That’s how I know the latch has caught.”

*Lorne Vey is on the terrace. Talk during daylight or use Silla’s replacement by the gathering, only when she is present.*

**Lorne Vey** “My family cuts crystal. I used to take pieces home to show them, but they were worried I’d damage them in my pockets. Now I bring them tea while they work.”

**Silla Grey** “Lorne ties a knot in the cloth around his jug so the cutters know which one has their tea in it.”

*During rain, at shelter.*

**Silla Grey** “There’s room to sit at this end. We’ve spread our coats out to dry at the other end of the bench.”

### V-06C — Coming off shift

*Talk at the Glowworm.*

**Glowworm Innkeeper** “Sit anywhere you like. The cutters just got off work, so it’s a bit noisy down here. There’s a quiet table upstairs.”

**Player** “Can I see the menu?” *Open food service.* / **Player** “Is it always this busy?”

**Glowworm Innkeeper** “Mostly around the end of a shift. A lot of the cutters come straight here for supper.”

*If Orrin publicly witnessed the named main character bring the Kell mark back to the monastery, outside the job offer.*

**Orrin Dusk** “I saw you bring your mark back to the monastery. People were lined up all the way down the steps. The crew who’d gone below wanted to hear all about it.”

*Otherwise, with no job conversation due.*

**Orrin Dusk** “I do small repairs at the Crystal Archive. If you hear me hammering, could you wait until I finish? I need to count each stroke.”

### V-06D — Bring relief into the workings

*Crystal Archive, both contacts. Marrow Pike offers the job. Orrin Dusk runs deep-lamp.*

**Marrow Pike** “One of our crystal cutters is still underground. Her shift ended a while ago. Orrin can take over, but the shutter on our spare lamp is stuck. Could you help him fix it or go down with him?”

**Player** “I’ll talk to Orrin.” / **Player** “I can’t go right now.”

*Accept or return while accepted.*

**Marrow Pike** “Orrin Dusk’s here at the Crystal Archive. He’s got the lamp on his workbench.”

*Defer.*

**Marrow Pike** “All right. Please leave the bench clear for Orrin. I’ll save her some supper.”

*Worker menu.*

**Orrin Dusk** “I’ve got one good lamp. If you can fix the spare, I’ll take both lamps down and give her one to come back up. Or we can go down together and you can walk her back.”

**Player** “I’ll fix the shutter.” *repair.* / **Player** “I’ll go down with you.” *relief.*

*Repair failure. The flame gutters when the shutter catches.*

**Orrin Dusk** “The shutter’s still sticking halfway. Let’s put the lamp down and give it time to cool.”

*Repair success. The shutter moves freely and the flame holds.*

**Orrin Dusk** “I’ll take the lamp down to her. Let Marrow know she’ll be up soon.”

*Relief failure. Loose stones shift underfoot. Orrin takes the light back to the last bend.*

**Orrin Dusk** “Stop here and catch your breath. We’ll go on together when you’re ready.”

*Relief success. At the bottom, Orrin takes the shift and you walk the cutter back to the entrance.*

**Orrin Dusk** “Thanks for walking her back up. Let Marrow know I’ve taken over her shift.”

*Retry menu.*

**Orrin Dusk** “Do you want to try fixing the lamp again? We can also go down together.”

*Report and claim. Repair.*

**Marrow Pike** “She showed me how smoothly the shutter opens now. Thanks for fixing the lamp.”

*Report and claim. Relief.*

**Marrow Pike** “Thanks for walking her back. She asked me to make sure you were all right after that climb.”

*Completed return or neutral report where success is known.*

**Marrow Pike** “She’s had her supper and offered to cover a shift next week so Orrin can come up early.”

## Highwatch

### V-07A — Drying the mittens

*Talk to Brother Tern as he rolls up a wet rug in the monastery passage. Britta Lund has a basket of thawing mittens.*

**Brother Tern** “The watch came in with wet boots and soaked the rug. Could you help me carry it out to dry? I’d like to get it off the floor before the cooks come through.”

**Britta Lund** “Of course. Give me the other end, Brother. I’ll help you hang it up.”

**Player** “What can I carry?”

**Britta Lund** “Could you take that basket of wet mittens? I’ll get the door for you.”

**Player** “Whose mittens are they?”

**Brother Tern** “They’re for anyone on watch who needs a dry pair. We used to label them, but people kept leaving them behind when they went back down the mountain.”

*Britta takes the basket at the door. The exchange ends there.*

*Neutral return.*

**Brother Tern** “The rug’s dry and back in place. If you see Britta, could you ask her where she put my mittens?”

### V-07B — Bren’s lantern

*Talk to Calla Vane at the Watch Lodge outside the job menu. She turns the edge of her sleeve back.*

**Calla Vane** “I’ve got my sister Bren’s name sewn inside my sleeve. On my first night at the tower, the wind kept blowing my lantern out. She showed me how to shield the flame before I opened the door.”

**Player** “Are you going to the tournament?”

**Calla Vane** “If I’m off duty. I usually sit at the end of a row so I can get back to the tower quickly if they need me.”

*On public report of the active main character earning Highwatch’s mark, after a gap since the last visit.*

**Calla Vane** “We heard about your win up at the tower. Some of the crew would love to meet you.”

*Ordinary return, including an early visit.*

**Calla Vane** “Take a minute to catch your breath. It’s a long climb up those steps. Would you like to sit down?”

### V-07C — The warmest chair

*Talk at the Warm Hearth.*

**Warm Hearth Innkeeper** “If you’ve been outside in the cold all day, there’s a spot for you by the fire. Can I get you anything?”

**Player** “Can I see the menu?” *Open food service.* / **Player** “I just came in to warm up.”

**Warm Hearth Innkeeper** “Stay as long as you like. You can hang your coat up to dry while you’re here.”

*During snowfall, Ivo Strand outside the inn.*

**Ivo Strand** “I ruined a good pair of shoes in snow like this once. I’m glad I wore my boots today.”

*Dry winter or ordinary cold weather, when there is no snowfall.*

**Ivo Strand** “Leave a little space between your boots and the fire. I ruined the soles of mine drying them too close.”

### V-07D — Relieve the tower watch

*Watch Lodge, both contacts. Calla Vane offers the job. The Watch runner runs tower-watch.*

**Calla Vane** “I’m Calla. We need to get the upper watch down safely and take a lit lantern up to the shelter before dark. I’ve only got one runner. Could you help?”

**Player** “Yes, I can help.” / **Player** “I can’t right now.”

*Accept or return while accepted.*

**Calla Vane** “Thanks. Talk to the runner here at the Watch Lodge. If you go up, hold on to the rail where the steps turn. The wind’s strong there.”

*Defer.*

**Calla Vane** “All right. Please give the watch some room if you meet them on the stairs.”

*Worker menu.*

**Watch runner** “You can take the lantern up to the shelter or help the watch down the stairs. I’ll do the other job. There’s a strong wind at the top, and the crew’s tired after a long shift.”

**Player** “I’ll take the lantern up.” *deliver.* / **Player** “I’ll bring the watch down.” *watch.*

*Deliver failure. Wind puts out the lantern on the upper step.*

**Watch runner** “Come back behind the wall so I can light the lantern again. We’ll adjust the cover to keep the wind out.”

*Deliver success. The lamp is still burning in the shelter. The runner turns toward the returning watch.*

**Watch runner** “The lantern’s up. I’ll help the watch down while you let Calla know.”

*Watch failure. A shutter swings across the landing and the watch stop above it.*

**Watch runner** “Let’s get that shutter out of the way. I’ll hold the next group back until the steps are clear.”

*Watch success. The last watcher reaches the lodge. The runner shoulders the lantern.*

**Watch runner** “Everyone’s inside. Thanks for helping them down. I’ll take the lantern up while you talk to Calla.”

*Retry menu.*

**Watch runner** “We can light the lantern again, and there’s room for the watch to wait on the wide step. Which job would you like?”

*Report and claim. Deliver.*

**Calla Vane** “I can see the light in the shelter from here. Thanks for getting it up there in this wind.”

*Report and claim. Watch.*

**Calla Vane** “Everyone’s inside warming up, and the runner’s on the way up with the lantern. Thanks for bringing the watch down safely.”

*Completed return or neutral report where success is known.*

**Calla Vane** “The watch is back and the lantern’s lit. Thanks again for helping.”

## Aldermoot

### V-08A — The gate notice

*Talk to Brother Asa in the monastery. Lune Farrow is reading a draft aloud to him.*

**Lune Farrow** “I’m trying to write a notice for the gate. It says we close after the last cart, but that doesn’t tell the drivers when they need to get here.”

**Brother Asa** “What would you like them to do?”

**Lune Farrow** “Get here early if they’re bringing a cart. I’ll put the closing time on the notice and check who’ll be at the gate after my shift.”

**Player** “Why are you reading it out loud?”

**Brother Asa** “We do that with every notice before we put it up. It helps us catch anything that’s unclear.”

**Player** “What if someone misses the closing time?”

**Lune Farrow** “I’ll add the name of the person they can ask for at the gate. Thanks for pointing that out.”

*Private recognition after Asa receives a letter and identifies the named main character. Offer on a quiet bench with Lune absent.*

**Brother Asa** “I got a letter from Tallyport with your name in it. You’re welcome to use the practice table here. I can get you a blank sheet of paper, too.”

**Player** “What’s the paper for?”

**Brother Asa** “I find it easier to work out what I’m missing when I write my questions down. You can take the paper with you when you leave.”

*Neutral repeat.*

**Brother Asa** “Lune’s gone home for the day. If you need anything before I leave, I’m happy to help.”

### V-08B — A view from the last row

*Talk to Scrivener Hale Quarto on the public street. He carries a folded seating cloth.*

**Scrivener Hale Quarto** “I’m Hale Quarto. I’m meeting my brother in the last row at the coliseum. Give me a moment to tie this strip of cloth around my keys.”

**Player** “What’s written on it?”

**Scrivener Hale Quarto** “My name. My brother and I take turns carrying the house keys. This way if I lose them, whoever finds them will know where to bring them.”

*After the grand final, if Hale saw the main character become champion and is back on the street. One recognition, then ordinary encounters.*

**Scrivener Hale Quarto** “My brother and I saw you win the final. He stood up to cheer when it was over. Congratulations!”

**Player** “Did the two of you sit together?”

**Scrivener Hale Quarto** “He moved down a couple of rows so he could see better. He saved the seat next to him for me.”

*Offer that question only if this character heard the earlier first meeting.*

*Neutral when the coliseum is quiet.*

**Scrivener Hale Quarto** “I’m going to rest my feet a bit before I head home. I’ve been standing on that marble floor all day.”

### V-08C — Reading at supper

*At the Blotted Page.*

**Blotted Page Innkeeper** “You’re welcome to read while you eat. Please keep your ink on the tray. We’ve had a few accidents with borrowed books.”

**Player** “What’s for supper?” *Open food service.* / **Player** “What happened to the books?”

**Blotted Page Innkeeper** “Someone spilled gravy on a page. We cleaned it up as best we could, but there’s still a stain in the corner.”

*Iona Vale at the architect’s office, independent of the inn.*

**Iona Vale** “I’m Iona. I draw up house plans. When people tell me what they need space for, I can usually help them find a design that works for them.”

**Player** “Could I see the plans?” *Open the house blueprints service.* / **Player** “I’m just looking around.”

**Iona Vale** “Take your time. You’re welcome to look through the plans on my desk.”

*In rain at her office.*

**Iona Vale** “You can leave your coat by the window to dry. I like to extend the roof out over the windows so we can leave them open when it rains.”

### V-08D — Open a way into the hall

*Guildhall and Council Palace. Lune Farrow offers the job. Petra Voss runs hall-entrance. This is the public hall on an ordinary sitting day.*

**Lune Farrow** “I’m Lune, one of the clerks. The main door to the public hall is jammed and there’s a crowd waiting outside. Petra knows how to fix the hinge and she can get the key to the side door. Could you help her get everyone in?”

**Player** “Yes. Where is she?” / **Player** “I can’t help right now.”

*Accept or return while accepted.*

**Lune Farrow** “Petra Voss is at the Council Palace. I’ll stay here and show everyone where to wait.”

*Defer.*

**Lune Farrow** “All right. Please leave a bit of room for the people waiting by the door.”

*Worker menu.*

**Petra Voss** “I need someone to help me lift the main door so I can put the bottom hinge back in place. Or you can take the key to the side door and let people in a few at a time so the stairs stay clear.”

**Player** “Let’s fix the hinge.” *hinge.* / **Player** “I’ll let people in through the side door.” *side-door.*

*Hinge failure. The lower corner still drags across the floor.*

**Petra Voss** “The hinge still won’t fit. Set the door back on the block. I’ll move closer to the hinge. Let me know when you’re ready to lift.”

*Hinge success. The door swings back without touching the floor.*

**Petra Voss** “The door’s open. I’ll hold it while they come in. Let Lune know she can start showing people to their seats.”

*Side-door failure. Several people step onto the landing at once.*

**Petra Voss** “The landing’s too crowded. Wait for it to clear before you let the next group through.”

*Side-door success. The last visitor comes in through the side door, leaving the landing free.*

**Petra Voss** “That’s everyone. I’ll have someone wait here for late arrivals. Tell Lune the hall’s open.”

*Retry menu.*

**Petra Voss** “The door’s back on the block and I’ve got the side key. Which would you like to try?”

*Report and claim. Hinge.*

**Lune Farrow** “Petra showed me how to open the door without putting any strain on that hinge. Thanks for helping her fix it.”

*Report and claim. Side door.*

**Lune Farrow** “Everyone’s seated. Thanks for taking them through the side door in small groups. It made it much easier to keep the stairs clear.”

*Completed return or neutral report where success is known.*

**Lune Farrow** “Everyone got in. I’ve put a chair by the door in case anyone needs a seat while they wait.”

### V-08E — Thorne’s reading chair

*Ordinary talk with Ilva Thorne outside the Aldermoot public reading room, independent of the pilgrimage and any exploration. She has folded a scrap of paper under a chair leg.*

**Ilva Thorne** “I’m Ilva Thorne. I look after the reading room when the clerks are busy. You’re welcome to sit down. There’s a folded piece of paper under one leg of that chair to keep it steady.”

**Player** “Have you asked a carpenter to fix it?”

**Ilva Thorne** “I have. The paper keeps it steady for now. I’ve asked him to take a look at the other chair too. One of the rails is loose.”

**Player** “Do you get many visitors here?”

**Ilva Thorne** “A few. I like having company, especially on days when I’m here on my own.”

*Repeat after this conversation.*

**Ilva Thorne** “The carpenter fixed the chair. I’ve put it by the window if you’d like to sit there.”

## Decision log

- 2026-12-28. Use tournament dates for competition topics. Keep first encounters and ordinary appointments distinct from the draw.

- 2026-12-25. The script uses everyday speech for town conversations, requests and replies. Each worker explains both choices. Failure and return lines refer to the work the player actually did. The controls show the payment and the next step.
