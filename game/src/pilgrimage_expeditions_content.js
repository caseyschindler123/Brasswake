/* Player readings adapted from DEPTHS.md. The rules select only earned readings for presentation. */
const PilgrimageExpeditionContent = (() => {
  const regions = [
    {
      "region": 1,
      "id": "bilge-vaults",
      "name": "Bilge Vaults",
      "approach": {
        "title": "Dock notice",
        "first": "The old ropewalk is open. Bring a lamp so you can see where you’re stepping. If something pulls on your rope, let go before you look for the cause.",
        "repeat": "You can use the upper steps. Tie down anything you’re carrying back."
      },
      "floors": [
        {
          "reading": {
            "title": "Bosun Marr’s slate",
            "text": "My sister brought another load of rope. They still won’t pay her for the short pieces, even though we use them to keep people from falling off the quay. I put a hook low enough for her to reach her lamp."
          },
          "reread": "The hook below the slate is bent from use.",
          "afterSeal": {
            "title": "Seal tag",
            "text": "If I’m here when the next watch starts, tell the man taking over he can go home. He has a baby and I’ve had some sleep."
          }
        },
        {
          "reading": {
            "title": "Quartermaster Crewe’s chalk",
            "text": "I moved the tallow to a higher shelf. Someone raised a bunk overnight, too. The whole night crew says it was like that when they arrived."
          },
          "reread": "You can still see the dark outline of the bunk above the flood line."
        },
        {
          "reading": {
            "title": "First Mate Vale’s copy",
            "text": "All six owners spoke before the first sailor got a turn. She told us what the ship had hit. When the clerk asked which crew she belonged to, she said she’d been on the rescue ship. He started a separate report."
          },
          "reread": "The second sheet is folded around the first."
        },
        {
          "reading": {
            "title": "Salvage order",
            "text": "Check who’s under the keel before you try to lift it. The bell can wait another day."
          },
          "repeat": "The wreck has shifted. This side of the chest is dry today."
        }
      ],
      "trophy": {
        "name": "The Admiral’s Striker",
        "inscription": "The lighter end has a hollow just big enough for a small hand. The ship’s stamp is on the heavy end. The crew needed to hear the bell even in high winds."
      }
    },
    {
      "region": 2,
      "id": "sunken-sluice",
      "name": "Sunken Sluice",
      "approach": {
        "title": "Canal notice",
        "first": "The wheel still turns. If a board breaks, use the path along the bank to get back up. Watch for animals in the channel.",
        "repeat": "The path along the bank is open."
      },
      "floors": [
        {
          "reading": {
            "title": "Lockmaster Fen’s board",
            "text": "Leave the lower inlet open until the eels get through. The last keeper marked the wheel with a wave so new workers could tell it apart from the drain. His hand shook, but I can still read his instructions."
          },
          "reread": "A wave is burned into the edge of the old wheel stop.",
          "afterSeal": {
            "title": "Duty card",
            "text": "Turn the wheel from the bank. If anyone’s in the inlet, help them up the steps first."
          }
        },
        {
          "reading": {
            "title": "Reedwife Sena’s note",
            "text": "We took twelve poles out and brought back eleven. I was about to go back in the dark when Sedge told me he’d taken his home for his pea plants. I’ve put his name on it."
          },
          "reread": "Sedge’s peg has a bit of old pea string around it."
        },
        {
          "reading": {
            "title": "Silt Captain Orr’s mark",
            "text": "I planned to cut down the ash tree and lay new stone. A woman across the water showed me how the roots held the bank together in her yard. We built around the tree and used much less stone."
          },
          "reread": "The stones curve around a root that’s still growing."
        },
        {
          "reading": {
            "title": "Bank receipt",
            "text": "We weighed each load as it came in and checked the balance from the other bank. Even when the water was high, the worker at the far crank had a dry place to stand."
          },
          "repeat": "Water runs from the bottom of the chain as the chest opens."
        }
      ],
      "trophy": {
        "name": "The Weir’s Balance",
        "inscription": "The underside of the weight is smoother than the ring. When the chain stuck, someone had to lift it from below. An arrow on the weight points toward the bank."
      }
    },
    {
      "region": 3,
      "id": "old-barrows",
      "name": "Old Barrows",
      "approach": {
        "title": "Mound notice",
        "first": "Please keep the passage clear for people bringing flowers. Leave your things against the wall.",
        "repeat": "The mound is open. Leave room in the passage."
      },
      "floors": [
        {
          "reading": {
            "title": "Offering slab",
            "text": "My father carried the lamp at fourteen burials. At his funeral, thirteen people came to remember him. A woman came that night after we’d gone to bed. I heard her put down the last bowl."
          },
          "reread": "Someone carved a small bowl just past the last name."
        },
        {
          "reading": {
            "title": "Shieldbearer Orlen’s tablet",
            "text": "He wanted us to carry him through the side door so we could use the same steps as everyone else. The masons widened it for him before he died."
          },
          "reread": "Someone cut the left side of the door frame more recently. The stones on the other side are worn smooth."
        },
        {
          "reading": {
            "title": "Marshaler Cenn’s paper",
            "text": "Leave the crown on the chair. I put his other belongings in the boat so the family can see them. I never got around to mending his shoe, but I brought the pair."
          },
          "reread": "The bottoms of the shoes were patched more than once."
        },
        {
          "reading": {
            "title": "Bier plate",
            "text": "I took one end of the bier at the door. His sister came down the hill and slipped her hand under mine to help. I’d counted one person per handle, but there were more of us carrying him."
          },
          "repeat": "The bier is level again. Dust has settled on the empty handles."
        }
      ],
      "trophy": {
        "name": "A Worn Bier Handle",
        "inscription": "There are flowers carved on the outside. The wood inside is worn down to the width of a finger where people held it."
      }
    },
    {
      "region": 4,
      "id": "tanglewarren",
      "name": "Tanglewarren",
      "approach": {
        "title": "Woodcutters’ board",
        "first": "The big elm is still standing. If you move a peg that marks the path, put it back. Someone may need it to find their way home.",
        "repeat": "The entrance by the elm is clear. The roots near the stream are slippery."
      },
      "floors": [
        {
          "reading": {
            "title": "Old Hookjaw’s plank",
            "text": "I left the spade at the fork and Mina brought it up for me. On Tuesday she left it there. By the time either of us noticed, it had been lying there for a week."
          },
          "reread": "Dark soil has filled the mark the spade left in the ground."
        },
        {
          "reading": {
            "title": "Runner’s slip",
            "text": "I tied a cord along the wall where the silk covers it. Hold on to it with one hand. If you hear someone call out, answer once and listen. The echo can sound like another person."
          },
          "reread": "The cord is low enough for a child to reach."
        },
        {
          "reading": {
            "title": "Silk Keeper Rusk’s note",
            "text": "We showed the children the skin the wyrm had shed. I could fit my arm inside it up to the elbow. I went back to see it again after I’d asked everyone else to stay out."
          },
          "reread": "A torn end of the skin is still caught above the bowl."
        },
        {
          "reading": {
            "title": "Store lid",
            "text": "I knew the tree had fallen when sunlight hit the spot where I was working. We took the rest of the day off. Most of us had never seen the hill from down there."
          },
          "repeat": "Fine soil falls off the wrapped lid. A little of it gets in the hinge."
        }
      ],
      "trophy": {
        "name": "The Taproot’s Runner Peg",
        "inscription": "The ridge under the head lets a runner pull it free with one hand. A few strands of linen are still caught where the cord was tied."
      }
    },
    {
      "region": 5,
      "id": "slagdeep",
      "name": "Slagdeep",
      "approach": {
        "title": "Foundry notice",
        "first": "Enter on the cold side. Leave any suspended loads alone. If a shutter sticks, use the old path back.",
        "repeat": "The cold side is open. Take the old path if the shutter sticks."
      },
      "floors": [
        {
          "reading": {
            "title": "Pumpman Garet’s rail tag",
            "text": "I kept the step narrow to keep carts out while we fetch the horse. Ada had a gate like that. She carved a hoof on the post so people could see it from either direction."
          },
          "reread": "The hoof is split down one edge where the tag cracked."
        },
        {
          "reading": {
            "title": "Pourmaster Kett’s tag",
            "text": "I made the mould too shallow because I was in a hurry. The woman who came to collect the casting asked me to do it again. She emptied the stones out of her shoes and waited for me."
          },
          "reread": "There are two thicknesses marked on the same tag."
        },
        {
          "reading": {
            "title": "Damper Keeper Judd’s plate",
            "text": "The vent heated the shelter. I still sat there to cool off after my shift. Even halfway home, the outside of my coat felt hot."
          },
          "reread": "There’s a smooth patch on the plate where Judd rested his elbow."
        },
        {
          "reading": {
            "title": "Finishing order",
            "text": "Before you lift the mould, make sure you can see the boy holding the other end of the tongs. Even after we moved the light twice, he can still see you before you can see him."
          },
          "repeat": "A little rust breaks off the screw and lands on the finishing order."
        }
      ],
      "trophy": {
        "name": "The Foundry Master’s Ladle Heel",
        "inscription": "The iron’s worn where the workers set the ladle on the rail each evening. There’s room for two names on the band. Only one stamp left a deep mark."
      }
    },
    {
      "region": 6,
      "id": "crystal-vaults",
      "name": "Crystal Vaults",
      "approach": {
        "title": "Survey board",
        "first": "The walls beyond the iron pegs reflect light. If you see a lamp across the pool, cover yours to check whether you’re seeing a reflection.",
        "repeat": "The iron pegs still mark the dry approach."
      },
      "floors": [
        {
          "reading": {
            "title": "Surveyor Rell’s scrap",
            "text": "We left a lamp here for the second group. Someone turned the wick down so it lasted all night. I’d like to thank them, but I still don’t know who did it."
          },
          "reread": "Smoke has blackened one side of the lamp ring."
        },
        {
          "reading": {
            "title": "Bellkeeper Sorn’s sleeve scrap",
            "text": "I wrapped linen around the post to soften the vibration. By the end of my watch I could still hear it ringing. My son heard it all the way up the stairs when he brought me breakfast."
          },
          "reread": "The linen was torn from the end of a sleeve."
        },
        {
          "reading": {
            "title": "Lampwright Del’s note",
            "text": "I moved the lamp so its reflection wouldn’t appear behind anyone in the pools. Once I saw a woman in the old glass beside my reflection. It took me a while to realize she was holding my lamp."
          },
          "reread": "The hook turns towards the wall and keeps the light low."
        },
        {
          "reading": {
            "title": "Survey return",
            "text": "We brought one lamp up. Two lamps fell, and a man was still down there. The foreman only recorded the lamps. I made him add the man to the report."
          },
          "repeat": "A point of light goes out in the piece of glass beside the latch."
        }
      ],
      "trophy": {
        "name": "The Surveyor’s Hooded Prism",
        "inscription": "When you point the hood toward a lamp, it casts a small circle of light. You can hold it in one hand by the worn grip."
      }
    },
    {
      "region": 7,
      "id": "ice-halls",
      "name": "Ice Halls",
      "approach": {
        "title": "Haulage sign",
        "first": "Clear the snow from your boots before you take the steps. There’s a rope on the sheltered side. Watch for strong winds across the ravine.",
        "repeat": "The rope is still there. Keep to the steps."
      },
      "floors": [
        {
          "reading": {
            "title": "Sledmaster Arn’s slate",
            "text": "The new sled couldn’t get past the landing. We unloaded the case of books and carried a few at a time. We left the sled there with a blanket on it so people could sit down."
          },
          "reread": "The blanket is frozen flat where it folds over the runner."
        },
        {
          "reading": {
            "title": "Cistern Watch Edda’s card",
            "text": "Please leave half a pail for the girl on the next shift. She can make two trips up those steps in the time it takes me to make one. Her father says she finishes early so she can stay up reading."
          },
          "reread": "There’s a line scratched halfway up the inside of the pail."
        },
        {
          "reading": {
            "title": "Rope Keeper Voss’s paper",
            "text": "I thought I heard the bell where the rope had snapped. It was a loose buckle on Sval’s pack. He’d carried the bell all the way down on his shoulders and asked for a hot drink before we hung it up."
          },
          "reread": "A strip of cloth protects the handrail where the rope rubbed."
        },
        {
          "reading": {
            "title": "Court receipt",
            "text": "We needed six blankets. I brought an extra one for whoever came to collect them. That’s how we met Sval."
          },
          "repeat": "The frozen lid cracks as it opens."
        }
      ],
      "trophy": {
        "name": "The White Hart’s Discarded Crown",
        "inscription": "The hart shed this antler naturally. A member of the watch carved the year into its base."
      }
    },
    {
      "region": 8,
      "id": "sealed-stacks",
      "name": "Sealed Stacks",
      "approach": {
        "title": "Readers’ notice",
        "first": "You can’t borrow the books downstairs anymore. Keep loose pages with their books. Some families have spent two generations trying to put the pages back in order.",
        "repeat": "Keep each loose page with its book."
      },
      "floors": [
        {
          "reading": {
            "title": "Head Clerk Pellin’s slip",
            "text": "Please leave the missing corner of the repair book as it is. The woman carrying it cut that piece off to fix her shoe buckle. She got the rest of the book back to us dry."
          },
          "reread": "The book is thick enough to hold open without a weight."
        },
        {
          "reading": {
            "title": "Rollkeeper Mett’s note",
            "text": "If a name won’t fit on one line, use the next line too. There’s spare paper in my drawer."
          },
          "reread": "Mett’s drawer is full of narrow slips cut from the edges of forms."
        },
        {
          "reading": {
            "title": "Seal Clerk Vos’s note",
            "text": "A letter came with no name on the outside. I could have read it through the paper if I’d held it up to the light. I left it folded. When the woman came for it, she brought string so we could tie it shut."
          },
          "reread": "Two strands of green string lie beside the empty envelope."
        },
        {
          "reading": {
            "title": "Archive receipt",
            "text": "The porter, the bookbinder and the woman who walked the south road after dark all helped deliver this. I’ve left space for the next person to sign."
          },
          "repeat": "The old clasp prints a shallow circle in the dust as it falls back."
        }
      ],
      "trophy": {
        "name": "The Archivist’s Resting Seal",
        "inscription": "Someone filed the base flat so the stamp could stand on a desk. A left-handed clerk asked for the second handle."
      }
    }
  ];
  const accounts = [
    {
      "title": "The mark on the fish",
      "variants": [
        "I caught a Bellwater Tench. As the water drained off its fin, I saw a ring of light with a gap at the bottom and a wave underneath. I drew it while I could still see it. I don’t know if all tench have that mark.",
        "I made a rubbing of the inlet wheel in the old gatehouse. The word INLET covers part of the mark. The plate tells the keeper to look for a shining fish in the quiet lake coves when the light changes."
      ]
    },
    {
      "title": "The carving on the beam",
      "variants": [
        "I was under a roof I didn’t recognize. A white stag came so close I could see the hair around its eyes. I drew the end of the beam from memory. There was a bell inside a ring with a gap at the bottom.",
        "I took a rubbing of the bell on the old beam by Nell’s terrace. The tag says SHELTER. I couldn’t make out the clapper, but the plaque says people have seen the full carving in Dreamveil."
      ]
    },
    {
      "title": "The mark in the clay",
      "variants": [
        "When the courser moved, I saw an older hoofprint in the clay. There was a line cut around it. Someone had carved the mark before the horse stood there.",
        "The yard tag says STILE above the top of a hoof. The bottom broke off. The foreman’s note says the horses still gather by the old stile on the Cinderwick terraces."
      ]
    },
    {
      "title": "Reid’s notes on the ring",
      "variants": [
        "I asked Reid about the ring. He showed me how the old service books marked side entrances for workers. He suggested I check the Return Desk in the Sealed Stacks.",
        "I found Reid’s page on Nell’s bench. He’d underlined “service entrance” so firmly I could feel the line through the paper. He’d drawn the Return Desk beside it."
      ]
    },
    {
      "title": "Three curves on paper",
      "variants": [
        "Gus had chalk on his sleeve. He drew three curves on my scrap of paper and held it up to the window. With the light behind it, I could see the line on the other side. A smith taught him how to do that.",
        "I found a tracing in the corner of a notice. When I held the paper up to the window, I could see three curves through it."
      ]
    },
    {
      "title": "The names below the hands",
      "variants": [
        "I read the names on the family stone. Someone carved a hand for each person who helped carry the load. Each person could sign underneath or leave the space blank. I rested my hand on one of the empty spaces."
      ]
    },
    {
      "title": "The foundry order",
      "variants": [
        "I turned over the old foundry order. The smith had drawn the same blade twice in black and once in red. Under the red one she’d written, ‘Watch it as it cools.’",
        "I found a copy of the order behind a sketch of the forge. The smith had drawn the same blade twice in black and once in red. Under the red one she’d written, ‘Watch it as it cools.’"
      ]
    },
    {
      "title": "The repair record",
      "variants": [
        "The service record says the smiths wrapped their best work in paper before delivery. I assumed they wanted to protect the finish. Then I saw the marks on the inside of the paper.",
        "I found a scrap of wrapping paper in the fold. I can still see the faint outline of a blade. It has the same curve as the one on the order."
      ]
    },
    {
      "title": "The backs of the trophies",
      "variants": [
        "I took a rubbing from the back of each of the eight trophies. The marks on the ladle were tiny. When I laid all eight rubbings together, the rings showed the inside edge of a collar. No single rubbing showed the whole shape."
      ]
    },
    {
      "title": "The steward’s envelope",
      "variants": [
        "The steward gave me an envelope after the final. I felt a ridge on the wrapping just as I was about to throw it away. The repair crew had saved an impression from the old stamping press for me.",
        "I opened the steward’s note for our champion. The repair crew included an impression from an old stamping press. The gap in the crest matches the old casting measures. Someone wrote, “Ask the next watch how they want to sign.”"
      ]
    },
    {
      "title": "The plate under the bench",
      "variants": [
        "I brushed the dirt off a brass plate under the bench and found three circles pressed into it. An old pilgrim told me he’d seen gold lines with his eyes closed while standing under an arch."
      ]
    },
    {
      "title": "A place to set a cup",
      "variants": [
        "After I read Vale’s account, I opened the small spill and waited for the water to reach the bottom step. There’s enough water there now for someone to fill a cup.",
        "After I read Vale’s account, I lowered the small spill and left both accounts in the clip. On the steps, I could hear water running behind the wall."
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
