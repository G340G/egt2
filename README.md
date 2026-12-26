# EPISTASSI — THE LISTENING / THE THIRTEEN CUT

A first-person psychological horror investigation set in a fictional stretch of the Po Valley. Thirteen people have gathered around an unheard record called **The White**. They want to empty themselves so that something can occupy the space they leave behind. The record is never played. The game asks whether there was ever an album to hear, or whether the room, its machinery and the people waiting inside it became the recording.

The atmosphere combines industrial decay, domestic ritual, damaged Catholic forms, winter fields, damp interiors and brief images that surface like involuntary memories. The horror is built around attention: what the player watches, what they choose not to interrupt, and the moment an image becomes evidence.

## The central ambiguity

The winter 1977 report lists thirteen deaths in a country church at 03:17. A portable gas heater, a sealed room and a blocked air intake suggest a possible ventilation failure. The coroner's copy still says **cause undetermined**. Carbon monoxide is a theory within the story, not a confirmed solution.

The empty reel transport turns without tape. Its VU meters do not rise. Ottavio, who is deaf, claims to have kept the only copy of the record. The room may have been recorded as sound; it may be what remains when sound is removed. The dead cannot verify either account.

The cult has made a theology out of an absence. Nietzsche's sentence about willing nothingness appears in a battered paperback, but the timings in its margins belong to The First. A second line has been added by hand: *What is falling must also be pushed.* The book does not identify who pushed anyone. The margin lets the reader see how responsibility can be disguised as interpretation.

## Story route

The full story bible (premise, the hidden truth, who is who, the thirteen missions and the rules of tone) is in **[STORY.md](STORY.md)**. In short:

**Act I — The table.** Il Primo on the porch. Inside, Ines and the seating list, Ottavio and the tuning fork, the carved beam. Then Dario sets the cassette recorder on the cloth: the knife game. Afterwards Il Primo hangs his jacket on his chair, leaves his orange earplugs by Tobia's plate, whispers something nobody hears, and goes out for a smoke. He does not come back. Dario asks Tobia: *where is he?*

**Act II — The house without him.** What Tobia answered decides who comes for whom. His watch on the porch and his footprints, which stop in the middle of a field. The 1977 clipping on the road; Don Remo and the mass register; the three candles; the Widow, the burned photograph and Aurelio's Discman. Seven clues open the hatch: the dark room (the archive). The ditch. Somebody goes down at the table from SATRAGNOSIUM, and Tobia drives them through the fog.

**Act III — The ledger.** In the slaughterhouse, Il Primo's ledger: every member, what they did after his chair was empty, and the seconds. The last line is Tobia's, at 03:17. A service in the church that nobody announced. The earplugs at the table. The platter.

## The people

- **Ines** serves warmth without demanding belief. She carried the thermos to Gabri, notices Tobia's nosebleed and wipes it without asking what caused it. After The First's death she remains, making care the institution's last surviving function.
- **Ottavio** is deaf, yet the only person entrusted with the record. His evidence cannot be checked by anyone else.
- **Il Professore** (Corrado Vesci, called *The First* in older builds) is a changing presence: welcoming at the porch, evasive in the slaughterhouse, and associated with the dark archive. His language borrows philosophy and turns it into a way to watch without hearing.
- **Dario** believes in The White more sincerely than the others. His faith makes him useful to the people who need a martyr.
- **Walter** turns obedience into an identity. He does not need to decide what the task means.
- **Pino** doubts the rite and runs toward the wheat field. The combine follows him; the sound of the collapse arrives after the image.
- **Anna** keeps serving an empty place. Her soup is set over a trowel, placing nourishment and the disturbance of a grave beneath the same table.
- **Marta** writes memoirs in a sunshine that was never there. Her false golden memory is punctured by the body's involuntary signs.
- **Gabri** wanted to be seen. In the car, he mistook the thermos for a gift.
- **Sergio** stayed for company after he stopped believing. He heard the plan for Dario and did not warn him.
- **Livia** lost her speech but kept the melody. **Franco** turns butchery into liturgy. **Don Remo** keeps the gestures of a vocation after faith has emptied out.

## Props and spaces

The world uses recognisable objects rather than generic display blocks wherever the object carries story weight: a 1970s saloon car, an enamel thermos, a radiant LPG heater with ceramic panels and hose, wax earplugs in a brass case, a reel-to-reel transport, a 16 mm projector, a cast-metal church bell with clapper and rope, a turntable cabinet, a trowel, tableware, wooden chairs and a rusted combine harvester. The dark archive and the slaughterhouse use damp plaster, brick, timber, metal and paper to keep the spaces materially grounded.

The four slaughterhouse forms are sculptural and stylised rather than anatomically graphic. The game's visual language is intentionally degraded: film grain, brief flash images, worn materials, fog, unstable light, and a camera that sometimes behaves like an observer rather than a neutral first-person view.

## Version 71.1

**Fixed: the game froze after drowning at the ditch.** If the two held Tobia under and he then opened his eyes on the porch, the keys never answered again and the murky water stayed on the screen. However the ditch ends, everything that belonged to it is now undone in one place. `npm run test:drowned` drowns him, wakes him and makes him walk.

## Version 71 — nebbia

**Fixed: red and green specks on the road and round the lamps.** Browsers that protect against fingerprinting change the pixels of a canvas by one, and some turn 255 into 0: every glow in the game came out full of coloured holes. The glows are now worked out in numbers, and in those browsers every other canvas is mended before it reaches the graphics card (`js/clean.js`). `tests/photograph.mjs --scramble` behaves like such a browser.

**It does not rain.** No rain, no lightning, nothing blowing in the air. It is January in the low plain: still, and fog down to the ground. The fog is thicker and paler than what stands in it, the lamps swell in it, and it lies on the fields. The lamp on the front of the farmhouse can be seen from anywhere on the road. The dead leaves are few, small and dark.

## Version 70 — the bodies, the church, the notebook

**The people.** Faces and bodies are rebuilt on the MakeHuman CC0 base meshes: fourteen different heads with their own age, bones, skin and hair, clothes cut and draped on the body, hands with real fingers. Everybody keeps the silhouette and habits they had.

**The church.** A brick Gothic nave after three real ones: Sant’Andrea in Vercelli, San Francesco in Piacenza and the abbey of Chiaravalle della Colomba. Clustered piers, pointed ribs, lancets of old glass, a stone altar with blind arches, a hollow confessional with a real lattice. Five statues stand under sheets. Sometimes there is a sixth.

**Seven deaths, played whole** (`js/deaths.js`). Franco on the altar, Anna behind the bricks, Marta under the burin, Walter and the shed, Gabri in the canal, Livia in the taped confessional, Sergio in the lamp that is nearly the sun. Each lasts 40 to 52 seconds, happens where Tobia is, and leaves something behind it in the world. At the worst moment the picture turns into a black-and-white engraving in which only the blood has a colour.

**Three of them cannot be missed.** The house still decides when, but it waits until Tobia is somewhere he can see it: one by the end of Act II’s first errands, two by the drive, three by the ledger. However long Tobia dawdles, it never spends one out of his sight if that would leave fewer than three. Hold **E** during a death to look at the floor instead. The sound goes on, and the journal remembers.

**The last service.** After the ledger the church windows are lit, and nobody has said anything about a service. Somebody is holding one. The earplugs at the table wait until it is over. When Tobia walks out, the church comes down behind him.

**Open your eyes.** Being killed is no longer the end of the night. Under the last page there is a button: he comes to on the boards of the porch with blood down his front, all of it from his nose. Nothing he found is lost, nobody who died is alive, and the one who did it lays him a bowl.

**The house and the road.** The farmhouse is brick with the plaster coming off it: slatted shutters, a tiled roof, a brick arch before the door and one lamp over it. Under each lamp the wet road takes the light and draws it out long.

**Between the missions** (`js/dread.js`). The lamps on the road go out in pairs, always behind him. The Widow’s dead television comes on, and shows the room from the corner. Neither can hurt him.

**The notebook** holds all the missions, in one page called TONIGHT. The box on the screen no longer lists anything: it is a slip of paper that says something has been written down.

**The car.** The drive has a real dashboard: dials, a lit radio, a wet windscreen, bare branches in the headlamps.

**The heat.** The picture is capped at 60 frames a second (30, 60 or the screen’s own rate in the settings), the resolution follows what the graphics card can do, still objects are drawn in groups, and lights are counted by what they add to the picture. A quiet room asks for a small part of the work it did in version 69.

**Questions that wait.** “Where is he?” holds up the whole night, and could be lost for good: by walking away from it, by a door, or by speaking to somebody while it was being asked. Now they ask again. Questioned at the ditch, a question that gets lost counts as saying nothing.

## Version 69 — they come outside

**Fixed: killers who stalled away from the farmhouse.** Somebody who decided while Tobia was already out, or who had only a plan for one place (Franco's board, Ines's tea, Walter's pit, Pino's van), never came at all until he went through a door. Now, if he stays out, they come after him on foot, on the road, in the church, the empty house, the cellar and the slaughterhouse, and go back to their own plan when he is home again. A van parked for him does not wait for ever, whoever is left far behind or caught on something finds another way round, and nobody hunts during the ditch, the earplugs or the night Il Primo goes out.

**One attempt at a time.** After a miss they step back before trying again, instead of striking twice in three seconds.

**Test.** `npm run test:killers` leaves Tobia standing outside with one killer at a time, and passes when each attacks, misses and comes back.

## Version 68 — nobody goes silent for good

**Fixed: stuck after the ditch and the dark room.** When somebody's question never reached the screen (a door, a scene or another question took its place), that conversation stayed open for ever: **E** did nothing on anybody, and the missions that wait for a quiet house (the hospital, the earplugs) never began. The same happened when an attack was cut short by another scene, as when Tobia is attacked at the ditch and then pushed under. Both now let go after five seconds, and those missions no longer wait for a quiet house for more than twelve. A question lost at the hospital or by the yard wall is asked again or settled. If too few people are left alive, the missions still go on. The chain comes off the slaughterhouse door as soon as the dark room is finished.

**The dark room counts.** The corner shows *n / 6 records in this room*, each one found says how many are left, and the last says that the room is finished.

**What is next.** The corner of the screen names the next thing in Tobia's own words instead of only counting new lines in the notebook.

**Music.** It holds one level through the knife game, scenes, silences and muffled ears: those act on the sound of the world only. Coming back into a room, its music goes on from where it was. It still stops while somebody is searching the dark room for him.

## Version 67 — the road in

**The left verge.** The walk from the car now ends further back, and everything there is to do is in front of Tobia. On the left verge, where such things stand along a road of the Bassa, the mailbox comes first, with a little light on the newspaper, and then the santella, between two mulberries, with the arches of the barn behind her. The farmhouse and the clock at 03:17 close the road. The mailbox and the santella used to be behind him.

**The santella has to be lit.** Her lamp is guttering when he arrives. Until **E** lights it Il Primo will not begin: he sends Tobia back to her. He greets him differently if he had to.

**The first clue** is the 1977 newspaper: thirteen dead, then thirteen tin hearts, then the table. If it is left behind, it is asked for again after Il Primo has gone.

## Version 66 — earth colours, and hands that take things

**Fixed: stuck after a clue.** Stepping up to a clue used a slightly narrower body than walking does, so Tobia could be left a centimetre inside the table (the burned photograph was the usual place) with every direction refused. He now always takes a free place beside the thing. As a general safety, if anything ever leaves him inside furniture he is walked back out.

**The find, rebuilt.** One unbroken shot instead of cuts. He leans exactly as far as his arm is short, his right hand reaches the thing before it moves, it comes up in that hand and the left one closes on the other side. The hands follow the thing (two-bone IK): sheets are held by the edges, small things and books lie on the palms. If something stands in front of the lens, it goes round him to a clear angle. From the table he only takes what is within reach; for the rest he gets up.

**The plain is made of earth.** Outside, the blue-grey is gone: umber nights, tobacco fog, ochre grass, clay walls, rust leaves, brown water, amber lamps. The rooms keep their lead shadows, so a door is a change of colour. The Widow's house is half-way between.

**Test.** After every clue, `tests/mandatory-path.mjs` now makes Tobia walk away from it with the real keys.

## Version 65 — la Bassa: fog, santelle, the axis

**The merge.** This version joins the rewrite (Version 60, below) with Versions 59–64. Where the two told the same event twice, one was kept: Il Primo's exit is Version 64's (*he went out for a smoke*), and the table's question, *where is he?*, follows it. The empty chair after a blackout, his voice on an answering machine and the tea among the hooks are gone. The earplugs are back, but the fall is black and ends on the cellar floor: there is no white room.

**Fog** (`js/padania.js`). Five thin sheets lie over the fields, thicker the lower the eye looks across them. They open round Tobia, drift, and take the colour of the lamps. A little has got into the church. With `?lowfx`, two sheets are drawn.

**The axis.** The road is symmetrical: lamps and pollarded mulberries in facing pairs, the farmhouse, and a bell tower behind it on the same line, its clock stopped at 03:17. A five-arched barn stands behind the first shrine.

**Santelle.** Three votive shrines: on the side of the road, at the ditch, at the end of the graveyard. **E** lights the lamp and holds a frontal shot. After Il Primo goes out they have changed.

**One grade.** Row tearing, chroma shift, scratches, scanlines and split-colour subtitles are gone. What is left is film grain, lead in the shadows, warm lamps and a light vignette. The ink pass stays, much lighter in play than in scenes.

**The table.** Bright cloth is pressed back into the scale instead of burning out to yellow-green. In the introductions the lens looks for a place from which each face can be seen (Gabri's used to be behind a lamp).

**The knife game.** The lens, the light and the knife follow the hand as it lies. They used to stay where it first came down, so the hand slid out of the frame and the timing panel covered the fingers.

**Fixed.** A remark still in the queue is no longer spoken by somebody who has died in the meantime. The graveyard gate had a rail across it.

## Version 60 — one story, the empty chair, the find

*(Some of this was replaced in Version 65, above.)*

**One story.** The game is cut down to the chain in [STORY.md](STORY.md): Il Bianco, the 1977 church, SATRAGNOSIUM, what is done to people at the table, and Il Primo's disappearance as his last experiment. The fire rites in the fields, the forest chase, the church collapse, the earplugs set-piece and the pale "pastorale" rooms are gone from the playthrough. The order of missions now follows the acts.
- **Il Primo vanishes on the first night**, after the knife game: a blackout, the sound drops out, and the chair is empty with his earplugs in the bowl (a long, centred shot down the table). **"Where is he?"** has three answers with consequences: *he left* turns the faithful on Tobia; *naming somebody* gets that member taken to the wall; *I don't know* turns the doubters on him. Later, what the answering machine says can be told or kept.
- **The ledger** is now Il Primo's record of tonight, written from what really happened in this playthrough: who did what, and how many seconds it took, who is struck out. The last line is Tobia, 03:17. When it is read, Il Primo is found among the hooks; if Ines is dead, he pours his own tea.

**The farmhouse, second half.** With Il Primo gone, the gatherings that sent people walking up to the table stop. Killings complete: a body stays where it fell, with a pool of blood, and can be looked at. Nothing teleports Tobia into a white room any more.

**Escapes.** A blow you react to in time now opens an **escape chain**: a short sequence of keys (2–5 by difficulty) against a shrinking timer. A miss narrows the window; a second miss is death (a wound, on the easiest setting).

**Picking things up.** Every clue is found by hand. Tobia steps to it, bends over the table or goes down on one knee, takes it, and comes up holding it in both hands in front of his chest under one warm light, in a square, centred frame. Only then is it read. Large things (the beam) he kneels at and touches.

**The knife game.** The hand is solved once against the cloth and frozen, so it no longer scatters or clips into the table. The knife only appears once the hand is down. Every shot is on the axis of the hand, with a single key light; the table lamps dim.

**Pictures.** No fisheye, no watermark, no REC readout, no scanlines. One film grain and a light grade. The table is cleared of bottles, caps, eggs, butter and the spare knife: it is dirty, but you can find what you came for. The tea, the empty chair and the finds are framed symmetrically.

**Test.** `tests/mandatory-path.mjs` follows the new order. The bot names somebody when asked where Il Primo is, and keys the escapes a blow asks for.

## Version 62 — the hand goes, the water, Franco's hand, Aurelio's Discman

**Tobia's handwriting gets worse, and so does his judgement.**
- The hand degrades with fear, with the blood he has lost, with the hour, and with what he has done: the knife game, the ditch, the stake, the dark room. Past a point the words lean, drop off the line and stretch. Further on, the ink shakes (an SVG displacement filter at three strengths) and words slip in that he did not mean, struck through twice: *water, Aurelio, under, thirteen, me, sotto, mine, still*. With the earphones on, the hand steadies.
- After a true lead he sometimes writes what he thinks it means (**⇒ So: …**). The worse his hand, the more often that reading is his own and wrong. A wrong reading sends him to a dangerous corner of the cellar, the abattoir, the church or the ruin.
  - Go there and the place answers: shelves, the rail, the roof or the floor. You get a split second to dodge with A, D, S or C. Too late, and you are hurt. Not at all, and you die.
  - If one of the house has gone cold on him (standing below −0.45), that person is waiting there with a trap instead.
  - Afterwards the reading is struck out with *WRONG*, and a margin thought says nobody ever said it. When his hand is bad, idle fears also turn into readings. So you have to question Tobia: a reading in his notebook is not a lead.

**The ditch can kill you.** When the two come down to the bank, what decides it is how they stand with Tobia.
- If they trust him and he says the right thing, they walk back up the field.
- If he says the wrong thing, or they have stopped trusting him (average standing below −0.45; Dario and Walter start near −0.33, so it takes trust he has lost), they try to drown him where the rope was. Below that line nothing he says is right: putting the rope back is "you'd come back for it", and Aurelio's words are "not in your mouth".
- **Why they want him dead.** For them Aurelio did not drown: he went down to be completed (*I sunk / As I levitate*). That only holds if nobody held him. Tobia has the rope with hair in the knot and the poem in his head, so he is the one piece of the world that says otherwise.
  - A group that has agreed on a miracle cannot argue with a witness; it removes him. Disconfirmation hardens believers (Festinger, Riecken and Schachter, *When Prophecy Fails*, 1956).
  - The way they remove him repeats their story: "If you go in too, then he went in by himself. Then nobody held him." One more body restores the unanimity, and the violence belongs to everybody's hands, so to nobody's (René Girard, *Violence and the Sacred*, 1972; *The Scapegoat*, 1982).
- **How it is shot.** The look of *Barry Lyndon* (Kubrick, 1975):
  - a static, symmetric picture from across the water, the poplar and the rope in frame;
  - one storm lantern for light, held out by the other so there is light to do it by;
  - the lens slowly letting go in a reverse zoom, the camera never moving;
  - a narrator, in cards at the top of the picture, who knows how it ends and is too polite to say so plainly.
- **How you survive.** Then you are under the water, in first person, with a breath bar.
  - Press A and D, one after the other, to fight. Each time your face breaks the surface you get a gasp.
  - Your hand finds the white surveyor's stake the rope was tied to. Press E.
  - The point goes into the side of the holder's neck. Blood sprays in time with his heart, on the lens and over the grass, and the water clouds red round your knees. He falls back into the ditch, and the other drags him up the bank by the collar.
  - If the breath runs out first: IN THE SCOLO.
  - Surviving leaves blood on the bank, a journal entry and a truth. Later the man with the neck is the one on the floor with the empty pill bottle, and the one you drive to the hospital.

**Franco's hand, after the knife game.** A cutscene of about 26 s, in five held shots lit by the table's candles and lamp:
- If you refused, faltered or won the game, Franco puts the knife through the back of his own hand to show you what the game was for. If you cut him, he unwraps the hand you opened.
- He holds it up to the lamp and turns it like a cut on the block. It pumps in time with his heart, and he squeezes it into his plate. The pool on the cloth stays.
- Il Primo, peeling a pear without looking up: "Use the bread, Franco. We don't throw bread away in this house." Franco does, and eats it. If Il Primo is not at the table, he says it from the dark of the doorway.
- Fixes that came with it:
  - cutscene shots are now placed in the world and held through the third-person lens, so they no longer jump to the player's camera;
  - the eye's own torch is off during them.

**Aurelio's Discman** replaces the answering machine in the empty house: a round silver portable CD player on the widow's table, the earphones wound round it, empty. Pino burned the disc for Aurelio.
- Once you have the player, Pino waits by the gatepost of the empty house and gives you a CD-R marked DRUMSS 17·12.
- **L** puts the earphones on. Only drums, and somebody counting in. While they are on:
  - the house is muffled to almost nothing;
  - his nerves come down and his handwriting steadies;
  - he cannot hear anyone come up behind him;
  - wearing them at the table is noticed, because that is what the other one used to do.
- In the room under the cellar the batteries die.
- Music: the disc plays `assets/drumss - 17_12_26, 22.32.m4a`. The dark room now has its own track, `assets/lips.m4a`, instead of the old drone. The music structure will be reworked when more tracks arrive.

**More blood that stays.** The nosebleed's drops are bigger and come faster, and now stay on the floor for nine minutes instead of three and a half. If he stands still while it runs, it stops making new drops and makes one place instead: a pool that spreads under his face.

**Checked in the running game (Playwright, software WebGL).**
- Franco's hand: every shot screenshotted.
- The drowning:
  - the whole scene screenshotted;
  - surviving with A/D and E, and the flag and journal afterwards;
  - the death branch;
  - the dialogue route: they come down, ask, Tobia accuses, the water.
- The Discman:
  - found in the ruin after the widow;
  - Pino placed at the gatepost; he gives the disc once;
  - L plays, and the HUD follows;
  - in the dark room the batteries die and `lips` plays.
- The handwriting at six hand levels, screenshotted.
- A wrong reading in the cellar:
  - the dodge prompt starts;
  - the reading is struck WRONG and the "never said" thought appears;
  - with no dodge, UNDER THE SHELVES.
- The nosebleed pool grows.
- `npm run test:path -- --until=ditch` passes.

## Version 60 — the notebook is a notebook

The screen no longer tells you anything. When Tobia writes something down, a small paper slip says so ("Tobia wrote down what Ines said", "Tobia crossed something out", "Something is written in the notebook"), and the HUD only counts the new lines. To know what they are, open the notebook: **N**, or the NOTEBOOK button.

- **A real notebook.** An oilcloth-covered school notebook with ruled pages, a red margin, an elastic band and Tobia's name inside the cover. Entries are handwritten in the order they happened, with the time in the margin. New lines are written out while you watch.
- **What it holds.**
  - What people told him, with their name.
  - What he noticed while they said it, in the margin. Liars hurry, speak for Il Primo and look away, but honest people get margin notes too, so a note is never proof on its own.
  - His fears and doubts, in pencil, when nothing has happened for a while.
  - His own deductions.
- **He goes back and changes things.**
  - What is over gets a line through it and a tick, sometimes with a word about what it was like.
  - A lie that is found out gets two red lines and "LIE" written over the top.
  - The people who told the truth about the same thing get underlined.
  - When two people contradict each other, he writes it down: "One of them is lying. Maybe both."
- **Your own marks.** Click a line to underline it, put a question mark by it, or cross it out.
- **The map at the back.** Squared paper, in pencil: *chi mi ha mandato dove*, who sent him where. Places appear as people mention them and get underlined once he has been there. Each person is a circled name with an arrow to where they sent him. A liar is crossed out and the arrow is marked *bugia*. A place where two stories disagree gets a question mark.
- **Things he did not write.** The notebook gets less reliable as the night goes on:
  - An old line grows "and he has been waiting since 1977".
  - *sono ancora sotto* appears in a hand that is nobody's.
  - The map gains AURELIO, 13, THE WHITE and finally "me", at the table, in his chair.
  - Page 13 is torn out.
- **Blood.** If his nose bleeds while the notebook is open, it bleeds on the paper: drops, a few that run, and smears and thumbprints when he turns the page. The stains are permanent, and he notes the first one.
- The world does not stop while he reads, and Tobia cannot move.
- **Assist** still puts plain directions on the screen.
- **Phones held upright** get the two pages one above the other, scrolling.

## Version 59 — the notebook, the errands, cloth, December 2006

**No objectives panel.** The panel is now Tobia's **NOTEBOOK**. It only holds what somebody told him, or what he overheard, or what he worked out on his own. To learn where to go next, he has to ask the members.
- **Who tells the truth depends on the hidden relationship scores and each person's profile.** A believer carrying a grievance, or a violent member who has fallen out with Tobia, will send him the wrong way: to the cellar, the abattoir, the church or the ruin. When Tobia goes there, that member comes after him, using the same stalking and attack code as the existing traps. Il Primo, Ottavio and outsiders never lie.
- **Liars give themselves away.** They hurry, they speak for Il Primo, and they look away. Once a lie is found out, the notebook marks that person as "who lied to me before".
- **Carers and frightened doubters won't talk in company.** They say "Not here…". Tobia has to catch them alone. Being seen pulling someone aside costs him with whoever watched.
- **Safety net.** If Tobia gets nothing for a while, he overhears a line through a wall (twice at most). After about seven minutes he works it out himself, so the game never stalls.
- **Assist** (Settings) brings back the plain directions, the completion toast and the reflex key hints. Nobody lies while Assist is on.

**Errands outside the house.** Members now give Tobia small jobs: Pino's diesel can by the shed, Anna's grave light at a stone with no name, Gabri's phone in the grass (it rings; one message from AURELIO is still on it), Ines's thermos at the altar rail. An errand from someone who resents him can be a trap.

**Removed.** Direction text, QTE key prompts, the journal sentences that explained things, the forest chase, the combine and the Pastorale stations. Aurelio's poem now leaves the meaning to the player. The testimony ending needs both the opened grave and the poem.

**Setting: Saturday 23 December 2006.**
- The HUD signal readout is now a phone: NO SERVICE / SOS ONLY / one bar.
- Cars are generic early-2000s hatchbacks with plastic bumpers and Italian EU-band plates.
- The members are 21 to 49. Ages, backstories and remembered years were rewritten to fit; Sergio was six and asleep in the car the night his father became one of the thirteen.

**Camera and walk.** The third-person camera measures the space around Tobia with six probes against the walls:
- tight and low in rooms, tightest in the dark room;
- further back and higher on the open plain;
- after a few still seconds outdoors it slowly lets him go small in the fog.

Tobia turns toward the way he's walking, leans into turns and runs, and stops turning cleanly when he stops.

**Cloth.** Coats, cassocks, skirts and aprons are simulated cloth: Verlet integration with constraint projection, the top row pinned to the body, a shape-memory pull toward the sewn shape, and collision against thigh and shin capsules. So Franco's butcher's half-apron, and the other members' vests, now catch and fight against the legs as they walk instead of swinging as rigid cones.

**Franco's shirt** now shows a larger, upright goat skull: ridged horns, orbits, nasal opening, beard and a ring of thorns. Shirt prints are drawn at twice the resolution and the right way up.

Sources:
- T. Jakobsen, "Advanced Character Physics", GDC 2001 (Verlet cloth, constraint relaxation).
- M. Müller, B. Heidelberger, M. Hennix, J. Ratcliff, "Position Based Dynamics", J. Vis. Commun. Image R. 18 (2007).
- Goat (*Capra hircus*) skull anatomy references for the horn cores, orbits and nasal bones.
- The Italian plate format in use since 1999: two letters, three digits, two letters, with blue EU bands on both sides.

## Version 58 — the ditch no longer stalls after the poem

- **Fixed: after reading Aurelio's paper, nothing happened and the objective stayed on "read what was tied to the rope".** The two from the house waited until the rest of the house was idle: no session at the table, no gathering, nobody's plot under way. In real play that almost never happens, so they never came. The tests had those systems switched off, so they passed.
  - Now they come about ten seconds after the rope comes up, as soon as the paper is closed. Only an attack in progress holds them back, and after 30 s nothing does.
  - If something elsewhere pulls them back to the house while they walk, they are put back on the road.
  - The question at the bank opens even if some other prompt is pending, after a minute at most.
  - Tested with the house's social life running, and with the house forced to stay permanently busy. Both reach the question and hand over to the hospital.

## Version 57 — the ditch out of the frame

- **The ditch is out of the farmhouse's frame.** It has moved about 18 m further south and 32 m further west, so it lies across the field to the south-west, about 60 m from the porch. It is no longer directly behind the house.
  - From the lane and the porch, where Il Primo waits, nothing stands behind the house: only the roof, the posts and the fog.
  - The black poplar is a little lower, about 21 m. From the porch it is about 65 m away in the fog, at the edge of the frame, and from the start of the lane it can't be seen at all.
  - The willows, the stake and the rope, the cipressini and the pioppeto moved with it, and the pioppeto now stands beyond the ditch, in the fog.
  - The objective says where to go: *behind the farmhouse, across the field to the south-west*.
  - The two who come down from the house walk a little faster, since the walk is longer.
- **Nothing floats over the water any more.** Anything left over from the farmland where the ditch is cut (fence bars, crop rows, reeds) is now removed. Those were the boards hanging over the ditch.
- **The industrial shed with lit windows** that stood next to the ditch's new place has gone far off to the south-west, as a glow in the fog.

## Version 56 — the plain, empty again

- **The fields round the farmhouse are no longer a wood.** The 54 trees scattered at random over the farmland are gone. The plain is open to the fog on every side, as the Bassa is in Luigi Ghirri's photographs: flat ground, a few posts and a house, and the fog doing the rest. What trees are left stand where the plain keeps them:
  - one oak alone in a field to the west (the *quercia camporile*, the lone oak left standing at a field boundary);
  - another oak and a field maple far off;
  - one *filare* of poplars along a distant scolo to the east, mostly swallowed by the fog.
- **The ditch is a background, not a forest.**
  - The Lombardy poplars on the far bank are now a short, sparser stretch west of the big poplar, so the sky stays open behind the house when seen from the lane.
  - The pioppeto is smaller (two rows instead of three) and set further back, half in the fog, with its mist moved with it.
  - The big black poplar and the willows by the stake are unchanged.
- **The fog on the road is a little denser** (0.017 → 0.021), so what is 60 m away is almost gone.
- Sources:
  - Luigi Ghirri and Gianni Celati, *Il profilo delle nuvole* (Feltrinelli, 1989). See [doppiozero on the book](https://doppiozero.com/print/pdf/node/16944) and [Finzioni, Università di Bologna](https://finzioni.unibo.it/article/download/17974/16752/70272).
  - Ghirri's late wish to photograph only the fog of his home region: [Mauro Zanchi, doppiozero](https://doppiozero.com/print/pdf/node/10279) and [Luigi Ghirri: ask the fog](https://en.doppiozero.com/node/5517).
  - The loss of hedgerows and rows of trees from the plain after the war, which fell from about 100 m/ha to about 10 m/ha: [Regione Piemonte hedgerow guide](https://www.regione.piemonte.it/web/media/8101/download).

## Version 55 — Aurelio's paper, the ones who come down, the trees of the plain

- **No traffic for now on the hospital drive.** The two lorries on the provinciale are switched off while the drive is being tuned, so the ride can be tested. To switch them back on, set `next: TRAFFIC.slice()` in `js/drive.js`.
- **A paper on the rope.** Tied to the rope in the ditch with cotton thread, just above the water, is a square of paper folded inside a cigarette cellophane. It is pale enough to catch the torch.
  - When Tobia lifts the loop out, the grey hair in the knot is Aurelio's. The rope is the one Aurelio might have used on himself.
  - The paper opens in Aurelio's hand: an old fountain pen, the ink gone grey-blue, on a worn, water-stained sheet:
    > I sunk / As I levitate / Thanks to the friend / Stone I reconcile: / The milk of mine, water sundered!
  - The rope and the paper both go into the journal.
- **They come down to see what he is doing.** About ten seconds after the rope comes up, once the paper is closed, a door opens at the back of the house. Two of them (Dario and Walter, or whoever is still alive) come down through the wet grass. They come in at the corner Tobia has his back to and walk to him, even into the water.
  - At the top of the bank they ask what he is doing with the rope. There are four answers and 16 seconds:
    - *"It's nothing. A rope. I'll put it back where it was."* They watch him put it back, then walk up to the house.
    - *"'The milk of mine, water sundered.' He went in by himself."* Aurelio's words said back to them. They take the rope from him as if it were holy, and trust him a little more.
    - *"Somebody held him under. There's hair in the knot."* or *"I'm taking this to the carabinieri."* **They come at him.** The first comes with the knife from the kitchen (A / D to get out of the way, E for the wrist). Then the second comes with both hands, to put his head under where the rope was (S to drive back, E for the fingers). Either can kill him. The death has its own ending, *The Ditch*.
    - Saying nothing lets them take it out of his hand. Walking away with it counts as a wrong answer.
  - Tobia can run (Shift). They are faster than his walk and slower than his run. If he gets 26 m away, or leaves the road, they stop at the top of the bank. They don't need to chase him: they know where he sleeps.
  - **The ditch objective ends here, and the hospital follows.** The old drowning on the bank further west no longer happens.
- **The trees, rebuilt (`js/trees.js`).** No crown is a ball any more. Each is a few dark masses, with leaf cards cut out against the fog around them so the outline is ragged. Leaf and bark are drawn per species, and it is late October, so some leaves have turned.
  - **The black poplar** (*Populus nigra*) under which the rope is tied is old and about 24 m tall. Its crown is broad and broken, made of several heads on heavy limbs that go out and then sweep up, with dead twigs at the top. Its bark is dark grey-brown and deeply fissured, with the burrs and bosses (and epicormic sprouts) that only the native tree has. Sources: EUFORGEN identification sheet; Trees and Shrubs Online; Woodland Trust; Emilia-Romagna *Populus nigra* sheet (v53).
  - **The cipressini** (*P. nigra* 'Italica') are columns, with their branches upright from low down.
  - **The pioppeto** is hybrid poplar (*P. × canadensis*, clone I-214, the clone Po-valley pruning practice is calibrated on). The boles are pruned clear to about 6 m and carry pruning scars. The bark is pale and smooth, with dark diamond lenticels, and fissured only at the foot. The crowns are narrow and open. Sources: Regione Piemonte poplar presentation; CNR study at Masi (Padua), with branch insertion around 5.6 m.
  - **The willows** are *Salix alba*, kept *a capitozza* (pollarded) along the scolo: a short bole, a knuckled head from generations of cutting, a fan of straight rods, and the narrow grey-green leaves with silky white undersides. The bark is grey-olive with deep, long, interlacing fissures, and one head has gone hollow. Pollarded willow and white poplar rows along ditches are the traditional hedgerow of the plain, and their cavities shelter bats. A tall, uncut white willow leans over the water further west. Sources: Regione Piemonte hedgerow guides; Emilia-Romagna *Salix alba* sheet (23–30 m); Parco Foreste Casentinesi; University of Pavia study on *Salix alba* woods.
  - **The trees of the fields and the forest** (the generic tree everywhere else) are now farnia (*Quercus robur*, low and broad, with crooked limbs), field maple (small and round), and black poplar, each with its own leaf and bark.

## Version 54 — the rope in the ditch

- **The canal objective is now a clue you find.** After the knife game, the objective reads: *go round behind the farmhouse to the big poplar by the water; a rope is tied to the stake on the bank; look down into the water by the white stake (E).*
  - Under the poplar a chestnut stake with a white-painted top is driven into the bank. A hemp rope tied to it runs down the bank into the water.
  - Stand on the bank and look down into the ditch to get **[ E ] LOOK INTO THE WATER**. Tobia reaches in to the elbow and lifts the other end out of the duckweed: a running loop the size of a neck, pulled tight and cut, with grey hair in the knot.
  - The rope goes into the journal as evidence, and the objective is complete.
  - Before the knife game, looking at it gives only a line. The clue can't be taken early.
- **The canal scene follows the rope.** A few seconds later two people come down from the house to the water about 18 m further west, between the willows, in plain sight from the poplar. While it plays, the panel says where to look.
  - If Tobia walks away first, it happens without him after 45 s, so the story never stalls.
  - The scene no longer starts by itself just because you are on the road.
- The objective panel no longer says "go" twice (for example "GO TO THE FARMHOUSE. GO BACK TO THE HOUSE.").

## Version 53 — the canal behind the farmhouse; a torch that points forward

- **The canal has moved behind the farmhouse**, about 15 m past the back wall and away from the lane. From the front door it's a short walk round the house. It's a sunken drainage ditch (*scolo di bonifica*), built to the proportions of real ones in the Po plain:
  - **The ditch:** trapezoidal, with 1:1 banks, about 4.4 m across at the top and 1.4 m deep, with a 1.6 m bed and knee-deep still water. Real *scoli* run 0.6–1.3 m deep; the Scolo Biache section has a 4 m mouth, 1:1 banks, a 1.8 m depth and a 2 m bed.
  - **The banks:** the grass edge breaks a little, mud goes down to the waterline, and there are clumps of reeds and duckweed.
  - **The water:** it reflects the pale night sky.
  - **The culvert:** the ditch goes under the lane through a concrete culvert (*tombino*) with two pipe mouths and low parapets.
  - **The lamp:** one sodium lamp on a wooden pole stands at the culvert, with its *Consorzio di Bonifica* plate. Its long broken reflection lies on the water.
- **The poplars:**
  - **The landmark:** one old black poplar (*Populus nigra*, 21–27 m at maturity, dark furrowed bark, a broad irregular crown). It has a fluted trunk with burrs and heavy low limbs, and leans slightly toward the water. You can see it from round the house.
  - **Along the far bank:** a row of Lombardy poplars (*P. nigra* 'Italica', the *cipressino*).
  - **Beyond them:** a grid plantation (*pioppeto*) of hybrid poplars with bare trunks pruned high, standing in the fog.
  - **On the near bank:** three pollarded white willows (*capitozzati*).
- **Mist** lies on the water and drifts slowly east, thicker over the plantation. It thins out as you walk into it.
- **You can go into the water.**
  - Tobia climbs down the bank, his legs disappear to the shin, and his head ends up just above the field. The camera goes down with him, and wading roughly halves his speed.
  - Going in throws up a splash of droplets that fall back under gravity, with rings spreading on the surface and a slosh. Every step in the water makes a smaller one.
  - The same splash marks the moment in the canal scene.
- **The canal scene** now plays on the near bank. The second person goes face-first down into the water and lies just under the surface. The objective points behind the farmhouse to the ditch with the big poplar, west of the little bridge with the lamp.
- **The torch points forward.** In v52 it pointed backward past his wrist.
  - It always comes out of the fist in the direction he faces.
  - Its light now follows the barrel instead of the camera's gaze.
  - It has some weight: the beam lags a turn and settles, and swings a little with his stride.

Sources: Regione Emilia-Romagna tree sheet for *Populus nigra*; Waldwissen, "Il pioppo nero"; Scolo Biache cross-section (Ministero dell'Ambiente EIA documents); Emilia-Romagna integrated-production rules for poplar (planting systems and trunk pruning).

## Version 52 — a canal you can find; a torch in his hand

- **The canal is where the hint says.** The spot used to be behind the farmhouse, with no water you could see, and it only started if you stood *between 12 and 75 m* from it — so standing right there did nothing. Now:
  - It is a Bassa drainage ditch (*scolo di bonifica*) just west of the main road, a short walk up the lane from the farmhouse. It is a band of still dark water about 3.4 m wide with duckweed at the edges, grass banks, a mud line and reeds. You can't walk into it.
  - Beside it stand one big black poplar, about 24 m tall with a thick ridged trunk, and a row of Lombardy poplars along the far bank.
  - There is also a concrete footbridge with an iron rail.
  - A cart track leaves the road at a warm sodium lamp on a wooden pole. The lamp carries a blue-and-white *CONSORZIO DI BONIFICA — SCOLO CAVO FOSSETTA* plate.
  - The scene now starts anywhere on the road within 75 m, including at the water's edge. If you never go out, it happens without you after four minutes, wherever you are.
  - The objective reads: *west of the lane, past the lamp on the wooden pole: the ditch of water and the big poplar.*
- **Tobia carries a real torch in third person.** It is a 1970s two-D-cell metal torch with a knurled grip, slide switch and reflector head, held low at his side with the barrel out of the thumb side of his fist. The light and a faint beam in the night air come from its lens.
  - **Switching on:** his hand goes to the jacket pocket, comes out with the torch and raises it. Only then does it light.
  - **Switching off:** the light goes first, then the torch goes back in the pocket. When it's off there is nothing in his hand.
  - **When he needs both hands:** sitting at the table, driving, the knife game, carrying Lorenzo, the wardrobe or being sick, he puts it away the same way. He takes it out again afterwards.

## Version 51 — the drive stays on the road; the objective panel tells the truth

- **The hospital drive no longer cuts away.** The camera never leaves the road on its own: the shots of the passenger's face and of the hands on the wheel are gone. **Hold E** to look across at them yourself. What you would have seen is given in short lines instead: the empty bottle in their lap, the pinpoint pupils, and the breathing stopping. A hint at the start lists the controls.
- **The objective panel now always names the next thing that actually blocks the game.**
  - It works out the one path to the record, in order: the porch; the seven clues, each with the conversation that unlocks it; the altar candles; the eighth clue in the slaughterhouse; the dark room; the church; Il Primo and the hooks; the house's own four events; then the record.
  - Anything already done, in whatever order you did it, is skipped.
  - Where several steps can be done in any order, the one in the room you are in comes first, then one in a room next door.
  - When you are elsewhere, it says where to go.
  - Anything under way comes before everything else. Examples: someone on the floor waiting for the car, the knife on the cloth, the canal, the person waiting by the wall, hiding from the intruder.
  - The old panel's false or out-of-date objectives are gone, such as the cemetery trap, optional side scenes, and "collect 7 clues" text written over the real objective.
- **The church cannot collapse before the Mass Register has been read.** The church is closed after it collapses, so a collapse before the register would have made the game impossible to finish.

## Version 50 — SATRAGNOSIUM; the knife game is a minigame; the wardrobe in the dark room

- **The knife game is a real minigame.** The camera sits low over the hand and the cloth, close to Tobia's knife. The candles and lamps over the table dim, and the subtitles move out of the way. The knife sweeps across the spread fingers; press **Space** to bring it down. A stab between the fingers counts. A stab on a finger opens it: the blood spurts in pulses with the heartbeat, lands on the cloth as stains, and stays on the blade. The knife is a chef's knife modelled from real parts (blade, bolster, wooden handle, three brass rivets).
- **SATRAGNOSIUM.** The kitchen dresser now holds the house's medicine, all under one name, SATRAGNOSIUM:
  - printed cartons and blisters;
  - brown pharmacy bottles with child-resistant caps;
  - dropper bottles and white tubs;
  - pills spilled on the shelf.

  The pills come in real shapes, sizes and colours (round, oval, caplet, two-colour capsule, sugar-coated, softgel and hexagonal), taken from the FDA's shape and colour standards for drug labels and the NLM Pillbox data.
- **Pills at the table.** Rarely, someone at the table takes something. Examples: two pink ovals swallowed dry; half a scored tablet; a red-and-white capsule with the wine; the bottle passed down the table like salt, skipping you. A short close-up shows the hand going to the mouth.
- **Come outside.** Once, after that, one of them asks Tobia to step outside, to the wall in the yard. There they unscrew the brown bottle and hold out two pills.
  - **Take them:** either an hour where the picture stops updating (a P-frame datamosh effect, with hiss and distortion) or, sometimes, an overdose that ends the game in the yard.
  - **Refuse them,** or refuse twice to go outside: the person who offered becomes an enemy. They either come for Tobia themselves, or take it to the others and plan it with them.
- **The hospital drive is an overdose, though nobody says so.** The person who collapses has foam at the mouth. An open, empty brown bottle lies under their chair, with two pills on the tiles. Walter pockets the bottle and says to let them "sleep it off". In the car the empty bottle is in their lap, and the pupils are pinpoints. The journal and the ending ledger mention it.
- **The dark room intruder is back, with a wardrobe.**
  - There is now a louvred walnut wardrobe by the steps. When the hatch opens, the grey light in the room goes out. From then on the only light is the intruder's hurricane lantern: a real flame behind glass that hangs and swings from the hand.
  - **Hiding:** get in (E), pull the doors shut (E), and switch the torch off (F). Lean to the slats with W.
  - **What you see through the slats:** he searches, raising the lantern; stops at your doors; puts the lantern on the floor; takes out a small blue tape player and puts the headphones on. A hiss leaks out of them, and he recites *ab dedus spiegl cabdaimon* to the tape. Then he searches again, holds the lantern to your doors, and goes up.
  - **If you are not hidden** (outside the wardrobe, doors open, or the torch on), he comes for you.
  - **If you come out while you can still hear his steps above,** they stop and come back down, fast.
  - `?restore=nointruder` takes him out again.

## Version 49 — nobody walks through anybody at the table; the altar is solid

- **Getting up from the table:** anyone who rises from a chair now steps straight back into the aisle behind the chairs first, then goes around the table. The cause was Franco's route to the cutting board when he fetches the knife: it ran 0.42 m behind the row of chairs, so he slid through Walter's chair and body. It now runs along the aisle, and in testing he never comes closer than 0.68 m to anyone seated. The same rule covers every walk that starts at the table, including Ines bringing the tea.
- **The church altar:** the altar table and the marble altar behind it now have collision, so Tobia walks around them instead of through them. The two iron candelabra now stand beside the altar, which leaves the gap behind the altar table open. You reach the three candles by walking in from either side. The altar's "look closer" point is now on the altar itself, so it no longer sits where you stand to light the middle candle.
- **The church pews are solid too**, so Tobia walks along the centre aisle and the side passages instead of through the benches.

## Version 48 — the hospital drive is required

- **You cannot finish the game without driving to the hospital.** The record in the cellar will not play until you have taken the sick person in the car and come back to the house.
- **The only answer is the car.** When someone collapses at the table, the one choice is "Carry them out to your car." The option to let them sleep is gone. If you walk away or let the prompt time out, Walter says to let them sleep, and the person stays on the floor. The offer comes back about 14 seconds later, every time you are in the house, until you take them.
- **The drive cannot be skipped.** Space no longer jumps ahead, and the skip hint is hidden for the drive.
- **The mission only counts once you have driven it.** It is marked done after the drive and the report at the table, not before.
- **Somebody always falls ill.** If the usual people are dead or gone, it is whoever is left at the table (never Il Primo). If the person who collapsed dies before you take them, someone else will collapse later. If the car is not at the house, the prompt waits for it.
- Leaving the road still kills you (The Ditch / The Lorry). That is a death ending, not a way past the mission.

## Version 47 — the drive to the hospital: a real road, a car that steers, and a ditch

- **The drive happens on its own road now: the S.P. 41 delle Valli, a provinciale across the Bassa at night** (`js/drive.js`). It is 2.1 km of narrow two-lane asphalt, 5.1 m wide, laid out as straights and true circular bends. The three sharp bends (radius 45–62 m) each have a roadside shrine (*maestà*) before them, with red lamps flickering. Along the road:
  - white delineator posts with amber and white reflectors, spaced as Art. 173 of the Italian Highway Code regulation prescribes, and red-and-white chevron boards on the outside of the bends;
  - dashed centre line and white edge lines, a gravel shoulder, then a grass bank that drops to a ditch of black water and reeds;
  - two avenues of plane trees with the white-painted bands, poplar plantations, power poles and sagging wires, hay bales;
  - four *cascine* with porticoes and a dovecote tower, a campanile, and a small cemetery with cypresses and grave lamps;
  - blue OSPEDALE signs that always say 4 km, a "NEBBIA per 12 km" warning, kilometre stones, a dead nutria in your lane, and a figure at one bend who is not there when you look back;
  - the fog comes and goes in banks, and thickens the longer you drive. Twice, a lorry comes out of it on the other side of the line.
- **You can see the road.** The eye is higher in the seat, the windscreen is clear and only mists at the edges, the camera looks a little further ahead with a wider field of view, the headlights throw a visible beam, and the road surface, lines and posts are bright enough to read through the grading. A small speedometer sits under the windscreen.
- **The car really drives.** W/↑ accelerates, S/↓ brakes, A D/← → turn a steering wheel that has travel and returns to centre. The car follows a bicycle model: the faster you go, the less the wheel can turn it. It pitches when you brake, leans in the bends, and drifts a little with the camber. A gamepad works too (stick to steer, triggers for throttle and brake).
- **Leave the road and you die.** On the gravel the car rumbles and the wheel shakes: that is your warning. Past it, at any speed above a walk, the car goes over the lip of the bank, nose down, rolls into the ditch, the windscreen cracks and fills with blood, and the game ends: **The Ditch**. Hit the lorry and it is **The Lorry**. This applies at every difficulty, including the easiest. At 50–55 km/h the road is driveable; at 90 it is not.
- If you arrive, the story continues as before, back at the house.

## Version 46 — two scenes set aside for testing; the meat, the dead and the wounds painted

- **Set aside for now (still in the code):** the intruder in the room under the cellar, and Il Primo's car ride into the forest with the chase back to the lamp. With the car cut, the forest counts as done as soon as the dark room is searched, so the story continues (the slaughterhouse, the tea, the pastoral intervals). To play either scene again, add `?restore=intruder`, `?restore=car` or `?restore=intruder,car` to the URL.
- **The slaughterhouse carcasses are sides of beef as Rembrandt, Soutine and Bacon painted them.** Each one hangs by the hind legs from an iron spreader, the legs flung apart in a V. The body is opened toward the room, with the rump heavy at the top, the ribs and the spine in the cavity, a flap of hide peeled down one flank and the fore-shanks hanging at the bottom. The surface is lumpy, like paint built up with a knife. The meat is painted in vermilion, crimson and cream fat, with blue-violet in the hollows, and it gives off a little light of its own, like the ox in Rembrandt's dark barn. A pool of blood lies under each one. Between the two middle sides there is an empty chair inside a thin cream space-frame, after Bacon's *Figure with Meat*. The back wall is painted over in dark vertical streaks, and a warm key light falls on the meat.
- **The same paint on every body** (`js/flesh.js`):
  - The body under the willow has painted dead skin (grey-yellow, bruised violet and green, red where it broke). The shroud has old blood and bruising dragged through it, and has split over the chest to show meat and ribs.
  - The head and the skulls are in painted bone: ochre and cream, earth in the cracks.
  - Aurelio at the table is painted bone with strings of dried meat on the ribs and the neck.
  - The choir in the cemetery are painted figures behind vertical streaks, in the manner of Bacon: violet-black suits, white collars, heads wiped sideways, the mouth open, the nosebleed running. Each figure always turns to face Tobia.
  - Wounds and stains are painted too: the knife wound, the bandage seeping through, the nosebleed on Tobia's sweatshirt and the trail on the floor, and the dried pools in the house, the church and the cellar.

## Version 45 — the house's missions are required; the knife is Tobia's; the dark room is grey, not black

- **The missions are required.** The record in the cellar will not turn until each of the house's missions has happened: the knife and the tape, the canal, the drive to the hospital (and what Tobia says after it), and the earplugs. Asking for the record early refuses, names the next mission in the toast and the objective line, and brings that mission closer. A mission that can no longer happen, because fewer than four people are left in the house, is passed instead of waited for.
- **The knife game is a mission you play.** After Franco and Gabri, it is Tobia's knife and somebody else's hand: the one who played first, or whoever will. The blade sweeps back and forth over the spread fingers and gets faster after every stab. SPACE or E brings it down. Between two fingers scores a point (a strip at the bottom of the screen shows the fingers and the blade). Past the hand, into the cloth, scores nothing. On a finger is a wound. You can also just stop, and the house remembers that too.
  - **A wound** ends the game. The member bleeds, swears, and holds it against Tobia: a grievance, a note in what the house says about him, a truth for the ending ledger. He wears a bandage on that hand for the rest of the game. When Tobia comes close he hides it, or says so ("The ring finger. I can't close it.").
  - **Eight points wins.** The loser pays with beer, the house way, in a cutscene of about 25 seconds: he swears at Tobia, the crate comes out, the table chants GIÙ! GIÙ!, he drinks three bottles, and it all comes back up onto the floor in a stream of beer and foam. More swearing, Dario's disapproval, and a number in Il Primo's ledger. The puddle and the bottles stay.
- **The dark room is faintly lit.** A cold grey from nowhere in particular shows the floor, the partitions, the chairs and the papers without the torch: stronger ambient light, slightly lighter floor and walls, lighter fog, and three cold lights near the ceiling. The intruder's lantern is still the only warm light.

## Version 44 — third person by default; the room under the cellar, by ear and by lantern

- **Third person is the default view.** V (or the VIEW button) still switches, and a player who chose first person keeps it.
- **The dark room cannot be lost at difficulty 0.** If the lantern finds Tobia, the intruder looks at him for a long time, says nothing and goes back up the steps.
- **From difficulty 1 up, only footsteps are heard** from the moment somebody comes down the hatch. Music, room tone, drones and effects all fade out, leaving only Tobia's steps and the intruder's. The intruder's steps get louder the closer he is (very faint across the room, loud at arm's length) and are panned to his side. Sound comes back when he leaves, or for the death if he catches Tobia.
- **The lantern throws a visible beam:** a cone of lit fog and a spotlight aimed a little at the floor. It shows where he is and which way he is looking from anywhere in the room.

## Version 43.1 — Il Primo stops repeating "Come in."

Walking into the farmhouse while Il Primo's "Come in. They have been waiting longer than you have." was still on screen made him say it again after every name at the table. Each scripted line put the line it cut off back in the queue. The table intro sends its next line slightly before the current one ends, so "Come in." was cut off again and re-queued after every name. Now an interrupted line comes back at most once, only if it was barely read, and only in the room where it was said. A remark made on the porch is never replayed indoors.

## Version 43 — saying what he saw, his hands on the wheel, a hand flat on the cloth

These close three gaps left open in v41 and v42. Everything is in `js/emptying.js`.

**Saying what he saw at the canal.** If Tobia saw the canal killing, the next time he sits at the table (after Il Primo's smile) the house waits for him. Nothing else starts at the house, the hospital collapse included, until he has answered. What he can say depends on where he stood.
- **If he saw it close:**
  - **Tell the table** “I saw Walter put Ottavio in the canal.” Nobody stops eating. The killer puts his spoon down and picks it up again. Il Primo says only that the water is not deep there. The killer takes a heavy grievance, and the existing violence system gives him a reason to come for Tobia: in the test, Walter immediately planned a way to make him disappear. People in the killer's circle resent the telling, and the others trust Tobia a little more and are a little more afraid.
  - **Tell Il Primo, later, alone.** "Then you were there too." It counts as taking part. Forty seconds later the killer stops behind Tobia's chair: Il Primo has told him.
  - **Say nothing.** It counts as taking part. If the killer saw Tobia watching, he fills Tobia's glass without being asked.
- **If he only saw two shapes in the fog,** he can say "Somebody went into the canal tonight." Somebody says it is the fog. Or he can say nothing.
- **Every answer is kept** in the house's record of what Tobia did. Walking away from the table, or waiting, counts as saying nothing.

**His hands on the wheel.**
- **His body:** during the hospital drive Tobia's own body sits in the driver's seat. From his eyes his head is hidden, so the view looks down past his chest to his arms and hands at ten to two on the wheel.
- **The arms:** each arm searches its shoulder and elbow angles toward a point on the rim every frame, so the hands stay on the rim and go round with it when he steers. The worst wrist error in the test was 7–9 mm.
- **The wheel:** it was 85 cm in front of the driver's eyes, out of reach of any arm, and is moved to where a driver's hands are.
- **The light:** the torch is off in the car, and a warm dashboard light lights his hands and the wheel.
- **The held shots** now alternate between the passenger's face and his hands on the wheel, with his face at the edge of the frame. A shot that is late, for example after Space skips to the end, is not taken.

**A hand flat on the cloth.** In the finger game the shoulder angle is now searched every frame until the wrist sits on the tablecloth, for every player and for Tobia, whatever the chair or the body. In the test the error was under a millimetre for Franco and for Tobia. Before, it was a fixed pose, and with some seats the hand floated a few centimetres up.

**Tested in the running game** (Playwright with software rendering, scripts in the session scratchpad). These all passed with no page errors:
- **The canal, all three answers when he saw it close:**
  - Telling the table: kept as a truth; Walter's grievance went from 0 to 1.6 and he formed a plan against Tobia.
  - Saying nothing: kept.
  - The hospital did not start while the question was open.
- **The canal, from far off:** only "somebody went into the canal" or silence are offered, and the first is kept.
- **The wheel:**
  - Hands on the rim to within 9 mm.
  - Holding A turned the wheel 0.6 rad, and the hands stayed on it (9 mm).
  - The held hands shot shows all of him.
- **The finger game:** Franco's hand and Tobia's hand on the cloth to within a millimetre.

The screenshots looked at during development: the windscreen view with both hands on the wheel in the dash light, the same while turning, the hands shot, Tobia's and Franco's hands on the cloth, and the canal question at the table.

**Still not built, or not tried:**
- The drive and these scenes have only been played by a script; feel at real frame rates needs a person at a keyboard.
- Telling Il Primo has no scene of its own (it is told in one line).
- The finger-game fix only moves the shoulder, so the hand can still be a little forward or back of the gap between plates.

## Version 42 — the hospital journey, the earplugs, and people out of the camera's way

Two more set-pieces from **[ART_DIRECTION.md](ART_DIRECTION.md)** are now built and playable, in `js/emptying.js`. In third person, people now fade out when they block the camera.

**People between the camera and Tobia fade.** In third person, anyone standing between the lens and Tobia fades to a ghost, about a fifth of their opacity, over a fraction of a second. They come back when they step out of the line. The person he is talking to, and whoever is speaking at the table, never fade. Their materials are restored after every frame.

**The hospital journey.** About fifty seconds after the canal, at the house, somebody goes down.
- **Who** follows from the table. If Gabri cut himself in the finger game and Tobia didn't stop him, it is Gabri, whose hand has gone bad. Otherwise it is the first one alive of Ottavio, Pino, Livia and the rest, from the glass.
- **The choice.** Tobia is asked: carry them out to the car, or do what the house says and let them sleep.
- **Let them sleep:** Walter and Franco carry them upstairs and they are not seen again. The bowl is filled the next day anyway. The house remembers what Tobia allowed.
- **Carry them out:** a cut to black, and Tobia is in his own car on the road with the passenger slumped in the seat beside him, head on the glass. If the rotor arm was taken earlier, Pino puts it back in his hand without looking at him.
- **The drive.** W drives, S brakes and stops, and A/D keep the car on the road. E looks across at the passenger. The car wanders on the camber, so the driver has to correct it; leaving the asphalt rumbles and slows the car. The fog thickens with distance. Past the end of the lane the road is the start of the lane again, with a short drop-out at each loop. There is no music, only the engine and the passenger's breathing.
- **The death.** The breaths come further apart. Four times the picture cuts to a held shot of the passenger's face from the dashboard, on a long lens. Around seventy seconds in, the breathing stops inside a long drop-out, and the camera holds on the face as the head drops. Space skips to this point.
- **After.** He keeps driving, and it ends only when the player stops the car. The car is left by the farmhouse with the body still in the passenger seat; the car's prompt becomes the passenger's name, and Tobia will not get in. The journal entry begins "There is no hospital on this road".
- **At the table** the next time he comes in, nobody asks. Tobia can say they died in his car, say they are at the hospital (a lie that someone goes out to the car to check), or say nothing. Each answer is kept among the house's record of what Tobia said and did, and changes how people feel about him.

**The earplugs.** About a minute after the hospital, at the house, with at least four people there, every person in the house has orange foam in their ears, Il Primo included. It has already happened when Tobia looks.
- **The ears.** The camera finds the ears one at a time: three of the nearest, then Il Primo's.
- **Nobody hears him.** Speaking to anyone gets "(… watches your mouth move. He does not hear you. There is orange foam in his ear.)". The front door gives a centimetre and stops, because somebody is leaning on it from outside.
- **The silences.** The hiss gets louder and the drop-outs get longer, up to four and a half seconds.
- **The hatch.** They get up and come close, standing on the far side of him from the cellar hatch, and the hatch swings open on its own, whether or not he has found the clues.
- **The fall.** Going to the hatch drops him through it in first person, slowly, into black and silence. If he doesn't go, after two minutes he is simply falling, and his memory of it is different.
- **The white.** He lands somewhere white with no horizon. A long white table with thirteen chairs stands in the distance, his place pulled out with a plate and two orange earplugs on it. Walking toward it does not bring it closer. The four notes play, and the fifth is breath.
- **Waking.** He wakes on the cellar floor with a nosebleed and a high tone in his ears, and gets up slowly. The earplugs are gone from everyone. The journal records two memories that cannot both be true: "I went down the hatch on my own. I remember choosing it. I also remember a hand, flat, between my shoulder blades."

**Tested in the running game** (Playwright with software rendering, scripts in the session scratchpad). These all passed with no page errors:
- **Occlusion:** Ines placed between the camera and Tobia faded to 0.18 opacity, and came back fully (opacity 1) after moving aside.
- **Hospital, carried out:**
  - Gabri goes down, and the two choices are offered.
  - Tobia and Gabri are in the car on the road.
  - Holding W reached 7.9 m/s. Left alone the car drifted off the lane line, and D brought it back.
  - The dashboard close-up was taken with a 30° lens.
  - The breathing stopped, and he was still driving afterwards.
  - Holding S stopped the car and ended the journey.
  - The body stayed in the seat, the car's prompt became "[ E ] GABRI", and the journal entry was written.
  - At the table the three answers were offered, and the lie was kept.
- **Hospital, let sleep:** Gabri was carried upstairs, counted among the dead, and remembered as what Tobia allowed.
- **Hospital, walked away:** stepping away from the choice counts as leaving him, and is remembered as "You stood there … and said nothing."
- **v41 regression** (first person, third-person walking, the table, the close-up) still passes.
- **Earplugs:**
  - The vigil started by itself, with 12 of 12 present wearing plugs.
  - Two ear shots were captured.
  - Ines did not hear him, and the front door was held from outside.
  - The hatch swung open and they closed in.
  - The fall was first person, into the white.
  - Walking toward the table moved it away (it stayed at least 14 m off).
  - He woke in the cellar and got up, with no earplugs left on anyone.
  - The journal entry with the two memories was written.

The screenshots looked at during development include a ghosted figure in front of Tobia, Gabri on the floor with the choice, the windscreen with the steering wheel and fog, the dashboard close-up of Gabri's face before and after, Ines's ear with the orange plug, the house standing, and the white with the far table.

Fixed along the way:
- Gabri is "he" in the character notes, but some v41 finger-game text said "her"; it now says "he".
- The car's thermos on the passenger seat is hidden when someone sits there.
- Tobia's sickness bend no longer lets the head drift past its target.

**Not built yet.**
- Third person still does not cover the drive, the bench or cinematics; those stay first person by design.
- Tobia's own hands were not on the wheel (done in v43).
- The driving has only been played by a script here. How it feels with a real keyboard and frame rate has not been tried.
- Game time in the software renderer runs at roughly 5 to 30 % of real time, so a few test waits were shortened by setting the scene clock forward (marked in the script). The game code has no test-only branches.

## Version 41 — rites of emptying, Aurelio at the table, the canal, and a third-person prototype

The artistic reorientation is written up in **[ART_DIRECTION.md](ART_DIRECTION.md)**. It covers the thesis, the audit of what already served it, the sources and how each one was used, and the status of every set-piece. Everything new is in `js/emptying.js`, hooked into `game.js` the same way the society module is.

**Third person (prototype, off by default).** Switch it on with *VIEW* on the title screen, or with **V** in game. Tobia gets the same articulated body as everyone in the house: a worn olive work jacket over a grey sweatshirt, dark jeans and grey trainers. He walks with the rig's own gait. The game's eye does not move. Only the picture is taken from elsewhere, at render time, and everything is put back after the frame, so every existing system (aiming, who sees him, the attention camera, cutscenes) keeps working unchanged. The camera has these modes:
- **Following:** close behind his right shoulder. It does not go through walls, though tables and chairs above waist height do not block it.
- **At the table:** a fixed, slightly high composition with Tobia small at his end of the table, closing in slowly. When someone at the table speaks, it cuts over his shoulder onto them.
- **In conversation:** over his shoulder onto the other face.
- **Picking something up:** a close shot of the hand and the thing, then back.
- **Witnessing:** low behind him with a long lens, his shoulder in the foreground and the event far off in the fog.
- **First person stays** for the body: nosebleeds, documents, cinematics, the death fall, and his own hand under the knife.

The torch moves to his hand. Whatever he carries (the skull) moves into his hand instead of floating where his eyes were.

**His body keeps what happens to it.**
- Blood from every nosebleed stays on the front of his sweatshirt.
- A knife wound stays as a tea-towel bandage on his left hand, and the hand trembles; in first person the view trembles slightly too.
- Drink makes him sick about seventy seconds later. He bends double, and what comes out stays on the floor. Whoever is nearest reads it according to their circle: as an emptying, as something to clean up, or as a joke.
- His posture follows his implication: while he has taken part in nothing he stands with his arms folded; afterwards they hang.

**Il Bianco.**
- A tape-hiss bed with wow and flutter, which rises each time something is emptied.
- Now and then, four notes from no fixed direction and a fifth that is only breath.
- **Drop-outs**, where every sound in the game, music included, stops for about a second and then returns.
- Three tape tins on the table, labelled in a stamped hand: *IL BIANCO — prova 3 (A.)*, *IL BIANCO / non c’è*, *TOBIA*. The one with his name is blank: hiss, then a drop-out, and the room's reaction.

**Aurelio.** A kitchen chair is set at the corner of the table. In it sits a skeleton with his jacket over the shoulders and his bowl full and warm. He has no head. After Dario is given the skull from the willow and kisses it, the head is set back on Aurelio, and from then on they eat with him.

**The finger game.** About two and a half minutes after the first night, if Tobia is near the table with at least four people there, Dario puts a tape recorder on the cloth.
- **Franco** plays first: the knife between his fingers on every beat of the tape, never in the silences.
- **Gabri** drinks, plays, and deliberately keeps going into a silence. Tobia can walk over and take his wrist (E), or let it happen. If he doesn't, Gabri bleeds on the cloth, smiles, and Marta draws it.
- **Then the knife is laid at Tobia's place.** Walking away from the table, or waiting, is a refusal, and the faithful hold it against him. Playing means drinking first (sickness follows), then laying his hand flat on the cloth, in first person, and pressing Space or E on each beat.
  - A press in a silence, or off the tape, puts the knife into his hand. The wound and bandage stay.
  - Three missed beats means he has faltered.
  - A clean run gets one slow clap.

The blood on the cloth is never washed. Each outcome feeds the existing relationships, the record of what happened, and a journal entry. The entry begins sceptical ("Grappa, a tape loop, a group that needs proof of belonging") and stops explaining once he is implicated.

**The canal.** Some forty seconds or more after the game, out on the road, two of them are on the bank of the drainage canal. A row of poplars stands along the bank, with reeds.
- First tenderness: a hand at the back of the neck, the faces close together.
- Then, inside a drop-out (in silence), one turns the other to the water and puts him down into it. The splash arrives late.
- The killer looks up toward the road and holds Tobia's eye, if Tobia is close enough to have seen.
- Il Primo is a dark shape on the bridge, and is gone when you get near.

Who dies follows from the game. If Tobia refused, it is one of those glad he refused. If he stopped Gabri, it is Gabri. If he played, it is Ottavio, who never plays. What Tobia knows depends on where he stood: within 25 m he saw all of it, within 70 m two shapes became one, and if he was indoors he finds the body later.

The aftermath runs through the existing machinery for one member killing another:
- The keepsake stays at the dead one's place.
- The house tells it three different ways.
- The killer goes back to the house by the road, as if from an errand.
- The body stays face down at the edge of the water.

The next time Tobia sits down, the camera finds Il Primo at the dark end of the table, smiling for three seconds.

**Tested in the running game** (Playwright with software rendering, scripts in the session scratchpad). These all passed with no page errors:
- First person unchanged when third person is off.
- Third-person walking: the body sits at the player position with the rig's gait, the camera is 2.25 m behind at shoulder height, and it stays inside the room with his back to the east wall.
- V switches back to first person.
- The table: the composition, a cut to the speaker, and the over-the-shoulder conversation.
- The close-up of the tapes, and the return to following.
- Following Sergio from the table across the house.
- Aurelio: headless at first, then whole once the skull is given.
- The finger game played cleanly by an automated player pressing on the beats: Franco clean, Gabri cut (one stain left on the cloth), the knife offered, Tobia's hand whole, drink and implication recorded, and the journal entry written.
- The finger game played badly on purpose, with a press inside a silence: the hand is cut and stays bandaged.
- The canal with Tobia about 20 m away on the road: Walter and Ottavio, Ottavio dead, the journal saying he saw it, the house's retellings starting, and Il Primo's smile the next time Tobia sat down.
- Sickness: he bends double and the stain stays on the floor.
- Il Bianco: master gain fell from 0.70 to 0.0001 during a drop-out and came back; the hiss bed exists.

The screenshots looked at during development include the table composition, the cut to the speaker, the follow shot, Aurelio, Franco's hand and the knife, Tobia's hand on the cloth, and the canal through the poplars.

**Not built in v41** (built in v42, above): the hospital journey, the earplug sequence, and fading people who block the camera. Still missing: third person does not cover driving, the bench, or cinematics (these stay first person). There is no way yet to report what he saw at the canal. The finger game's hand pose uses the shared rig, so with some seat positions the hand rests a few centimetres off the cloth.

## Version 40 — every weapon in a hand, the room below, keeping to yourself, dying

**Every weapon is seen.** After the whisper, each person takes out their own weapon and keeps it in their lap: Dario's rosary wound twice round his knuckles with the crucifix hanging below the fist, Sergio's belt doubled in his hand with the buckle swinging, Marta's burin, Ines's white cloth twisted into a rope, Livia's cushion, Franco's cleaver. Knives are fetched from the board as before. The view goes to the hands. Each of them holds the same thing when they come for Tobia.

**The room under the cellar kills.** If whoever comes down with the lantern finds Tobia, there is no conversation now. They put the lantern on the floor, take out what they carry, and come. It ends in his death.

**Doing nothing wrong is not enough.** A guest who keeps to himself is read by the house:
- *What he does:* speaking to nobody for minutes on end, being out of the house more than in it, looking into everything without asking, not coming to the table.
- *How each circle reads it:* the faithful as Il Bianco talking to him instead of to them; the carers as something wrong with him; the doubters as a man who will talk to the carabinieri.
- *What it does:* it builds up slowly in each person's grievance, faster for anyone who already holds something against him, and faster among the faithful. Through that it raises the house's attention, until envy and decisions follow, without a theft or a lie.
- *What brings it down:* talking to people, coming to the table, staying in.

The old readings for sitting idle and avoiding everyone can again tip someone into envy, once the house has already weighed him.

**Dying.** An unanswered attack is now shown through Tobia's eyes, with the weapon in frame, and then his eyes follow his body down:
- **Knife.** The attacker steps in close and cocks the blade. One thrust goes into the front left of the chest. He looks down at the hand and the blade, and the frame narrows. His knees go, and he looks up at the face over him, tilting.
- **Hands, rosary, belt, cloth.** The face comes closer and closer. The struggle shakes the view while it tunnels and the frame narrows, for about eight seconds. Then the legs give way: to his knees, and onto his side.
- **Blunt (the wrench).** The wind-up is visible, the hit drops him at once with a white flash, and he is on the floor in half a second.
- **The van and the cup** go down the same way, in the same frame.

Then he lies on the floor, on his side, eyes open, looking along the boards at the attacker's feet. Two small jerks, the heartbeat slowing, the sound going under water. The attacker stays a moment, then turns away, and the light closes to black. Only then does the ending appear.

The timings follow the forensic and clinical literature:
- **The stab.** In homicidal sharp-force deaths a single stab to the front left of the chest is the commonest pattern (Danish and Swedish national series; an Australian study of single stab deaths; [Springer 2018](https://link.springer.com/article/10.1007/s12024-018-9982-x), [PubMed 29713941](https://pubmed.ncbi.nlm.nih.gov/29713941/), [Lund 2023](https://lup.lub.lu.se/search/files/166794666/1-s2.0-S0379073823003602-main.pdf)).
- **Strangling.** Compression of the neck leads to loss of consciousness after roughly 5–15 seconds ([Idaho State Police, physiological timeline](https://isp.idaho.gov/./wp-content/uploads/Forensics/SANE/Strangulation/Physiological-Consequences-of-Strangulation-Seconds-to-Minute-Timeline.pdf), [California POST](https://post.ca.gov/portals/0/post_docs/publications/child_abuse/Physiological_Consequences_Strangulation.pdf), [Wikipedia: Strangling](https://en.wikipedia.org/wiki/Strangling)).
- **The fall.** Fainting people collapse as the legs give way, mostly with the eyes open, and most show a few involuntary jerks ([Lempert et al., videometric analysis of 56 syncopes, PubMed 8053660](https://pubmed.ncbi.nlm.nih.gov/8053660/); [NINDS](https://www.ninds.nih.gov/health-information/disorders/syncope)).

**Low strain mode** (title screen, under "Sound & controls"; off by default, kept in this browser). It turns off shadows, bloom, depth of field and the lens distortion, uses fewer lights, renders at a lower resolution, and caps the game at 30 frames a second, for machines that run hot. Clicking it again turns it off.

## Version 39 — heads together, the knife leaving the board, a note in your hand

**Deciding is something you can see.** When someone decides against Tobia, nothing is announced:
- **The whisper.** They lean in to the one they tell things to (their confidant, or someone of their own circle): a mouth at an ear, a whisper on the soundtrack. Then both of them look at Tobia and away; the one who was told looks afraid, and then looks down at the plotter's hands. If Tobia can see it, the view drifts to the two heads and closes in, and the lens tightens.
- **The knife.** If their weapon is a kitchen one, a little later they get up, walk round the chairs to the kitchen board, take the bread knife, and go back to the table with it held low. The eye goes to their hand. Afterwards the board is empty, and the first time Tobia passes it the eye goes to the empty place, then to whoever has both hands under the table.

**Notes passed by hand.** Whoever was told now knows, and what they do with it depends on what Tobia has become to them:
- Someone who has come to care for him walks past and presses a note into his hand. It unfolds on screen like the paper clues: *be careful*; *not the cellar tonight*; *don't eat what you didn't see poured*; *don't sit with your back to the kitchen*. Or: *meet me outside, by the wall in the yard. now.*
- At the wall, that person is waiting, looking at the lit window. They tell him one thing (a name, and where to sleep) and the one who decided holds off. Sometimes, later, the two of them talk somewhere he cannot hear, and it is over.
- Someone of the plotter's own circle who has turned against Tobia may pass him the same note: meet me outside. But it is in the plotter's handwriting. At the wall nobody is there, then there is a step behind him.

Everyone writes in their own hand (ink, slant, lettering): Ines's loose blue cursive, Livia's small capitals, Walter's typewriter-like print, Dario's dark-red italic. The handwriting is the only signature. Notes are rare (one at a time, minutes apart), and each is kept in the journal. A veglia waits until any pending whisper or note has happened, and the old "table plot" scene now comes only well after a decision (four minutes, not forty-five seconds), so the signs don't pile up on each other.

**The lens.** A fish-eye distortion with a dark, slightly smeared rim, so the room bends in at the edges. It follows how thick things have become: how many people have decided, how many of them are in the room, a feud in progress, a veglia. It pulses briefly when Tobia sees heads together, a knife taken, or nobody at the wall. When someone turns cold, the view drifts to their face and closes in a little.

## Version 38 — one thing at a time, and less said

**Errands come one at a time, in places.** Nobody announces anything at the first dinner any more: Il Primo tears the bread and passes Tobia the larger half, and that is all. Afterwards, at intervals, somebody is found somewhere, doing something, and looks up when Tobia comes into view. That look is the errand.
- Ines, at the stove.
- Pino, under the van's bonnet in the yard.
- Marta, at the foot of the cellar stairs, looking up at the beam.
- Walter, measuring the church.
- Franco, at the kitchen board.
- Anna, standing over the bowl.
- Dario, in the hall by the window.
- Then Gabri and Livia, at their places.

Going over to them is how it begins. If he never goes, they stop waiting, and that is remembered. The next errand comes only after the last one is over and a while has passed, and the people outside the house are only there when he goes there.

**Less said.** The requests are now fragments with a gesture. Ines looks at the fridge, where Gabri sits, and back at Tobia: "From you he would take it." Pino doesn't come out from under the bonnet, and Walter lets his tape measure snap back into its case. Franco runs his thumb along the edge of the board, and Dario touches his own upper lip, where Tobia's nose bleeds.

Background talk comes at most once every forty seconds, and only into silence. Social events now leave room for each other, at least forty to sixty seconds between them: gossip at the stove, private warnings, people asking Tobia straight out, and the plots at the table.

**Faces, not captions.**
- When someone's opinion of Tobia moves, it shows on them: a stare and a set mouth when it cools, a softer face when it warms, a look away when they are afraid. The view drifts briefly to whoever just cooled.
- A request answered shows on the face of the person who made it.
- An errand that turns into a test shows as a stare.
- Only the irreversible is still written, in a few words: a trap closing, a death.
- The objective appears when it changes and then fades out of the picture. Q brings it back, with the errands.

**Fixes.**
- **Franco and Anna.** People now leave the table and come back to it through the aisle behind the chairs, and sit down from behind their own chair. Franco no longer walks through Anna or onto the table.
- **Stutter.** Four causes fixed:
  - Switching the torch on and off (and the cinematics that dim it) changed the number of lights, which made every material recompile; the torch is now dimmed instead of removed.
  - A room's shaders are now compiled on entering it, behind the door transition, instead of the first time each thing comes into view.
  - Every noise-based sound used to build its own buffer of random samples; one buffer is now built once and reused.
  - The list of people at the table was rebuilt dozens of times per frame; it is now built once per frame.

## Version 37 — what you started, what you hold, what you notice, what they do to each other

**Who gets to speak.** Lines have four ranks:
- scripted scenes: never cut, never talked over;
- whatever Tobia started with E;
- the game's own events;
- background talk, which only falls into silence. It is rationed to one remark every sixteen seconds, and dropped whenever Tobia is in a conversation he started or a scene is playing.

Pressing E starts an interaction. Pressing E on something or someone else ends it immediately: its queued lines are dropped, any half-finished line leaves the screen, and any choice still on screen closes without counting as an answer. A request cut off this way goes back to waiting, with no flags set and nobody left frozen mid-sentence; talking to that person again starts it from the beginning. Pressing E again on the same person moves the conversation on a line.

**Errands you do with your hands.**
- *Ines's thermos.* The real red enamel thermos from the dining table. She doesn't put it in his hands. She sets it down in front of him and goes back to the stove.
  - Looking at it closely is how he learns what's in it: camomile, honey, something from a pharmacy. At the stove, Ines stops stirring.
  - Picking it up is how he says yes. He carries it, in view, across the kitchen. E on Gabri hands it over, with no menu: it goes into Gabri's hands, and later it sits on top of the fridge.
  - He can also pour it into the basin, or give it back to Ines. Leaving it on the table is an answer too: Gabri takes it himself.
- *Franco's private word.* Franco won't talk at the table. "Not here. The larder." He walks there and waits, looking at the door, then at Tobia, then at his hands. If Tobia comes, the conversation happens there, and the view closes in on Franco's face, then on his hands. If someone is close enough to hear (from the larder corner, Gabri at the fridge is), they hear it: it travels as a rumour and can turn the errand. If Tobia never comes, Franco gives up, comes back to his place and doesn't look at him again that night.
- *The husband's bowl.* It's never quite as it was on the last visit: the spoon laid across it, or left inside it facing the empty chair, a saucer over it, the bowl pushed towards Anna's place. For the first few visits the eye goes to it on coming in. Anna watches hands that come near it. Eating from it is done a spoonful at a time with E, in front of whoever is there. Anna's hands go flat on the table, and the view goes to them. Eating half and walking away is something he did too.

**Attention.** Tobia notices things, and the view is drawn gently towards them, closes in a little, then lets go:
- a face at the start of a request;
- the thermos as it's set down, and close when he looks at it;
- Gabri's hands taking it;
- Franco's hands in the larder;
- the one who overheard;
- Anna's hands by the bowl;
- the place where someone used to sit.

It never takes the controls: any real movement of the mouse lets go at once, and it doesn't play during scenes.

**They do it to each other.** Quarrels Tobia set going become feuds once they repeat: a name he gave, someone he sent to ask, a secret he passed on. A feud shows first at the table: nobody passes the one at risk the bread, and the other watches them eat. Then they go out to the wall in the yard.
- From the yard Tobia sees two figures arguing, then hears a sound like a sack put down too hard. His head turns: one is on top of the other.
- If he runs and gets there in time, he can pull them apart. The one he pulled away will remember it; the one he saved doesn't thank him.
- If not, the body stays where it fell while he is out there. The other one straightens his cuffs and walks back to the house, and nods to him as he passes.
- From the table he only hears a shout, cut short, and nobody looks up. Anywhere else he misses it.

What is left afterwards:
- the dead one's place at the table, with their things where they always were;
- a little later, those things by the killer's plate;
- the pressed grass by the wall;
- the journal, which traces it back to whatever Tobia said, if it started there;
- three versions, depending on whom he stands next to: "Sergio went to the station", "Leave it. Eat.", "Funny how Dario's cuffs are wet."

Those close to the dead one now hold it against the killer, and that can start the next feud. Dario taking Sergio to the canal after Tobia gave Dario the wrong name now plays out this way, by the wall, instead of offstage.

## Version 36 — traps you see close, faces that keep coming, the nosebleed, the way round the table

**A trap is seen to spring.** When an errand that turned into a trap closes:
- the screen goes black for a frame, then red at the edges; the sound drops out under a low tone, and a flash image cuts in;
- Tobia's eyes are pulled to the person. They put down what they were holding and take up their weapon (the knife, the cleaver, the rosary, the belt), and everyone else at the table looks at their plate;
- if that person hunts on foot, they start hunting there and then, in the same room, and come at him face to face; people around them no longer hold them back.

Elsewhere in the house, a chair goes over or a door bangs. The corner mark says "X HAS DECIDED — coming for you now".

**Some of them don't need his back.** Some hunters now keep coming when Tobia looks at them: the violent ones (Dario, Walter, Franco, Gabri), the envious, anyone who holds a deep grudge, and anyone whose errand was a trap. They walk at him and cover the last metres fast, often with the weapon raised, and strike from in front. The others still wait for his back, freeze when seen, and withdraw.

**The nosebleed is the most dangerous moment.** While the tissue is over his face he sees nothing. Anyone who has decided and is within a few metres takes that moment, from in front as well as behind: a chair scrapes, footsteps, they run. If they reach him, the tissue comes down with them already there, the attack starts, and the mark reads "— WHILE YOU COULDN'T SEE". With other people close by, only someone with a sprung trap or a reckless one will try it.

**They find the way.** Hunters and people coming at him now find a path round tables, chairs, counters and the van, using a grid over the room's furniture. The path is pulled straight wherever the line is clear. Anyone who stalls looks for another way, and anyone standing inside furniture steps out first. They no longer press into the table or walk through it.

**The errand list is out of the way.** It is no longer on screen during play. It appears beneath the objective for a few seconds when the errands are given and whenever one changes, with the changed one marked. Pressing Q shows it too. Only errands still open are listed, each with a single word (PROMISED, ASKING, WATCHED, TRAP).

Also fixed: lines added in v34–v35 called Ines, Anna, Marta and Livia "he".

## Version 35 — errands from the first night, tests and traps, the van, blood

**Every errand is given at the table.** When the names have gone round at the first dinner, Il Primo says that everyone will ask Tobia for something: "That is how we say welcome here." One by one, in front of the others, they ask, in words that sound ordinary:
- Ines needs a pair of young hands at the stove.
- Pino's van is making a noise.
- Walter has a small job, measuring.
- Franco will show him how they cut.
- Marta wants to draw him.
- Dario wants him to sit with him one evening.
- Anna has a place at the table that needs somebody.
- Gabri taps the chair beside him.
- Livia slides him a blank napkin.

"You don't have to do any of it. We will all know which." From then on the errands are kept under the objective (since v36 they appear only when one changes, or on Q). Going to the person starts the real conversation, where he learns what they actually want. Anyone he leaves waiting comes to ask him directly.

**Every choice moves the whole table.** An answer to an errand reaches the people who heard it, and then everyone the story is retold to. The requester's circle warms or cools, rival circles go the other way, and the carers become afraid when the errand is a dark one. When someone's opinion of Tobia moves, a short mark appears in the corner: who, which way (against you / on your side / afraid of you), and why. For example: "INES WILL REMEMBER THIS", or "DARIO, WALTER — AGAINST YOU: Seen: you took the bread knife off the kitchen table."

**Errands turn.** An errand can become a test: the requester and their people watch him openly, and whatever he then does is weighed by everyone in the room, almost twice as heavily. A test can become a trap. Then the requester decides, and the errand is where it happens: as soon as he goes back to them or to the errand's object, or a little later anyway, it uses the existing dangers (the knife, the wrench, the cup, the van, the pit). Three things turn an errand, and each is something Tobia did:
- **who he is seen talking to:** a rival of the requester, seen by the requester or one of their circle (talking to Dario or Walter after agreeing to Pino's plan is enough on its own);
- **how he answers when asked straight out:** someone from a rival circle asks what the errand was, and a polite answer that isn't believed, "ask them yourself", silence, or the truth all travel back;
- **what he is seen looking at:** the objects tied to an errand (the basin, the van, the dresser and the keys, the bowl, the knife, the photograph, the beam, the earplugs, the grave).

When an errand turns, it shows in the room (a stare that isn't hidden, a smile that doesn't reach the eyes, a drawer shut carefully somewhere in the house), in a mark ("INES IS TESTING YOU", "DARIO — THE ERRAND IS A TRAP"), and in the errand list ("WATCHED", a red "TRAP"). Livia and Ottavio never set traps.

**The van.** When its lights come on, a split-second cut of the machine: the tyre against the headlight's glare, then the grille and both lamps filling the screen from bumper height. Then it is his eyes again. The van keeps coming while the cut plays, and its wind-up is shorter than before, so the cut costs him that moment rather than giving him one. The reflex window is unchanged.

**Blood.** A wound throws blood across one side of the lens (a clean dodge does not). It runs down and fades, with a red edge that pulses and goes. A cut throws less, and a death more.

## Version 34 — the head, the house's attention, the veglia, the room below

**No earplugs at the table.** Il Primo no longer puts his earplugs in at the farmhouse, at the first dinner or at any gathering, and does not touch them while talking. The orange pair stays on the cloth at his end of the table: people notice it, move it, take it, ask about it. The journal now says only that they are there and that nobody touches them.

**The head from the willow.** After the grave has been dug and its scene has played, the same grave offers its head: the head of the body Tobia uncovered, not a new object (made life size, about 22 cm). He can lift it out and carry it; it is seen in his hands, and in the house whoever is looking sees it too, and reacts. Dario asks for it, once, through the existing request system, without saying why (if Tobia asks, he gets an answer that is not one). Tobia can agree, ask, refuse or say nothing; agreeing is a promise, and leaving him waiting or putting the head back breaks it. Giving it to him plays a short, silent scene: Dario takes it in both hands, looks at it, lifts it slowly to his face, stops a few centimetres short for a long moment, kisses it on the forehead with his eyes closed, and lowers it. The music stops for it, Tobia's torch goes off, nobody talks over it, and three still camera set-ups do the work. Then play resumes and Dario keeps the head, set down in front of him. The people who saw it remember it, Dario's relationship to Tobia changes, and the story travels.

**One deed, several stories.** Some deeds now carry readings: what the same act becomes in the mouth of each circle. The faithful (Dario, Walter, Marta, Franco), the carers (Ines, Anna, Livia) and the doubters (Sergio, Pino, Gabri) tell it differently; Ottavio tells it as it was. A refusal of Dario's request is arrogance to one, fear to another, good sense to a third, and when a hostile teller distorts it, it can become something Tobia never did. Tobia can overhear each version once.

**Nobody turns on a timer.** The guarantee that someone turns envious by the sixth clue is gone. Sitting still and keeping to oneself are still noticed, but are no longer a reason by themselves. What Tobia examines or brings back only counts if someone saw it, and the one who reads it has to be a believer or someone who already holds something against him. The pressure director no longer makes someone decide after a fixed calm period: that only happens when the house has already weighed Tobia and that person has reasons on record.

**The house's attention.** The house now holds Tobia at one of six stages: unseen, noticed, discussed, tested, weighed, taken. The stage is never shown. It is read from what is already there: each person's trust, grievance and fear, the stories going round, the questions put to him, decisions taken. It goes back down when they do, and grievance with no new reasons slowly cools. The circles disagree, and it shows in the world:
- when a story is due to pass between two people at home, they get up and go to the stove to tell it, and stop when Tobia comes in;
- the chairs beside his place are pushed back when the house weighs him, and drawn in when the people near him are on his side;
- someone who cares says quietly, once per stage, what is being said about him, and whether it is what they saw.

**La Veglia.** When the house has weighed him, a bell goes at the wrong hour and everyone sits down. Il Primo says to sit, and Tobia chooses: his own place, the empty chair between Dario and Sergio, or standing. Bread, a knife and an empty place are in the middle of the table. Then each person says something drawn from the actual run:
- what they saw him do, in their circle's reading;
- what they were told, and by whom;
- a confession, or an ambiguous remark.

Someone who was there may contradict what someone else only heard. Tobia has one moment: speak, break the bread, pick up the knife and put it down, or say nothing. Il Primo says "Thank you" and puts a piece of bread in the empty place. Nothing is decided aloud. What follows depends on who said what and on what Tobia did:
- the faithful may cool, and his place stays set;
- or the table splits;
- or his place is taken away, the house door is bolted against him sooner, and the one who spoke hardest may act on it.

**The room under the cellar.** There is no longer a figure that moves when it is not looked at. Once Tobia has found two things in the dark room, someone from the house comes down: the hatch, the bolt, steps, a lantern. They have their own errand, timing the empty reels with a watch and writing the number down. The lantern and Tobia's torch decide whether he is seen. In the lantern's light he is seen quickly, faster if he moves. A torch across the room takes a few seconds to be sure of. With the torch off, keeping still and out of the light, he stays hidden, and afterwards there is a new pencil mark by the reels. If he is found, the person comes across, lifts the lantern to his face and talks; he can answer, ask, or show what he found. It is remembered and retold, and then they go back up. Nobody dies in that room. The objective there now reads "Listen for the hatch."

## Version 33 — talk that does not loop, keys, the bell, paper

**No more looping talk.** Every witness of something Tobia did used to pass it on, and every retelling he was near produced another overheard line, so the same remark about the same theft came round again and again and held up everything else. Now the lines on screen have three priorities. What follows an E press goes first and cuts off any chatter on screen; story and gameplay lines come next; background talk (gossip, rumours, overheard remarks, people muttering as you pass) waits behind everything, at most two at a time, expires if it has waited 20 seconds, and the same thing is never said twice within a few minutes. A rumour about something Tobia did is overheard once; after that it still travels and still changes how people feel, silently. An examined object's text is no longer overwritten by the next queued line.

**The keys.** Walter's key ring is modelled on van keys of the late seventies: a split steel ring; an ignition key with a black plastic head and a notched blade with a groove along its side; an all-steel door key with a stamped oval bow; a small brass padlock key; an oxblood leather fob with a stitched edge.

**The bell.** Don Remo's station now rings the bell the way a swing-chimed bell is rung. The rope wraps on a spoked wheel fixed to the headstock and leaves it tangentially; it drops plumb to a guide pulley and from there runs down to the hands, with a striped woollen sally at the grip. The bell is a heavy pendulum (period about 2.2 s): each pull adds to the swing, so it builds over the first strokes (measured peaks 0.15, 0.30, 0.38, 0.42, 0.44 rad), and the wheel winds rope in on one swing (the hands are drawn up) and pays it out on the other (they haul down), with the lower length sagging when slack. The clapper lags the bell and strikes once per swing, at the turn.

**Paper.** Reading a paper clue plays the sound of paper being handled: a soft swish as the sheet comes up and small dry crackles as the fingers settle; a shorter rustle when it is put down.

## Version 32 — sooner, one at a time, apart

- **The dresser has a light inside.** Opening the door brings up a small warm light in the cupboard (and dims with the door), so the jars, the tin and Walter's keys on their hook can be seen; the keys hang nearer the door and catch the light.
- **Pursuers no longer stick together.** When two or more of the envious follow Tobia outside, they come in at different points around the entrance, keep their distance from each other (closest measured: 2.9 m), and come at him from different sides until they are close.
- **They snap a little sooner, and one at a time.** The grace of real play after the introduction is shorter (2½ minutes at Ascolto, 1⅔ at Messa, a little over 1 at Il Bianco), and the readings need less (six things examined, two clues found, 55 seconds sitting still). But two never turn together: after one snaps, the house has at least 3⅓ minutes at Ascolto (less at higher difficulty) before the next, and the no-side/high pressures wait two minutes after any snap.
- **By the sixth clue, at the latest,** someone has turned, at every difficulty, wherever Tobia is (outside, it comes as a voice behind him: "That was mine to find").

## Version 31 — the cigarette, the table, relics, and reasons

**Il Primo's cigarette.** The cigarette is no longer fixed to the wrist (which held it across the mouth). It is placed from the body every frame, the way people hold one: between the index and middle fingers just below the knuckles; at the lips the filter rests in the mouth and the cigarette points straight out, perpendicular to the face and tilted about 12° down; between draws it rides between the fingers pointing forward and down, ember away from the body. The arm bends at the elbow first so the hand comes up close along the body, and the shoulder follows. Measured at the mouth: 12° from the face's forward axis, filter 0.7 cm from the lips.

**Standing up angry.** Someone who snaps at the table no longer walks across it: from a chair they push back and stand out on their own side; standing elsewhere, they come toward Tobia only as far as the floor is clear.

**Posters as relics.** Ten of the fifteen posters are now off the walls — on the floor by the door, slid under the harpsichord, folded under the bread on the kitchen table, on the table in the empty house, by drains, among chairs — and the five still on walls hang from a nail. All are old: foxed, creased, the ink sunk into sepia paper, and torn from a nibbled edge to most of the sheet gone (the torn paper is cut out, with a pale fibrous rim along each rip). Their descriptions are fragments, not explanations. AB DEDUS SPIEGL CABDAMION stays legible on its one poster.

**Why they snap.** Nobody turns on Tobia on a timer any more, and never right after the introduction: there is a grace of real play first (4 minutes at Ascolto, 2½ at Messa, about 1½ at Il Bianco). Then the house reads what he does, the way the faithful read everything — as Il Bianco choosing him — and the reading is shown before it turns into anything:
- **examining things** (walls, papers, posters, belongings): "Gabri has been watching you read the house. Every time you stop at something, he stops eating." → "You look at everything… like it was written for you. Like it is talking to you."
- **sitting still** for a minute: "Dario is watching you sit there doing nothing…" → "A whole minute… Only someone listening sits like that. Tell me what it sounds like."
- **going out alone**, again and again: they look at the mud on your shoes → "Where do you go in the dark? The church? On your own?"
- **finding things**: their face does something when they see what you carry → "That was mine to find."
- **whispering with someone they despise**: → "You keep going back to Sergio… Who it is you are going to tell?" (a traitor)
- **circling the house without speaking to anyone**: → "You walk round and round us… like you are working out which chair is yours."
First comes the noticing (a line, a cold stare); if Tobia keeps on, that same person snaps, says the reason, and then who they are ("Eleven years I have knelt at that turntable…"). The other pressures (no side, high) also wait until the grace is over.

## Version 30 — posters, papers, the dresser

**Posters.** Every poster in the game is now one of the real covers in `assets/inspiration`, printed as a gig poster for the house's own bands: the cover, the name, a small venue line, paper grain and folds, sun-faded or damp where they hang. AB DEDUS SPIEGL CABDAMION (the winged altarpiece creature) is on one poster only, on the east wall of the farmhouse, and the words are spoken aloud exactly once in a whole game, by one member, under their breath. THE ENDLESS EPHEMERAL (the worm in thorns), SANTGROUSE (the two surgical profiles), SATRAGNOSIUM (the opened egg creature), LITHOGON MOLENS INFANTIUM (the devouring giant), and an unnamed one with its own unreadable logo (the moss figure) are on the other walls and floors.

**Music.** After seven clues the outside world (road and forest) switches to `krautmeth.m4a`, a darker piece; it starts at once if the seventh clue is found outdoors.

**Skippable introduction.** The presentations at the farmhouse table can be skipped with Space: Tobia ends up seated and the journal entry about Il Bianco is kept, as if the scene had played.

**The dresser.** The wooden block by Gabri's corner is now a two-part Po-valley kitchen dresser (credenza con alzata, first half of the twentieth century): a stained-poplar base cabinet about 92 cm high and 55 cm deep with two drawers over two raised-panel doors on iron hinges, a worktop with a moulded edge; above it, set back, a 32 cm deep plate rack behind two glazed doors with plates and cups on rails, under a stepped cornice; white ceramic knobs. Walter's van keys are no longer in a saucer on top: they hang on a cup hook inside the cupboard, behind the right-hand lower door, and you have to open the door to find them.

**Clues you read.** The paper clues open full screen as the paper itself when you pick them up (and again from the journal): the provincial newspaper page of 19 January 1977, Ines's seating list on squared notebook paper with the scored fourteenth line legible in raking light, the burned photograph front and back, a page of the register of stations with red rubrics, and the slaughterhouse loading ledger. What is written on them is not said anywhere else in the house. E, Esc, Enter or a click puts the paper down.

## Version 29.2 — envy

**In every game, someone envies Tobia.** It no longer matters whether he steals, lies or takes a side. The house notices that he is acting strangely: he listens at doors, he finds things, the record seems to speak to him. To the faithful this is the worst thing a stranger can do: reach Il Bianco before them. One of them turns, at the table, in a short scene that does not hide the anger. Dario stands too fast and the chair goes over ("A week. You have been here a week, and it speaks to you"); Marta has the burin shaking in her fist; Walter speaks very quietly, which is worse. The zealots go first (Dario, Marta, Walter, Gabri, Anna, Franco, Sergio, Pino, Ines).

From then on they follow him **everywhere except the farmhouse**. In the farmhouse they sit at the table and stare, cold with anger, and do nothing. Outside — the road, the church, the cellar, the empty house, the slaughterhouse — they come after him and try to **stab him** (the knife reflex, from behind: A/D to get out of the way, E for the arm). They cannot be talked down: face to face they say it to you ("It was supposed to be me. Do you understand? Me."), and at the strike they scream it. Surviving does not end it: they withdraw, and come back.

**The closer Tobia gets to the truth, the worse it is.** Each clue, the altar, the dark room, the collapse, the forest: the envious get faster and bolder, a voice comes from the dark ("That one was mine to find."), and more of the house turns.

**Difficulty.** At 1 (Ascolto) the first turns within about two minutes and a second by the fifth clue; at 2 (Messa) sooner, faster, and they keep coming slowly even while looked at; at 3 (Il Bianco) from the start, faster still, up to four of them, recovering quickly after a failed attempt. The reflex window narrows with difficulty (0.42 s at 1, 0.34 s at 2, 0.28 s at 3). At 0 (Pastorale), as before, they cannot go through with it.

| Envious people | 30 s | 100 s | 230 s | 1 clue | 3 | 5 | 7 clues |
|---|---|---|---|---|---|---|---|
| Difficulty 1 | 0 | 0 | 1 | 1 | 1 | 1 | 2 |
| Difficulty 2 | 0 | 1 | 1 | 1 | 1 | 2 | 2 |
| Difficulty 3 | 1 | 1 | 1 | 1 | 2 | 2 | 3 |

**The bell.** In Don Remo's station the bell rope was pinned at the top while the bell swung, and the bell died away after one strike. Now the rope hangs from the wheel on the headstock: it rides up when the bell swings one way and is hauled down the other, the hand on it goes up and down, and the bell tolls once per swing until the hand opens.

## Version 29.1 — the road runs smoother

Outdoors the road zone carried 29 lights (lamps along the lane, the industrial cemetery, the church front, the porch) and five shadow-casting lights. Most of the lamps are 30–45 m from the player and reach only 5–18 m, but every light was still evaluated for every pixel on screen. Now only the nearest few of each kind stay on (6 point lights, 3 spotlights, 2 shadow-casting spotlights); a lamp that is too far is swapped for one that is near, and because the number kept per kind never changes, the shaders are never recompiled while walking about (no stutter). Shadow maps are redrawn every other frame (every frame during cutscenes). Measured in the test renderer at the farmyard: 29 → 14 active lights, 3,747 → 2,591 draw calls, frame time down by about a third; the house improves similarly (6,177 → 3,441 draw calls).

## Version 29 — people who could kill you

Nobody in the house is an enemy. They are people who have decided something about Tobia, for a reason with a history, and who go on cutting bread and complaining about the coffee while they wait for the room to empty. When they act, they act with what is already in their hands. The new code is in `js/violence.js`, built on the relationships, motives and stalking already in `js/society.js`; the body-level effects (reflexes, the wound, poisoning, objects in hands, attack poses) are a small "peril" toolkit in `js/game.js`.

**Hostility persists.** Ignoring someone, or standing in front of them saying nothing, or walking away mid-encounter no longer resolves anything: it makes it worse (their grievance rises, the house records that you walked out on them), and they try again later. Leaving the room interrupts an encounter but not its cause: through the door you hear the knife go back to the board, faster. A person who is watched does not vanish any more; they walk away out of sight. Their absence shows: an empty chair with a full glass, someone asking where they went, the back door open, an empty slot in the knife block, the van parked somewhere nobody parks it.

**Character threats.**
- *Franco — the butcher's knife.* He goes to the board in the kitchen to cut the Sunday joint, and the knife is in his hand from then on (the big slot in the knife block is empty). When the kitchen empties — Gabri by the fridge does not count, nobody counts Gabri — he comes across the room talking about the marbling, stops too close, raises the knife slowly while he talks, cocks it back, and thrusts. He follows if you back off; he does not follow out of the room.
- *Pino — the pipe wrench.* He takes the toolbox out to the van. When Tobia is in the yard he puts himself between him and the farmhouse door, smashes the van's own glass first ("Look what you made me do"), then swings with all his weight: a long wind-up behind the shoulder, the body turning.
- *Ines — the tea.* She fills the kettle, warms the pot, does something with the cup with her back turned (you see her hand go into her apron pocket only if you are watching), brings it, holds it out, and waits. Drink it, sip it, smell it, ask her to have one with you, swap the cups while she looks at the door, or put it down. Nothing on screen says it is poisoned: the cues are hers (she has not poured one for herself; it is the chipped cup from the dead man's place; she watches your mouth). If you drink it, your lips go numb, the room goes far away and soft, your hands are slow, your nose bleeds; you have about a minute to get it out of you over the kitchen basin, and if she is near she holds your hair and tells you that you ate too fast. A fictional, unnamed poison.
- *Walter — the cesspit.* He takes the concrete lid off the cesspit in the yard, on the way from the door to the van, props it against the van wheel and lays black silage plastic and straw over the hole. The yard smells of drains; in the torchlight the plastic sags in the middle; you can lift the sheet. If you fall, your ankle goes, the sky is a small circle, you climb rung by rung — and if Walter is near he comes to the edge, says he'll get a rope, and starts sliding the lid back over.
- *The van.* Pino's (or Walter's) van is moved to where nobody parks it, nose toward the yard. When Tobia is in front of it the starter turns over, the headlights come on, the engine revs, and it comes in a straight line. Step out of its line early, or throw yourself aside at the last moment.
- The others keep their own ways: Gabri's bread knife from behind his back in the fridge light; Dario's rosary at the turntable; Walter's detonation lead at the church; Marta, Anna and the stalkers from behind. Not everyone attacks: Livia warns on napkins, Ottavio feels it through the floor, Sergio defends his friend, Anna pretends nothing happened.

**Reflexes.** Every attack is staged so it can be read — the knife going up and back, the wrench behind the shoulder, a breath and a rustle behind you, the starter motor — and then there is one short window in which the body can do something appropriate: A/D to step out of a thrust or E to catch the wrist; C to get under a swing or S to step back (not if there is a wall behind you); S to drive back into someone behind you or E to get your fingers under the cord; A/D to throw yourself out of a van's path; E to let go of the lead. Too early is a flinch that costs a moment; too late hurts (a cut forearm, a shoulder that puts you on your knees, a hip clipped by a wing mirror); nothing kills. The window is about 0.4 s at the default difficulty (Ascolto), wider at Pastorale (where, as before, the attacker cannot go through with it), narrower at Messa and Il Bianco. A faint hint appears only the first time each kind of danger happens.

**The wound.** Afterwards the body keeps it: a tremor in the view, a heartbeat you can hear, breath that catches, sound going far away when the person who did it is near; the first time you see them again, a fragment of the moment comes back. A leg that will not take weight after a fall or a blow. It fades, but not while they are alive and in the room. The one who did it has a state of their own — resentful, humiliated, ashamed, afraid, satisfied — and goes back to something ordinary too quickly: pulling the knife out of the door frame and complaining about the door.

**The table.** Everyone heard something; nobody heard the same thing. Each person takes a position from who they are and who they protect: the attacker's friends defend them ("You don't go near a man when he's working"), the ones who distort accuse you, the careful ones move their plates away from both of you, the ones who protect you warn you later, privately, and the violent and loyal quietly encourage it, in plain sight, at the sink. Then, at once, the ordinary: the soup, the electricity bill, the pears. Later, when you come close, each one tells you their own version.

**Il Primo.** He was in the other room. In public he is kind ("Nobody is to blame. Frightened people move very quickly"), which is how the table learns there is something to forgive. In private he stands with his hand flat between the attacker's shoulder blades at the sink, and tells them something (that you have been asking about them on the telephone, that it is not finished), and the attacker looks across the room at you for a long time, and is carrying the knife again. Then he stops behind someone who was not there and says your name and "with his hands". He never says the word.

**No more jumpscares from answers.** A dialogue answer no longer throws a face, a flash, a sting, a colour trip or a "something is still waiting" at the player. Answers still change relationships, motives and what happens later; an answer that lands badly makes the person go quiet, cold-faced, and keep looking at you after the conversation is over.

## Version 28.1 — arms that move like arms

**No more twitching.** Everything that moves an arm in a frame (the pose, a speech gesture, a habit, a cigarette, the table) now produces a target, and the visible joints follow it with a critically damped spring (about 60 ms, no overshoot). The next frame starts again from the target, not from the smoothed pose, so the animation underneath stays continuous; a joint set directly by a cutscene is taken as given. Measured with the whole table talking for 15 seconds: Anna went from 452 frame-to-frame reversals to 3, Walter from 213 to 1, Dario's worst one-frame jump from 86° to 19° (a speech beat).

**The table without the flicker.** The lift that keeps hands out of the tabletop is found by bisection on the smoothed pose, so it changes continuously; it takes hold at once and lets go slowly, and it fades in over the last 10 cm before the edge. Hands in a lap under the table are left alone.

**Habits fade.** Crossed arms, stirring, carving and the rest are let go of over a third of a second when a person starts to gesture or walk, and taken up again over two thirds, instead of vanishing in one frame.

**Il Primo's cigarette hand** no longer takes part in speech gestures, so its fingers hold the cigarette instead of flickering between gesture shapes.

## Version 28 — the game can be finished, and the house wants you dead

**Il Primo is in the slaughterhouse again.** After the dark room he now stands by the hooks until the tea scene, so "speak with Il Primo again" can be done and the game can be finished. He had been hidden there since the first upload, and nothing ever showed him.

**Pressure.** From the default difficulty up, the house no longer waits for Tobia to steal something. After a few quiet minutes with nobody wanting him dead (about 3½ minutes at difficulty 1, less on harder settings, shorter again after the first), somebody decides to, for a reason that needs no theft:
- he will not take a side, and a man who belongs to nobody is the one who will talk (Dario, Walter, Franco, Marta, Gabri);
- they are high on the brown bottle that goes round after the record, and Il Bianco tells them the fourteenth chair has to be emptied (Gabri, Franco, Marta, Dario, Walter).

A visible sign comes first: a line at the table, enormous pupils, a cleaver on the step. Then the existing stalker and trap systems take over, and they can kill. At most four times a game.

**Arms.** Ines's crossed arms are rebuilt so the forearms rest level under the chest, each hand at the opposite elbow, instead of passing through her bust. At the table, elbows, wrists and fingertips are kept on top of the tabletop: every frame the elbow bends further, or draws back to the body, until they clear it. Measured with the whole table talking: before, 61% of hand samples over the table were inside it, by up to 38 cm; after, none.

**The church collapse** is no longer blocked by trees. Trees are still scattered at random, but never in the sightline from the road to the church or in the near foreground of the shot.

**The van** is parked in the farmyard from the first time Tobia has been in the house, never in the opening walk. It becomes Pino's van to open only once he mentions it, and it is solid.

**Oaths**, a few more, still placed by hand and never in a first line: Franco at Anna's coffee, at his own joke and when Tobia says sorry; Gabri shouting at Ines about the thermos; Sergio hauling Gabri to the sink; Pino refusing to wait; Marta at cards; the ambient grumbles of Walter, Gabri and Sergio; and the two new pressure scenes.

## Version 27 — bodies, faces, hands, oaths

**Anatomy from real measurements.** Everyone is rebuilt from anatomical cross-sections instead of capsules (`js/anatomy.js`). Segment lengths follow Drillis & Contini (1966); girths and breadths come from the ANSUR II survey means (neck, chest, waist, hips, thigh, calf, ankle, arm, forearm, wrist, shoulder and hip breadth, for men and for women); muscle contours follow surface anatomy (deltoid cap, biceps and triceps, the forearm's flexor mass and flat wrist, quadriceps with the vastus medialis teardrop, the patella, the calf high on the shank, a narrow ankle, gluteal mass); women's waist-to-hip ratio differs from men's (Singh 1993). Segment volumes land in the real range (thigh ~7.6 L, shank 2.4 L, upper arm 2 L, forearm 1 L, trunk ~44 L). Knees and elbows have joint caps; hands have a palm, four two-segment fingers and an opposable thumb, resting in the natural flexion cascade (Kapandji); shoes are lasts with heel, waist, ball and toe spring. Garments (Il Primo's Perfecto, the leather jackets, rosaries, pins, belts, aprons, tattoos) are refitted to the new trunk and limbs.

**Joints within human limits.** Every pose and gesture is clamped to normal ranges of motion (AAOS values). Arms hang with a few degrees of abduction and palms toward the thighs; an inverted sign had been pushing every resting arm into the hips, and Walter's "measuring" habit swung both arms 70° inward through his own chest. The wrist now twists before it bends, so palms face where they should.

**Faces that show it.** The face is driven by FACS action units (Ekman & Friesen): brows that lift at the inner or outer end or knit (AU1/2/4), upper and lower lids (AU5/6/7), lips in halves whose corners rise, fall or stretch (AU12/15/20), press (AU23), open with the jaw (AU26), and the creases that go with them (forehead lines, frown lines, nasolabial folds). Emotions are Ekman's prototypes (joy, sadness, surprise, fear, anger, disgust, contempt), plus the cult's serene half-smile. What each person shows comes from their temperament, how they stand with Tobia (trust, grievance, fear), whether a death has just happened, and the words they are saying. The body joins in (Wallbott 1998; Dael et al. 2012): sadness drops the head and slumps the chest, fear lifts the shoulders and pulls the arms in, anger leans in.

**Hands that talk.** Speech gestures follow the gesture phrase (preparation, stroke, hold, retraction; Kendon, McNeill) with Italian hand shapes: palm-up open hand, *mano a borsa*, the precision ring, the point (Kendon 2004; Poggi 2002; Müller 2004). Size, speed and frequency follow personality (Neff et al. 2010): Franco wide and two-handed, Ines and Ottavio small and close, Il Primo almost still. Habits are redone anatomically: crossed arms, Anna stirring, Marta carving, Dario's sign of the cross with the right hand (forehead, breast, left shoulder, right shoulder), Walter showing a length between his palms and sighting along his thumb.

**Gabri walks.** When he left the house the stalker loop cleared his walking flag every frame while he was being moved, so his legs never moved. Anyone who is moved now walks, whatever flag the mover set.

**Oaths** (revised after v27, raised in v28). No random swearing: oaths are written into particular lines that are angry, frightened or a joke, never anyone's first line.

## Version 26 — the doorway, the walk, the tragedy

**The front door works when people are about.** The E key targets whatever is closest to the centre of the view; a doorway is aimed at its middle instead of its sill, and a person who is walking past can only be addressed when deliberately centred and close. At a doorway Tobia is facing, a person only wins over the door if they are standing still, clearly nearer and clearly more centred. The prompt always shows what E will do. People leaving the house wait beside the door, out of its line, while Tobia is standing in it.

**Walking.** NPC walking is driven by distance covered, not by a clock, so a planted foot stays planted. The cycle follows the clinical gait cycle (stance ~60% / swing ~40%; heel contact, loading response, foot flat, heel rise and toe-off; knee folding early in swing for clearance), with the ankle path placed on the ground and hip and knee solved by two-bone IK. The pelvis height comes from the legs (a couple of centimetres of rise and fall); arms swing with the opposite leg, slightly behind it, and the thorax counter-rotates against the pelvis (Joseph et al. 2024; Collins, Adamczyk & Kuo 2009). People getting up from the table stand up properly first (feet drawn back, trunk forward, then up), shift their weight, accelerate over the first steps, slow into turns and to a stop. Each person has their own stride, sway, arm swing, lean and tempo.

**Clues no longer kill.** Collecting a clue used to queue the next death; eight clues meant seven deaths. Clues are now only discovery.

**Deaths follow the story.** Each death has its own preconditions (how far the story has come, who is alive, who is needed, what has happened), and deaths are spaced by fresh story between them. When one is coming, Tobia may see a sign of it at the table: he can say something (it is delayed, and he is noticed; say something twice and someone starts to watch him) or look away (doing nothing is looking away; it goes in the journal, and Il Primo notices his manners). Then the group acts by itself the next time Tobia goes somewhere: walking into the place, he arrives at the wrong moment and sees it (the existing station plays unchanged), or a minute too late; from near by he only hears it; elsewhere he misses it and finds the aftermath later — an empty place set at the table, a burnt shed, a new wall in the cellar.

## Version 25.1 — the car will not start

- **Leaving no longer ends at a van across the lane.** When Tobia tries to drive away from the farmhouse, the car turns over and will not catch. Under the bonnet the black cap is loose and the rotor arm is gone; somebody has had it (the same part as Pino's van).
- **Walter's van is still there, as a presence, not an obstacle.** It is parked on the grass verge beside the lane, facing away down the road, headlights on, nobody in it. Tobia looks round at it before he gives up.
- **One van only.** If Walter or Pino comes for Tobia on the road, it is the van already in the scene that pulls out (the one on the verge, or Pino's in the yard), and it goes back to where it was parked if it misses. A new van is brought out of the fog only if neither is there. Reversing out and then being run down can no longer produce two identical vans.

## Version 25 — the click

The followers are back, and now they are earned. Each one is a particular person whom Tobia's own words and gestures made decide, sometimes in a second, that he has to disappear.

- **The click.** Specific moments make specific people snap:
  - taking Il Primo's earplugs, or sitting in Aurelio's chair while bleeding, in front of Dario;
  - taking or tearing Gabri's photograph while he watches;
  - laughing when Walter calls Gabri a dog;
  - eating Anna's husband's supper without being asked;
  - taking Walter's keys in front of him;
  - shaming a violent man in front of Il Primo;
  - a lie found out by someone capable of violence;
  - refusing to watch Dario when you are the one who bleeds;
  - waking Gabri while Ines is making it gentle;
  - pulling Dario off Sergio at the canal, or running from it.

  Add to these every motive from v24 (the thermos, the van, the account, the cellar).
- **They follow.** After a while (longer for the ones who stay warm to your face), their chair is empty. They are in the rooms you walk into, out of your line of sight, or they come in through the door behind you. They move only when you are not looking, and never in front of other people. When they are close you hear a step, a breath. Turn round and they are ordinary ("Looking for the lamp oil. You?"). Then you can say the one thing that person needed, give back what you took, show the knife, or back away. Look away and they are closer. The nosebleed shrinks how far you can see them; while you wipe, you see nothing.
- **They kill with what is in their hands:**
  - Ines: the white cloth over your mouth.
  - Gabri: the bread knife.
  - Franco: the cleaver.
  - Anna: the long kitchen knife.
  - Marta: her burin.
  - Dario: his rosary.
  - Walter and Pino: their hands, and on the road the van, with its lights off.
  - Sergio: his belt.
  - Livia: a cushion.
- **Errands into rooms that are already set.** The person who has decided, or someone who has turned against you, sends you somewhere with a plausible reason:
  - the cellar: the hatch is dragged shut and the vents are taped; find the vent or Il Bianco fills you;
  - the church: a hiss under the pews; leave before the second one;
  - the slaughterhouse: the hoist chain ratchets above you; step out from under it;
  - the road: the van;
  - the empty house: they are waiting just inside the door.

  Some errands come from friends, and lead to a warning napkin or a packet of tissues. You cannot tell which beforehand.
- **Complicity.**
  - **The canal:** after you gave Dario Sergio's name, Dario asks you to come to the canal and hold the lamp. On the bank, in your lamplight, he kneels Sergio at the water. You hold the lamp steady and see all of it, pull Dario off and make him your enemy, or drop the lamp and run as a witness.
  - **The kitchen:** Ines asks you to hold Gabri's hand while she finishes it.
  - **The cellar:** watching Dario remains.
- Every death screen names the person, the tool, the reason, the errand that sent you, and what would have stopped it.
- **The van**, rebuilt after the first-generation Fiat Ducato (1981–94): about 4.7 m long and 1.95 m wide with a 2.9 m wheelbase. It has a sloping nose, a raked windscreen, rectangular lamps either side of a black grille, black bumpers, a sliding side door with its rail, twin rear doors and tail lamps, mirrors on arms, steel wheels in dark arches, roof gutters, and dirty off-white paint with rust under the seams and a painted-out haulier's name. Pino's van no longer sits in the opening shot; it appears in the yard only once Pino mentions it.
- **Glasses rebuilt on the face**: Ottavio's round frames and Pino's shades sit in front of the eyes, with a bridge on the nose and arms back to the ears, measured from the sculpted head, so nothing cuts through the skin or flickers.
- The tree the opening walk passed through is gone: the lane is kept clear of trees all the way to where the walk starts.

## Version 24 — requests, promises, and a cult that eats itself

**Il Professore is now Il Primo** everywhere in the game.

**What was removed.** The hunters who followed Tobia from room to room, people appearing where he happened to go, people moving whenever he looked away, the van attack, the errands that were ambushes in disguise, the watchers in the fog, the stolen tissues, and every kill threshold (the score-driven kitchen scene included). Nobody hunts Tobia, and nobody knows where he is unless they could have seen him go.

**Requests.** People come to Tobia with things they cannot do alone. They catch his eye from where they are; he goes to them, or doesn't, and not going over is also an answer. Each request has a reason for choosing him, a fear, and an idea of what his answer will prove, and the player is never told these. Answers are written as things a person would say: yes, no, asking, bargaining, postponing, lying, saying nothing, walking away. None is clean.
- **Ines, the thermos.** Take it to Gabri at the fridge: he refuses everything from her, and he wants the new one to look at him. It is for sleeping, and, if you ask, it is what the pharmacy gave her mother at the end. You can carry it, carry it knowing, give it back, pour it into the basin, leave it on the table (then Gabri finds it himself), or warn Gabri. If he drinks, you can wake him, call Sergio, call Ines, or let him sleep. When he wakes he asks what was in it.
- **Anna, the place.** Sit in her husband's place and eat from his bowl, once, so she can stop. A stranger does not carry his memory.
- **Pino, the way out.** After the next dinner, in the van, before Sunday. With someone in the passenger seat he cannot turn back at the combine. Not Dario, not Gabri.
- **Walter, the count.** Il Primo asked for fourteen on Sunday. Lift the rotor arm out of Pino's van; Pino would hear Walter. Or offer to watch Pino and tell Walter before he goes.
- **Gabri, take me with you.** He heard Pino through the wall. A promise to him contradicts Pino's.
- **Franco, the account.** He tells you (or reminds you) that Don Aurelio wired the latch and that he held the door. When Dario asks who told you, say Sergio: Sergio believes in nothing, and Dario will forgive him.
- **Il Primo, then Dario, the cellar.** Il Primo mentions that Dario has asked for the cellar and shouldn't be alone. Dario asks you to sit with him while he listens without anything in his ears, so that someone sees it when it fills him.
- **Marta, the beam.** Help her look at the beam before Il Primo reads it. It has fourteen figures, and the fourteenth has your coat. Later the beam shows, in carvings, what is coming.
- **Livia, the napkin.** Keep her secret and she will tell you, on napkins, who has decided.

**Double binds.** Pino's and Walter's requests cancel each other: help Pino and Walter's count is short; help Walter and Pino is trapped; tell either about the other and they meet in the hall. Franco's lie protects Franco by pointing Dario at Sergio; the truth points Dario at Franco; "I don't remember" is heard as Franco's name. Warning Gabri saves him from the thermos and makes Ines a poisoner in front of the whole table. Promises are tracked and judged as kept or broken.

**The cult eats itself.** Members can die of each other, and of you: Gabri in the fridge light if nobody wakes him; Sergio in the canal, taken by Dario because you said his name; Pino on the track through the wheat if you trapped him and he found out; Dario in the cellar if you watched, or left. The table has to go on eating with the empty chairs. Several deaths lead to the Disintegration ending.

**Violence only from a person and a reason.** Five people can decide Tobia must disappear, each for one comprehensible reason created by what he did, and each only in their own place:
- **Ines, the cup**, if you took Gabri from her and made her a poisoner in front of him or the table. She stays warm, and one evening brings you a cup for your nose.
- **Gabri, the fridge light**, if you brought him the thermos knowing what it was and then lied to him. "Sit with me. The light's enough for two."
- **Walter, the line**, if Pino got away through you, or you gave Walter's task to the man it was about. He goes to the church with the charges (Il Primo mentions it at the table), and asks you to hold the lead.
- **Franco, the board**, if you gave Dario his name after he asked you not to, or if Sergio died because of the lie he asked you for. He goes to the kitchen table to cut the joint, and asks you to hold it.
- **Dario, the cellar**, if you promised to watch him and didn't come, and he has decided Il Bianco has started in you.

Someone can hate Tobia and never consider killing him (Pino, Anna, Sergio, Marta, Livia). Hidden motives keep their warmth. Every one of these moments can be prevented, earlier or in the moment, by the thing that person needed: an apology before the cup, or asking her to drink first; the truth at the fridge; telling Walter where the weight went; anyone asking Franco why he keeps the knife so clean; being looked at. Livia's napkins hint at them; Marta's beam shows them; the Last Supper shows who leans to Il Primo's ear. Each death screen explains the reason and what would have stopped it.

**Il Primo** arranges and watches. He tells you who would like a word, offers the cellar, seats Dario next to Franco after you name him, mentions that Walter has gone to the church, and hands you a small black part found on the dresser ("I don't know what it belongs to. Do what you think is right."). He never asks anyone to kill.

## Version 23 — Il Bianco at the table

- **Il Professore's jacket and shirt, rebuilt from the real garments.** The reference is the Schott 618 Perfecto: asymmetric front zip, a large lapel collar with snaps, an attached belt, zip cuffs, a coin pocket, a body of about 25 inches and a large back panel. The shirt is a dress shirt: about a 1.4-inch collar band, 3-inch straight points, a centre placket of buttons. The shirt is now the torso itself (chest and belly in white cotton), so it cannot float at any angle. The jacket is a leather shell computed from the torso's own cross-section at every height, about 1.1–2 cm out, open at the front the way an unzipped jacket hangs. On it are rolled front edges and hem, zip teeth on both fronts with the pull at the hem, lapels folded back with snaps, the big collar around the back of the neck, the belt around the back with the buckle and tail loose at the open front, slanted zip pockets, the flapped coin pocket, the yoke and side seams behind, epaulettes with snaps, elbow seams, zip cuffs with a white shirt cuff showing, and a shirt collar band with points lying on the chest. Checked from the front, the three-quarter view, the side and the back.
- **Conversations you can follow.** One line at a time, more slowly (about 3.4 s minimum; long lines stay longer), and **Enter** moves on to the next line. Nothing new is said while a conversation window or a choice is open. Choices queue behind the line that asks them, so a question appears, then the answer options, and the room waits. The dinner beats pause until the talk has finished. Answer timers are longer, so silence is a choice and not an accident.
- **A cutscene introduces Tobia to the table.** Il Professore presents him and seats him at his place. Each of the eleven says their name and what Il Bianco means to them, each in their own shot. Then the lore, from several voices, with **Tobia answering three times**. Il Bianco ("the White") is the sound under every sound. It comes in through the ears, the mouth and the nose, and fills you like water fills a bottle. When there is no room left you stop. Aurelio was the first, found at the table smiling, full. Il Professore wears his earplugs so that it fills him slowly, because he wants to be last and to watch. Dario tells Tobia it comes out through the nose. The scene cannot be skipped, so the core lore cannot be missed, and it is written into the journal as *Il Bianco*.
- **Il Bianco is an obsession, not a footnote.** Everyone has Il Bianco lines in their ordinary talk (in their own voice; Sergio scoffs, Livia hums it). Dinner small talk returns to it.
- **The Last Supper.** Up to three times, after the first dinner and whenever someone decides Tobia must disappear, you walk in on them arranged along one side of the table, Il Professore at the centre. They lean in threes, some with a hand raised, whispering about Sunday, about the fourteenth chair, about "when he is full". Whoever has decided leans to Il Professore's ear. Then the floor creaks and every head turns to you at once. "We were talking about the weather."

## Version 22 — they decide

v21 made the group the threat. Now the group acts, and nowhere is safe.

- **Hunters.** When someone's reasons outweigh their care (trust, grievance and fear from everything you did, said, took, repeated or refused), they decide you must disappear. For a while they keep their face at the table, pleasant, warmer than before. Then one evening their chair is empty. From then on they are in the rooms you walk into, standing out of your line of sight, or they come in through the door behind you. They move only when you are not looking at them. They never act in front of other people. When they are close you hear a footstep, a breath. Turn round and they are ordinary ("Looking for the lamp oil. You?"), and you can ask what they are really doing, apologise, tell them what really happened, give back what you took, let them see the knife, or back away. Whether any of it works depends on who they are. Look away for too long and they go somewhere else; look back and they are closer.
- **How they kill, with what is in their hands.** Franco: the cleaver. Marta: her burin. Gabri: the bread knife. Anna: the long kitchen knife. Dario: a rosary cord. Sergio: his belt. Livia: a cushion. On foot, Walter and Pino use their hands, but on the road the van comes out of the fog behind you with its lights off and corrects towards you. Step aside late, or not at all. Ines does not need a weapon: the tissues disappear from your coat while you are wiping your nose, the bleeding does not stop, the edges of the room go dark, and you bleed out unless someone who still cares stops it (speak to them while you bleed).
- **Deception.** People send you on errands: "Il Professore wants you in the cellar. Alone, he said." Some are traps, and the person who decided you must disappear is waiting just inside the door, or the van is on the road. Some are a friend trying to warn you, and you find a napkin with a name on it or a packet of tissues. You cannot tell which beforehand.
- **Never safe.** Members are seen in the fog of every place you go, watching, gone when you get close. Most of them mean nothing. The blood makes it worse. Bleeding shrinks how far you can see a person, and wiping blinds you for a few seconds, which is when they move fastest.
- **Every death is a reconstruction.** The death screen says who, with what, and why, as far as anyone can say. It covers the stories that reached them, the lie that was exposed, the errand you were sent on, whether your nose was bleeding, and who would have stopped it if they had been near.
- Difficulty: 0 nobody comes for you; 1 one at a time, for many reasons; 2 up to two; 3 up to three, for less.
- **Epistaxis is about 25% less frequent**: tension builds more slowly, the threshold is higher, bleeds are shorter and the pause between them is longer.
- **Il Professore wears a white shirt under the black leather jacket**, lying in the open V of the lapels with a soft collar.

## Version 21 — the room (nobody hunts Tobia)

The Attendant is gone, and so is every pursuer: the forest chaser, the dark-room hunt, the old stalker. A pursuer teaches tactics (appear, hide, escape). What replaces him is less comfortable: nobody is hunting Tobia, but any of the people around him might decide that he has to disappear, and nobody will necessarily stop them. The new systems live in `js/society.js`; each person's temperament is in `SOCIAL` in `js/people.js`.

- **Relationships, never shown.** Each of the eleven keeps a hidden trust, grievance and fear toward Tobia, plus a temperament: devotion to Il Primo, capacity for violence, care, how faithfully they retell things, and who they tell. There are no meters, no warm/cold toasts, no coloured dialogue options. Instead the world changes. People who go cold answer with silence (only after you have already spoken to them, so the story never locks), give curt barks, watch you only when you are not looking at them, and move their chair away when you sit beside them. The talk stops when you come back into the house. The front door may be bolted for a while. At dinner there may be no place set for you, with a coat over your chair.
- **Gestures and witnesses.** Objects belong to people: Il Primo's orange earplugs, the bowl Anna fills for her dead husband, Gabri's photograph on the fridge, Walter's van keys, a bread knife in the kitchen, and the empty chair between Dario and Sergio, which is Aurelio's (nothing says so). You can look, take, move, eat, tear, put back or give back. Nothing is marked as forbidden. Whoever sees it decides what it meant, and later tells their confidant, sometimes worse than it was. Retold stories travel one step further. If you are near, you overhear your own story told wrong.
- **Conversations as traps.** Questions arrive at the table or in passing ("Did he tell you what happened? To Aurelio."). The game keeps running while you answer. You can tell the truth, lie, alter what someone told you in confidence, say you don't remember, change the subject, say nothing (the time simply runs out), or walk away. Repeating a confidence turns people against each other. A lie is safe until the person who knows meets the person who asked.
- **Epistaxis.** Tension, not damage, makes Tobia's nose bleed: hostile eyes, questions, the chair, the door, a story overheard. First a drop and a hand to the face. Then the world changes material in a new post-process pass: wood towards skin, plaster wet and veined, the dark turning to velvet, the image pulled too close to see well. Sound becomes breathing, swallowing and drips. **T** uses a tissue (limited: 3–5 depending on difficulty); it takes seconds, and the house uses them: someone takes the earplugs, someone is suddenly standing close, a sentence ends before you hear it. **V** uses your sleeve: quick, but the stain stays, and people ask whose blood it is. Ines may offer a tissue; accepting is intimacy, refusing is an insult. Dario decides your blood is a sign.
- **Il Primo arranges, never acts.** He calls the gatherings, puts his earplugs in (or presses his fingers into his ears if you have them), decides where you sit, sends one person to cut bread in the kitchen and asks you to help. He stops Sergio before he can tell you about the vents, not to protect anyone, but to see what happens. His asides show that he knows what you did, never how.
- **The kitchen.** When someone has enough reasons, Il Primo sends them to the kitchen. There is a knife on the table. Nothing marks it as a weapon. The same ordinary first sentence can lead to an attack, a plea for help, or nothing. Giving back what you took, telling the truth to someone who can hear it, apologising to someone who cares, putting the knife down between you, or walking out are real answers. If someone who protects you is nearby, they come in at the right moment and you will not know it was a rescue. On difficulty 0 nobody lays a hand on you.
- **Endings emerge.** There is no final menu. The Assassination can happen in the kitchen. Otherwise the house's state decides between The Exclusion (the cars leave without you), The Disintegration (the group turns on itself along lines you drew), The Abandonment (you leave with the keys and someone who trusted you stays), The Departure (you touched almost nothing and leave without understanding), and The Witness (you stay to the end, and Il Primo got exactly what he wanted without acting). Every ending prints a short reconstruction, *what happened, as far as anyone can say*, including things you never saw (who took the earplugs while you were wiping your nose).
- Difficulty now sets how readily people act on what they believe, and how many tissues you have. Controls: **T** tissue, **V** sleeve, **1–4** answer (or walk away). Hold-breath (Q) is gone.

## Version 20 — Marta's bob, Sergio's head

- **The skull, fixed at the root.** Several of the head's shaping steps ran their smoothsteps high-to-low, which three.js treats as a step: the "narrow the jaw" pass was narrowing the whole cranium and leaving the chin at full width, so heads were too thin above and flared below, with the ears floating off the sides. The steps now run both ways, the cranium is a natural width, and the ears sit on the skull wherever it is.
- **Falling hair.** A new hair shell (`fallGeometry`) is the skull scaled out above the ears and hangs straight down below them from the head's widest ring, tapering toward the neck and curling under at the ends, open at the face. Nothing round pokes out of an oval head any more.
- **Marta** has a clean chin-length bleached bob with dark roots at the crown, covering her ears; no more side flaps.
- **Sergio** keeps his long grey hair, beard and the cigarette behind his ear, but the hair now lies on the head and falls behind the ears to the nape, instead of sitting in clumps beside the beard.

## Version 19 — heads with skulls, and swearing out loud

- **Profanity is spoken, not written.** The biro on the beer labels and the words carved into the table are gone. Instead, people swear when they talk, the way they would: Franco (*porca puttana*, *cazzo*, *porco Dio*), Sergio (*Madonna*, *testa di cazzo*), Pino (*porca miseria*), Walter (*merda*), Gabri (*vaffanculo*).
- **Anatomical heads.**
  - *Skull:* a fuller cranium and a broad crown.
  - *Face:* it narrows below the cheekbones to the angle of the jaw and then the chin, with a jawline underneath instead of a dome, a hollow under the cheekbone, a brow ridge and temples. Every adjustment blends smoothly, so there are no creases.
  - *Neck:* shorter and thicker, set behind the face, with a sloped trapezius into the shoulders, so the head no longer sits on a pole.
- **Women and men.** Men have a wider jaw, a squarer chin, a heavier brow, thicker brows, a thicker neck and an Adam's apple. Women have a narrower jaw, a softer chin, slightly larger eyes, thin arched brows and fuller lips.
- **Hair by sex.** Women's long hair frames the face, falling on both sides and behind; men's hangs behind. Marta has a bleached chin-length bob, Ines a fuller knot. Franco's beard now starts below the lip.
- **Clean faces.** The dark streaks across faces came from the hair cap poking through the face below the hairline. The cap now stops above the face and tucks under the skin. Facial features and hair no longer cast blocky shadows onto the face.

## Version 18 — clearer faces, a real smoke, beer on the table

- **Faces.** Each head is now one sculpted surface instead of about fifteen stuck-on spheres. The jaw tapers, the chin comes forward, the face is a flat plane with cheekbones and a brow ridge, and the eye sockets and lips are shaded into the skin. On that surface sit small eyes with lids that blink, a soft nose, thin brows, a mouth line and flat ears. Gabri's dark spot is gone: the rot marks (eye rings, head bruises, the nose crust) are now in the skin colour, with only a faint bruise at the throat for Gabri and Dario. Smeared faces only start later in the night and at high fear.
- **Hair, beards, hats.** Hair is the top of the same head shape a few millimetres out, with a hairline that sits high at the brow and low at the nape and fades under the skin instead of ending in a rim. Long hair is one smooth drape on the shoulders. Beards follow the jaw, with a thin moustache. The knit cap, shades and round glasses sit on the face.
- **Il Professore's cigarette reaches his mouth.** The arm lifts forward and turns inward so the hand meets the lips, then lowers back to the hip. I checked it from the front and from the side.
- **Straight to the poem.** The Saturn record is gone; the game opens on the three lines of the poem, held for about six seconds, then the walk.
- **The farmhouse has its own soundtrack:** `creeps`, with the same 8-second dissolve loop as `geatd` and matched to its loudness. It fades in when you enter the farmhouse and gives way to `geatd` outside.
- **Beer on the table.** Birra del Po, an invented Cremona lager: bionda, double malt, 66 cl, red caps, stained labels. Some bottles are full, some empty, two knocked over in their own spill. Caps everywhere, wet rings, a flat half-drunk glass, an ashtray of butts. 
- **Posters on the floor.** Five posters lie face up, curled at the corners: one in the farmhouse, the empty house, the cellar, by the slaughterhouse drain and among the chairs in the dark room. The front prints on shirts are fainter so they read as worn ink, not a panel.

## Version 17 — from the inspiration folder

Drawn from the images in `assets/inspiration/`, as mood rather than copies.

- **Voided people, dirty outside or rotten inside** (`CORRUPTION` in `js/people.js`).
  - *Outside:* Franco's apron and forearms carry dried blood; Walter carries soot and quarry dust; Pino, engine oil and road mud; Anna, mortar on the knuckles and hem; Sergio, ash and nicotine; Don Remo, wax and soot. The grime is baked into the cloth, and their hands carry it most.
  - *Inside:* Ines is sallow with grey rings under the eyes; Gabri has bruises and old blood at one nostril; Livia is waxen with dark lips; Marta has four healed cuts on each forearm; Dario is pallid with cord marks under the collar; Ottavio is waxy grey; Il Professore is clean on the outside.
  - *Faces come apart:* every face carries a smear of dark and flesh-coloured strokes. It shows when you are close, grows with each Station and with your fear, and starts further along for the rotten ones.
- **What they think they look like.** Walter now wears a black leather jacket over dark denim, and Dario a long black coat.
- **The farmhouse table is lit by one oil lamp**, low over the table, with a green-brown room around it. On the table: eggs in cups nobody has cracked, a sheet of flatbread, butter with the knife still in it. In the refrigerator, a glass bowl of raw meat in its own pale water.
- **The lesson.** In the slaughterhouse, a body under a sheet with one forearm opened to show the tendons, worn benches in tiers facing it, and one higher chair at the head.
- **An image under things.** Six objects hide a white face with black holes for eyes and mouth: photographs, the scratched portrait, the dead television, a memorial card, and pictures in the cellar and the dark room. Stare at one for under a second and the face shows through. It does this once per visit and costs nerve.
- **Places.** A cross by the lane with a rag nailed to it and fog lit from behind. In the empty house, a body laid out under a clean sheet, dark flowers dropped on it, and a calendar stopped at the 17th. In the dark room, a bird as tall as the ceiling made of coats.
- **Clues use your `clue.png`** paper (the old path pointed at a missing file). Two more posters: a red tree-mouth on black, and a hooded beast in black ink. The band names are invented.

## Version 16 — the new logo

- **Merged `main`.** Your new `assets/epi logo.png` is in, and the old `epi-logo.png` is deleted as you did on `main`. The merge conflict (the old file deleted on `main` but edited on this branch) is resolved in favour of the deletion.
- **The game reads `assets/epi logo.png` directly.** When it loads, the logo is trimmed to its strokes and turned pure white for contrast. It appears on the start screen, in the top bar, on the ending screen and cut into the Saturn record. Prints and posters that carry the logo use it too, fitted without stretching. Replacing that file is enough to change the logo everywhere.

## Version 15 — Saturn and the white logo

- **The vinyl is Saturn seen from its pole.** The record's grooves run through Saturn's rings: the dusky C ring, the bright B ring, the black Cassini division, the A ring with the Encke gap, and the thin F ring. The planet's shadow falls across the rings. At the centre is the planet itself, in soft ochre and cream bands with small storms drifting at different speeds. In the middle sits the hexagon: a six-sided jet stream that turns slowly around a dark polar vortex with spiral arms. The night side is shaded. The label text now runs around the C ring, and the spindle hole is the only sign that it is a record. The logo is cut in as the needle crosses, now in pure white over a soft dark shadow so it stands out on every band.
- **One logo everywhere.** `assets/epi-logo.png` (your branch logo) is now pure white with stronger strokes. It appears on the vinyl, on the start screen, in the top bar in place of the typed name, and on the ending screen.
- **The soundtrack is 15% louder** (track level 0.92 → 1.06; at default settings the music plays at 0.81 instead of 0.70).

## Version 14 — the soundtrack

- **geatd is the outdoor and intro soundtrack.** It plays on the title screen, through the vinyl intro, and whenever you are on the road or in the forest. It fades out when you go indoors and back in when you come out. The old, missing `mysterious.m4a` is no longer referenced.
- **A dissolve loop.** The last 10 seconds of the track dissolve into the first 10 (an equal-power crossfade baked into the file), so it loops forever with no seam. It plays once from the start, then loops from 0:10. It runs on the Web Audio clock for a gapless loop. I checked the seam in both formats: the largest sample-to-sample jump there is no bigger than elsewhere in the music.
- **Default volume.** The track is normalised to about −18 LUFS (the original was −16.9 LUFS with a 12 LU dynamic range). At the default master and music settings it plays at about −21 LUFS, loud enough to carry over the wind and room tone without covering dialogue. The music slider in Settings (**P**) and the mute key (**M**) work on it as before.
- **Files.** `assets/geatd-loop.ogg` and `assets/geatd-loop.mp3` (the browser picks one); the original `assets/geatd.aiff` is the source. AIFF does not play in Chrome or Firefox, which is why it is not used directly. The deploy script copies `assets/` whole, so the 19 MB source also ships unless you exclude it.

## Version 13 — fixes

- **The church collapse plays reliably and is required.** It used to wait for Walter's death scene and was blocked whenever Il Professore was speaking one of his background monologues, so many runs never saw it. It now starts the next time you are on the road once the altar candles are lit and you have seven clues (or Walter's scene has happened), and it interrupts a monologue. The objective sends you to the road to watch it, and the platter refuses to play until you have.
- **“The tenth has no name. It is you.” is gone** from the end card and the ledger. The coda now fades to white and goes straight to the result.
- **The enemy ramps up.** Each time the Attendant appears he starts at about a third of his pace and over the next 45 seconds becomes faster than before (140%). The forest pursuer does the same over 30 seconds.
- **Every line can be read.** Subtitles now stay on screen in proportion to their length: about 20 characters a second, never under three seconds. Lines that arrive early wait their turn. Cutscenes, death scenes and the coda hold their last frame until the queued lines have been shown. Pressing Space still skips everything. Toasts also stay up longer for longer messages.

## Version 12 — the Attendant, blood, vinyl, leather and the end of the world

- **The Attendant replaces the stalker (v10 §5.7).** He is a person in an old quarry blasting hood with a blind visor, heavy gloves and borrowed work clothes. Wearing the hood is a turn somebody takes, not a monster.
  - He waits at a real doorway and walks to the last disturbance through the room. He never teleports and never appears behind the camera.
  - Running, the repair bench, digging and listening at the wall bring him.
  - He has exactly two cues, each with a visible cause. Before he checks a place: three uneven gloved knocks, with dust falling from the wall at the same instant. When he leaves: the hood catch clicks and the nearest door latch trembles.
  - His visor only sees forward, and furniture blocks it. Walk, don't run, and break his line of sight.
  - Difficulty follows the script. At 0 he never catches you. At 1 a gloved hand walks you back to the door with progress kept. At 2 and 3 his touch is fatal.
  - With ACCORDO high he sees less far and the table warns you earlier.
- **Epistassi, the nosebleed.** When he is near, Tobia's nose bleeds. Drops fall where you walk and stay on the floor for about three and a half minutes, darkening as they dry. Blood draws him more than sound: he follows the freshest drops, about a third faster.
- **The intro is one image.** A black record turns under a tonearm while the house's branch logo is cut into the lacquer. Two short lines of text, then the three-line poem, then the walk with only two spoken lines. Titles and cards use a blackletter face (Pirata One). The start screen shows the logo instead of typed letters.
- **Il Professore on the porch.**
  - **Jacket:** a fitted black leather jacket that reads from every side. It has a stand collar, asymmetric lapels, an off-centre zip, slanted pocket zips, a waistband with a buckle, epaulettes, a back yoke and seams, zipped cuffs, and the branch logo worn into the back.
  - **Light:** two hard warm lights behind and above him make him the only lit thing on the lane, an outline against the dark house.
  - **Smoking:** it follows measured smoking behaviour (a puff lasts about 1.2–2 s; real puffs are 19–28 s apart, shortened here). The hand rests low with a thin thread of smoke rising from the ember, lifts to the mouth, draws while the ember flares, lowers, and after a held breath a long plume is pushed forward and rises.
- **The coda (v10 §9.7 and §10.7).** After the last door, Il Professore stands in the road chain-smoking and says the prophecy while it happens. The roofs fall inward and the lamps go out. Trees rise through the rooms and the road. The names come loose and drift upward. Dust rises without wind and the world turns the white of plaster dust. A pale interruption stands at the forest line for two and a half seconds. His smoke becomes the fog and the screen fades to white: *THE TENTH HAS NO NAME. IT IS YOU.*
- **The underground the house came out of.** Back prints and hardware: the branch logo, a six-fold tree-sun, a spiked unreadable logo and a mask on an ankh across the backs of shirts and jackets, with enamel pins, a studded cuff and wallet chains. All motifs are invented; none is a real band's name or mark.
- **Posters.** Eight posters in four original designs, drawn in the manner of the references: three in the farmhouse and its hall, two in the empty house, one in the cellar, one in the slaughterhouse. Each can be examined.

## Version 11 — fixes

- **Il Professore vanishes into the doorway at once.** He opens the door while he is still walking, lines up with it, and is gone the moment he crosses the threshold, about two and a half seconds after he starts walking. He no longer waits on the step.
- **The forest car is mandatory.** Once the dark room has been searched, the next time you enter the slaughterhouse he says “Not here. Come outside. The car is warm.” and takes you to the forest, whatever you answered him before. The objective tells you to go there, and then to walk back to the lamp in the clearing. The tea at 03:17 and the platter both wait until you have come back from the forest.

## Version 10 — a real doorway, one body for everyone, a softer lamp

- **Il Professore no longer gets stuck in the door.** The farmhouse's wall boards used to run across the bottom of the doorway, and behind the door the house was an empty dark box, so he walked into planks and the knee-high stone base. The boards now stop at the frame. Behind the door there is a short, lit hallway with a coat stand, a picture and a bulb. He steps up onto the porch, the door swings inward, and he walks into the hall on his own feet. No teleport is needed; the failsafe is still there.
- **Everyone now uses the egtest body**, personalised per person from `js/people.js`:
  - **Build:** height, width, a fuller middle for the heavy, a bust for the women.
  - **Hair:** knot, bald fringe, headscarf, curls, long, long curls, bleached crop, fringe over one eye, receding, cropped.
  - **Face and head:** beards, stubble, round glasses, shades, a knit cap, an earring, a cigarette behind the ear.
  - **Clothing:** butcher's half apron, long apron, cassock with a white tab, loden and long coats, a scarf at the throat, reflective bands, track piping, prints woven into the shirt fabric, inked forearms.
  - **Objects:** a rosary, keys, a camera on a strap.
- **Anatomy:** eyelids that blink, lips, cheekbones, chin and brow ridge, hands with four fingers and a thumb.
- **Habits on the new body:** Ottavio taps, Franco wipes his hands, Ines and the Widow fold their arms, Gabri glances at the fridge, Livia hums, Dario touches his throat, Walter measures. People look at whoever they are talking to in the overheard scenes.
- **No white rectangle on anyone's chest.** The egtest jackets' flat shirt-front strips are replaced by a collar ring at the neckline.
- **The porch light.** The iron lantern and its hard-edged beam are gone. An old hurricane oil lantern now hangs from a hook beside the door. It has a glass globe, a flame, a soft halo and a wide-penumbra light that fades out gradually instead of ending in a cone. Every light shaft in the game now fades at its edges and along its length.

## Version 9 — fixes

- **The farmhouse door no longer stays locked.** If you spoke to Il Professore from a step away, before the close-up on his book started, his walk-in never began and the door stayed locked. He now walks you in either way, steps round the porch table, and a 14-second failsafe sends him through the door if anything stalls.
- **Il Professore uses the egtest rig** (`js/rig.js`, ported from G340G/egtest): articulated hips, spine, neck and head, real look-at, the cigarette pose and the reach for the book, a heavier walk with bending knees, and his plain jacket-over-pale-shirt look. He uses it on the porch, at the table, in the collapse scene, in the dark room and in the car.
- **Walking for everyone else** is slower and heavier. Arms swing forward and back instead of sideways, knees bend, and the side-to-side body roll and head lurch are gone.

## Version 8 — work, ruin and the man under the lamp

- **Jobs for cash (v10 §5.4).** Ten repairs, each asked by a person after you have spoken with them once. Examples: the guitar rattle for Il Professore (€40), Franco's cleaver, Anna's floor hatch, Marta's burin, Gabri's car door, Sergio's radio, the confessional latch and the bell clapper for Don Remo, Walter's blasting-machine lead (€50) and Ottavio's harpsichord at A=415. Each opens a bench: either *tap and listen* until you find where the fault lives, or *compare two tones* until the beating stops. All pitch work is relative comparison with unlimited retries. Then you **do it well, do it badly, or refuse**. Cash appears in the HUD. The result is written into that person's Station: a handle that holds or splits, a hatch that seals or lifts, a bell that tolls six times or more. It moves ACCORDO / RIFIUTO and is counted in the final ledger.
- **The porch, after the egtest slice.** Il Professore smokes under a gothic porch lantern, ember and smoke and all. He turns to watch you come up the lane. When you reach him, the camera goes to the paperback (“Become who you are.”) before he closes it and speaks. Then he walks to the door, opens it on warm light and laughter, and goes in ahead of you. Inside, the whole table looks up and he names them one by one. The guitar is your first job.
- **The grave under the willow (v10 §7.5).** Digging now opens a staged scene under a hanging lantern. A body lies in grey cloth, with larvae in the folds. Its left hand carries your thumb scar and a guitar string in the sleeve; its open jaw is missing one molar, and the rest have grey fillings. A metal case lies beneath it. The lens widens for the close-ups.
- **The church comes down — Crollo (v10 §8.12).** After Walter's Station, Dario's bell and the three candles, the next time you are on the road you stand across from the church with Il Professore, Ines and Ottavio. He puts in his earplugs. The roof folds inward, the tower breaks and dust swallows the portal in silence; the sound arrives four seconds later. He photographs the dust, not the altar. The church stays a ruin, with silver ex-voto ears in the rubble.
- **Il Professore, deeper.** A childhood at his father's quarry and the man under the falling rock face. A written method (he never orders; he arranges, asks, waits, records). New lines that ask questions he already knows the answers to, misquote Nietzsche, and react to your cash, your refusals and your “we”. He photographs the faces after every Station.
- **Gothic light that frames shots.** A spired iron porch lantern lights the man waiting under it. Lanterns flank the church portal and one hangs in the willow over the grave. An iron candle chandelier hangs over the table of thirteen, and a single sconce lights the wall that talks. Candelabra stand at the altar. Soft light shafts pull the eye to each of these frames, and a cold shaft falls through the ruin's window onto the newspapers.
- **More realistic bodies (after egtest's rig).** Mouths move while people speak, chests breathe, and knees bend when someone walks.
- **Garments from real sources, nearer the reference photo.** Fabric weaves replace the old wood-grain texture. Long hair, beards, shades and caps, black tees with cracked invented prints and sleeve lettering (no real names or logos), inked forearms and denim. Specific pieces include Franco's butcher's half apron, Walter's olive M-65-pattern field jacket, Il Professore's faded *bleu de travail* and the Widow's grey-green loden. The flat rectangles that used to sit on people's chests are gone; collars, plackets, aprons and reflective strips now wrap the body.

## Version 7 — the people

- **Thirteen distinct bodies.** Every person now has their own build, height, stoop, skin, hair, wardrobe and objects, written in `js/people.js`: Ines's faded red cardigan and folded white cloth, Ottavio's gaunt stoop and round glasses, Anna's headscarf and long apron, Dario's black blazer and rosary, Sergio's heavy slouch and unlit cigarette, Marta's bleached crop and paint-flecked shirt, Pino's long greying hair and leather jacket, Gabri's track jacket with reflective piping, Walter's work jacket with half-removed reflective strips, Livia's long coat and throat scarf, Franco's white apron over a black T-shirt, Don Remo's cassock and keys on a shoelace, and il Professore's ink-scribble hair and the game's only orange object, a foam earplug.
- **Habits you can watch.** Each person has a tell that plays while they wait: Ines folds cloth, Ottavio taps the table and waits for the reply through the wood, Franco wipes dry hands, Gabri keeps glancing at the refrigerator, Walter measures doorframes, Dario touches his throat where a collar would sit. They also look at Tobia differently: some eagerly, some at his hands, some away.
- **Psychological layers.** Each person is written as a surface, a wound, a secret, a fear, a want and a contradiction. A **second conversation** opens once the house is quieter (after two clues or the wall). Its two answers reveal different layers in the journal's new **THE PEOPLE** tab.
- **ACCORDO / RIFIUTO.** Two hidden values from the v10 script. Agreeing, accepting care and putting your hands in the record raise ACCORDO; refusing, naming things and keeping your own name raise RIFIUTO. They are never shown as numbers. They change who warns you about him, how much food heals, whose handwriting the objective and journal are written in, and the ledger at the end. *The tenth has no name. It is you.*
- **Lived moments.** Six ordinary scenes between pairs (the scooter joke, the collar, the card game, the wall, the salt, the hidden road) play once when you linger nearby in the farmhouse. They are not clues.
- **Consequences.** Telling Pino to go lets him leave alive. Taking the cleaver off the table changes Franco's ending line. Don Remo can name the man who wired the latch in 1977.
- **Material world.** Newspapers laid on the ruin's floor, rust tears, a dead VU needle and a coiled cable on the cellar cabinet, leaf litter on the lane, a wandering film scratch in the grade, and an ink-scribble and rust-drip interface. Fonts are now loaded: IM Fell English, IBM Plex Mono, Reenie Beanie (the house's hand).
- **Content notice** on the start screen, as the v10 script requires.

## Version 6 — what changed

- **Stations.** Each follower's death is staged as a short cutscene in the way the treatment prescribes: Franco *seen whole* on the altar, Anna *heard, not seen* under the floor while you eat her soup, Marta under the heat lamp, Gabri in a car on the levee *with the sound removed*, Sergio's gentle death in real sunlight, Livia *as a silhouette* behind the confessional lattice, Walter's shed *seen from far away* with the sound arriving late, Dario's Mass *seen in part, from below*, and Don Remo's bell with the rope in your hands. Each ends with a short Pastorale. Press **Space** to skip any cutscene.
- **Il Professore.** "The First" is now Corrado, *il Professore*, as in the script. The farmhouse holds the twelve followers of the script (Ada and Elio were removed).
- **The wall.** You now clearly hear il Professore and Don Remo plan Dario's Mass, then Dario asking where to stand.
- **The farmhouse.** A dining table for thirteen plus the guest, with white plastic garden chairs and tableware at real size; the refrigerator that hums a flat B, with Gabri in its light; a seed calendar stuck on March 1977; a Flemish harpsichord at true scale that you can play at A=415.
- **The empty house.** Broken windows, cold light shafts, spiderwebs, mould, peeling wallpaper, a collapsed ceiling and debris.
- **Outside.** Smoke from the farmhouse chimneys, street lamps, a lit church portal with a rose window, a wrought-iron cemetery gate (*CIMITERO*, *HODIE MIHI · CRAS TIBI*) with an easter egg, and Tobia's car, which you can start and drive.
- **The cemetery instruction.** Red grave lights mark the way and a scope glints on the factory roof. What the shot costs you depends on the difficulty.
- **Difficulty.** 0 Pastorale (no enemies, nothing can kill you), 1 Ascolto, 2 Messa, 3 Il Bianco.
- **Sound and settings.** Recorded footsteps per surface, a louder bell built from its real partials, louder music, and a settings panel (**P**) with master, music and effects volume and mouse sensitivity.
- **The ending** plays once, then the result card stays on screen.

## Controls

- **WASD / arrow keys:** move · **Shift:** run · **Mouse:** look (click the scene to lock the pointer, or drag)
- **E:** interact, speak, examine (speak again later for a second conversation) · **F:** flashlight · **Q:** hold your breath
- **Tab:** journal · **P:** settings · **M:** mute · **Space:** skip a cutscene
- **1 / 2 or click:** dialogue choices · **Esc:** close dialogue

## Run locally

- macOS: double-click `start-local.command`. If it refuses to open, run `chmod +x start-local.command` once in this folder.
- Windows: double-click `start-local.bat`.
- Or run `python3 -m http.server 8765` in this folder and open `http://localhost:8765/`.

Use a current desktop browser with WebGL. Do not open `index.html` as a `file://` document. Three.js 0.160.0 is loaded from a pinned jsDelivr URL, so an Internet connection is required for the engine and credited archival portrait photographs. If those photographs fail, procedural 3D faces remain.

## Test: the mandatory path

`tests/mandatory-path.mjs` plays the one road to the record from start to finish with the house alive: the clues and the talks that open them, the three candles, the eighth clue, the dark room, the church coming down, the tea, the hooks, then the knife and the tape, the ditch, the hospital drive, the earplugs and the platter. Nothing is switched off: the table's social life, the tragedies and every timer run as in play. A bot stands where a player would stand, presses E, closes papers, gives the first answer to every question and waits. A step that never comes fails the test with the objective text and the story flags at that moment, and a screenshot in `tests/output/`.

```
npm install
npx playwright install chromium      # once
npm run test:path                    # the whole chain, about 15 minutes
npm run test:path -- --until=ditch   # stop after the ditch, about 7 minutes
npm run test:path -- --busy          # keep the house permanently busy while the two should come to the ditch
npm run test:path -- --idle          # first sit in the house for 25 minutes of game time; the deaths must still be there to see
npm run test:path -- --headed        # watch it in a window
```

The page clock is driven by Playwright and the 3D draw is skipped (the update loop still runs every frame), so it is faster than playing. Three.js is served from `node_modules` when installed, so no connection is needed. Run against v57, it stops at the ditch with "STAY BY THE DITCH. READ WHAT WAS TIED TO THE ROPE.", the regression fixed in v58.

## Publishing with GitHub Pages

1. Upload the repository contents to the root of the repository.
2. In **Settings → Pages**, choose **GitHub Actions** as the source.
3. Push to `main` or `master`, or run the workflow manually from **Actions**.
4. Open the Pages URL after the deployment job succeeds.

The included workflow builds and deploys the site. A local `node_modules` folder is not required.

## Technical notes

- Faces combine procedural geometry with credited archival-photo textures listed in `ASSET_CREDITS.md`.
- NPCs use articulated arms and legs, gaze, blinking and posture shifts.
- Audio is generated in Web Audio: wind, room tone, machinery, chains, hoists, hinges, clocks, pipes, distant knocks and delayed collapse sounds.
- The environment includes industrial yards, canals, winter wheat, maize, waterlogged rice plots, trees, fog and an accelerated day/night cycle.
- Add `?lowfx` to the URL to disable the depth-of-field lens effect on slower machines.
- No analytics or browser fingerprint collection is included. The browser may show a generic anti-fingerprinting notice because the game uses WebGL and Canvas for rendering and textures.
