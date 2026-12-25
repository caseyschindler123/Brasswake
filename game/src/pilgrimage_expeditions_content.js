/* Player readings adapted from DEPTHS.md. The rules select only earned readings for presentation. */
const PilgrimageExpeditionContent = (() => {
  const regions = [
    {
      "region": 1,
      "id": "bilge-vaults",
      "name": "Bilge Vaults",
      "approach": {
        "title": "Dock notice",
        "first": "The old ropewalk is open. It’s easier to see the floor by lamplight. The harbour buys rope upstairs nowadays. If you feel a tug on what you’ve brought, let go first and look second.",
        "repeat": "The upper steps are usable. Tie off anything you’re bringing back."
      },
      "floors": [
        {
          "reading": {
            "title": "Bosun Marr’s slate",
            "text": "My sister brought another batch of short rope and they refused to pay her for the ends. Those ends have kept more men on this quay than the long pieces have. I put a hook low down for her lamp. She’ll fetch it herself."
          },
          "reread": "The hook below the slate is bent from use.",
          "afterSeal": {
            "title": "Seal tag",
            "text": "If I’m still here at the watch change, send my relief home. He has a baby and I’ve slept already."
          }
        },
        {
          "reading": {
            "title": "Quartermaster Crewe’s chalk",
            "text": "I moved the tallow up a shelf. Someone came through at night and moved a bunk up too. I asked who’d done it and everyone from the night gang said it was already there when they arrived."
          },
          "reread": "The outline of the bunk is still black against the flood line."
        },
        {
          "reading": {
            "title": "First Mate Vale’s copy",
            "text": "The harbour heard all six owners before it heard a sailor. She stood up to tell them what their ship had struck. The clerk asked whose crew she was with. She said she’d come from the ship that did the rescuing, and he had to reach for another sheet."
          },
          "reread": "The second sheet is folded around the first."
        },
        {
          "reading": {
            "title": "Salvage order",
            "text": "Before anyone pulls the keel clear, find out who is underneath it. I can do without the bell another day."
          },
          "repeat": "The wreck has shifted. This side of the chest is dry today."
        }
      ],
      "trophy": {
        "name": "The Admiral’s Striker",
        "inscription": "There’s a hollow in the end of the striker where a small hand could have held it. The ship’s stamp is on the heavier end. The bell had to be heard above the wind."
      }
    },
    {
      "region": 2,
      "id": "sunken-sluice",
      "name": "Sunken Sluice",
      "approach": {
        "title": "Canal notice",
        "first": "The wheel still turns. We left the bank walk open so you can come back up if a board gives way. If you meet something in the channel, remember it swims better than you do.",
        "repeat": "The bank walk is still open."
      },
      "floors": [
        {
          "reading": {
            "title": "Lockmaster Fen’s board",
            "text": "Leave the lower inlet open until the eels have gone through. My predecessor put a wave here so the new hands could tell that wheel from the drain. His fingers shook by the end. I can still read all of it."
          },
          "reread": "A wave is burned into the edge of the old wheel stop.",
          "afterSeal": {
            "title": "Duty card",
            "text": "Work the wheel from the bank. If there’s someone in the inlet, get them up the steps before you pull."
          }
        },
        {
          "reading": {
            "title": "Reedwife Sena’s note",
            "text": "We set out twelve poles for twelve people. We came back with eleven, and I nearly went down again in the dark before Sedge told me he’d taken his home to set the peas with. I’ve written his name on it now."
          },
          "reread": "Sedge’s peg has a bit of old pea string around it."
        },
        {
          "reading": {
            "title": "Silt Captain Orr’s mark",
            "text": "I meant to cut the ash and lay new stone. A woman from the far bank showed me how the roots held the mud in her yard. We kept the ash and went round. We saved so much stone I had to find something else for the crew to do."
          },
          "reread": "The stones turn to let a live root through."
        },
        {
          "reading": {
            "title": "Bank receipt",
            "text": "We weighed every load on the way in. We weighed the balance from the other bank. Even on the worst day the hand on the far crank got a dry place to stand."
          },
          "repeat": "Water runs from the bottom of the chain as the chest opens."
        }
      ],
      "trophy": {
        "name": "The Weir’s Balance",
        "inscription": "The weight is polished more on the underside than at the ring. Somebody lifted it from below when the chain stuck. The stamped arrow points towards the bank."
      }
    },
    {
      "region": 3,
      "id": "old-barrows",
      "name": "Old Barrows",
      "approach": {
        "title": "Mound notice",
        "first": "Keep the passage clear if someone comes with flowers. If you must set something down, set it beside the wall so the next person can get past.",
        "repeat": "The mound is open. Leave room in the passage."
      },
      "floors": [
        {
          "reading": {
            "title": "Offering slab",
            "text": "My father carried the lamp at fourteen burials. At his own, I found thirteen people who remembered him. The last bowl is for the woman who came in when we’d all gone to bed. I heard her set it down."
          },
          "reread": "One little bowl is carved beyond the row where the names end."
        },
        {
          "reading": {
            "title": "Shieldbearer Orlen’s tablet",
            "text": "He told us to take the side door, so none of us would have to carry him up another step than we’d carried anybody else. We did it. The masons had to make the side door a bit wider before he died."
          },
          "reread": "The cuts on the left jamb are newer than the worn stones across from it."
        },
        {
          "reading": {
            "title": "Marshaler Cenn’s paper",
            "text": "Leave the crown on the chair. I put the other things in the boat where the family can see them. There’s a shoe of his I meant to mend. I’ve brought the other one as well."
          },
          "reread": "The bottoms of the shoes were patched more than once."
        },
        {
          "reading": {
            "title": "Bier plate",
            "text": "I took the end outside the door. By the time we arrived his sister had come down the hill and put her hand under mine. I’d been counting bearers by their handles. There were more people carrying him than that."
          },
          "repeat": "The bier is level again. Dust has settled on the empty handles."
        }
      ],
      "trophy": {
        "name": "A Worn Bier Handle",
        "inscription": "The outside is carved with flowers. The inside is worn down to a finger’s width where the bearers took the wood in their hands."
      }
    },
    {
      "region": 4,
      "id": "tanglewarren",
      "name": "Tanglewarren",
      "approach": {
        "title": "Woodcutters’ board",
        "first": "The big elm is still standing. If you take a peg from a path, put it back before you come out. Somebody else will have seen it and counted on getting home by it.",
        "repeat": "The elm mouth is clear. The roots nearest the stream are slick."
      },
      "floors": [
        {
          "reading": {
            "title": "Old Hookjaw’s plank",
            "text": "I left the spade at the fork, and Mina carried it up for me. On Tuesday she left it there herself and we both walked past. The little things that live under it had a splendid week."
          },
          "reread": "The old scrape where the spade rested has filled with fine dark soil."
        },
        {
          "reading": {
            "title": "Runner’s slip",
            "text": "I’ve run a cord where the silk hides the wall. It’s for your free hand. If someone calls from the dark, answer once and listen. I’ve mistaken my own voice for someone else twice already."
          },
          "reread": "The thread was tied from the height of a child’s shoulder."
        },
        {
          "reading": {
            "title": "Silk Keeper Rusk’s note",
            "text": "We put our hands through the old skin to show the children how big the wyrm had been. I could get my arm all the way to the elbow. I came once more to look, after I’d told everybody else to stay out."
          },
          "reread": "A torn end of the skin is still caught above the bowl."
        },
        {
          "reading": {
            "title": "Store lid",
            "text": "I knew the tree had gone over because there was suddenly sun where I was working. We took the day off. Most of us had never seen the hill from down there."
          },
          "repeat": "Fine soil falls off the wrapped lid. A little of it gets in the hinge."
        }
      ],
      "trophy": {
        "name": "The Taproot’s Runner Peg",
        "inscription": "Someone carved a little lip under the head so a runner could pull it free one-handed. Linen clings to the notch where the cord was whipped."
      }
    },
    {
      "region": 5,
      "id": "slagdeep",
      "name": "Slagdeep",
      "approach": {
        "title": "Foundry notice",
        "first": "Come in by the cold side. Don’t pull anything with a load hanging on it. If a shutter’s stuck, you can get round it on the old return walk.",
        "repeat": "The cold side is open. Use the return walk if the shutter hangs."
      },
      "floors": [
        {
          "reading": {
            "title": "Pumpman Garet’s rail tag",
            "text": "I’ve left the step narrow so the carts can’t come through while we fetch the horse. Ada had a gate like that at her place. She cut a hoof on the post so you could read it coming from either way."
          },
          "reread": "The hoof is split down one edge where the tag cracked."
        },
        {
          "reading": {
            "title": "Pourmaster Kett’s tag",
            "text": "I made the mould shallow to cast it in a hurry. The woman who came for it put her hand on my wrist and asked me to pour it again. She had stones in her shoes from coming up the path, and she still waited."
          },
          "reread": "There are two thicknesses marked on the same tag."
        },
        {
          "reading": {
            "title": "Damper Keeper Judd’s plate",
            "text": "The shelter caught heat from the return flue. At the end of the shift I sat there to cool off anyway. My coat would be clean on the inside and hot on the outside for half the walk home."
          },
          "reread": "There’s a smooth patch on the plate where Judd rested his elbow."
        },
        {
          "reading": {
            "title": "Finishing order",
            "text": "When you lift the mould, wait until you can see the boy on the other end of the tongs. We’ve had the light moved twice. He can still see you sooner than you can see him."
          },
          "repeat": "A little rust breaks off the screw and lands on the finishing order."
        }
      ],
      "trophy": {
        "name": "The Foundry Master’s Ladle Heel",
        "inscription": "The iron’s bare where the ladle rested on the rail every evening. There’s space on the band for two workers to have stamped their names. Only one stamp went deep."
      }
    },
    {
      "region": 6,
      "id": "crystal-vaults",
      "name": "Crystal Vaults",
      "approach": {
        "title": "Survey board",
        "first": "The passages beyond the iron pegs reflect your light. If you see a lamp on the other side of the pool, put one hand over your own and see if it goes out.",
        "repeat": "The iron pegs still mark the dry approach."
      },
      "floors": [
        {
          "reading": {
            "title": "Surveyor Rell’s scrap",
            "text": "We left a lamp here for the second party. Somebody turned the wick down and it lasted all night. I’d have thanked them, if they’d admitted to touching it."
          },
          "reread": "The lamp ring is smoked along one side."
        },
        {
          "reading": {
            "title": "Bellkeeper Sorn’s sleeve scrap",
            "text": "I put linen round the post so I could lean on it without a ringing in my teeth. At the end of the watch I could still hear it. My boy came down with breakfast and could hear it too, all the way up the stair."
          },
          "reread": "The linen was torn from the end of a sleeve."
        },
        {
          "reading": {
            "title": "Lampwright Del’s note",
            "text": "I hung the light here where it wouldn’t come up behind anybody in the pools. You can see yourself coming in the old glass. The first time I saw another person in there with me, it took a long time to understand that she was holding my lamp."
          },
          "reread": "The hook turns towards the wall and keeps the light low."
        },
        {
          "reading": {
            "title": "Survey return",
            "text": "One raised lamp. Two fallen lamps. One man still down there. My foreman wrote ‘two losses’ and I made him start another line."
          },
          "repeat": "A point of light goes out in the piece of glass beside the latch."
        }
      ],
      "trophy": {
        "name": "The Surveyor’s Hooded Prism",
        "inscription": "The hood casts a small circle of light when you turn it towards a lamp. The worn grip lets one person carry it and keep the other hand free."
      }
    },
    {
      "region": 7,
      "id": "ice-halls",
      "name": "Ice Halls",
      "approach": {
        "title": "Haulage sign",
        "first": "Stamp the snow out of your boot cleats before taking the steps. We left a rope on the sheltered side. Take care when the wind sets in across the ravine.",
        "repeat": "The rope is still there. Keep to the steps."
      },
      "floors": [
        {
          "reading": {
            "title": "Sledmaster Arn’s slate",
            "text": "They sent us a better sled and another case of books. We took the case off and carried it through in handfuls. The better sled is still on the landing. We put a blanket on it so at least someone could sit down."
          },
          "reread": "The blanket is frozen flat where it folds over the runner."
        },
        {
          "reading": {
            "title": "Cistern Watch Edda’s card",
            "text": "Leave the half pail for the girl on the next round. She’s been making the steps twice in the time it takes me to do them once. I’ve spoken to her father about it and he said she does it fast so she can read till midnight."
          },
          "reread": "One line is scratched inside the pail halfway up."
        },
        {
          "reading": {
            "title": "Rope Keeper Voss’s paper",
            "text": "I heard the bell where the rope had snapped. It was the loose end of a buckle on Sval’s pack. He was carrying the proper bell down to us on his shoulders and asked if we’d make him a cup of something before we hung it."
          },
          "reread": "A strip of cloth protects the handrail where the rope rubbed."
        },
        {
          "reading": {
            "title": "Court receipt",
            "text": "Blankets for six. I brought seven because I didn’t know who’d come to fetch them. That’s how we met Sval."
          },
          "repeat": "The lid opens against the cold with a small crack."
        }
      ],
      "trophy": {
        "name": "The White Hart’s Discarded Crown",
        "inscription": "This fork of antler dropped of its own accord. A watch hand cut the year into the base, from a place where the hart could have come back for it."
      }
    },
    {
      "region": 8,
      "id": "sealed-stacks",
      "name": "Sealed Stacks",
      "approach": {
        "title": "Readers’ notice",
        "first": "Downstairs books are out of circulation. If you do go in, keep loose pages with the volume they came out of. It has taken some families two generations to find where they belong.",
        "repeat": "Keep each loose page with its book."
      },
      "floors": [
        {
          "reading": {
            "title": "Head Clerk Pellin’s slip",
            "text": "There’s a good copy of the repair book with one corner missing. Leave that corner missing. The carrier cut it off to make a new buckle for her shoe, and we got the rest of the book back dry."
          },
          "reread": "The book is thick enough to hold open without a weight."
        },
        {
          "reading": {
            "title": "Rollkeeper Mett’s note",
            "text": "If someone’s name won’t fit on the printed line, write small where you can and borrow the line below. The next keeper can have a piece of paper from my drawer if they’re short."
          },
          "reread": "Mett’s drawer is full of narrow slips cut from the edges of forms."
        },
        {
          "reading": {
            "title": "Seal Clerk Vos’s note",
            "text": "A letter came without a name on the outside. I could have used the light to read through the fold. I put it back here, and the woman who came for it brought me some string so we could tie it shut properly."
          },
          "reread": "Two strands of green string lie beside the empty envelope."
        },
        {
          "reading": {
            "title": "Archive receipt",
            "text": "Received with the help of the porter, the binder and the woman who walked the south road after dark. I’ve left enough space underneath for whoever brings the next one."
          },
          "repeat": "The old clasp prints a shallow circle in the dust as it falls back."
        }
      ],
      "trophy": {
        "name": "The Archivist’s Resting Seal",
        "inscription": "The stamp has been filed flat across the feet so it can sit on a desk. It bears a second handle where a left-handed clerk asked for one."
      }
    }
  ];
  const accounts = [
    {
      "title": "A wave on the line",
      "variants": [
        "I landed a Bellwater Tench. Light ran through the little rays of its fin. I drew the ring with the slit at the foot and the wave under it before I lost the shape. It could be how they all look, or it could have been something about that fish.",
        "I took a rubbing from the inlet wheel in the old gatehouse. Somebody has stamped INLET over what’s left of the mark. The plate tells a keeper to look for a shining fish in the quiet water of the lake coves when the light changes."
      ]
    },
    {
      "title": "Under the cap",
      "variants": [
        "I was under a roof I didn’t know. A white stag stopped close enough that I could see the hair lying flat round its eyes. I’ve drawn the end of the beam as I remember it. A bell hung in the ring, open at the foot like a gate.",
        "I stood beside Nell’s terrace and rubbed the bell from the old beam. Its tag reads SHELTER, but I couldn’t make out the clapper. The little plaque underneath says people have seen the whole carving in Dreamveil."
      ]
    },
    {
      "title": "One print stays behind",
      "variants": [
        "When the courser shifted, I saw an older hoof mark sunk in the clay. I thought it was another print until I found the cut around it. Somebody put that one there before the horse ever stood in the place I did.",
        "The yard tag says STILE above what looks like the top of a hoof. The lower part split away. The foreman wrote that the horses still stand by the old stile up on the Cinderwick terraces."
      ]
    },
    {
      "title": "A page that got away",
      "variants": [
        "I asked Reid about the ring. He said the old service books used that cut on side entrances for the people who did the work. He pointed me towards the returns at the Sealed Stacks. He writes his own name in the margin of every book he means to give back.",
        "I read Reid’s loose page on Nell’s bench. He’d pressed so hard under the words “service entrance” that I could make them out from the back. He put a small drawing of the returns desk beside it."
      ]
    },
    {
      "title": "Chalk on the cuff",
      "variants": [
        "Gus had chalk on his sleeve. He drew three arcs on my scrap of paper and held it up to the window. I could see the line from the other side. He said he’d learned the trick from a smith."
      ]
    },
    {
      "title": "The names below the hands",
      "variants": [
        "I read the shallow letters on the family slab. They put down a hand for each of the people who held the load, then they let each person give a name or leave the stone blank. I put my palm where one person refused. There’s enough stone left for it."
      ]
    },
    {
      "title": "Where the small orders went",
      "variants": [
        "I turned over the old foundry order. A smith had drawn the same blade three times, twice in black and once in red. Under the red one she’d written, ‘Watch it as it cools.’"
      ]
    },
    {
      "title": "Ordinary ways in",
      "variants": [
        "I found the service page. Someone kept the finest work wrapped in paper before it went to the buyer. I thought it was for the polish until I saw the lines left on the inside.",
        "The fold holds a scrap of wrapping paper. There’s a faint impression of a blade on it. I can just make out the same curve I saw on the order."
      ]
    },
    {
      "title": "The hanging pattern",
      "variants": [
        "I took each of the eight down long enough to read the side that faced the wall. Someone scratched ever so small inside the ring on the ladle. I fitted that rubbing over the other seven. Where the rings overlapped I could see the thin inside edge of a collar that none of them had kept whole by itself."
      ]
    },
    {
      "title": "A steward’s small envelope",
      "variants": [
        "I got a small envelope after the final. The repair crew had saved me an impression from the old stamping press. I’d have thrown away the wrapping if I hadn’t felt a ridge under my thumb.",
        "I opened the note the steward left for our champion. The repair crew’s slip kept the impression of an old stamping press. Its crest has a little gap that matches the old casting measures. At the bottom someone wrote, “Ask the next watch how they want to sign.”"
      ]
    },
    {
      "title": "Beneath the saint’s seat",
      "variants": [
        "I brushed the dirt off a little brass plate beneath the bench. Someone had pressed three circles into it. An old pilgrim said he’d once stood under a freestanding arch and seen lines of gold with his eyes shut."
      ]
    },
    {
      "title": "A place to set a cup",
      "variants": [
        "I read Vale’s account all the way through before I put my hand on anything. I opened the small spill and waited until I saw water on the bottom step. There’s room to fill a cup now. A person can take their time.",
        "I read Vale’s account before I put my hand on anything. I lowered the small spill and left the accounts in the reading clip. By the time I reached the steps I could hear water on the other side of the wall, going wherever water goes when nobody has asked it to work."
      ]
    }
  ];
  const ring='M34 48 C17 45 11 23 23 12 C36 -1 56 8 61 23 C66 36 56 46 47 48';
  const wave='M27 35 Q34 26 43 34 T58 31 M29 40 Q39 34 47 39 T58 37';
  const bell='M29 34 Q37 29 35 22 Q37 17 42 17 Q48 18 48 28 L52 34 Z M39 37 Q42 42 46 37';
  const hoof='M40 15 C31 14 27 22 30 32 Q32 37 39 39 M44 15 C53 15 56 23 53 31 Q51 37 44 39';
  const lineArt=Object.freeze({
    f01:ring+' M43 13 L43 26 '+wave,
    'f01-copy':'M13 10 L69 10 M15 45 L67 45 M29 23 Q40 13 54 24',
    f02:ring+' M42 10 L42 17 '+bell,
    'f02-copy':ring+' M29 34 Q37 29 35 22 Q37 17 42 17 Q48 18 48 28 L52 34',
    f03:ring+' '+hoof,
    'f03-copy':'M9 8 L72 8 L69 43 L57 39 L49 46 L33 40 L24 46 L11 42 M30 31 C31 17 53 16 54 31',
    f06:ring+' M37 19 L37 28 L34 25 L32 28 L37 37 L47 37 L51 28 L48 24 L43 29 L43 18',
    f09:ring+' M31 44 C18 32 20 18 32 11 C44 6 60 15 58 29 Q56 38 48 44',
    f11:'M8 7 H72 V44 H8 Z M14 27 A6 6 0 1 0 26 27 A6 6 0 1 0 14 27 M34 27 A6 6 0 1 0 46 27 A6 6 0 1 0 34 27 M54 27 A6 6 0 1 0 66 27 A6 6 0 1 0 54 27',
  });
  // Fixed positions in one common coordinate system. Only earned paths go to the renderer.
  const tracings = Object.freeze([
    'M42.6632 -76.9665 A88 88 0 0 1 76.9665 -42.6632 M-90.4788 -362.8906 A374 374 0 0 1 90.4788 -362.8906 M-41.3933 -393.8307 Q-34.4944 -328.1922 0 -174 Q34.4944 -328.1922 41.3933 -393.8307',
    'M-34.1641 -127.5022 Q-147.6577 -119.5709 -262.5538 -27.5955 M121.7625 -353.6239 A374 374 0 0 1 255.0674 -273.5263 M91.1043 -340.0059 Q74.0222 -276.2548 68.9276 -170.6018 Q138.6556 -250.1412 170.653 -307.8661 M221.5208 -273.5554 Q179.9856 -222.2637 146.3711 -146.3711 Q222.2637 -179.9856 273.5554 -221.5208',
    'M34.1641 -127.5022 Q147.6577 -119.5709 262.5538 -27.5955 M277.9362 -250.2548 A374 374 0 0 1 353.6239 -121.7625 M307.8661 -170.653 Q250.1412 -138.6556 229.0144 -92.5278 Q276.2548 -74.0222 340.0059 -91.1043',
    'M76.9665 42.6632 A88 88 0 0 1 42.6632 76.9665 M362.8906 -90.4788 A374 374 0 0 1 362.8906 90.4788 M393.8307 -41.3933 Q328.1922 -34.4944 301 0 Q328.1922 34.4944 393.8307 41.3933',
    'M141.0252 -37.7876 Q126.4934 -156.2063 28.9544 -275.4826 M353.6239 121.7625 A374 374 0 0 1 273.5263 255.0674 M340.0059 91.1043 Q276.2548 74.0222 229.0144 92.5278 Q250.1412 138.6556 307.8661 170.653 M273.5554 221.5208 Q222.2637 179.9856 146.3711 146.3711 Q179.9856 222.2637 221.5208 273.5554',
    'M141.0252 37.7876 Q126.4934 156.2063 28.9544 275.4826 M250.2548 277.9362 A374 374 0 0 1 121.7625 353.6239 M170.653 307.8661 Q138.6556 250.1412 70.8006 175.2377 Q74.0222 276.2548 91.1043 340.0059',
    'M-42.6632 76.9665 A88 88 0 0 1 -76.9665 42.6632 M90.4788 362.8906 A374 374 0 0 1 -90.4788 362.8906 M41.3933 393.8307 C97.3 339.3254 31.686 258.062 0 177 C-31.686 258.062 -97.3 339.3254 -41.3933 393.8307',
    'M34.1641 127.5022 Q147.6577 119.5709 262.5538 27.5955 M-121.7625 353.6239 A374 374 0 0 1 -255.0674 273.5263 M-91.1043 340.0059 Q-74.0222 276.2548 -70.8006 175.2377 Q-138.6556 250.1412 -170.653 307.8661 M-221.5208 273.5554 Q-179.9856 222.2637 -146.3711 146.3711 Q-222.2637 179.9856 -273.5554 221.5208',
    'M-34.1641 127.5022 Q-147.6577 119.5709 -262.5538 27.5955 M-277.9362 250.2548 A374 374 0 0 1 -353.6239 121.7625 M-307.8661 170.653 Q-250.1412 138.6556 -229.0144 92.5278 Q-276.2548 74.0222 -340.0059 91.1043',
    'M-76.9665 -42.6632 A88 88 0 0 1 -42.6632 -76.9665 M-362.8906 90.4788 A374 374 0 0 1 -362.8906 -90.4788 M-393.8307 41.3933 Q-328.1922 34.4944 -301 0 Q-328.1922 -34.4944 -393.8307 -41.3933',
    'M-141.0252 37.7876 Q-126.4934 156.2063 -28.9544 275.4826 M-353.6239 -121.7625 A374 374 0 0 1 -273.5263 -255.0674 M-340.0059 -91.1043 Q-276.2548 -74.0222 -229.0144 -92.5278 Q-250.1412 -138.6556 -307.8661 -170.653 M-273.5554 -221.5208 Q-222.2637 -179.9856 -146.3711 -146.3711 Q-179.9856 -222.2637 -221.5208 -273.5554',
    'M-141.0252 -37.7876 Q-126.4934 -156.2063 -28.9544 -275.4826 M-250.2548 -277.9362 A374 374 0 0 1 -121.7625 -353.6239 M-170.653 -307.8661 Q-138.6556 -250.1412 -68.9276 -170.6018 Q-74.0222 -276.2548 -91.1043 -340.0059'
  ]);
  return { regions, accounts, lineArt, tracings };
})();
if (typeof module !== 'undefined') module.exports = PilgrimageExpeditionContent;
