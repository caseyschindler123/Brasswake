# Pilgrimage town dialogue

Pilgrimage manuscript. [Main story](MAIN.md) owns private plot beats and personal scenes. [Tournaments](ARENAS.md) owns registration, results, eligibility and practice.

### V-00 — Reading the scenes

- Talk opens the named exchange. Only the player lines shown as choices are selectable. A reply under a choice plays once and returns to the contact, unless it opens an existing service or advances a job. **Leave** closes any exchange. Paired speakers appear together for their exchanges. If one is absent, offer the initiating speaker’s neutral line or “Can I help you with anything while we wait?” and keep the exchange for another time. Job and service controls remain available independently at every contact, with a substitute clerk while a teacher is in the ring.
- An ordinary first greeting works in any arrival order and on any character. On a known repeat, use the contact’s return line where supplied. A callback to a particular exchange requires that this character finished it. If no return line applies, repeat the ordinary greeting. Never infer an encounter from time, a location, a sibling character’s progress or a mark.
- After M-07 the outer introduction must actually name the main for any letter greeting by a resident, including Calloway, Mikel, Marrow and Asa. A private disclosure to a master does not change the introduction or permit the master to share it. No other resident opens the master’s sealed account. A letter with the player’s name withheld leads to an ordinary welcome. A resident who received only a named visitor briefing from the letter’s recipient can welcome that visitor by name. A later public result or personal introduction lets the recipient use the main character’s name, while the letter’s subject still stays private unless the main character has authorized that link. Town rumours use independent local hearsay and address the listener as a stranger. Locals who recognize a pilgrim need a public sighting, introduction or report that identifies the active main character. Where evidence is missing, use the ordinary or explicitly neutral line. Supports get the same service and town work as the main and their own relationship callbacks.
- Spectator scenes occur outside official bouts. Preparation means the speaker has a meeting in view. Result lines require that the speaker saw or heard the specified public result. Date and eligibility questions go to the notice or registration conversation. Official meetings fall on local days 2, 5 and 8 of each ten-day season, with daylight registration until dusk. Daily exhibitions have their own rules. Season or weather lines require the stated local condition. A traveller arriving in another season can pick up wherever they left off.
- Town jobs keep their named contacts, meeting places and two routes from [town work](../../src/town_quests.js), including skill and SQL handling, odds, supplies and existing payments. Job conversations are per character. After accepting, talk to the worker to select either route. A query that doesn’t run stays in the editor. A failed work attempt gets its route’s failure speech and leaves both routes open. Closing the editor keeps the accepted job with no new outcome. Report text requires a saved success and uses the saved route. Claiming pays once. Completed text is ordinary conversation with the giver. If a valid older save resumes without having seen the offer, resume at its current phase. Use the completed return as a neutral acknowledgement where success is known and the precise route is unavailable. The town job’s saved phase still controls whether payment is available. Seasonal dressing leaves both paths available.
- Sleeve linen is personal. Seeing someone sew a strip or asking about one adds no item, record or requirement. The names people share belong to their own journeys.

## Tallyport

### V-01A — The dripping bench

*Talk to Pim Underhill with Brother Iven at the monastery. Pim catches water in a bowl at the end of the bench.*

**Pim Underhill** “I’m Pim. I put that bowl there because the roof leaks. Then Brother Iven put it back in the kitchen because it’s the soup bowl. We’re seeing how long it takes one of us to change his mind.”

**Brother Iven** “I’ve got another bowl. I’m waiting to see whether either of us thinks of fixing the roof.”

**Player** “Is there somewhere I can sit?”

**Pim Underhill** “Here, next to me. The bench tilts a little, and you’ve got to lift the short leg to get your coat out when you leave.”

**Player** “What’s Brother Iven doing?”

**Brother Iven** “I’m copying the same three rows until I can say what each of them is there for. The woman who taught me could do that with a whole page. I used to think the point was getting faster.”

*Once the lesson is recorded and Iven has received the account, offer this private exchange to the named main character in a quiet place.*

**Brother Iven** “Odalys asked me to leave the side bench clear for you. You can study here without anybody looking over your shoulder.”

**Player** “Did she tell you what happened?”

**Brother Iven** “She asked me to set the room up safely and left the rest for you to tell me if you want to. I’ve put a screen up at the side bench. I can fold it away if you’d prefer.”

**Player** “Leave it there for now.” / **Player** “I’d rather have the light.”

*Iven leaves or folds the screen for this visit.*

*Return after the bench conversation.*

**Pim Underhill** “Look at that. Iven found a bucket and fixed the roof. I’m leaving the bucket here until the roof’s proved itself.”

### V-01B — The name in the cuff

*Talk to Varrick Stone by the quay outside the meeting. He props his elbow on a bollard and threads a needle.*

**Varrick Stone** “I can get it through when the wind holds off. Every sailor in town has offered to do it for me, so now I have to do it myself.”

**Player** “Who’s the name for?”

**Varrick Stone** “Nell, my sister. She used to leave her boots at the foot of my bed so I could get to morning study. I buried her in a pair that fitted for once.”

*Varrick turns his sleeve over to find the inside seam.*

**Varrick Stone** “People who witness a pilgrimage sew a strip in here for somebody who helped them get where they were going. I did a terrible job of stitching the first one. Nell would’ve let me hear about it.”

**Player** “I can hold the thread steady.”

**Varrick Stone** “Thank you. Hold just under the end. There, that’s perfect.”

*If the offer was taken and the scene completed.*

**Varrick Stone** “I got the corner finished. That’s the neat bit, where you held it for me.”

*Other repeat.*

**Varrick Stone** “Give it a little while if you’re waiting on someone at the quay. Boats have to make their turn before you can see who’s aboard.”

### V-01C — A seat at the Brass Anchor

*Talk at the Brass Anchor.*

**Brass Anchor Innkeeper** “There’s room by the stove. If you’d like to see what we’re serving, I’ve got the list right here.”

**Player** “Let me see.” *Open food service.* / **Player** “Who gets the seat by the window?”

**Brass Anchor Innkeeper** “The first person who asks. Old Marr tries to call it from the other side of the street, so I’ve stopped looking up when I hear him yelling.”

*Hearsay topic after a dockworker has mentioned the first lesson in town. The speaker has no confirmed identity. Available to any listener.*

**Player** “What’s the talk at the quay?”

**Brass Anchor Innkeeper** “Somebody told me a pupil broke a practice dummy with one query. Somebody else said the dummy fell over. I hope they had a spare either way.”

*During Tallyport’s light snowfall.*

**Brass Anchor Innkeeper** “Can you see it settling on the window ledge? The dockers swear it never snows here. They’ll be in any minute to tell me what it was instead.”

### V-01D — Secure the landing stage

*Harbour Exchange and Guildhall. Wex Carrow offers the job. Pim Underhill runs landing-stage.*

**Wex Carrow** “I’m Wex. I look after this harbour, including the fingers of anybody who ties up here. The floating stage lifts at the shore end when a loaded boat comes in. I’ve got a novice from the monastery down there with spare fittings and nobody to hold the other end. Could you give him a hand?”

**Player** “I’ll help.” / **Player** “I can’t right now.”

*Accept.*

**Wex Carrow** “His name’s Pim Underhill. Find him at the Guildhall. You can ask him which end to hold. He’s done enough of these to know.”

*Defer or return to Wex while accepted.*

**Wex Carrow** “Pim’s at the Guildhall if you get a minute. I’m sending the loaded boats to the far berth until he’s finished.”

*Worker menu.*

**Pim Underhill** “Wex sent you? Good. I can set another cleat on the stage for a second tie, or we can run a line to the shore post. The stage has to rise with the tide either way. We just need it to stay level when the boat pulls.”

**Player** “Let’s bolt on another cleat.” *brace.* / **Player** “I’ll run a line to shore.” *line.*

*Brace failure. The cleat twists against the planks.*

**Pim Underhill** “That bolt hasn’t seated. I’ll take the strain off while we look at it.”

*Brace success. Pim pulls hard and the cleat holds.*

**Pim Underhill** “That’s square. Give it one more pull for me. Good. Tell Wex he can start bringing people in.”

*Line failure. The line eases around the post.*

**Pim Underhill** “There’s our slack, all in one place. I’ll take the line back while you undo that turn.”

*Line success. The quay line takes the strain and the stage settles level.*

**Pim Underhill** “I’d walk that with both hands full. Tell Wex we’re ready for the boats.”

*Retry menu.*

**Pim Underhill** “I’ve got another bolt and the line’s still here. Do you want the same job or the other one?”

*Report and claim. Brace.*

**Wex Carrow** “Pim showed me the new cleat. I asked him what it was rated for and he had the answer ready. You’ve both earned your pay.”

*Report and claim. Line.*

**Wex Carrow** “The new shore line took the pull on the last boat. I watched it from up here. That’ll save somebody a swim.”

*Completed return or neutral report where success is known.*

**Wex Carrow** “The landing stage is staying level. I can finally watch the boats come in without holding my breath.”


### V-01E — Bosun Marr’s parcels

*Talk to Bosun Marr on the quay when the Marigold is in port. He has two bundles, one tied with tarred cord.*

**Bosun Marr** “The tar’s on that one so I can tell it’s for the ship. The baker told me the other one’s for my dinner. I put them down to tie my shoe and now a gull’s standing on both.”

**Player** “I can help you get it off.”

**Bosun Marr** “Stand there where it can see you. Good. It’s waiting to see which hand you’re going to use, so I can pick them both up.”

*The gull hops away. Marr checks the knots on both bundles.*

**Bosun Marr** “I’ve served under three captains and every one of them asked me how I know what to do next. I hold on to the parcels now. That’s what I’ve learned.”

*Return after helping, when Marr is off shift and the tavern is open.*

**Bosun Marr** “That window seat at the Anchor might be free. I’ve been told I have to go inside to ask. The rules get made up when I’m on the quay and nobody’s here to defend me.”

*If Wex is setting aside time to watch the next meeting, offer this independent topic.*

**Player** “Do the dock crews get to watch?”

**Wex Carrow** “A few at a time, if they’ve finished tying up. I like to stand at the back where I can leave when a boat comes round. Last year one of them set a block there for me to stand on. I don’t know why I keep telling them I’m only going for a minute.”

## Brackwater

### V-02A — Room for two at the sill

*Talk to Sister Calloway with Hob Sedge at the monastery. She is mending a window sash. Hob has his elbow on the sill.*

**Sister Calloway** “I’m Sister Calloway. Hob was meant to bring the cord to the sick house, but it’s quicker if I mend their window here and get him to carry it over.”

**Hob Sedge** “I only said the man at the sick house likes it open. I didn’t tell you to take the whole window out.”

**Player** “Why does he like it open?”

**Sister Calloway** “He’s been ill awhile and likes to tell the reed cutters what they’re doing wrong. They holler back at him from the boardwalk, so he can tell whether they’re still listening.”

**Player** “Can I sit here awhile?”

**Hob Sedge** “There’s a dry patch just this side of my elbow. Want the whole bench? I should take her window while she’s still got hold of it.”

*Private variation after Calloway receives the first-lesson letter and recognizes the current main character. Offer this optional subject only with the two alone.*

**Sister Calloway** “A letter came from Tallyport. I can show you where we sit when the room gets loud, if you’d like somewhere quiet.”

**Player** “Thanks. Could you show me?” / **Player** “I’ll stay here.”

**Sister Calloway** “At the far end of this room there’s a bench under the little window. I’ll leave you be whenever you’re there.”

*Use the reply only for the first choice. On the second Calloway returns to her work.*

*Return after the window conversation.*

**Hob Sedge** “I got the window over without dropping it. I’m telling everybody because I dropped the one before it.”

### V-02B — Tad and the frogs

*Talk to Tad Mossop on the boardwalk. During mist, use the alternate opening. He leaves room for people passing.*

**Tad Mossop** “I’m Tad. You can stand here if you’re waiting on the ferry. The frogs under this board make a terrible row together, then go quiet as soon as I open my mouth.”

*Alternate in mist.*

**Tad Mossop** “Hear that one? It’s farther away than it sounds. In this mist I can stand on the board and think there’s a frog in my pocket.”

**Player** “What are you trying to tell them?”

**Tad Mossop** “I want to see if they’ll answer. Dad says they only sing to other frogs. Dad also says his ale goes off if I ask him a question before he’s had any.”

*When attending the next announced meeting.*

**Player** “Are you going to the meeting?”

**Tad Mossop** “I’m in the draw. Between bouts I’m covering the rail for my aunt. She has a bad knee. She says I’d better tell her what people do between bouts because none of us ever say.”

*If Tad beat the player, use this once instead of the witness line.*

**Tad Mossop** “I didn’t get a chance to say it in there, but thank you for the bout. Shall we sit here a while?”

*If Tad saw this main character leave after losing to somebody else, offer this once after the result.*

**Tad Mossop** “I saw you come out. My aunt says I’m to ask if you want the seat back here. She’s moved her basket.”

*Return after the frog conversation.*

**Tad Mossop** “There you are. I’ve tried keeping quiet, and now I can hear the ones across the channel. They must’ve been there the whole time.”

### V-02C — The rail at the Sunken Reed

**Sunken Reed Innkeeper** “You can sit by the rail unless the mist’s dripping off it. I’ve got room in here too. Are you after food?”

**Player** “I’ll have a look.” *Open food service.* / **Player** “Does the water ever come in?”

**Sunken Reed Innkeeper** “It came over the sill once. We all went upstairs with our drinks, which is what we should’ve done before it came over the sill.”

*Neutral return.*

**Sunken Reed Innkeeper** “There’s a rag by the door if your boots are muddy. It was a tablecloth, and if you tell my sister that she’ll take it upstairs and wash it again.”

### V-02D — Free the stranded punt

*Reedworkers’ Hall and Guildhall. Tam Osk offers the job. Hob Sedge runs stranded-punt.*

**Tam Osk** “Tam Osk. I keep the paths out in the reeds. A punt’s come down on a mudbank with people still aboard. They’ve got their pole under it, but they can’t get it clear. I’ve sent Hob to fetch a hook and lay out the bank route. Can you go with him?”

**Player** “I’ll find him.” / **Player** “I’ll have to leave it.”

*Accept or return while accepted.*

**Tam Osk** “Hob Sedge. He’s at the Guildhall. If someone tells you there’s a shortcut, ask them to take it first.”

*Defer.*

**Tam Osk** “All right. Keep to the boards yourself.”

*Worker menu.*

**Hob Sedge** “I’m Hob. They’re sitting still like Tam told them. We can clear a narrow channel so they can pole out, or leave the punt where it is and lead them back along the bank. Somebody’s brought a basket to keep their shoes dry. I wish them luck.”

**Player** “Let’s clear a channel.” *channel.* / **Player** “I’ll walk the passengers back.” *escort.*

*Channel failure. The hull catches as the punt backs toward the gap.*

**Hob Sedge** “The root under the stern caught it. I’ll get them sitting down again while we make room.”

*Channel success. The punt clears the reeds. Its passengers raise their pole.*

**Hob Sedge** “They can reach the landing from there. Tell Tam they’re coming back in the punt.”

*Escort failure. Mud gives under your heel before the passengers set out.*

**Hob Sedge** “Stop there. I’ve got a firm patch beside me. Let’s come back to it and pick out another way.”

*Escort success. The last passenger steps onto the boardwalk and checks the basket.*

**Hob Sedge** “Even the shoes made it. Tell Tam everybody’s back. We can get the punt when the water rises.”

*Retry menu.*

**Hob Sedge** “Everybody’s safe where they are. We’ve got time to use the other route if you think it’s better.”

*Report and claim. Channel.*

**Tam Osk** “There they are. They’ve got the pole inside the boat for once. Here’s your pay.”

*Report and claim. Escort.*

**Tam Osk** “They’re all here. I’ll tie a rag where the punt lies so nobody else tries that channel. Here’s your pay.”

*Completed return or neutral report where success is known.*

**Tam Osk** “I saw everybody back on the boardwalk. One of them says he never wants to get on water again. He lives on the far bank.”

## Haverly

### V-03A — An empty bowl

*At the monastery common table, Abbot Fenwright puts down one more bowl than there are people. Sister Rill has the ladle.*

**Abbot Fenwright** “Sit wherever you like. You can have the extra bowl if you’re hungry. I put it out for whoever had to miss the bell.”

**Sister Rill** “We could put out half as many bowls and still feed everybody who comes through. He likes to do the washing up.”

**Abbot Fenwright** “Clara’s mother used to bring her knitting and sit here waiting. If I’d counted only the people in the room, the night her husband came down from the fell I’d have had to give him soup in a cup.”

**Player** “What did you give him?”

**Abbot Fenwright** “A cup. I was young and I didn’t put a bowl out.”

**Player** “I can wait until everyone’s here.”

**Sister Rill** “Then come and help me sit down for a minute. He’ll start the serving himself if we both wait long enough.”

*Show one beat of the abbot realising he is still standing. He serves Rill first.*

*Neutral repeat at the common table.*

**Abbot Fenwright** “There’s room for another today. Rill’s threatening to put all the bowls back and make us use our mugs.”

### V-03B — Sela’s spare scarf

*Talk to Sela Marrow at the training hall entrance when no lesson or bout is active. She drapes a plain scarf over the rail.*

**Sela Marrow** “That one’s to lend. A child asked for something warm last week and looked so proud when I gave it to her that I didn’t have the heart to tell her it used to be a sleeve.”

**Player** “Whose was it?”

**Sela Marrow** “Mine. My gran knit loose cuffs and I climbed over fences. It caught a nail and the whole thing went sideways. Gran took one look and asked me to fetch the other sleeve as well.”

*After Sela has awarded Haverly’s mark to this main character, offer on a later visit.*

**Sela Marrow** “When I handed you the mark, I could hear the children calling from the back. I couldn’t see a single one over all those heads. Next meeting I’m asking the tall ones to move.”

*Neutral, including visitors with marks earned elsewhere.*

**Sela Marrow** “If you’re coming to watch, try standing farther back before you give up on seeing anything. We set the children in front if we notice in time.”

### V-03C — Clara’s coat

*Talk to Clara Penn near the Wool Market. In spring use the first line. Otherwise use the second.*

**Clara Penn** “The first lamb lies on somebody’s coat every spring. This year it was mine. That’s what I get for sitting still.”

**Clara Penn** “I used to ask for my pay in wool. That worked fine until I wanted to pay for a loaf of bread and the woman at the bakery didn’t want a hat.”

**Player** “Do you knit with the wool?”

**Clara Penn** “Oh yes. I’ve got three nephews. If I stop knitting they’re going to think they’ve done something wrong.”

*At the Golden Fleece, independent of Clara’s exchange.*

**Golden Fleece Innkeeper** “I’ve got room at the table. If you see wool in your soup, give me a shout and I’ll bring you a clean bowl. I mended the cook’s coat over that pot last winter and he’s told everybody about it.”

**Player** “What’s on today?” *Open food service.* / **Player** “Is the cook still wearing it?”

**Golden Fleece Innkeeper** “Ask him to turn around. I stitched his initials inside, in case he gets cold somewhere and starts claiming it’s somebody else’s.”

### V-03D — Bring in the fell flock

*Wool Market and Guildhall. Tessaly Roe offers the job. Abbot Fenwright runs fell-flock.*

**Tessaly Roe** “I keep a flock on the fell. One of the ewes has hurt her leg and her lambs are out in the wind. The abbot has a pen for her and clean cloth. I’ve been up the slope twice and I can’t split myself in half. Could you give him a hand?”

**Player** “I’ll go.” / **Player** “I’ll have to leave it today.”

*Accept or resume with Tessaly.*

**Tessaly Roe** “Find Abbot Fenwright at the Guildhall. He knows her, the old ewe. He feeds her windfall apples when he thinks I can’t see.”

*Defer.*

**Tessaly Roe** “All right. If you’re headed up the slope, shut the gate after you.”

*Worker menu.*

**Abbot Fenwright** “She’s in the pen. You can help me wrap and splint the leg, or go up and walk the lambs toward the gate while I stay here. If the lambs hear her, the last few steps will take care of themselves.”

**Player** “I’ll help set the splint.” *ewe.* / **Player** “I’ll go for the lambs.” *lambs.*

*Ewe failure. The wrap slips when the ewe shifts.*

**Abbot Fenwright** “Give her a moment to settle. If I hold the cloth until you’ve got both hands free, it’ll be easier.”

*Ewe success. The ewe finds her feet with the padded splint in place.*

**Abbot Fenwright** “There we are. I’ll stay until she lies down. Tell Tessaly the leg’s supported and the other shepherds can finish bringing the lambs in.”

*Lambs failure. The lambs bunch and then run uphill.*

**Abbot Fenwright** “They can see us moving up here. Let’s step back and give them time to hear her again.”

*Lambs success. The lambs trot through the gate toward the ewe.*

**Abbot Fenwright** “Close it behind the last one, please. Good. Keep the lambs together while I see to her leg, then tell Tessaly they’ve all come in.”

*Retry menu.*

**Abbot Fenwright** “She’s resting against the fence. The wind’s the same up there. Do you want to work here or go round the lambs?”

*Report and claim. Ewe.*

**Tessaly Roe** “I saw her stand. I’ve got somebody bringing the lambs down to her now. Take this for the time you spent with her.”

*Report and claim. Lambs.*

**Tessaly Roe** “One of those lambs has missed me since birth and it’s the first time I’m grateful. I’ll finish up with the abbot. Here’s your pay.”

*Completed return or neutral report where success is known.*

**Tessaly Roe** “She’s got water and feed within reach. I can shut the gate with my elbow. I’d sit with her longer, but she keeps falling asleep on me.”

## Four Fords

### V-04A — The second name on the board

*At the monastery, Brother Mikel reads a chalk board from left to right. Corwin Dale checks the river crew names.*

**Brother Mikel** “If the same wagon goes across in the morning and comes back in the afternoon, we need both entries. If Corwin helps it both times, I keep one place for him at supper.”

**Corwin Dale** “I’m only on here because you asked who was at the ford. You didn’t ask who crossed. Ask me that and you get a different board.”

**Player** “What made you start teaching with a crossing board?”

**Brother Mikel** “Years of trying to teach people to join tables without giving them anything they could point at. If you pick the wagons and leave the crew off your result, we can still go and ask the crew what they did. I’d like us to remember to ask.”

**Player** “Do the wagon drivers eat here too?”

**Corwin Dale** “If they want. Bly never sits down long enough. I put hers in a covered dish or she forgets it and tries to buy another supper on the road.”

*Private main conversation after a letter addressed to the monastery reaches Mikel.*

**Brother Mikel** “I know which pupil you are from the letter Odalys sent. I’m free to study with you like anybody else in the room. If you want to talk about her letter, we can do it by the door after supper.”

**Player** “I just want to study for now.”

**Brother Mikel** “Good. We’re checking names from the crossing board. You can use mine as a sample if you need one.”

*If the player hasn’t had the first exchange, use the sample line with the board visible and no claim that a previous lesson took place.*

### V-04B — Bly’s tally

*Talk to Bly Hobb outside Carters’ Rest when not choosing town work.*

**Bly Hobb** “Move your feet, please. Thank you. I’m Bly. I’ve been having the same argument with the ducks since dawn, so you’ll have to give me a minute to sound pleased.”

**Player** “I’m only passing through.”

**Bly Hobb** “Then you can use the bridge. People tell me they want the picturesque way until they’ve got a wheel below water.”

**Player** “I’ve got time to watch the meeting.” *Offer when preparing for the next meeting.*

**Bly Hobb** “Good. I’ll be there as soon as the last cart’s across. They’ve been asking me to make a list of wagons for the day. I can tell them which wagons were late if they ask a question I can answer.”

*After Bly has been publicly told that the main character earned this town’s mark.*

**Bly Hobb** “Your name reached Carters’ Rest before you did. Somebody walked straight through my door to tell me you’d won and just stood there with wet boots on the boards. You can come in too. Wipe your feet.”

*Ordinary repeat during rain.*

**Bly Hobb** “Stay under the overhang while that passes if you like. The ducks are taking turns in the road again. I think they like watching us try to get around.”

### V-04C — The way to Cinderwick

*At the Cinderwick ferry’s Four Fords landing, use the line while the crossing is available.*

**Ferry Hand** “Cinderwick is the other end of this crossing. It’s the only place I go with people aboard, which makes it a very short conversation when someone asks for the capital.”

**Player** “I’d like to cross.” *Open the ferry service.* / **Player** “I’ll come back.”

**Ferry Hand** “All right. Step clear of the landing so I can bring the boat in.”

*At the Waystone when no seasonal or personal subject applies.*

**Waystone Innkeeper** “Come and sit down before the drivers get in. They spend the whole journey together and still save every story for the second they open my door.”

**Player** “Let me see what there’s to eat.” *Open food service.*

### V-04D — Open the wagon crossing

*Carters’ Rest, both contacts. Bly Hobb offers the job. Corwin Dale runs wagon-crossing.*

**Bly Hobb** “There’s a wagon at the crossing with a broken wheel pin. The horses are out of the water and the next driver’s asking if he can go round. I’d rather have one thing to pull out of that ford. Will you help Corwin?”

**Player** “Where can I find him?” / **Player** “I’ll have to pass.”

*Accept or return while accepted.*

**Bly Hobb** “Corwin Dale, here at Carters’ Rest. He’s got a spare pin. Ask him where you’ll be useful.”

*Defer.*

**Bly Hobb** “All right. Leave the ford clear if you’re walking across.”

*Worker menu.*

**Corwin Dale** “Bly’s got another team ready to pull. I can hold the wheel for you to fit the pin, or you can stand where you can see the current and call for the team to stop or pull while I keep the wheel straight.”

**Player** “I’ll fit the spare pin.” *pin.* / **Player** “I’ll keep watch in the ford.” *guard.*

*Pin failure. The wheel turns and the pin shifts.*

**Corwin Dale** “Wait a second. It’s worked loose. We can set the weight down again and see what’s in the way.”

*Pin success. The wheel turns smoothly and the wagon reaches the bank.*

**Corwin Dale** “She’s rolling. I’ll have the driver check it again on dry ground. Tell Bly she can clear the next wagon.”

*Guard failure. Your footing slips and the team stops under tension.*

**Corwin Dale** “Hold there. We can take the weight off while you get back to the dry stones. We’re in no hurry to get hurt.”

*Guard success. The team hears your call and pulls the wagon onto dry ground.*

**Corwin Dale** “You called the stop in time. That last rock would’ve taken the axle. Tell Bly it’s clear while I see about getting this wheel mended.”

*Retry menu.*

**Corwin Dale** “You can take the pin or stay where the team can see you. I can do either end from here.”

*Report and claim. Pin.*

**Bly Hobb** “That driver wanted to set off at once. I made him get down and look at what you did so he could tell me if it moved. He’d never seen his own pin. Here’s your pay.”

*Report and claim. Guard.*

**Bly Hobb** “The ford is open and they’ve got the wagon out of everybody’s way. I can send the team back for a dry feed. I owe you this.”

*Completed return or neutral report where success is known.*

**Bly Hobb** “That wagon came out in one piece. Never mind the driver. He knows now what sound to listen for.”


### V-04E — Something to put away

*Talk to Edith Ford at her architect’s office in autumn. She stands on a sheet of paper that has come loose.*

**Edith Ford** “Could you catch that corner with your foot? Thanks. My mother would have me drawing every plan with a place to put apples. She says people don’t know they need one until the first basket comes in.”

**Player** “Did you give her one at her house?”

**Edith Ford** “Two. She’s filled the second with blankets for people who come over in the rain. I’ve got room to draw a third, but I think she’s beginning to suspect I know what she’s doing.”

*Other seasons, including a first visit.*

**Edith Ford** “I’m Edith. I draw plans here by the lake. I’ve got a rack of them if you want to see what can go on a piece of ground.”

**Player** “Show me the plans.” *Open house blueprints.* / **Player** “I’ll leave you to it.”

**Edith Ford** “All right. If the wind picks up, please shut the door behind you.”

## Cinderwick

### V-05A — The water after the bell

*Talk to Sister Vela at the monastery. Sefa Lund is rinsing soot off her hands.*

**Sister Vela** “Wait until she’s done if you want to wash. I can put more water out. Sefa thinks I’m going to tell her she ought to wash before she’s heard the evening bell.”

**Sefa Lund** “I come straight from the forge. If you want me on time, you get what I’ve brought in with me.”

**Sister Vela** “I do want you on time. My father worked a furnace for twenty years and I know how hard it was to get him to put his tools down when his hands were still warm. So leave the cloth over the rail when you’re done and come sit beside me.”

**Player** “What happens when the bell rings?”

**Sister Vela** “When we’ve got quiet enough to hear it, we say what we brought with us. Sefa can say soot if that’s what she wants. I’ll say I woke up rehearsing an argument and only just stopped.”

**Player** “Do visitors have to speak?”

**Sefa Lund** “You can shake your head. Brannoch once just held up his cup because he’d burnt his tongue. We were all grateful.”

*Return after the washing conversation.*

**Sefa Lund** “I’m coming in with clean hands today. It feels like I’ve forgotten something. If I go back to check, I’ll be late.”

### V-05B — The other end of the bench

*Talk to Ysolt Karn from outside the chalk line, away from the job menu.*

**Ysolt Karn** “See the little stool? It’s for a girl who can’t reach my bench. People kept bringing her a finished buckle to try and showing her where it rubbed after she put it on. We’ll see how they do when she can lay it out herself.”

**Player** “Did you have a stool when you were learning?”

**Ysolt Karn** “A rivet keg. I stood on it the wrong way up and put my foot through the bottom. The smith took the keg off me before he asked if I was hurt. I remember both parts.”

*Talk to Ness Corrigan at the training hall between activities.*

**Ness Corrigan** “I’ve got a piece of linen for Hedd, who used to tell me to sit down before I started teaching somebody. I thought he meant I should calm down. Turns out he couldn’t hear me if I kept moving about the room.”

**Player** “Can I see it?”

**Ness Corrigan** “Hang on while I turn it round. He’s been spelled wrong for six years and you’re the first person I’ve let see it.”

### V-05C — Ash at the door

*At the Crucible food service.*

**Crucible Innkeeper** “If you’ve just come off shift, the bowl by the door is for ash. I used to put a brush there, but people took it for the cook’s and brushed the bread with it.”

**Player** “Let me see the food.” *Open food service.* / **Player** “How long did that go on?”

**Crucible Innkeeper** “Until I found I’d been paying the baker for black pepper.”

*In ash weather, Kit Spindle speaks from shelter by the forge yard.*

**Kit Spindle** “I leave my good coat here at the start of the day and wear the grey one outside. If you can tell them apart at closing, you’re doing better than me.”

*At the same contact in clear weather on an announced meeting day before the bouts.*

**Kit Spindle** “I’m taking the dust sheet off the spectator rail when they open the ground. I’ve written 'wrong side’ across the dusty side. Somebody’s still going to put it on the clean bench.”

*Neutral.*

**Kit Spindle** “You’ll find somebody on the yard if you need to ask which shop does what. I wouldn’t put your pack down until you’ve seen where they set the hot iron.”

### V-05D — Make the forge hoist safe

*Guildhall and Copper Assay House. Sefa Lund offers the job. Ysolt Karn runs forge-hoist.*

**Sefa Lund** “I’m Sefa. We had the hoist brake slip this morning. Ysolt’s lowered the load and set the empty hook over blocks, but she wants somebody at the testing station with her before she lifts it. Could you help?”

**Player** “I can help with the test.” / **Player** “I’m busy just now.”

*Accept or resume with Sefa.*

**Sefa Lund** “She’s at the Copper Assay House. Stay on the near side of the chalk until she tells you where to stand.”

*Defer.*

**Sefa Lund** “Right. I’ll leave the hoist tag up so nobody tries to use it.”

*Worker menu.*

**Ysolt Karn** “See the empty hook? It stays that way for every test. I can have you fit the fresh brake while I run the test lever, or fit it myself while you work the cooling station. Keep the flow steady while I move the lever or we’ll have to let it all cool and go again.”

**Player** “I’ll fit the new brake.” *brake.* / **Player** “Show me the cooling station.” *cooling.*

*Brake failure. The empty hook settles onto the blocks.*

**Ysolt Karn** “That slipped. Wait for me to set it down before you put your hands on it.”

*Brake success. The new brake stops the hook at Ysolt’s chalk mark.*

**Ysolt Karn** “It’s holding. Good. I’ll bring it down before anybody comes past the line. Tell Sefa the test is done.”

*Cooling failure. Steam swells above the cooling station and Ysolt stops the test.*

**Ysolt Karn** “Step back and let that clear. We’ll start again when I can see the lever and you can see the valve.”

*Cooling success. Water runs steadily along the bearing. Ysolt tests her new brake twice and lowers the hook.*

**Ysolt Karn** “I got a clean test because you held the flow. Tell Sefa she can take the sign off at the next shift.”

*Retry menu.*

**Ysolt Karn** “The hook’s back on the blocks. Pick an end and we’ll give it another run.”

*Report and claim. Brake.*

**Sefa Lund** “Ysolt says the new brake held on the mark. She made me repeat the word 'empty’ before she told me anything else. Here’s your pay.”

*Report and claim. Cooling.*

**Sefa Lund** “The bearing’s cool enough for me to put my hand near it again. Thank you for standing that end. Nobody watches until it steams.”

*Completed return or neutral report where success is known.*

**Sefa Lund** “We can use the hoist again. I picked up a bit of iron by myself this morning and got told off for showing off.”


### V-05E — A summer opening

*Talk to Sefa at the forge after the day shift in summer, outside the job menu. She is propping a glazed door open.*

**Sefa Lund** “Hold this a second, would you? The door swelled the summer I started. I thought I’d be the one to fix it for good. Ysolt waited until I’d finished planing the edge before she asked what I thought was going to happen in the winter.”

**Player** “Did it close?”

**Sefa Lund** “It closed from as far away as I could push it. We wore our coats for six months.”

**Player** “Here. Try the wedge under my foot.”

**Sefa Lund** “There, that’ll do. I’m leaving it here for whoever opens up tomorrow. We can ask a door to do one thing at a time.”

*Neutral at the forge off shift.*

**Sefa Lund** “Hello, I’m Sefa. I work for Ysolt. If you need her, give her a shout from the doorway. I asked her once while she was holding a tray up and she answered before she put it down. We both jumped when it hit the floor.”

## Kell

### V-06A — The unstruck bell

*In the monastery at dusk, talk to Marrow Pike and Sister Edra by the inner door. He is waiting for the last note of the work bell to die away.*

**Marrow Pike** “I’m Marrow. I’m about to ring for supper. Edra likes to hear the cutters finish first. She says their bell should get to be the last sound for a minute.”

**Sister Edra** “I spent fourteen years going down on that bell. If I wanted to hear another one chasing it I’d have stayed at the tunnel mouth and got somebody to shout.”

**Player** “What brought you up here?”

**Sister Edra** “The man I took over from kept falling asleep on the bench and having to be woken up to eat. I started giving him my place at supper. One evening I sat down in a different spot, and found I’d been wanting my own chair for years.”

**Player** “Does that mean we’re waiting to eat?”

**Marrow Pike** “A little while. You could put your pack down while she has her minute. It’ll be easier to pick up after you’ve eaten.”

*Private recognition on receipt of the letter, main only. Marrow waits to be alone with the player.*

**Marrow Pike** “I read the letter from Tallyport. If you’re here for a quiet place to practise, we can use the table where Edra and I mend the lamps.”

**Player** “I’m here to look around first.”

**Marrow Pike** “Then stop wherever you’ve found something to look at. We’ve got people who can spend all afternoon at one stone.”

*Neutral repeat.*

**Marrow Pike** “I did ring early the other evening. I could still hear the work bell under mine. Edra let me finish and told me she used to do the same.”

### V-06B — A light you can cover

*Talk to Aurel Dunn at the training hall entrance between activities. A lamp shutter clicks.*

**Aurel Dunn** “Can you hear that close? The hinge is loose. My pupil thought she’d got it to stop sticking, so I asked her to close it with my hand next to it. She heard it before I felt anything.”

**Player** “Would you like me to take a look?”

**Aurel Dunn** “Listen to the next one. There. It makes a different sound when the little catch seats. That’s what I can rely on in the dark.”

*Lorne Vey is on the terrace. Talk during daylight or use Silla’s replacement by the gathering, only when she is present.*

**Lorne Vey** “My family cuts crystal. I used to bring them the nicest pieces in my pockets and they’d try to tell me why I should’ve left them on the bench. These days I bring tea. Nobody’s had notes on the tea.”

**Silla Grey** “Lorne’s started tying the tea cloth in a knot so the cutters can tell which jug he carried. I think he’s hoping they’ll ask him for notes.”

*During rain, at shelter.*

**Silla Grey** “I’d sit this end. Everybody thinks these coats will dry faster if we all sit next to each other. So far we’ve just got two coat sleeves between us and nowhere to put our elbows.”

### V-06C — Coming off shift

*Talk at the Glowworm.*

**Glowworm Innkeeper** “If you’re coming off shift, you can sit wherever there’s room. If you’re looking for a quiet table, there’s one upstairs. We’ve one man down here who can tell you the whole day’s work by imitating his hammer.”

**Player** “I’ll look at the menu.” *Open food service.* / **Player** “Does anybody ask him to stop?”

**Glowworm Innkeeper** “We ask him to do the little hammer when it’s late.”

*If Orrin publicly witnessed the named main character bring the Kell mark back to the monastery, outside the job offer.*

**Orrin Dusk** “I was there when you brought the mark in. The deep crew had just gone below and I had to explain to them later why there were people standing all the way to the bottom step. I think I got it right. They had a lot of questions about the step.”

*Otherwise, with no job conversation due.*

**Orrin Dusk** “There’s a room at the Archive where I do small repairs. If you hear a hammer, give it a minute before asking me anything. I need to count my blows.”

### V-06D — Bring relief into the workings

*Crystal Archive, both contacts. Marrow Pike offers the job. Orrin Dusk runs deep-lamp.*

**Marrow Pike** “One of our cutters has stayed down past her relief. Orrin can take her place. I’ve got a spare lamp for his way down, but its shutter catches halfway. Would you help him get ready or go down beside him?”

**Player** “Yes. I’ll talk to Orrin.” / **Player** “I can’t go just now.”

*Accept or return while accepted.*

**Marrow Pike** “Orrin Dusk is here at the Crystal Archive. He’s got the lamp on the bench.”

*Defer.*

**Marrow Pike** “Then please leave the bench clear for him. I’ll set a bowl out for when she gets back.”

*Worker menu.*

**Orrin Dusk** “I’ve got my own light and a spare that’s no good as it stands. You can fix the spare here and I’ll take both lights down. Or you can come with me on the one good lamp and guide her on the way up.”

**Player** “Let me free the shutter.” *repair.* / **Player** “I’ll go down with you.” *relief.*

*Repair failure. The flame gutters when the shutter catches.*

**Orrin Dusk** “Put it on the bench and let it cool. Did you feel it stick before you saw it move? It’s doing the same thing every time.”

*Repair success. The shutter moves freely and the flame holds.*

**Orrin Dusk** “That stays open where I put it. I’ll take it down and send her back up. Tell Marrow he can put the kettle on.”

*Relief failure. Loose stones shift underfoot. Orrin takes the light back to the last bend.*

**Orrin Dusk** “Put your feet where I stopped. We can go together from here when you’ve got your breath.”

*Relief success. At the bottom, Orrin takes the shift and you walk the cutter back to the entrance.*

**Orrin Dusk** “Let her carry the light once you reach the bend. She’ll know the way home from there. Tell Marrow we’re both where we’re supposed to be.”

*Retry menu.*

**Orrin Dusk** “The bench is clear if you want the lamp again. Or we can make it down together.”

*Report and claim. Repair.*

**Marrow Pike** “She came up with her hand on the lamp shutter. She showed me how smooth it was before she sat down. I’ve saved you the pay here.”

*Report and claim. Relief.*

**Marrow Pike** “Thank you for walking her back. She asked after your legs before she’d even sat down herself. There’s your pay.”

*Completed return or neutral report where success is known.*

**Marrow Pike** “The cutter’s had her supper. She asked to put her own name down for relief next week, so our Orrin might get a hot meal for once.”

## Highwatch

### V-07A — A place beside everybody

*Talk to Brother Tern as he unrolls a long runner in the monastery passage. Britta Lund has a basket of thawing mittens.*

**Brother Tern** “I’ll dry the runner if you can get it off me. The tower watch comes in with wet feet, then the cooks come along and ask why nobody told them somebody was drying the floor.”

**Britta Lund** “Here. Give me the other end. You spend too long doing things by yourself and start to think they’re all a long job.”

**Player** “What can I take?”

**Britta Lund** “The basket. If a mitten drips down your leg, put that end out over the floor. I’ll come to the door with you.”

**Player** “Whose mittens are they?”

**Brother Tern** “Most of them belong to people who’ve got two hands and one dry mitten. I don’t put names on the shelf anymore. I was very proud of the list until Britta showed me three gloves we’d put out for people who’d gone down the mountain.”

*Britta takes the basket at the door. The exchange ends there.*

*Neutral return.*

**Brother Tern** “I’ve left the runner where it’s meant to go. If you see Britta, tell her I did remember the floor, and ask her where she put my mittens.”

### V-07B — A bench for a sister

*Talk to Calla Vane at the Watch Lodge outside the job menu. She turns the edge of her sleeve back.*

**Calla Vane** “That says Bren. People always say their sister taught them everything. Mine taught me why to turn the lantern inward before I open a door. We spent a whole night relighting hers because she wanted me to learn it before she told me.”

**Player** “Are you going to the meeting?”

**Calla Vane** “If I’m off the tower. When I get a seat, I try to take the end, so I can get up before anyone has to squeeze their knees in.”

*On public report of the active main character earning Highwatch’s mark, after a gap since the last visit.*

**Calla Vane** “We heard your name up at the watch. You might get a greeting from people you haven’t met. I told the crew to give you a chance to say hello first.”

*Ordinary return, including an early visit.*

**Calla Vane** “Have you got your breath yet? Stop before you try to answer. I see people come up that stair every day and half of them insist they’re fine before they sit down.”

### V-07C — The warmest chair

*Talk at the Warm Hearth.*

**Warm Hearth Innkeeper** “The warmest seat goes to whoever’s been out longest. There’s a watchman telling me he’s been outside since yesterday. He’s had his lunch beside my fire twice.”

**Player** “Can I see what’s cooking?” *Open food service.* / **Player** “I’m just warming up.”

**Warm Hearth Innkeeper** “Stay as long as you like. Hang the coat up while you’re in. The people who dry their coats on their own shoulders end up back here before dark.”

*During snowfall, Ivo Strand outside the inn.*

**Ivo Strand** “We’ve had this much snow on a day when I wore my best shoes to town. I wear the other ones now and stay indoors when I want to look good.”

*Dry winter or ordinary cold weather, when there is no snowfall.*

**Ivo Strand** “I pulled my boots up against the fire once and left the soles at the inn. The keeper saw me go out and then I heard him shout that I’d forgotten something.”

### V-07D — Relieve the tower watch

*Watch Lodge, both contacts. Calla Vane offers the job. The Watch runner runs tower-watch.*

**Calla Vane** “I’m Calla. The upper watch are coming down, and the shelter needs a lit lantern before dark. I’ve got a runner here and two things to put in order. Will you take one of them?”

**Player** “Yes. I can help.” / **Player** “I’ll leave it with you.”

*Accept or return while accepted.*

**Calla Vane** “Talk to the runner here at the Watch Lodge. If you go up, use the rail where the steps turn. The wind gets under your arm there.”

*Defer.*

**Calla Vane** “All right. Give the watch room if you meet them on the stair.”

*Worker menu.*

**Watch runner** “I can take whichever end you don’t want. The lamp’s got a hood and the last stair will try to blow it right out anyway. Or you can go down with the watch. They’ve been standing all day and they won’t tell you when their legs are tired.”

**Player** “I’ll take the lantern up.” *deliver.* / **Player** “I’ll bring the watch down.” *watch.*

*Deliver failure. Wind puts out the lantern on the upper step.*

**Watch runner** “Come back under the wall while I light it. We’ll go again when we can get the hood round the flame.”

*Deliver success. The lamp is still burning in the shelter. The runner turns toward the returning watch.*

**Watch runner** “It’s hung where it belongs. I’ll go and see them down. Tell Calla there’s light at the top.”

*Watch failure. A shutter swings across the landing and the watch stop above it.*

**Watch runner** “Steady. I’ll hold everybody back while we clear it. Take the next group only when you’ve got room to turn.”

*Watch success. The last watcher reaches the lodge. The runner shoulders the lantern.*

**Watch runner** “They’re all in. Tell Calla while I take this up. If I lose my hat, it’s the brown one today.”

*Retry menu.*

**Watch runner** “The flame’s easy enough to relight. The watch can wait on the wide step. Which end do you want this time?”

*Report and claim. Deliver.*

**Calla Vane** “I can see the shelter light from down here. Thanks for getting it over the top step. Here’s your pay.”

*Report and claim. Watch.*

**Calla Vane** “The upper watch are getting feeling back in their feet. We’ve got a lantern going up as well. I’m grateful you got them all in.”

*Completed return or neutral report where success is known.*

**Calla Vane** “Everybody’s where I need them. They asked if they could take turns being on stairs tomorrow. I told them I’ll worry about tomorrow at supper.”

## Aldermoot

### V-08A — The second reading

*Talk to Brother Asa in the monastery. Lune Farrow is reading a draft aloud to him.*

**Lune Farrow** “It says the gate will close after the last cart. The last cart will only become the last cart after it’s gone through. So I’ll be out there all night asking for one more.”

**Brother Asa** “What do you want people to do?”

**Lune Farrow** “Come early if they’ve got a cart. I can write a time down. Then I’ll have to ask who holds the gate when my shift ends.”

**Player** “Is it always this quiet in here?”

**Brother Asa** “We read drafts so we can hear them fail before anyone has to act on them. The noise you heard on the way in was somebody hearing his fail for the first time.”

**Player** “What if someone misses the time?”

**Lune Farrow** “I should say who to speak to. Thank you. I was planning on standing there until everyone else had gone home, which I keep forgetting I’m allowed to stop doing.”

*Private recognition after Asa receives a letter and identifies the named main character. Offer on a quiet bench with Lune absent.*

**Brother Asa** “Tallyport sent me a letter with your name. If you came in to look at a practice table, have a seat. I can add a blank sheet beside it for anything you want to ask.”

**Player** “Why a blank sheet?”

**Brother Asa** “When I get the question in my own words, I can tell what I still want to know. You can fold it up and keep it when you go.”

*Neutral repeat.*

**Brother Asa** “Lune’s done here for the day. I’ve taken my shoes off and I’m waiting for someone to ask me to make a decision before I put them back on.”

### V-08B — A view from the last row

*Talk to Scrivener Hale Quarto on the public street. He carries a folded seating cloth.*

**Scrivener Hale Quarto** “Hale Quarto. I’m going to look for my brother at the coliseum. We agreed on the last row, so at least I know where to start once I find out which side he meant.”

**Player** “What’s on the cloth?”

**Scrivener Hale Quarto** “The name of the person who’s got the house keys. I don’t know why he always picks me. He’s very good at finding a seat and I’ll be the one standing up at the end.”

*After the grand final, if Hale saw the main character become champion and is back on the street. One recognition, then ordinary encounters.*

**Scrivener Hale Quarto** “My brother saw you take the last bout, and I saw him stand up. He’s been saying he couldn’t see a thing from where I put him. I told him we’d both remember whose fault it was next year.”

**Player** “Did you find him in the last row?”

**Scrivener Hale Quarto** “He was down two rows before I’d sat down. Left his seat next to mine empty, though. He thought I’d want it when I got back.”

*Offer that question only if this character heard the earlier first meeting.*

*Neutral when the coliseum is quiet.*

**Scrivener Hale Quarto** “I’m going to sit a minute before I go home. If you’ve been on marble all day, nobody can hear the difference when you sit down. You have to do it for your own feet.”

### V-08C — A place to leave the ink

*At the Blotted Page.*

**Blotted Page Innkeeper** “You can eat with a book open as long as you set the ink on the tray. Somebody once brought back a borrowed book and asked me to say the gravy was here when it arrived.”

**Player** “What’s on for supper?” *Open food service.* / **Player** “Did you?”

**Blotted Page Innkeeper** “I said where I’d been standing when I saw him turn the page. Six months later he still puts his thumb over that corner when he comes in.”

*Iona Vale at the architect’s office, independent of the inn.*

**Iona Vale** “I draw the plans. If you’ve come to look at a house, tell me what you want to do when you get through the door. I had a man ask for a big sitting room. What he really wanted was a place to take his boots off without somebody asking him to move.”

**Player** “I’d like to look at the plans.” *Open the house blueprints service.* / **Player** “I’m only looking round.”

**Iona Vale** “Then have a look at mine. When it rains I get my best work done with my feet on that little board under the desk.”

*In rain at her office.*

**Iona Vale** “Let your coat drip on the sill if you’re coming in. I draw the eaves long for a reason. My father used to set his chair out in the rain and wait for the water to reach it.”

### V-08D — Open a way into the hall

*Guildhall and Council Palace. Lune Farrow offers the job. Petra Voss runs hall-entrance. This is the public hall on an ordinary sitting day.*

**Lune Farrow** “I’m Lune, one of the clerks. The main door to the public hall’s jammed and people are waiting to come inside. I tried lifting it myself and now a corner’s on the floor. Petra knows the hinge. She knows who has the side key too. Would you help her get people in?”

**Player** “Yes. Where is she?” / **Player** “I have to be somewhere else.”

*Accept or return while accepted.*

**Lune Farrow** “Petra Voss is at the Council Palace. I’ll be here making sure everybody knows where they’re supposed to wait.”

*Defer.*

**Lune Farrow** “Right. Can you give the people at the door a little room when you pass?”

*Worker menu.*

**Petra Voss** “We can lift the main door and reset the lower hinge. It needs two people to do it without taking weight on the bent side. If you’d rather work with the crowd, I’ll give you the side key. Bring them through in small groups so the steps stay clear.”

**Player** “Let’s reset the hinge.” *hinge.* / **Player** “I’ll bring people through the side door.” *side-door.*

*Hinge failure. The lower corner still drags across the floor.*

**Petra Voss** “Set it back on the block. I’ll take the weight closer to the hinge this time. Tell me when you want to lift.”

*Hinge success. The door swings back without touching the floor.*

**Petra Voss** “There. I’ll hold it while they come in. Let Lune know she can start getting them seated.”

*Side-door failure. Several people step onto the landing at once.*

**Petra Voss** “Wait for the landing to clear. Ask the next group to leave a gap so somebody can go back down if they need to.”

*Side-door success. The last visitor comes in through the side door, leaving the landing free.*

**Petra Voss** “That’s all of them. I’ll post someone here for anyone who comes late. Go and tell Lune the hall’s open.”

*Retry menu.*

**Petra Voss** “The main door’s on its block and I have the side key. We can have another go at either one.”

*Report and claim. Hinge.*

**Lune Farrow** “Petra made me open the door myself. It went all the way back. I think I’ll spend some of tomorrow getting the hang of that with nobody waiting. Here’s your pay.”

*Report and claim. Side door.*

**Lune Farrow** “Everyone’s seated. One lady used that door twenty years ago and asked why we hadn’t moved the mat since. I think she means to come to the next sitting. Here’s your pay.”

*Completed return or neutral report where success is known.*

**Lune Farrow** “Everyone got in. I set a chair by the door afterwards in case the next person has to wait. It’s the one I used to keep beside my desk for my coat.”

### V-08E — Thorne’s reading chair

*Ordinary talk with Ilva Thorne outside the Aldermoot public reading room, independent of the pilgrimage and any exploration. She has folded a scrap of paper under a chair leg.*

**Ilva Thorne** “Ilva Thorne. I mind the reading room on the days the clerks are busy. Have a seat if you’re going in. If the chair moves when you lean, take the paper from my table and fold it once more.”

**Player** “Couldn’t you ask a carpenter to mend it?”

**Ilva Thorne** “I have. Twice. He sits down to hear what’s wrong and every time I’ve already put the paper under it. So he sits in a perfectly good chair and thinks I’m asking him to keep me company.”

**Player** “Do you mind the company?”

**Ilva Thorne** “No. I go and fetch the other chair while I’ve got him where I want him. That one’s got a loose rail and he’ll do it for me if I let him turn it over.”

*Repeat after this conversation.*

**Ilva Thorne** “The chair’s been mended. I’ve put it beside the window. He called it his chair before he left, so I think he’ll be back. If you want it first, take it.”
