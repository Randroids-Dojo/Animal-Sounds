# Animal Sounds

Simple app for kids to play animal sounds from a web browser. Nothing less,
nothing more.

A grid of big animal tiles: tap an animal to hear its sound (a YouTube
short); when the video ends, the app returns to the grid on its own. Built
to run locked-down on a Samsung Galaxy Tab A7 Lite.

The videos come from this YouTube playlist:
<https://youtube.com/playlist?list=PLHO8AJ-73A6g>

## How it works

- Plain static site — no framework, no build step. Deployed to Vercel.
- `animals.json` maps each tile (name + image) to a YouTube video ID.
- Tapping a tile first plays a recording of the animal's name (files in
  `audio/`, generated with `randysay --text "Horse" -o horse.mp3`; filenames
  are the lowercased name with spaces as dashes).
- The pages come in three groups, picked with three big buttons under the
  title: **Learn** (Sounds, Dinosaurs, Foods, Alphabet, Words, Lessons),
  **Games** (Puzzle, House, RPS, Boards) and **Pets** (Fish, Turtle, Puppy, Kittens, Horse, Barn).
  The group buttons stand like folder tabs on a shelf that holds the chosen
  group's page tabs. The chosen group's tab is taller, outlined and in the
  shelf's colour (green for Learn, yellow for Games, pink for Pets), and runs
  into the outlined shelf with no line between, so its pages read as inside
  it; the other groups' tabs stay pale behind the shelf's edge. The chosen
  page's tab is white, outlined and lifted on the coloured shelf. A group's button
  opens the page last shown in it, at first its first page, so Pets opens the
  Fish the first time and the Puppy again after a visit to the Puppy. A tab
  with room shows its label beside its picture; with less room (the tablet's
  portrait Learn and Pets shelves) the label goes under it, and on a phone's Learn shelf
  only the picture shows. On a narrow phone the group buttons put their word
  under their picture, and on a small phone turned sideways they show only
  their picture. The labels stay for screen readers. The header keeps its height whichever group shows, so the pages
  under it do not move. On a short, wide screen, such as a phone turned
  sideways, the groups and the shelf share one row (`data-tab-rows` on
  `<body>`, set in `positionPages()`): the shelf opens out of the chosen
  group's right side, between it and the next group, in one outline with it.
  The title and **Today** timer sit in
  the top grip band, where they take no room from the pages.
  A tab or group button answers its own finger's tap even while another
  finger is down: a thumb on the grip band, a hand resting on a tile, a piece
  or a letter being carried, or a finger scrolling the page (whatever that
  finger was doing stops, as on any page change). Browsers make no click for
  such a tap, so the buttons read the touch itself (`bindTabInput`). A palm,
  a slide or a press longer than 0.7 s opens nothing, as on the tiles; a
  mouse, the keyboard and screen readers still use clicks.
- The **Dinosaurs** tab has 26 illustrated dinosaurs with unabbreviated names.
  Tapping one speaks its name in Randy's voice without opening a video.
  Images and voice recordings are local assets; repeated taps restart the name
  and selecting another dinosaur stops the previous recording. The same touch
  guards, idle dimming, and screen-time limits apply. Dinosaur entries live in
  `dinosaurs.json`; artwork attribution is in [DINOSAUR_CREDITS.md](DINOSAUR_CREDITS.md).
- The **Foods** tab has 20 food pictures, starting with **Tomato** and **Potato**.
  Each tap speaks the name in Randy's voice without a video. Entries are in
  `foods.json`; food artwork is from OpenMoji (CC BY-SA 4.0), like the animals.
- **Alphabet** has 26 cards in A–Z order. Each starts with an animal and shows
  uppercase letter, lowercase letter, and item name (for example, **Aa Alligator**).
  A tap plays a local recording of "A is for Alligator", then changes that card
  to another item for A. Each letter has five items from animals, foods, colors,
  shapes, and everyday objects. Each card independently shuffles its choices,
  uses every choice before repeating, and avoids back-to-back repeats across
  shuffles. Interrupting a phrase, changing tabs, hiding the app, or reaching a
  screen-time limit leaves its current item unchanged. Cards reset to their
  starting animals on reload. Content is in `alphabet.json`; shuffle logic is
  in `alphabet.js`. Artwork combines OpenMoji 16.0.0 (CC BY-SA 4.0) with original
  SVG illustrations in `images/alphabet/`; phrase recordings are in `audio/alphabet/`.
- The **Puzzle** tab, under **Games**, opens **Animal Puzzle**; tap **Learn**
  to go back. Swipe navigation is deliberately disabled so
  dragging a puzzle piece cannot accidentally change pages.
  Each round cuts a picture into a 3×3 jigsaw: one of 29 animals, 26
  dinosaurs, 20 foods, or 8 robots. The kinds take turns in a shuffled order,
  so no kind comes up twice in a row, and each kind shows every picture before
  repeating one (`puzzle-deck.js`). Each kind has its own backdrop: a meadow
  for animals, a volcano for dinosaurs, a picnic table for foods, and a moon
  for robots. The heading reads "Build a Horse!", "Build an Owl!", or
  "Build some Rice!" (`"article": "some"` in `foods.json`). Every inner cut has one interlocking knob, the outer edges are
  flat, and the cuts change every round (`jigsaw.js`). The board shows a faint
  copy of the picture with each piece's bold, solid outline; completed outlines
  soften so the remaining spaces stand out. The board spans the screen
  less an 8 px margin. The mixed-up pieces lie in a tray below it, smaller than
  on the board, sized by `Jigsaw.fitLayout()` to fill the height that is left.
  The board gives up width only if tray pieces would otherwise drop below
  48 px. A piece grows to its real size around the finger when picked up and
  goes back to its tray size wherever it is put down. Pieces never rotate, so
  each shape fits only its own spot. A piece
  seats where its own center is released, not where the finger is, so it can
  be carried by a knob. It slides the last bit into place with a soft click,
  and seated neighbors join into one seamless picture. Only a piece's shape,
  plus a fingertip's margin, can be grabbed, so a loose piece's empty corners
  never block another piece. A star, particles, and chime celebrate a
  completed puzzle. Once the chime fades (0.7 s), the picture's name plays in
  Randy's voice, the same recording its tile uses, and a new randomized round
  appears 4.2 s after completion. Leaving the tab, a screen-time lock, or
  hiding the app before then cancels the name. The puzzle stays fixed in the
  viewport; it does not scroll.
  Several fingers can drag several pieces at once, and each piece keeps
  tracking its own finger; a second finger cannot take a piece that is already
  being carried. Pickup checks the touch coordinates against the actual cut
  shape, so it also works in WebViews that miss invisible SVG touch targets.
  The piece's button captures the finger immediately to keep tracking it while
  waiting for movement. A contact does not own a piece until it moves with drag
  intent,
  so a stationary palm, belly, or extra finger cannot block the fingers doing
  the puzzle. Pieces remain where they are released until moved again or placed
  in their matching spot. A piece left over a spot it does not match stays there,
  shakes slightly, and glows faint red for under a second.
- The **Fish** tab, under **Pets**, is a pet goldfish in a tank of pebbles, seaweed and a sunken
  pirate ship. It lives in real time, saved on the device (each device has its
  own fish), so hours and days pass while the tab, the app, or the tablet is
  off. A clock set back, as when the tablet boots with its clock reset, pauses
  the fish until the clock catches up again rather than changing it for good.
  The care rules are in `goldfish.js`; drawing and motion in `fish-tank.js`.
  - **Feed** sprinkles three flakes from a shaker. A hungry fish chases and
    gulps them. Hunger goes from full to starving in 12 hours, and a new fish
    starts hungry, so feeding is the first thing to do. A full fish shakes its
    head at more food, which sinks to the pebbles and stays there.
  - The water clouds over on its own in about a day, and faster with each
    flake left on the pebbles (five is enough). **Change water** appears only
    then. It drains about half the water, sweeps the old food away, and refills
    it clear. Water left very cloudy (about two and a half days, or a dozen
    leftover flakes) makes the fish sick over a few hours: pale, heavy-lidded,
    drooping fins, moping on the bottom, and not eating while the water stays
    dirty. Fresh water makes it well again in about 15 seconds, before the
    45-second idle dim, and it eats again straight away.
  - It grows over months, but only while it is fed and well: from a small
    orange baby with a short tail to a big orange fish with a long fan tail,
    about 90% grown after 100 days of good care. It never dies; neglect only pauses its growth until it
    is cared for again.
  - What it needs shows over its head, one thing at a time, as the icon of the
    button that helps, and that button breathes: water when sick in dirty
    water, then food when hungry, then water when the tank is cloudy. It only
    asks for water while Change water is showing.
  - **Rings** (a button on the tank's top-right corner, with the best score
    as a badge) starts a quick game. A gold ring appears in the water and
    Randy says "Tap the ring!"; ripples show where to tap until the fish is on
    its way. Tapping the ring sends the fish into its hole and out the other
    side; tapping elsewhere or leading with a finger steers it too. Each ring
    counts aloud ("One!" up to "Twenty!") with a chime that climbs a scale,
    and the next ring appears somewhere new. A ring waits for the swim plus
    time to react, which shrinks as the score climbs (`fish-rings.js`); it
    shrinks, then turns orange and wobbles in its last second. When one runs
    out, the score shows with the best, a star and "New high score!" for a
    new best, or "Great swimming!". The best is saved with the fish. Feed,
    Change water and Rings step aside during a game, a fish sick in dirty
    water is too poorly to play, and leaving the tab ends a game quietly.
  - Tap the fish and it blows bubbles and says how it is doing, in Randy's
    voice (`fish-talk.js`): sick, getting better, hungry, full with food left
    over, cloudy water, just ate, happy, its age ("two weeks old", "three
    months old"), its size, or a hello. How it is doing comes every other
    tap; age, size and hellos fill the taps between. Each kind takes its turn
    and each phrasing is used before any repeats, so no line comes twice in a
    row. A tap while it is still talking only makes it wiggle, so lines are
    never cut short. Tap the ship to hear "Pirate ship" as bubbles pour out
    of a porthole; tap the water and the fish comes to look. A finger moving across the water leads the fish; a resting
    one does not, and a leading finger that flattens into a palm lets go.
    Taps use the same fingertip rules as the tiles. Taps, Feed, Change water
    and leading (credited every second, so a long lead never dims the screen)
    count as play for screen time.
  - The tank is cheap to draw on the tablet. The water, plants, pebbles and
    ship are one canvas painted once. The fish is redrawn each frame into its
    own small canvas that is only ever moved, never scaled; its turns, tilt and
    growth are drawn inside it. Flakes and the thought bubble are small moved
    layers, bubbles are compositor animations, and cloudy water is a tiny
    canvas stretched soft whose opacity follows the dirt. The two buttons
    have their own layers, so their glow never redraws the page. Nothing
    animates unless the tab is showing and the app is awake, including the
    glow and the thought bubble under the dim or a break. Leaving stops the
    tank's sounds, finishes a water change, and eats or settles any flakes
    still falling.
  - Sounds are made on the spot with Web Audio, like the puzzle's click. The
    voice is recorded in Randy's voice: `audio/goldfish.mp3`,
    `audio/pirate-ship.mp3`, and the fish's 49 lines in `audio/fish/`. Change or
    add a line in `fish-talk.js`, then run
    `../ChannelKnowledgeBase/.venv/bin/python scripts/build-fish-voice.py` to
    record the missing ones (or pass ids to redo some). It renders two takes,
    checks each with Whisper, and keeps the right one closest to the pitch of
    the other names. The fish and its icons are original artwork.
- **Turtle**, **Puppy**, **Kittens** and **Horse** each have a play scene
  under **Pets**. Tap the ground or rest a finger on it to call the puppy,
  turtle or horse over. Move your finger to lead it.
- They are cared for like the goldfish, each in its own way. The care rules
  are in `pet-care.js` (node-tested): each pet lives in real time, saved on
  the device (`animal-sounds-<pet>-v1`), so its needs build up while the app
  is closed; a clock set back waits until it catches up. None of them is ever
  ill or gone, care always undoes a need, and each grows over months, but only
  while it is fed (and the puppy kept clean, the turtle warm).
  - What a pet needs shows in a bubble over it, one thing at a time, as the
    icon of what helps, and that button breathes. A new pet is a little
    hungry, so Feed is the first thing to do. Bath, Sun and Yarn appear only
    when they are needed, like the fish's Change water.
  - Tap the puppy, turtle, mother cat or horse to hear how it is doing
    (`pet-talk.js`, as `fish-talk.js` does for the fish). Hear a need, something
    just done for it, its age, its size or a hello, each line used before
    any repeats, and never cut short by another tap.
  - Each has a game on the stage's top-right corner, with its best score as a
    badge. Each game starts with a spoken hint and counts each catch aloud
    ("One!" to "Twenty!") with a chime that climbs a scale. In Flies and
    Peekaboo the next target comes quicker (`PetKit.gameTime`), and a miss shows the score
    and the best (a star and "New high score!" for a new best). Bones has no
    miss: a bone stays as dug however long it waits, each bone takes a dig
    more every second one, and the game ends 7 s after the last dig. The care
    buttons step aside during a game, and leaving the tab ends it quietly.
    In Ride a star waits for the rider until she reaches it or the ride ends.
  - The four pets use Randy's voice in `audio/puppy/`, `audio/turtle/`,
    `audio/kittens/` and `audio/horse/`. Their games share the goldfish's
    counts and high score announcement. After adding a line in `pet-talk.js`,
    run `../ChannelKnowledgeBase/.venv/bin/python scripts/build-pet-voice.py`
    to record missing lines. Pass `horse/game-start` to redo a single line
    or `horse` to redo that pet's entire set. Recording uses ElevenLabs
    credits. The script checks each take with Whisper and reports any line
    it could not confirm, leaving the previous recording in place.
  - **Puppy** (`puppy.js`): a puppy in a back yard with a ball and a bowl.
    Tap it and it hops and yips; stroke it and it shuts its eyes and wags,
    and keeps on and it rolls over for a belly rub. Drag the ball and let go
    to throw it: the puppy chases it and brings it back (a tap kicks the
    ball, and a ball left lying is fetched after a while). **Feed** fills
    the bowl with a heap of kibble, and the puppy eats it down a bite at a
    time, the food sinking into the bowl as it goes; it sniffs an empty bowl,
    whines, and the Feed button glows. It is hungry twice a day and gets
    dirtier through the day (some mud within the hour, wanting a bath after
    six), a little more as it runs about and after each bone it digs. The
    dirt comes a bit at a time: its paws go brown first, then mud splashes up
    its legs, flecks and splats build up on its coat, and last of all it gets
    a muddy snout and brow. **Bath** brings a tub of bubbles; it sits in it
    until it is clean (sooner when stroked), hops out and shakes the water
    off. **Hose** (always there, and pressed in while it is out) brings a
    nozzle up from the bottom of the stage: wherever a finger is on the
    stage, the water goes, at once (the newest finger aims it, a tap is a
    short squirt). The puppy comes running and leaps back and forth through
    the water snapping at the drops, puddles form where it lands, and water
    on the puppy washes the mud off in a few seconds, with muddy drips and a
    soaked, shiny coat; when the water stops it shakes itself off. Left
    unused for eight seconds, or tapped again, the hose is put away; Feed,
    Bath, Bones and leaving the tab put it away too. On a phone with Feed,
    Hose and Bath all showing, each picture sits over its word, and on a tiny
    sideways phone only the pictures show. Every few hours it wants to play: a fetch, a belly rub or
    **Bones**, where a bone pokes out of a mound of earth somewhere new each
    time (anywhere on the grass, every part of the yard getting its turn,
    never on the bowl or under the puppy): each tap or rub on
    it is a dig that throws up earth and brings the bone up a step (three
    digs for the first), the puppy runs over to dig with you, and it pops
    out with a point. It poops: every hour and a half, and 40 s after a meal
    (unless it pooped in the last ten minutes), it trots to a clear bit of
    grass, squats with its eyes screwed up and a little shiver, and a poop
    plops out behind it ("Uh oh! The puppy made a poop!"). Poops stay on the
    grass until they are cleaned up, and the ones that came while no one was
    there are waiting when the tab opens, up to eight, spread over the yard
    where they can be seen and tapped: never in the bowl, behind the puppy or
    under the ball (a poop in front of the ball takes the tap, not the
    ball). A pooper scooper leans on a green trash can at the
    back of the yard: drag it over poops and it scoops them up (three at
    most; full, the can's lid lifts and Randy says "Put the poop in the
    trash!"), then let go over the can and it tips them in, the lid clanking
    shut; let go anywhere else and it goes back to the can with what it
    holds. Or tap a poop and the scooper fetches it, and tap the can (or the
    full scooper) to empty it. A clean yard is cheered ("The yard is all
    clean!"). While poop waits, the scooper hops now and then; while it holds
    some, the can's lid lifts. What is on the grass and in the scooper is
    saved, and a tap on the puppy talks about it too.
    - Put it in its **dog house** like the animals in the barn: pull the
      puppy up to carry it there (a rub still pets it), or tap the house and
      it runs in. The light comes on and it peeks out of the door. Then it
      yawns, lays its head on its paws and falls asleep, and the light turns
      down low. Tap its face or the house, or drag it out, to wake it and let
      it out. Feed, Bath, Bones, the ball, the hose's water and a tap on the
      grass call it out too. Otherwise it sleeps on, through a rotation or a
      visit to another tab.
  - **Turtle** (`turtle.js`): a turtle in a garden by a pond. It peeks out
    when the tab opens. Tap it and it pulls into its shell, then peeks out
    again (however much it is tapped, out within 3.5 s); stroke its shell and
    it stretches its neck up, happy. **Feed** drops a lettuce leaf, and the
    turtle walks to it and munches it in five bites. Left alone, it wanders.
    Tap the pond and it walks down and wades in (it does this now and then
    by itself too): it paddles with its head and shell out, goes right under
    for 4 to 7 seconds with bubbles rising and rings on the water, then comes
    up and climbs back onto the grass. Under the water it shows tinted and
    squashed up toward the top (water seen from the bank looks shallower),
    so it stays in sight inside the flat pond; **Feed**, **Sun**, a finger or
    a tap on it brings it up, and leaving the tab or the dim puts it back on
    the grass.
    It is hungry once a day. A few hours out of the sun and a cloud covers
    the sun: it shivers now and then, and **Sun** moves the cloud off so it
    walks to the warm stone and basks, eyes shut, until it is warm. Moss
    creeps over its shell in a few days, patch by patch; stroking the shell
    scrubs it off. In **Flies**, a fly buzzes over the pond and a tap on it
    sends the frog's tongue out to snap it up.
    A little frog sits on the pond's lily pads, breathing and blinking. Tap
    it and it puffs its throat with a "ribbit" (a real recording), then hops
    to another pad with a plip and rings on the water; a tap while it is in
    the air does nothing more. Left alone, it hops to another pad every 12
    to 20 seconds, without a ribbit.
  - **Kittens** (`kittens.js`): three kittens drinking milk from their mother
    in a round cat bed. Stroke the mother and she purrs; tap her for a little
    "mrrp" and a slow blink. Tap a kitten and it lets go, looks up and mews,
    then goes back to its milk. Each kitten drinks until full, yawns and
    curls up asleep with drifting "z"s, and wakes on its own later (or when
    tapped) for more. With all three asleep the mother dozes too. The mother
    is hungry twice a day: **Feed** sets a bowl of cat food by her head and
    she eats it. The kittens want to play every few hours: **Yarn** rolls the
    ball of yarn out in front of the bed, and they leap out of the bed to bat
    it to each other. Drag the ball, or the end of its loose string, and it
    dangles from the finger on its thread: the kittens leap out, follow it
    along the floor and bat it, jumping up for it when it is high (it swings
    away from their paws). Let
    go (or fling it) and it drops and rolls; they chase it, one pounces and
    catches it with a mew, and they leap back to their mother. A tap on the
    ball rolls it out for a chase. Her fur gets fluffy in a day or two, tufts
    along her back, and stroking her (she purrs) brushes them off. In
    **Peekaboo**, the kittens leap into three baskets and pop up one at a
    time; tap the one that is up before it ducks. A kitten going between the
    bed, the floor and a basket always leaps up and over the rim, and changes
    which side of it it is drawn on only at the top of the leap, so it never
    shows through the bed or a basket. The kittens grow into young cats.
  - **Horse** (`horse.js` and `horse-art.js`) lives in a wooden stall. Tap
    the palomino to hear a whinny. **Feed** gives it a carrot to crunch in
    four bites. Stroke its coat or tap **Brush** to get the dust off. Watch
    its ears point forward when curious, relax under a stroke and turn
    toward the rider in the meadow.
    - Tap the water in the wooden trough. The horse walks over, lowers
      its head and takes three sips. Time and riding make it thirsty.
      Left alone, a thirsty horse finds the water by itself.
    - Tap a pile of poop to **Cover** it with wood shavings. Tap again to
      **Scoop** it into the purple tub. You can also use the buttons or
      drag the pink fork from the tub to the pile for each step. A covered
      pile stays covered between visits. A new stall starts with one pile.
      Up to four can build up over time or after meals.
    - Tap **Sleep** (there once the stall is clean) and the horse lies down
      in the shavings, shuts its eyes and naps. Left alone for 15 seconds it
      lies down by itself, after any drink it needs. Tap the horse or
      **Wake** to get it up with a whinny. Feed, Brush, Ride, the water and
      a tap on the floor wake it too. Stroking it or cleaning the stall
      doesn't, and it sleeps on through a visit to another tab.
    - Tap the saddle for **Ride**. Tap the meadow or drag a finger to guide
      the little girl and her horse around it. Each star they reach earns
      one point. Tap **Jump** anywhere or ride up to a striped rail for
      an automatic leap. Splash in the puddles and collect five stars for
      a faster rainbow gallop that lasts through the next two stars.
      Tap the **Done** flag or pause for 12 seconds to finish.
      The horse's care, stall and best score are saved on this device.
  - The scenes share `pet-kit.js`: the gestures (tap, stroke, carry, lead,
    with the same palm and grip-band rules as the rest of the app), floating
    hearts, and the drawing rules. Each backdrop is painted once per size;
    each animal and thing has its own small canvas, redrawn only when its pose
    changes and moved by transform, and the loop runs only while its tab shows
    and the screen is awake. A pet's steady motions (a wag, panting, walking
    legs, a munch) are drawn about twenty times a second while the pet still
    moves across the stage every frame; a blink, a turn or a new pose is
    drawn at once. Resting cats are drawn about eight times a second. The
    recordings load just after the app has started, not while it starts. The yip, bark, panting, whine, kitten mews,
    purr, lettuce munch, ribbit, whinny and barnyard calls are real recordings in `audio/pets/`, credited in
    [PETS_CREDITS.md](PETS_CREDITS.md) (Freesound and Wikimedia Commons, CC0,
    public domain or CC BY-SA 4.0), and played through Web Audio (`petSounds`
    in `app.js`); the purr loops seamlessly. The rest (the turtle's shell
    sounds, kibble, the ball, the kitten yawn, the mother's trill) are made
    in Web Audio, as is any recording still loading. A recording dropped into
    `audio/pets/` and named in `PET_CLIPS` replaces its made-up sound. The
    pets and all their pictures (kibble, lettuce, hay, heart, bath, hose, bone,
    sun, brush, yarn, cat food, fly and the peekaboo basket) are original
    artwork. Each animal's parts are drawn as one shape: every outline goes
    down first and every fill over it, so no line shows where a leg, tail or
    head joins the body, and legs and tails are smooth tubes (`PetKit.tube`).
    Markings are not ovals stuck on: spots and patches are uneven blobs
    (`PetKit.blob`, the same shape every time for a seed), saddles and bellies
    are clipped to the body and run off its edges, and socks, bibs and white
    paws end in a ragged fur edge (`PetKit.furEdge`). Hips and folds are
    tapered creases, not outlined ovals; upturned soles and a batting
    kitten's paw show pads and toe beans (`PetKit.pads`), and cheeks are a
    soft blush. `check("portrait", ...)` on each scene draws a pose close up
    for checks.
- It is **winter** for the pets (`festive.js`): it snows in all six tabs
  (over the yard, garden, pasture and ride, through the tank like a snow
  globe, and outside the kittens' window, the stall's half door and the barn
  doors), snow lies on the ground, the roofs and the fences, and there are
  snowmen. Two switches at the top of `festive.js` say what is out: `SNOW`
  (on) and `CHRISTMAS` (off since December 26). Set one to `false` to put it
  away; nothing that only it needs is loaded. The snow slides on the
  compositor, only while its tab shows, and hangs still with reduced motion.
- With `CHRISTMAS` on, each of the six tabs also has a lit Christmas tree with
  presents to unwrap, and there are
  hats, lights, garlands, wreaths, stockings and candy canes. About eight
  seconds after a pet's tab opens, and every 45 seconds or so after that,
  Santa flies by in his sleigh saying "Ho-ho-ho, Merry Christmas!" in
  writing, to jingle bells. He waits for a game, Old MacDonald or someone
  talking, and touches go through him. The decorations are painted into each
  scene's backdrop; only the trees' lights and Santa move, on the
  compositor, and only while their tab shows. With reduced motion Santa fades
  in and out in one place.
  - Tap a **present** to unwrap it: the paper tears off, a toy pops up big,
    says its name in its Alphabet or robot recording, and settles under the
    tree. Tap the toy to hear it again. Half a minute (`AGAIN`) after it was
    opened a new present drops into its place with another toy in it. All
    four under every tree open, and so do those under the tree outside the
    barn's doors once everyone is inside. A tap just beside a present counts,
    an animal in front of one keeps its own touches, and during a game all
    touches are the game's. The tree beyond the fence on the horse's ride has
    no presents.
  - The kittens have a **stocking** each, with its kitten's face on it,
    hanging from the window sill, or on a rail beside the window on a wide
    screen. Tap a full one and it swings, its bells ring, sweets fly and a
    treat pops up big and says its name, then peeks out of the stocking's
    top. Tap it again to hear it again. It is full again after half a
    minute, like the presents.
- **Pets → Barn** opens a pasture with two pigs, a sheep, a cow, a hen
  and a duck with two ducklings. Tap each pig to hear its own oink and
  splash in the mud. Swipe the sheep's fleece or tap three times to
  shear it. The wool grows back, and **Rain** brings it back immediately
  while washing the pigs. Tap the cow to ring the bell and fill the
  pail, the hen to lay an egg and hatch a chick, or the duck to dive.
  - Drag any animal onto the red barn. Pull the sheep up to carry it,
    or rub across its fleece to shear it. You can also tap an animal and
    then the barn doors. Each animal peeks out of a different window.
    Tap its face or drag it back to the yard to let it out.
  - Bring all six inside to see them on their straw beds. Tap one to let
    it out, or tap the sunny doorway to bring everyone back outside.
    Their places survive a song, a rotation or a visit to another tab.
  - Feed the cow **hay** while it is in the barn. The **Hay** button comes
    when the cow goes in, and breathes until it has been fed. It tosses hay
    down from the loft to the cow's window, or over from the bales once
    everyone is inside. Inside you can also drag the loose hay, or some off
    any bale, to the cow, or just tap it. The cow munches it in five bites
    and moos. Hay dropped anywhere else goes back to the bales.
  - **Old MacDonald** starts with the last animal you played with. Tap
    the singer to hear its call. Pick an animal along the bottom to give
    it the next verse. Wait for the change, tap **Next** to skip ahead,
    or use **Done** to return to the yard.
  - Five local recordings in `audio/barn/` drive the words and animation
    in `barn-song.js` using the playback clock. The song runs through five
    verses on its own. Leaving the page, dimming or reaching a break stops
    playback. The artwork and play interactions live in `barn-art.js`
    and `barn.js`. See [PETS_CREDITS.md](PETS_CREDITS.md) for recording
    sources and the offline music workflow.
- The **Words** tab is a wooden board with a picture and its name etched into
  the wood, one letter-shaped recess per letter, and plastic letters loose on
  the table below in scrambled rows: the name's own letters and a few extra
  ones that are not in it (three for a 3 or 4 letter word, two for a longer
  one, different each round), so the last letter is never simply the one left
  over. Read in order, the name's own letters never spell it. Words are the one-word
  names of 3 to 6 letters among the animals, foods and robots (35 of them,
  from Cat and Egg to Banana and Pigeon); short (3 or 4 letters) and long
  words take turns, starting short, and each word comes up before any repeats
  (`word-game.js`).
  - Drag a letter into its recess and it slides in with the puzzle's wooden
    click, sitting flush in the wood, and Randy says the letter's name
    ("Bee", "Double-you", "Zee"). Either recess takes a letter the word
    has twice. A letter let go over the wrong recess shakes, sounds a soft
    low note and slides back down to the table, as does an extra letter on
    any recess and any letter let go over the board. On the table a letter
    stays where it is put down.
  - Letters are solid: a carried letter pushes the others out of its way,
    even when flicked fast, and they knock once as they meet and slide on,
    then stay quiet while pressed together or against the table's side, even
    under a trembling finger. A letter let go mid-swipe slides a little way,
    and a finger put on a sliding letter stops it. A letter coming back down from the board onto
    another steps aside rather than resting on top of it. They all stay on
    the table, clear of the grip band; one let go in the band glides back
    onto the table, and can be caught on the way.
  - When the last recess is filled and its letter's name has been said, the
    chime plays, the seated letters hop one after another while the extras
    stay on the table, and the word is spoken in Randy's voice (the
    recording its tile uses) once the chime fades. A new word appears 3.4 s
    after the chime.
  - The 26 letter names are recordings in `audio/letters/`, made and
    checked by `scripts/build-letter-voice.py` (run it with the
    ChannelKnowledgeBase venv: `record [letters]` to redo some, `check` to
    test them all). Each is spoken from its American name in CMU phonemes
    with `eleven_flash_v2`, since plain text came out as "uh" for A and
    "eye" for "Ay". A take is kept only when two Whisper models
    (large-v3-turbo and large-v3) both hear the right letter between two
    other letters and on its own, and `check` also plays all 26 in four
    random orders, where both models must hear every letter in its place.
    The names are trimmed to start right away, levelled to the other
    recordings, decoded once each and played through Web Audio just after
    the click, so they never wait behind or cut off other speech. Letters
    seated in quick succession, as with two hands, are named one after
    another, each in full.
  - After 8 seconds without a letter seated, the first empty recess glows
    and a letter that fits it wiggles, and again every 8 seconds.
  - Touch works as on the puzzle: a contact owns a letter only once it moves
    like a drag, so a resting palm or still finger blocks nothing; several
    fingers carry several letters, and a finger cannot take a letter another
    one carries, nor one knocked out from under it. Unlike the puzzle, the
    tab turns with the device; the board puts the picture beside the word
    when the screen is short, and the table is always at least two letters
    tall. On a very short screen, such as a small phone turned sideways in
    Chrome, the letters shrink (below the usual smallest size if they must)
    to keep a table at least one letter tall. Turning as the last letter
    slides home still celebrates the word.
  - The tab is cheap to draw. The wood's grain is painted once, and each
    word's plank is cut from it, with its recesses, into one canvas. Each
    letter is painted into three small canvases (lying with its plastic side
    and a close shadow, lifted with a softer one, and seated): the one it
    shows at once, the other two a little after each of the next few
    frames, while the letters pop in. A letter is
    only ever moved, never scaled. Motion
    runs only while something moves, and nothing runs unless the tab is
    showing and awake. Leaving, dimming, a break or hiding puts a carried
    letter down where it is; leaving during the celebration cancels the name
    and brings a new word on return. A carry counts as play every second, so
    a long one never dims the screen.
  - Drawing and touches are in `word-board.js`; the letters are the
    self-hosted Fredoka typeface.
- The **House** tab ("Put it here") is a toy house of four rooms to tidy, for
  children who cannot read yet. It follows the first-release design in
  `Put-It-Here-Game-Design.pdf` (kept outside the repo), with the
  differences listed at the end of this item. Rules and the rooms' layout
  are in `house-game.js` (node-tested), all the drawing in `house-art.js`,
  touches, motion, hints, the map and saving in `house-board.js`.
  - Rooms and things: the living room (two books for the bookshelf or the
    side table; a chunky block, a beach ball and a toy car for the toy bin
    or the top of the bookshelf; a yellow mug and a striped sock for the
    carry basket), the kitchen (three bowls that nest by size in any order (each smaller one sinks inside
    the one around it, only its rim showing),
    three jars for the jar shelf, the mug for the sink, and crumbs on the
    table for the sponge), the laundry room (two towels that fold and stack
    on the folding mat, two shirts for the shirt basket, a sock for the little
    sock basket on the washer) and the playroom (two blocks and a ball for drawers marked with a
    square and a circle, a picture book and a toy bunny for the shelf, a
    train for its track or its cubby). 24 things and the sponge in all.
    Things put away stay put.
  - Every new mess is different: things are scattered to new spots each
    time a house begins (a new house, the replay button or a grown-up's
    start-over), worked out from a number saved with the house, so a reload
    or a turn of the screen brings back the same mess. They lie on the
    floor apart from each other, clear of the furniture, the toy bin's lid,
    the baskets' places, the crumbs and the map button; the chunky block
    always lies near the toy bin, two toys always lie by the rug, and the
    mug (and now and then a book) may be left on the sofa
    (`HouseGame.scatterRoom`). A house begun before scattering keeps its
    hand-placed spots until it is finished.
  - A new house opens in the living room. The chunky block next to the toy
    bin wiggles once; picking it up opens the bin's lid a little and shows
    the block's outline where it would go. The map button (a little house,
    top left) leads to the house map: four room tiles off a hall, under a
    roof.
  - Touch and move: a thing is picked up as soon as a finger moves on it (no
    hold), floats 20 px above the finger with a shadow where it would land,
    and every home that takes it shows its outline. Only the home nearest
    the landing point lights up, and it stays lit until the finger clearly
    leaves it. Let go there and it snaps in with a click (140 ms, a tiny
    settle); anywhere else, on a wrong or full home or on the floor, it
    eases back in 180 ms with a soft sound, nothing lost and nothing saved.
    Grab areas are at least 48 px, drop areas at least 64 px plus 14 px of
    padding, and empty space grabs nothing. Several fingers carry several
    things at once, as on the puzzle, each thing following its own finger;
    a finger cannot take a thing another one carries, a resting finger and
    a palm pick nothing up, and the grip band picks nothing up. Where each
    thing may go is checked again as it is let go, so two things let go on
    a home with room for one leave one there and ease the other back. A cancelled touch, turning the screen, dimming,
    hiding the app or leaving the tab puts a carried thing back.
  - Tap instead: tap a thing (it rises and lights every home it can go to),
    then tap a lit home; it travels there. Tap it again or blank space to
    stop. A tap may drift up to 12 px, as on the Sounds tiles; a thing
    nudged no further than that goes back and counts as a tap. With a keyboard or switch, focus a thing and press Enter, then
    Enter on one of its homes (focus moves there); Escape stops. Focus then
    moves on to the next thing to put away, or the map button; Enter on the
    map button focuses the next room to visit, and Enter on a room its
    first thing.
  - The carry basket stands at the doorway only where it is useful: in the
    living room while the mug or the sock lies about, and in the kitchen and
    laundry room when it holds something for them. Putting a stray in the
    basket clears it from the living room. On the map the basket shows in
    the hall with what it holds, and each room's tile shows what is coming
    to it. In the kitchen only the mug comes out of the basket; the sock
    stays tucked away until the laundry room. The mug dropped in the sink
    bubbles clean and hops onto the drying rack. The two socks pair in the
    sock basket with a heart, whichever arrives first. The sponge wipes every crumb
    patch it is drawn over (not the finger below it) and goes back to its
    dish; a tapped sponge wipes across the table by itself.
  - A room is ready when everything that started there has a home and the
    kitchen's crumbs are gone: its light warms for a beat, a chime plays,
    the map button gets a check and pulses, and its tile on the map gets a
    check. No results screen. The house is ready when all four rooms are
    and the basket is empty: a longer chime, and the house turns cozy
    (evening windows, a warm glow, a cat asleep on the sofa) to visit
    freely. A replay button in the hall then brings a new mess (the same
    things, scattered somewhere new). Before
    the house is finished, a grown-up can bring the mess back: hold
    **Hold** (the map's top right corner, beside the roof and away from the
    rooms) with one fingertip for three seconds, then tap it again within
    four seconds when it reads "Tap to start over". A palm, two fingers or
    letting go early does nothing; with keys, Enter twice.
  - Again: in a room with something put away, while the house is being
    tidied, a round button with a circling arrow sits beside the map
    button (under it when the room leaves a margin, on wide screens).
    Holding it for a second, as its ring fills, brings that room's mess
    back: everything that started there glides back to its spot (the mug
    and sock too, for the living room, from the basket or wherever they
    were put away), the kitchen's crumbs come back, and strays put away
    in the room glide back into the carry basket at the door, to be put
    away again. The spare basket stays where it is. A quick tap, a short
    hold, a palm or a second finger does nothing; with keys, Enter asks and
    Enter again does it. The timer keeps going. Once the whole house is
    tidy the button is gone: the replay button brings a new mess.
  - Stars: the house is timed from the first thing put away (or the first
    wipe of the crumbs) to the last, counting only play time: the timer
    waits while the tab is left, the screen dims, a break is on or the app
    is closed, and the time so far is saved. No clock shows while playing.
    When the house is ready, one to three stars pop up over the room, each
    with a rising chime, and fade on their own (nothing to tap away): three
    within 6 minutes, two within 10, one for finishing at all
    (`HouseGame.STAR_LIMITS_MS`). The stars and the time (as 4:12) then
    wait in the map's hall above the replay button until the next mess.
    A house begun before the timer existed starts timing at its next thing
    put away.
  - After the first whole tidy, a spare toy basket stands by the bookshelf
    and can be moved to the rug (two large snap spots); it wiggles once to
    say so. It takes toys, and in every mess two toys lie by the rug, so
    with the basket there they need shorter trips. Nothing gets messier
    while the app is away.
  - Hints: after 6 quiet seconds, or two misses with the same thing, one
    thing wiggles and one of its homes glows once, again every 8 seconds; in
    a ready room the map button pulses instead, and on the map the next room
    to visit (where the basket's things go first) wiggles. Hints wait while
    a finger is on the room, and stop moving as soon as one touches it; a
    swipe across empty floor or a palm starts the 6 seconds again. Reduced
    motion swaps travel, wiggles and
    sparkles for an instant move, an outline or a fade, and every cue shows
    without sound.
  - Saved on the device (`animal-sounds-house-v1`): where each thing is, the
    crumbs, which mess, how many tidies, where the spare basket stands, and
    the room or map last shown, once per thing put away and on each room
    change. A save is replayed through the rules before it is trusted; a
    muddled one starts a fresh house, and without storage the house lasts
    the visit. Carrying, a tap that picks or puts a thing, the sponge and
    the map count as play for screen time, every second of a long carry
    included.
  - Cheap to draw, like the other tabs: each room is painted once per visit
    into one canvas (at most 1.5x, dropping to 1x if carrying drops frames),
    each thing is drawn once into a small canvas and only ever moved, and
    motion runs only while something moves. The room the tab opens on is
    painted once ahead, off screen, while the app starts (see Speed on the
    tablet).
  - Differences from the design: plain JavaScript like the rest of the app,
    not TypeScript; each thing on its own small moved canvas over the
    painted room rather than one redrawn canvas, the way the tablet was
    shown to draw the puzzle and the Words tab smoothly; the app's sounds
    play as on the other tabs, with no separate sound switch; all art is
    drawn in code, so there are no room packs to load; and, at the owner's
    request, the timer and stars that the design left out, and several
    fingers at once where the design ignored extra fingers.
- The **RPS** tab is Rock, Paper, Scissors against the app. Two cartoon arms
  face each other across a table: the child's (blue sleeve) from the bottom
  and the app's (orange) from the top, or from the right and the left on a
  wide table. The child taps Rock, Paper or Scissors, three big buttons with
  a picture of the hand, tapped as tiles are (a palm, a slide or a long press
  does nothing); the app's shape is picked at random at that moment. Both
  fists shake down onto each word of "Rock! Paper! Scissors! Shoot!" in
  Randy's voice, a beat every 0.6 s with a soft thump on each, and on
  "Shoot!" each hand opens into its shape, the child's into the one they
  tapped.
  - A moment after the hands open, the winner shows how it won, over the
    loser's hand: scissors reach in and snip a paper finger three times,
    with scraps of paper falling and a snip sound each time; rock winds up
    and bonks the scissors, whose fingers bend flat, with a star and a thump
    where it lands (they stay bent until the next round); paper comes down
    over the rock, curls its fingers round it while the rock wriggles, with a
    rustle. The winner is back at rest before the word. A tie has no action,
    and reduced motion skips it.
  - The round's word follows ("You win!", "I win!" or "Same!", said as
    "Same! Go again!"). A round someone won is said in two lines: how it was
    won ("Rock beats scissors!", "Paper covers rock!" or "Scissors cut
    paper!") with the word, then who won ("You win!" or "I win!", or "You
    won the game!" or "I won the game!" when the round wins it) 1.45 s
    later, once the first line is over. The winner's hand hops, the loser's draws back, and
    the winner gets a star. Two stars win the game (best of three; a round
    with the same shape on both hands is played again, not counted). The
    game's winner gets a card ("You won the game!" or "I won the game!"), and
    a cup beside each arm counts the games that side has won.
  - While a round plays, the chosen button is white and the other two fade,
    and taps start nothing; before the first go of a visit the buttons
    breathe. Leaving the tab, a dim or a break before the hands open calls
    the round off, silently; after they open, the round counts.
  - Saved on the device (`animal-sounds-rps-v1`): the games won by each
    side. A game half played starts over after a reload, and a muddled save
    starts at nothing.
  - The rules are in `rps-game.js` (node-tested), the hands in `rps-art.js`
    (SVG, drawn once, every shape and every action look in it: shut and
    bent scissors, wrapping paper) and the table in `rps-board.js`, which
    also holds each action as a function of time (`actionPose`) so the
    layout can size the hands for every pose of it.
    Each hand is its own layer and only ever moves, and nothing runs between
    rounds. Every sound of a round is scheduled on the audio clock when the
    shape is tapped, so the count keeps to the beat; it is set early by the
    device's reported output delay, and a sound set while the audio is still
    waking (it sleeps on the other pages and in a dim) waits for it and is
    then set for the moment it was meant for. On small tables the hands are
    sized to stay clear of the stars and cups in every pose a round puts them
    in. The lines are recorded with
    `../ChannelKnowledgeBase/.venv/bin/python scripts/build-rps-voice.py`
    (into `audio/rps/`; each take is checked with Whisper). Each word of the
    count must be over before the next, so the script speeds up a word that
    runs on (pitch kept, at most 1.3 times) and ends it by 0.54 s; `--fit`
    does this to the recordings already made ("Rock!" and "Scissors!" were
    sped up).
- The **Boards** tab ("Board Games") has Tic-Tac-Toe, Four in a Row and
  Checkers on one table, all three on the screen at once and always ready to
  play. Four in a Row is an upright wooden frame of seven columns of six; a
  disc tapped into a column falls to the lowest hole with a bounce and a
  clack. Checkers is the usual 8 by 8 game on the dark squares: tap a piece
  to pick it up (dots show where it may go), then a dot; jumps are forced,
  a jump that can go on must (the piece stays up), and a piece reaching the
  far row is crowned and can then go both ways. X and blue go first.
  - Each board sits on a cream mat whose outline is the colour of the side
    to play (blue for X and blue, orange for O and orange, gold when the
    game is over). When a game ends its line glows (the three marks, the
    four discs, the winner's pieces), the winner is said in Randy's voice
    ("X wins!", "Blue wins!", "It's a tie!", or "You win!" and "I win!"
    against the computer; the computer's win has a soft note, not the
    child's fanfare) and a "Play again" button comes up on the board. The
    switch turned after a game ends does not change who it says won.
  - Beside each board are two round buttons: the computer switch (a robot,
    grey when off) and a reset button held for a second (a gold ring fills
    round it; a quick tap, a slide off or a palm does nothing; from the
    keyboard, Enter twice). The switch is each game's own; with it on the
    computer plays the second side (O, or orange) after a short pause, and
    plays kindly: it usually, not always, takes a win, blocks one and, at
    Four in a Row and Checkers, avoids handing the child one. With it off
    the child plays both sides. A tap lifted in the moment (0.3 s) after the
    computer moves is let go, as it was aimed at the board before the move.
  - Squares, columns and buttons are tapped as tiles are (a palm, a slide or
    a long press plays nothing). A square already taken, a full column or a
    checker that cannot move gives a soft low note and a little shake (the
    full column's discs; the checkers that can move hop). The computer's
    checker jumping on shows no dots, as it is not the child's to move.
  - Saved on the device (`animal-sounds-boards-v1`) move by move, with each
    game's switch; every game is replayed through its rules when loaded, and
    one that does not check out starts afresh on its own. Leaving the tab or
    a dim stops the computer's turn; it moves on return. A Checkers save may
    be as long as the longest game the rules allow (15,552 steps).
  - The rules are in `tictactoe-game.js`, `four-game.js` and
    `checkers-game.js`, where the boards go in `board-layout.js` (it tries a
    few arrangements and keeps the one with the biggest checkers squares and
    Four in a Row holes, which share a size; Tic-Tac-Toe takes what is left,
    its squares no smaller, all 6 px in from the play area's edge so each
    board's 4 px outline shows in full, clear of the grip band painted over
    the edges), all node-tested, and the tab in `board-games.js`. Four in a
    Row's feet stand on its mat, in from its rounded corners, so the outline
    never cuts them.
    Every square and button is made once; moves animate only by transform
    and opacity, and nothing runs between moves. On the kiosk the squares
    are about 43 px; on a phone held upright they are about 29 px, as all
    three boards share the screen. The lines are recorded with
    `../ChannelKnowledgeBase/.venv/bin/python scripts/build-board-voice.py`
    (into `audio/boards/`; "You win!" and "I win!" are the RPS recordings).
- The Puzzle tab stays in portrait when the device turns. It requests a native
  orientation lock where supported, and counter-rotates its play surface in
  kiosk WebViews that reject the lock. Piece sizes and completed slots stay
  intact; rotating during a drag releases the piece safely. Returning to Sounds
  restores the browser's normal orientation.
- Touch input is arbitrated one intentional pointer at a time. Animal taps must
  be brief, stationary fingertip-sized contacts; simultaneous candidates are
  considered together for 90 ms and only the best candidate is committed.
  Long holds, broad contacts (when the WebView reports contact geometry),
  canceled pointers, and every non-winning contact are ignored. Mouse,
  keyboard, and assistive-technology activation continue to use native clicks.
- Every page has a 48 px grip band along all four screen edges (`--safe-edge`
  in `style.css`). Touches that start there do nothing: no taps, puzzle drags,
  page swipes, or waking the dimmed screen. Page content is inset to stay clear
  of it, scrolling tiles pass beneath it, loose puzzle pieces are kept out of
  it, and the video's hold-to-close button sits inside it. The puzzle board may
  reach under it, because the board takes no touches and pieces seat by their
  own center. A hand resting in the
  band does not stop the other hand from tapping or scrolling.
- Playback uses the official YouTube IFrame API. An invisible "tap shield"
  covers the video so little fingers can't pause it, open related videos, or
  click through to YouTube.
- Only the active tab is laid out and painted; hidden tabs retain their small
  game state, so unfinished puzzles survive tab switches. The first puzzle is
  built only when opened. Dragging starts after 4 CSS pixels of movement, and
  all fingers share one animation-frame update using compositor transforms.
- Puzzle pieces are cheap to draw on the tablet's weak GPU. Each piece's
  picture is clipped to the piece's own box. On opening a round, the app
  prepares nine canvas images of the cut pieces with a small baked shadow,
  capped at twice their displayed resolution. Carrying moves one cached image
  with a transform; it does not redraw SVG masks or apply blur filters. The
  lift is laid out larger rather than scaled. Preparation is spread across
  tasks; a very early pickup uses its SVG immediately, then switches to the
  bitmap without interrupting the drag. If preparation fails, SVG dragging
  still works. Only this round's pieces retain their images. Seated pieces
  keep their SVG artwork so neighbors join without gaps. The carried copy also
  slides the last bit into place, so the seated piece never gets a layer of
  its own.
- Tile images load lazily and decode asynchronously. YouTube loads on the
  first animal tap and reuses the player for consecutive Sounds selections.
  Changing tabs, dimming for idle, reaching a screen-time limit, or hiding the
  browser destroys the player iframe and releases cached recordings. While a
  tab is active, its voice cache holds at most four recordings.
- The video auto-returns to the grid when it ends, errors, or never starts
  (watchdog timeout).
- Each video plays once. Looping is explicitly disabled, and the app also
  checks playback progress in case YouTube misses the end event or restarts a
  short. A fixed timeout allows the clip's duration plus 30 seconds for
  buffering. An absolute four-minute maximum also covers unavailable metadata.
- Parent escape hatch: **hold the ✕ in the top-right corner for about 1.2
  seconds** (`HOLD_MS` in app.js) while a video is playing. Quick taps do
  nothing.
- Screen time is limited to **15 active minutes per session** and **one active
  hour per local calendar day**. Each session break lasts **three hours**;
  after the fourth session reaches the daily hour, it stays locked until
  tomorrow. Usage and the current lock persist across page reloads, FreeKiosk
  restarts, and device restarts. Hidden tabs do not count toward usage.
- Hidden admin reset: put **one finger on the Animal Sounds title** (top
  left) and **another on the Today clock** (top right), and **hold both for
  30 seconds** (`RESET_HOLD_MS` in app.js). It clears today's usage, session
  usage, break count, and lock, saves the reset, and wakes the app. It works
  on every tab, on the dimmed screen, and on the break screen ("Time for a
  break!" or "All done for today!"), which keeps the title and the clock in
  sight. While both fingers are down a small "Reset in 30" counts down
  between them (the number alone on a phone). On the dimmed screen and over
  a video the clock is faint or covered, but its spot still works.
  - Each finger may rest anywhere on its word or up to 16 px beside it,
    within the grip band, where touches do nothing else. Two fingers on the
    same word do not count. On a sideways tablet the Puzzle tab turns the
    whole page, so there the two words run along one short edge.
  - Only those two fingers may be on the screen. A third touch anywhere stops
    the count, and it starts again from 30 once that touch lifts. Lifting a
    finger, sliding one off its spot, turning the tablet or leaving the app
    also stops it; put both fingers down again to start over.
  - The page does not update itself. A tablet that loaded the page before a
    change keeps the old one, break screen included, until FreeKiosk reloads
    it or the tablet restarts. The break screen of this version shows the
    Today clock in its top right corner.
  - Taps do nothing, however many. The reset used to be 17 taps on the title
    or in the break screen's corner, which a kiosk app counting taps for its
    own settings screen also saw; a hold ends as two touches far apart.
- Screen time starts only after an animal-tile tap, a moved puzzle piece, a
  carried letter, play in the fish tank (a tap, a lead, Feed or Change
  water), play in the house (a carry, a tap that picks or puts a thing,
  or a room tile), or play with a pet (a tap, a stroke, a thrown ball, a
  lead or Feed; a long stroke keeps counting while the hand moves). After 45 seconds
  without any of these, the app dims and pauses the clock. The next tap only
  wakes the app; a following tile tap, puzzle move or tank play resumes
  counting. Watching the fish swim does not count.
  The whole wake gesture is consumed, including extra fingers, swipes, and
  delayed clicks, so it cannot activate controls behind the dimming layer.
  A finger whose release never reached the page (the tablet's WebView can
  lose one) does not keep the gesture going: the guard lets go of touches
  once no finger is left on the screen, and of every finger when the app
  dims. Before, one lost release made the waking tap swallow every later tap
  and press on the pages (Feed, a board's reset) until the app restarted,
  while the tabs, which read touch events, still worked.
  Swipes, wake taps, close controls, and passive video playback do not count.
- The header's **Today** timer shows the accumulated active time for the local
  calendar day, including the current active second and excluding dimmed or
  locked time.
- Ad-free playback relies on a YouTube Premium account being signed in once
  in the kiosk browser (see step 6 below). Embedded players honor the
  viewer's Premium session.

## Editing the animals

The tiles are defined in `animals.json`; each entry looks like

```json
{ "name": "Horse", "videoId": "erYhEM4qLpU", "image": "images/horse.svg" }
```

**The entry format, image/voice-clip pipeline, and deploy steps are all in
[ADDING_ANIMALS.md](ADDING_ANIMALS.md)** — that's the canonical guide.
`scripts/refresh-playlist.sh` diffs the playlist against `animals.json` and
checks every animal has its voice clip.

## Tablet setup: full kiosk lockdown (Tab A7 Lite, Android 14)

Plan A uses **FreeKiosk** (free, open-source, MIT). If it misbehaves on this
tablet, Plan B is **Fully Kiosk Browser** (€7.90 one-time) — the steps are
nearly identical; differences are noted inline. Neither requires root.

### 1. Prep the tablet

1. Settings → Software update — install the latest updates.
2. **Remove every account**: Settings → Accounts and backup → Manage
   accounts → remove each one (Google, Samsung, …). Device-owner
   provisioning refuses to run if any account exists. (Removing the
   account does not delete it — you can re-add it any time.)
3. Settings → Lock screen → Screen lock type → **None** (so waking the
   tablet lands straight back in the app).
4. Enable Developer options: Settings → About tablet → Software
   information → tap **Build number** 7 times. Then Settings → Developer
   options → enable **USB debugging**.
5. Optional but recommended: Settings → Display → Screen timeout → 30
   minutes (or "Keep screen on while charging" in Developer options if it
   will live on a charger).

### 2. Sideload the kiosk app from your Mac

Install adb if needed: `brew install android-platform-tools`

- **FreeKiosk**: download the latest APK from
  <https://github.com/RushB-fr/freekiosk/releases>
- **Fully Kiosk**: download the APK from <https://www.fully-kiosk.com>

Connect the tablet by USB, accept the debugging prompt on screen, then:

```bash
adb install path/to/freekiosk.apk
```

(Sideloading avoids re-adding a Google account just for the Play Store.)

### 3. Make it device owner (true lockdown, no root)

```bash
# FreeKiosk:
adb shell dpm set-device-owner com.freekiosk/.DeviceAdminReceiver

# Fully Kiosk (Plan B):
adb shell dpm set-device-owner de.ozerov.fully/.DeviceOwnerReceiver
```

If it complains about accounts, an account still exists — see step 1.2.
Device-owner mode is what disables the status bar, home/recents buttons,
and edge swipes for real (Android "Lock Task Mode").

To undo later: remove device owner from the kiosk app's own settings, or
factory-reset the tablet.

### 4. Configure the kiosk

As configured on Randy's tablet (July 2026), in FreeKiosk's settings
(GENERAL and SECURITY tabs):

- **Start URL**: `https://animal-sounds-beta.vercel.app` (GENERAL).
- **PIN**: set a unique six-digit PIN (do not leave the default `1234`).
- SECURITY: **Enable Lock Mode** ON, **Launch on Boot** ON.
- **Return to Settings** decides what opens FreeKiosk's PIN screen. FreeKiosk
  counts these taps itself, outside the page, so nothing in this app can stop
  them; only this setting can.
  - Do not use **Tap Anywhere** (FreeKiosk's default: 5 taps within 80 px of
    each other in 1.5 seconds). A child tapping one tile or one fish button
    over and over opens the PIN screen.
  - Best, on FreeKiosk 2.1.0-beta.4 or later: **Corner Taps**. Two taps in the
    top-left corner, then two in the bottom-right corner, within 3 seconds,
    with nothing drawn on screen. Tapping one place never opens it.
  - On older versions: **Fixed Corner**, bottom right, with the return
    indicator hidden, and **10 taps within 3 seconds**. That is an invisible
    50 px button, 20 px in from the corner's two edges. Pick numbers an adult
    can manage (15 taps in 1.5 seconds is not one of them).
  - Either way the PIN is still asked for. The app's own reset hold is two
    touches at the top of the screen: at most one tap in the top-left
    corner, never the four in order that Corner Taps needs, and nowhere near
    a bottom-right button. Do not put the Fixed Corner button in a top
    corner, where it would cover part of a reset spot.
  - Over USB, with the tablet's PIN in place of `000000`:
    `adb shell am start -n com.freekiosk/.MainActivity --es pin "000000" --es return_mode "corner_sequence"`
    (or `--es return_mode "button" --es return_button_position "bottom-right"
    --ei return_tap_count 10 --ei return_tap_timeout 3000`). FreeKiosk
    restarts to apply it. Versions 1.2.19 to 2.0.0-beta.1 ignore these keys.
- Disable the volume-button return shortcut unless it is specifically needed
  for maintenance.
- Left OFF (deliberately): Block Power Menu and Show System Info Bar — the
  app warns both interact with audio muting on Samsung/OneUI; audio
  confirmed working with this combination.
- "Appear on top" permission granted via
  `adb shell appops set com.freekiosk SYSTEM_ALERT_WINDOW allow`.

### 5. Buy the license (Plan B only)

Fully Kiosk needs the PLUS license (€7.90 one-time per device) to remove
the watermark and unlock the full lockdown settings. FreeKiosk is free.

### 6. Sign into YouTube Premium (kills ads in the videos)

In the kiosk app's browser, temporarily set the Start URL to
`https://youtube.com`, sign in with the Premium account, then set the
Start URL back to the app. The session cookie persists and embedded
videos play ad-free.

If Google shows *"This browser or app may not be secure"*: in the kiosk
settings, temporarily change the user agent to a desktop Chrome user
agent, sign in, then revert it.

If ads ever reappear (session expired after weeks/months), repeat this
step.

### 7. Escape-proofing checklist

Test with the kiosk locked:

- [ ] Swipe from every edge — nothing should appear.
- [ ] Volume buttons — disabled (videos can be loud; set a volume first).
- [ ] Power button tap — screen sleeps; tapping again wakes straight into
      the app (no lock screen).
- [ ] Long-press power — Samsung may still show the Power off menu; if the
      tablet gets powered off, the kiosk auto-relaunches on boot (verified:
      after a reboot the tablet comes back locked into the app).
- [ ] In-app: tap the video repeatedly — it must not pause or navigate.
- [ ] In-app: quick-tap the ✕ — nothing; hold it ~1.2 s — back to the grid.
- [ ] Hold one finger on the screen, then tap several different animal tiles
      with another finger — each new tile tap must still open its video.
- [ ] Rest a palm or belly on one or more tiles, lift it, and verify no animal
      opens; while it remains down, tap an animal with one fingertip and verify
      only that animal opens.
- [ ] Rest one or more fingers on puzzle pieces, then drag a different piece;
      the moving finger must own the piece and the resting contacts must do
      nothing when lifted.
- [ ] Drag two puzzle pieces at once with two fingers; each must follow its
      own finger, and lifting one must not drop the other.
- [ ] Carry a piece by one of its knobs and let go with the piece over its
      spot; it must slide in with a click and line up with its neighbors.
- [ ] Leave a piece on a slot it does not match; it must stay there, shake
      slightly, and fade out a faint red glow.
- [ ] Hold the tablet with thumbs on the screen edges on every tab; nothing
      should tap, drag, or scroll, and the other hand should still tap and
      scroll normally.
- [ ] Start an upward swipe on an animal tile — the grid must scroll instead
      of opening that tile.
- [ ] Tap **Pets**, then **Puppy**, then **Learn**, then **Pets** again —
      the puppy comes back, and the green and pink shelves swap.
- [ ] On **Puppy**, **Turtle** and **Kittens**, tap, stroke and lead each
      animal, throw the ball and press **Feed**: each answers at once, with
      its sound, and nothing stutters.
- [ ] On **Puppy**, pull it up and drop it on the dog house, tap its face to
      let it out, then tap the house to send it back in and watch it yawn
      and fall asleep. Rub it out on the grass: it still rolls over.
- [ ] On **Horse**, feed a carrot, brush the coat, tap the trough and watch
      three sips. Cover and scoop a pile. Tap **Ride**, collect five stars
      for a rainbow, then tap **Done** and check the best score on the saddle.
      Tap **Sleep**, watch it lie down, then tap the horse to wake it.
- [ ] On **Barn**, splash both pigs, shear the sheep and tap **Rain**.
      Drag the animals to the barn, including an upward pull on the sheep.
      Tap a window to let one out. Bring all six in and tap the sunny
      doorway to bring them back out.
      With the cow at its window, tap **Hay**. With all six in, drag hay from
      the bales to the cow, then drop some on the floor: it goes back.
      Start **Old MacDonald**, tap an animal, then **Next**. Check the
      new verse, leave during the song and listen for silence.
- [ ] On **Kittens**, drag the ball of yarn about, over the bed and down in
      front of it, then let go; pick it up again by the end of its string
      and dangle it over the kittens; press **Yarn** and play **Peekaboo** — the
      kittens leap over the bed's rim and into the baskets and never show
      through either.
- [ ] Tap one tile, one tab, one fish button and one Feed button ten times
      each, fast —
      FreeKiosk's PIN screen must not open; only its hidden corner gesture
      should open it.
- [ ] On the break screen, hold the title and the Today clock for 30 seconds
      with one finger each — the countdown runs and the app unlocks, and
      FreeKiosk's PIN screen does not open.

## Speed on the tablet

Switching tabs should feel instant on the kiosk's Galaxy Tab A7 Lite. What
keeps it so:

- Grid and Words pictures are small WebP bitmaps baked from the SVGs, in
  `images/tiles/` (`app.js` `tilePicture`): longest side 288 px, or 640 px
  (`@2x`) on screens denser than 1.5x. Chrome draws an SVG picture afresh
  every time its tab is shown again, which was most of a grid's switch on
  the tablet; a bitmap it has decoded is only copied. The SVGs stay the
  source and are still used everywhere else. After adding or changing a
  picture, run
  `PLAYWRIGHT_MODULE=/path/to/node_modules/playwright node scripts/build-tile-pictures.cjs`
  (it renders with Chrome itself); `tests/tile-pictures.test.js` fails on a
  missing or left-over bitmap. A missing bitmap falls back to the SVG.
- The graphics chip builds its drawing programs the first time it meets each
  kind of drawing, which made the first opening of Words take three seconds
  and House about one. While the dim shows (as the app starts, or the next
  time it dims, never during play), Words and House each draw a little of
  what they will show, off screen, in idle moments (`warmUpBoards` in
  `app.js`, `warmUp` in `word-board.js` and `house-board.js`); House also
  keeps that room's things.
- Pets draw their steady motions about twenty times a second, and their
  recordings load just after startup.

To measure on a device, two scripts run inside the page (inject them with
the device harness, or a desktop Chrome through Playwright):

- `tests/device-perf.js` surveys frame rates on every tab
  (`window.devicePerf`).
- `tests/device-switch.js` times tab switches as a child feels them, from a
  real tap's lift to the frame showing the new page (Event Timing, the
  measure behind INP; synthetic clicks are not timed). The harness taps
  real touches where `deviceSwitch.spot(i)` says, waits `deviceSwitch.waitMs`,
  and reads `deviceSwitch.results()`: two rounds over all tabs, first
  visits and then the same taps again. The file's header has the steps.

On a desktop, Chrome with `--use-angle=swiftshader --enable-unsafe-swiftshader`
at 602x1007 CSS px, device scale 1.33125 and CPU throttling 6x stands in
for the tablet roughly (its graphics are about twice as fast as the
tablet's for Words).

## Black box for locked buttons

On the tablet the buttons on the pages have locked up (Feed, a board's
reset, the tiles) while the tabs kept working, until a restart. FreeKiosk's
WebView cannot be inspected, so the page records what reaches it and sends
reports home (`kiosk-log.js`, loaded first). It never stops or changes an
event, and every part of it is wrapped so a fault in it cannot break the
app. It records:

- Every pointer, touch and click as it arrives (not moves, which are only
  counted), with where it landed, the contact's size, how old the event
  was, and the wake guard's state (`wakingGesture`, how many pointers it
  thinks are down). A second listener notes whether the event got through:
  the wake guard is the only thing that stops events, so a pointerdown that
  never reaches the window again was swallowed by it. For touch pointers
  it also notes whether `app.js` followed the tap and queued it to play.
- The dim, the break screen, the video, page changes, the page hidden or
  shown, focus, resizes, errors, and each `commitBestTileTap` and `play`
  call.
- Suspected locks, each sent at once: three lone taps in half a minute
  whose pointerdowns were swallowed with the screen awake (the old lock),
  three lone touches that bring no pointer events at all (the browser has
  stopped sending them, which the tabs, reading touch events, would not
  notice), and a touch held down over a minute.

The last 300 events are saved in localStorage every ten seconds and when the
page hides, so after a restart the boot report carries the session before
it. Reports go to `api/diag` (`api/diag.js`) when the page boots, on a
suspected lock or an error (each kind at most every two minutes and four
times a session; another site's script errors, which carry no details, are
only noted), and when the app dims or the screen goes off if something was
touched since the last one. They are kept in the shared Upstash store under
`animal-sounds:diag:v1:` (the project's `KV_REST_API_*` variables): per
device, the newest 25 alerts and 25 routine reports, for 30 days, at most
eight devices and 96 KB a report. Each report says whether the page has the
lost-touch fix (`markers.lostTouchFix`) and which deployment answered its
first report (`shaAtBoot`).

To read them:

```sh
vercel env pull .env.diag --environment=production   # once; .env* is not committed
node scripts/read-diag.mjs                    # every device and its newest reports
node scripts/read-diag.mjs <device> --alerts  # its alerts as timelines
node scripts/read-diag.mjs <device> --json    # the raw reports
```

The timelines mark swallowed pointerdowns (`SWALLOWED`) and lone touches
without pointer events (`NO POINTER EVENTS`). `--delete <device>` forgets a
device. Automated browsers (`navigator.webdriver`) record but never send
unless localStorage `animal-sounds-kiosk-log-send` is `1`, so the test suites
and production checks create no devices.

## Local development

Run the touch-input and playback regression checks with `node --test tests/*.test.js`.

For the kiosk lifecycle and touch-intent checks, reload the local site and
run the following in the browser console (the first suite expects a fresh
page):

```js
for (const file of ["browser-kiosk-performance", "browser-touch-intent"]) {
  const result = await (0, eval)(await (await fetch(`tests/${file}.js`)).text());
  console.table(result.results);
  console.assert(result.passed, `${file} failed`);
}
location.reload(); // restore real media APIs after the test doubles
```

They verify the small drag threshold, frame scheduling, tab-state
preservation, palm rejection, bounded audio caching, and video
startup/teardown races using synthetic contacts and fake media. These checks
and desktop CPU throttling do not establish physical FreeKiosk latency or real
YouTube playback, so also check on the Tab A7 Lite in FreeKiosk: cold startup,
tab switching, a short drag with another finger resting on the screen, and
dragging again after returning from a video.

Run `node tests/browser-screen-time.cjs` against the local server below, or
pass a deployed URL, to check that usage and locks survive reloads and fresh
WebView sessions. It also checks the admin reset with real touches: one whole
30-second hold timed against the clock, then holds cut short by a lifted
finger, a third finger, a finger sliding off its spot, a hidden app and a
turned screen; fingers that wander on the break screen without the browser
taking them for a pan or pinch; fingers on the wrong spots and 17 taps
anywhere, which do nothing; the locked and dimmed screens, play with no break showing, a
sideways tablet and two phone sizes, saved resets, and the local calendar-day
reset.
`PLAYWRIGHT_MODULE` selects an existing Playwright installation and
`BROWSER_EXECUTABLE_PATH` can select an older Chromium binary.

With Playwright and Chrome available, run `node tests/browser-orientation.cjs`
against the local server below, or pass a deployed URL as its first argument.
`PLAYWRIGHT_MODULE` can point to an existing Playwright installation. This
checks both landscape directions, loose-piece dragging, rotation during a
drag, puzzle completion, return navigation, and the touch-input checks.
Run `node tests/browser-wake.cjs` with the same setup to check that dim-screen
taps, multi-touch, swipes, and delayed clicks only wake the app, while the next
gesture works normally. It also loses a finger's release on purpose (before
the dim, during the waking tap, and one the browser still counts as down
through the dim) and checks that the tap after waking works each time, and
that a held mouse button still holds its waking gesture. Four faults planted
one at a time (the app as it was, each of the two releases left out, and a
mouse button let go with the touches) are each caught.
Run `node tests/browser-kiosk-log.cjs` with the same setup to check the black
box with the endpoint stubbed: an ordinary tap's record (pointerdown,
touchstart, pointerup, touchend, the commit and the play, each marked as
delivered), a lock of the old kind (taps swallowed with the screen awake),
touches with no pointer events, a touch held over a minute, errors and
rejections (another site's detail-less errors only noted), the dim's
report only after a touch, a failing endpoint costing nothing, the session
before a reload sent with the next boot, reports trimmed oldest first, and an
automated browser sending nothing unless asked. `node --test
tests/diag-api.test.js` checks the endpoint with the store stubbed. Eighteen
faults planted one at a time in `kiosk-log.js` are each caught.
Run `node tests/browser-covers.cjs` with the same setup to check that the break
screen and the dim cover every page, on a tablet and a sideways phone. Each
page is photographed under each cover twice, once with the page hidden: under
the break screen nothing may change, and under the dim only what shows through
its 18%. The pets' drawn animals once showed over the break screen, as their
canvases stack hundreds high; without `isolation: isolate` on `.pet-screen`
the check fails on the turtle, puppy and kittens.
Run `node tests/browser-jigsaw.cjs` with the same setup to check that only a
piece's shape can be grabbed, that a piece carried by a knob seats by its
center and slides home, and that a finished puzzle shows no backdrop through
its cuts. The gap check first proves it can see a piece moved 6 px. It also
logs every recording's play, pause and end to check that the animal's name
plays once after the chime, in full, with no browser-speech fallback. Set
`VIEWPORT=412x800` to run it at phone size, and `PUZZLE=robot` (or `animal`,
`dinosaur`, `food`, or one picture such as `PUZZLE="robot:Robot Dog"`) to play
that kind.
Run `node tests/browser-puzzle-layout.cjs` with the same setup to check the
puzzle on three phone sizes, a sideways phone, and the tablet: the groups and
the Games shelf each in one row with no tab clipped,
a board spanning the screen less 8 px (on a short phone, narrower only as far as
keeps tray pieces at 48 px), tray pieces clear of the grip band, and
pieces that grow when picked up and shrink back where they are put down. It
also plays twelve rounds to check that kinds take turns, each on its own
backdrop, and that every picture and recording loads.
Run `node tests/browser-words.cjs` with the same setup to play the Words tab
with real touches: the board and letters on five phone and tablet layouts
(the groups and the Learn shelf each in one row, no label wrapped under its
picture, the picture and word on
the board, letters on the table and clear of the grip band, the right number
of extras and none from the word, the word's letters scrambled), two whole
words spelled on the tablet and the phone (each letter lifted and kept under
the finger, a click per letter with that letter's name said with it and to
its end, done with the extras still loose, one chime only after the last
name has finished, the word's recording once after the chime and in full,
the next word 3.4 s after the chime with its own extras, short and long
words taking turns), a wrong recess
and an extra letter on a recess (shake, soft note, back to the table), letters
let go on the board and on the table, pushing and knocking letters against the
table's side, a thrown letter, two fingers at once and a third that cannot
take a carried letter, a palm, the grip band (no pickup from it, and a letter
let go there glides back rather than jumping), two letters seated at once with
two fingers (both named in full, one after the other), and leaving, dimming and hiding
mid-carry. A minute-long carry must not dim the screen, while a still finger
must. On a short sideways table, a letter let go on the board above another
must step aside and settle within 3 s with at most three knocks; turning the
screen as the last letter seats must still click, chime and bring a new word;
and a resting finger must not carry a letter knocked out from under it. A
letter gliding back from the band can be caught. On four very short screens
(down to 640×280) the letters must lie on the table, clear of the band, and
come to rest without a sound, and a trembling finger pressing a letter against
another at the table's side must not make it rattle. Every frame, no loose
letter may leave the table and no seated letter its recess.
`ONLY=layout,spell` runs some parts.
Run `node tests/browser-words-paint.cjs` to count the tab's drawing in a
trace: a carried letter has its own layer that only translates and is not
redrawn, nothing else is redrawn while letters are carried and pushed, no
canvas is painted during play, and frame callbacks stay small with the CPU
slowed six times. Each check is first shown its fault (letters drawn into the
page, a scaled carry, the board redrawn, slow motion) and must flag it. The
header's Today timer is held still during the count; it redraws its strip
once a second on every tab.
Run `node tests/browser-house.cjs` to play the House tab with real touches,
keys and a mouse: every room and the map on six screens (down to 320 px and
both sideways, down to 568×320) with the groups and the Games shelf each in
one row, everything to pick up clear of the
grip band and the map button with 48 px grab areas, and nothing scrolling;
the first move (the block wiggles, the bin opens, the block floats 20 px
above the finger with its shadow at the finger, one home lit and kept lit
until the finger clearly leaves, a near drop snapping in and saving once);
wrong, full and floor drops easing back with no save and two misses bringing
a hint; tap-to-place, its cancels and taps that drift; keys (and focus kept
through a turn and the dim); two fingers carrying two things to their homes
at once, a carried thing that another finger cannot take, a resting finger
and a palm, and two toys let go together on a home with room for one; the grip band; a cancelled touch, turning, hiding, dimming and
leaving mid-carry; the carry basket's trip through the map to the kitchen and
laundry room, the mug's wash, the socks pairing and the sponge; the whole
house by taps alone with the sound off and again by keys alone, the cozy
house, the spare basket and the second mess; reloading mid-room with a full
basket, a muddled save and no storage; hint timing (6 s, and none while a
finger rests on the room); a long carry keeping the screen awake while a
still finger lets it dim; reduced motion; and the idle dim and break screen
covering the room's things (the room is its own stacking context, so the
things' z-indexes stay inside it); and the grown-ups' Hold (a palm, two
fingers, a short hold and an unanswered question do nothing); and a browser
from before `inert` (Chrome 101 and older, as the WebView 95 on Test Lab's
Pixel 6a), where the tab must still show; and every thing, basket and front
drawn into its own canvas at three sizes, and the map's room pictures, badges
and buttons at four, with nothing touching the canvas's edge (the carry
basket's handle and the map's washer and sofa were once cut off). For the old browser: pages are hidden and shown by the
`inert` attribute, not the property, since older browsers would keep the
attribute and the stylesheet hides inert pages. the timer and stars (no timing before the first thing, paused while the tab
is left, kept through a reload, 3, 2 and 1 stars at 5, 8 and 12 minutes over
the room and then in the hall with the time, a chime per star, and a new mess
untimed); each new mess scattering things anew and a reload keeping it; a room's
again button (a second's hold brings the living room's and the kitchen's
messes back, strays into the basket and the crumbs too, while a tap, a short
hold and a palm do nothing, keys need Enter twice, and no button in a
finished house), and it and every room's things clear of each other on every
screen;
`ONLY=layout,first` runs some parts;
screenshots are saved to a temporary folder named in the output.
Run `node tests/browser-house-paint.cjs` to count the House tab's drawing
in a trace, as for the Words tab: the carried thing has its own layer that
only translates and is not redrawn, nothing else is redrawn while it is
carried, no canvas is painted during the carry, and frame callbacks stay
small with the CPU slowed six times. Each check is first shown its fault
(the carried thing redrawn every frame, a scaled carry, part of the room
redrawn every frame, slow motion) and must flag it. CSS-animated faults are
not used: in headless Chrome they did not repaint every frame.
Run `node tests/browser-rps.cjs` to play the RPS tab with real touches. On
nine screens, from a 320 px phone to a sideways tablet, nothing scrolls, the
table and the three buttons are clear of the grip band and big enough to
touch, and in every pose a round puts the hands in (fists from rest to the
top of a shake; every pair of shapes pushed forward, hopping, at rest, drawn
back and shaking side to side; every 50 ms of each winner's action) both
hands stay on the table, apart (but for the action, where they meet), and
clear of the stars, the cups and the round's word; the hands are measured as
the capsules and box they are drawn from, mapped onto the screen, and a
rendered check shows every inked pixel is inside them; a cup or star caught
mid-pop does not change the hands' size. It plays a tie, rounds
each side wins, a game the child wins (cup counted and saved) and one the
app wins, and sees the app's hand show all three shapes; on the upright
kiosk and a sideways phone, plays each of the six ways to win and a tie and
checks the action: the open blades close on a paper finger, the rock is not
touching before the bonk, lands on the scissors and presses their bent
fingers, and the paper's colour covers the rock; three snips drop nine
scraps by the paper's fingers, the bonk's star is by both hands, the winner
is drawn over the loser and back at rest before the word, each action sound
is set for its moment, nothing is said or starred before the action ends,
how the round was won is set for the result and who won for 1.45 s after,
and a tie has none; follows each frame
of five rounds to check the fists land on each beat and are up between,
the first word is heard a beat less the lead after the tap and each one a
beat after the one before, each word's recording fits its beat (so none is
trimmed), every line ends when it was set to (the last round is tapped with
the audio asleep and slow to wake, as after another page), how a round was
won is heard in full and over before who won starts (every recording of
how is at least 150 ms shorter than the wait), the last line is over before
the next round can start, the shapes
change only as the hands open, and the hands only move; taps during a round or the cheer start nothing; a palm, a
slide and a long press choose nothing while a thumb on the grip band does
not block a tap; leaving or dimming before the hands open calls the round
off and silences it, after it counts and shows its star (and during the
action leaves no scraps, star or hand still acting), and during the
cheer the next game is ready on return, with nothing popping again; the
games won survive a reload, and a save with bad numbers or one that is not a
save starts at nothing; reduced motion keeps the hands still, skips the
action and stops the buttons' breathing and the pops; and no frames run
between rounds. `ONLY=layout,play,act,beat,busy,fingers,leave,save,
motion,paint` runs some parts. The action was shown fifteen planted faults
(no action, the wrong hand acting, scissors, rock or paper falling short,
scissors that never bend, the loser drawn on top or stacked instead, the
word before the action, no action sounds, scraps or star far from the hit,
the winner still out at the word, leaving mid-action leaving it going,
reduced motion still acting) and caught them all. The layout also sizes the
hands for the action's poses, but on every screen from 280 to 1400 px each
way that never changes their size (the poses of a round already bind), so
leaving it out is not a fault any check can see; it guards a longer reach
later. Each other part was shown a planted fault (a star
missing after leaving, a shape showing early, the shake or the words off the
beat, taps let through mid-round, frames that never stop, reduced motion
ignored, the corner sizing removed, plain clicks instead of tile taps, no
save, the word's gap removed, sounds left playing, a tie counted, sounds set
without waiting for the audio to wake, a cup measured mid-pop, a pop left to
play again, the reduced-motion rules removed, a word trimmed) and caught it.
What is said after a round was shown six more (how it was won not said, who
won said over it, the loser's way said, too short a wait before who won,
the next round ready before who won is said, how said for a tie) and
caught each.
`node --test tests/*.test.js` includes the RPS rules
(`tests/rps-game.test.js`: each shape's wins, losses and ties, the app's
shape even and always one of the three, best of three with ties not
counting, games won adding up, saves trusted only as far as they check out,
a recording for every line, a line for how each shape wins naming both
shapes and leaving who won to the next line, every shape drawn with no broken numbers, the
fists down on each beat and up between, each shape's pieces holding
every line it draws, and each action starting and ending at rest, reaching
across the gap and no further than a hand, snipping, bonking, pressing and
wrapping when it should).
Run `node tests/browser-boards.cjs` to play the Boards tab with real
touches. On nine screens the three boards all show, nothing scrolls,
no board, outline or button overlaps another, and every square, column,
button and board outline is clear of the grip band, the buttons big enough
and every square and button what a finger at its middle touches; as drawn,
each board's outline shows along all four sides (read from a screenshot, so
anything painted over it fails), and Four in a Row's feet, stroke and all,
stand inside its mat's rounded corners; turning a phone places the boards
again. It plays
each game by taps to a win and hears it said, with "Play again"; a taken
square, a full column and a checker that cannot move play nothing; a double
jump keeps the piece up; the games never touch each other. Each game's
computer switch is its own, the computer plays after its pause, taps on its
turn do nothing, and "I win!" and "You win!" are said. The reset button
resets one game after a second's hold, keeping its switch and the other
games, while a quick tap, a slide off or a palm does nothing, a fingertip
that flattens as it is held still resets while a palm grown mid-hold lets
go, and Enter twice resets from the keyboard; a palm, a slide or a long press on a square
plays nothing and a thumb on the grip band does not block a tap; leaving or
dimming stops the computer's turn until return; every game and switch
survives a reload and a broken game in a save starts afresh alone; reduced
motion stills every move; and moves animate only transform and opacity, with
no animation or frame between moves. `ONLY=layout,play,cpu,reset,fingers,
leave,save,motion,paint` runs some parts. Each part was shown a planted
fault (plain clicks instead of tile taps, no save, the computer moving
while away, a reset on a quick tap, reduced motion ignored, the buttons over
the board, one switch for every game, an animation left running, a slide
animating `left`, the computer's win said as "O wins", a jump that goes on
dropping the piece, taps let through on the computer's turn, a broken game
spoiling the whole save, the turn outline never changing, the robot tapped
after a win cancelling "Play again" or changing who won, a full column
shaking its invisible button, the computer's win cheered, a tap right after
the computer's move played, dots for the computer's jump, a flattening
finger letting go of the reset) and caught it. The layout part was also
shown no room for the outline, the grip band widened over an outline, the
feet out at the corners, the feet down to the edge and no outline, and
caught each.
`node --test tests/*.test.js` includes the board games' rules
(`tests/board-games.test.js`: Tic-Tac-Toe's lines, ties and turns; Four in
a Row's drops, lines in all four directions, full columns and a full frame
tied; Checkers' opening, forced and chained jumps, crowning ending a turn,
kings, a side with no step losing and a long quiet game tied; each
computer always playing a legal move, mostly taking wins and blocks but not
always; saves replayed and only trusted as far as they check out; the three
boards laid out apart, on the screen, their outlines in full and with
their buttons over many screen sizes; and a recording for every line).
`node --test tests/*.test.js` includes the house's rules
(`tests/house-game.test.js`: the rooms and their things, every thing having
a home, every stage and mess keeping things apart, on the floor and clear of
furniture, the bin's lid, the baskets and the map button, the block beside
the bin and two toys by the rug, for both hand-placed messes and 400
scattered ones on both stages; each thing starting in many places over 40
messes, the same mess coming back from its saved number, and bad numbers
rejected; full homes, the strays and the carry basket, a room's mess brought back
(own things to their spots, strays into the basket, crumbs, not in a
finished house, the spare basket staying put), the
mug's wash, nesting, stacking and pairing, the sponge, forty random orders of
play all finishing the house, the second mess and the spare basket, saves
coming back exactly and twenty-five kinds of muddled save rejected).
`node --test tests/*.test.js` includes the word game's rules
(`tests/word-game.test.js`: which names are words, short and long words
taking turns, the extra letters (how many, none from the word, none twice,
every other letter turning up), every word laid out on five screens with its
widest possible extras and its letters on the
table and apart, a table at least two letters tall, scrambled starts,
pushing, sliding to rest on the table, the glide back from the board, a
letter landing on another stepping aside with a single knock, no rattle while
letters stay pressed together (still or under a trembling finger), short
screens down to 568×180 keeping a table a letter tall whose letters rest
quietly, a letter resting on the bottom of a table shorter than itself,
plastic sides clear of the bottom band, starting rows that fit at every
screen width whatever the scramble, a thin letter flicked fast pushing rather
than passing through, a held letter never pushing harder than a throw however
short the frame, which recess a letter seats in, and a recording for every
letter's name), the fish's
care rules
(`tests/goldfish.test.js`), the rings game's rules (`tests/fish-rings.test.js`:
time per ring, ring size, placement and passing through), and what it says
(`tests/fish-talk.test.js`: every
line recorded, age wording, lines that follow its state, no line twice in a
row over 3000 random taps), the play pets' care (`tests/pet-care.test.js`:
a new pet hungry first, each need at its own pace, a puppy muddy within the
hour and wanting a bath after six, one shown at a time in
order with what helps, growth only with care and about 90% by its time, a
clock set back, a year's catch-up at most, saves coming back exactly and bad
ones starting afresh; the puppy's poops every hour and a half piling up to
eight while away, the same in small steps as in one, one 40 s after a meal
but not after a recent poop and never two at once, three to a scooper, the
yard clean only with none left, and odd saved poops mended) and what they
say (`tests/pet-talk.test.js`: every line recorded, age wording, needs every
other tap, poop to scoop, poop in the scooper and a clean yard talked about,
no line twice in a row over 3000 random taps per pet). It also includes the cut geometry: shared cuts, flat
borders, knob size, and that every knob's head is wider than its neck. It also
sweeps the layout solver across screen sizes, and checks the puzzle deck and
that every puzzle picture has its art and name recording.
Run `node tests/browser-multitouch.cjs` with the same setup to drag two pieces
at once with real touch input in portrait and landscape, lift one finger while
the other keeps dragging, and measure the wrong-slot shake and glow frame by
frame.
Run `node tests/browser-puzzle-pickup.cjs` to check pickup with both normal
SVG touch targets and those targets disabled to simulate missed SVG hits.
It checks the drag threshold, canceled contacts, re-picking up a
dropped piece, and completing all nine pieces. `BROWSER_EXECUTABLE_PATH` can
point to an older Chromium binary; `VIEWPORT=412x800` checks phone sizing.
Run `node tests/browser-puzzle-rendering.cjs` to check prepared, delayed, and
unavailable carry images with real touch input. Prepared copies have no live
SVG or filters, moving them does not redraw their canvases, and the newest
touch position reaches the displayed piece. It also checks all four picture
kinds and bounded image dimensions. `BROWSER_EXECUTABLE_PATH` selects an older
Chromium for these checks too.
Run `node tests/browser-tabs.cjs` with the same setup to check the Learn,
Games and Pets groups with real taps: each group's button opens its first page, then
the page last shown in it; every page's tab opens it; only the chosen group
and page are pressed and only its shelf shows. On six screens, from a 320 px
phone to a sideways tablet, the groups share a row, the shelf another (one
row together on a sideways phone, two on its turned puzzle page), the chosen
group's tab runs into its shelf (over the shelf's edge, or on a sideways
phone into its left end, with the shelf between its group and the next) and
alone shares its colour, the chosen page's tab looks unlike the rest, labels sit
beside, under or hidden as expected, nothing is clipped or spills out of its
tab, each group's word sits in the middle of its button, and the header is
the same height for all three groups (and no taller than 106 px on a sideways
phone, where the House map's tiles are at their 48 px minimum). Tapping
Games or Puzzle on a finished puzzle leaves its celebration and name be, and
a sideways phone has its one row before the pictures load. With a second real
finger it also taps tabs while another finger rests on the grip band, rests
on a tile (which then plays nothing), carries a letter or a piece (put down),
or scrolls the grid, and checks that a palm or a long press on a tab does
nothing, one tap switches once, and a mouse click and Enter still work.
Run `node tests/browser-safe-area.cjs` with the same setup to check the grip
band on every page, the pets' included: edge taps, swipes, drags, and wake taps do nothing, while
tiles just inside it, a second hand's taps and scrolls, and puzzle drags still
work in both orientations.
Run `node tests/browser-puzzle-paint.cjs` with the same setup to check how much
drawing the puzzle asks of Chrome, counted in a trace rather than timed: a
carried bitmap's layer is at most 1.5 times the piece, it only translates,
has no live SVG or filters, is not repeatedly rasterized while carried, and a
seat redraws at most two screens' worth of tiles (the board and the tray, at
the drop and as it settles; a screen's worth is measured by repainting the
whole page, since Chrome's GPU raster tiles in screen-wide strips, not 256 px
squares). Each check is first shown the
fault it guards against (the whole picture under every piece, a scaled
carried layer, live SVG artwork, repeated board painting, a composited shadow)
and must flag it.
`PUZZLE=animal` (or another kind) picks the picture. Desktop
counts say nothing about the tablet's frame rate on their own; measure that on
the device.
Run `node tests/browser-goldfish.cjs` with the same setup to play the Fish tab
with real touches: a hungry new fish eats each sprinkle and refuses food once
full, keeps after one flake until it has it (food dropped right over it, and
food by a wall it is pinned against, are both eaten), leftovers cloud the
water until Change water appears, and every frame of
the water change keeps the fish under the water line. It checks the fish, ship
and water taps and their recordings: a hungry fish says it is hungry, a happy
one that it is happy, a second tap does not cut a line short, and each tap
after says something new. It plays the rings game: Rings starts it and the
other buttons step aside, the first ring shows where to tap, rings go
through by tap and by lead with time to spare and are counted aloud, a missed
ring ends the game on time with the score, best, star and voice, the best
is saved across reloads and kept by a lower score, leaving mid-game ends it
quietly, and a sick fish cannot play. It checks leading with a moving finger but not a
resting one, a lead that turns into a palm, a minute-long lead that must not
dim the screen, a mouse drag whose closing click is not a tap, a tap on a
fish that has swum on, saves across reloads, a fish that is hungry and cloudy
overnight, sick after four days, eating as soon as its water is changed and
well soon after, never asking for water while Change water is hidden, grown
with a fan tail after months and orange at every age, and that the tank, its
looping animations and its sounds stop when the tab changes (including to the
puzzle), dims, locks or hides. It also checks five phone and tablet layouts, buttons whose picture
and word fit inside them, and that the thought bubble stays in the water.
`ONLY=care,time` runs some parts.
Run `node tests/browser-goldfish-paint.cjs` to count the tank's drawing in a
trace while a grown fish chases flakes among bubbles in cloudy water, which
is then drained and refilled, and again through a rings game: no layer is
redrawn as things move, the fish's layer only translates, and the frame callbacks stay small with the CPU slowed
six times. Each check is first shown its fault
(movers painted into the page, the water redrawn, a scaled fish, slow frames).
On the Pixel 8 Pro the same scene ran at about 60 fps; the tablet's frame rate
is still unmeasured.
Run `ONLY=horse,horse-fit,horse-sleep,trail,layers node tests/browser-pets.cjs` for horse care,
two-step cleaning by button, tap or fork, a reload with a covered pile,
steering a ride by tap and drag, turning the screen mid-ride, saving the
best score, drinking at the trough and completing a five-star course.
The horse-sleep check puts it to bed by the button and by leaving it alone,
wakes it each way, and looks at it lying down on every screen.
The layers check covers the horse's muzzle and legs at the trough and all
five bites of cat food inside the bowl in both tablet orientations.
Run `ONLY=barn,stalls,song node tests/browser-pets.cjs` for the animals,
shearing by swipe or tap, carrying animals in and out, the full barn,
real verse playback, word timing, interruptions and replay.
Run `ONLY=hay node tests/browser-pets.cjs` for feeding the cow: hay tossed to
its window, dragged or tapped from the bales inside, dropped, lost and
interrupted, and the Hay button coming without moving the stage on every
screen.
Run `ONLY=winter node tests/browser-pets.cjs` for the snow in all six tabs with
nothing of Christmas in them. The next two switch `CHRISTMAS` on for
themselves, so what is put away keeps working.
Run `ONLY=festive node tests/browser-pets.cjs` for Christmas: snow and a lit tree
in all six tabs, Santa's visits, his bells and his greeting on every screen,
and everything stopping when the tab is left.
Run `ONLY=gifts node tests/browser-pets.cjs` to unwrap every present under
every tree and empty the kittens' stockings on every screen: the toys and
their recordings, new presents and full stockings after a while, and animals
and games keeping their own touches.
Run `ONLY=doghouse node tests/browser-pets.cjs` for the puppy in and out of
its dog house by hand and by tap, falling asleep there, a rub and a wobbly tap that don't pick it
up, lost touches, everything that calls it out, and its doorway clear of the
game's button and the needs bubble on every screen.
Run `node tests/browser-pets.cjs` to play the Turtle, Puppy, Kittens, Horse and Barn tabs
with real touches: each scene fits phones down to 320 px, the tablet and both
sideways, clear of the grip band, with nothing scrolling; the puppy hops,
rolls over for a belly rub (quick tummy taps do not stack its panting),
fetches a thrown ball, eats its kibble, sniffs an empty bowl and whines
again after a Feed pressed mid-sniff, and goes to kibble poured while a hand
held the ball; a slow (400 ms) tap on the grass takes the puppy or the
turtle all the way there; the turtle hides and peeks, stretches when stroked
and eats a leaf in five bites; `swim` sends the turtle into the pond by a tap
and by being left alone and watches every frame it is in the water: it wades
in a step at a time, paddles with its shell and head out, is right under
(nothing above the water's top) for at least four seconds with bubbles,
shows under the water about half as much as when paddling, and climbs out;
under the top none of its open-air colours shows, nothing of it shows past
the pond's edge or under a lily pad (not even faintly), and no steps are
heard. Feed and a tap on it bring it up, and leaving the tab or the dim puts
it back on the grass, on the tablet and a phone. Sixteen faults planted one
at a time (among them a pond tap doing nothing, a jump into the water, no
tint, the turtle showing past the bank or half erased there, only half
under, no squash, up again at once, the water's top jumping between
drawings, no bubbles, steps in the water and the swim spot on a lily pad)
are each caught; the frog croaks and hops to another pad when
tapped (once, however often it is tapped in the air, and without moving the
turtle), hops alone without a croak, lands at once when the tab is left, and
none of its looks is cut off on any screen; the kittens mew, fall asleep when full and
wake again (a kitten dimmed mid-yawn sleeps a whole nap, one dimmed
mid-wake drinks), and their mother purrs, dozes and trills; a ball of yarn
dragged by the ball or by the end of its loose string (which did nothing
before) dangles on its thread, the kittens leap out after it, bat it, catch it
when it is let go (or flung, or tapped) and leap home, Peekaboo leaves the
ball be, and leaving mid-dangle puts everything back; and every frame of the
kittens going to play, into and out of the baskets and after the ball is
watched, on the tablet and on a phone with grown kittens, for a kitten drawn
through the bed's front rim or a basket's (the same watch on the old
sliding moves found kittens up to 307 px through the bed). It also checks
that a palm, resting or moving, and the grip band do nothing, that the
kittens' empty floor is not play, that leaving the tab or dimming stops the
loop and the purr, that petting keeps the screen awake, that every recording
loads (a failed one is fetched again when wanted), plays and stops, that
nothing drawn is cut off by its canvas in any pose, that no pose of the
puppy reaches into the grass (a leg's end under its old paws did, and the
sitting tail's downward wag), that the still parts are
drawn once, that resting cats are drawn about eight times a second at
most, and that a busy puppy (fetching its ball) and turtle (eating a leaf)
move every frame but are drawn about twenty times a second at most (shown
first that the same scenes break the limit with it taken out). Bones is dug
a step at a time, by taps and by a rub, the bone stays as dug through a 5 s
wait (the old bone sank and ended the game by then), the third bone takes a
dig more, and the game ends 7 s after the last dig, not before.
`bone-spots` digs twelve bones in a row on a tablet, a phone and a sideways
phone: each comes up well away from the last, never on the bowl or under the
puppy, no two of the twelve within a fifth of a unit, and they reach every
quarter of the yard; ninety more from the picker, with the puppy at home,
reach near both sides, the back and the front, no two of any twelve in a row
within 0.15 units (the old picker kept them to the middle half of the
tablet's width and, with the puppy in the middle, put six in a row on one
spot). The picker takes the roomiest of twenty clear spots, the one farthest
from the last twelve bones. `bowl` measures the food at every kibble count on
every screen: nothing over the bowl's front rim or sides, a full bowl filled
and heaped over the rim, under two thirds full sitting down in the bowl,
less with every bite, and the bowl's inside showing as it empties. Ten
faults planted one at a time (the old picker; bones kept to the puppy's own
ground, on the bowl, under the puppy or right by the last; the first clear
spot taken instead of the roomiest; the old food
piled over the rim, food not kept in the bowl, food that never goes down and
no heap) are each caught. `markings` draws close-ups of the puppy
(standing, sitting, on its back), the mother cat, a kitten (sitting,
drinking, asleep), the turtle and the frog (sitting, leaping). Every patch of
a marking colour must differ from the oval with the same spread by at least
8% of its pixels, and no marking, sock, bib or white paw may be filled as one
plain oval: a big oval partly hidden under a leg or an ear looks uneven to
the first measure, so the drawing calls themselves are watched. The puppy's
upturned soles must show their pads and a batting kitten's paw its beans.
Ten faults planted one at a time (each old oval: the spots, the puppy's
paws and saddle, the cats' white paws, the kitten's bib, the frog's and the
turtle's spots and a round tail tip; and no pads on the soles or the
batting paw) are each caught. The hose:
the puppy's dirt, drawn at every level from clean to filthy, grows a little
at each step with no jump (paws and coat first, its face only past half),
and running about muddies it while sitting does not; Hose sprays the moment
a finger lands (not after the 280 ms rest that leads the puppy), the water
follows the finger, the newest of two fingers aims it, a tap squirts and a
palm sprays nothing; the puppy leaps back and forth through the water (water
at its feet is not water on it, or it would stand there), a puddle forms,
water on it washes 0.9 of mud off within six seconds with muddy drips, and it
shakes when the water stops; the stream is not drawn while the hose waits
and flows at most about twenty drawings a second; and the hose is put away
after eight seconds unused (not before), by Hose, Feed, Bath, Bones and the
dim, the Bath's tub giving way to it. `hose-fit` checks Feed, Hose and Bath on
every screen and sprays every corner of the stage with nothing cut off.
Nineteen faults planted one at a time in a copy of the site (among them the
water waiting for a resting finger, no washing, no leaps, a hose never put
away, clean running, dirt only past half, the oldest finger aiming, the
splash cut off at the edge, squashed buttons and the old slow mud) are each
caught.
`poop` checks the puppy's poops. A puppy left ten hours has six on the grass
when it is opened, and one left three days a yardful of eight: there at once
(not popping in, no squatting), each in the yard, clear of the bowl, at
least 0.3 units from the next, drawn and saved, and the scooper hops now and
then as a hint. A meal brings one 40 s later: the puppy trots to a clear
spot, squats for over a second and leaves it right behind it, with a plop
and a line from Randy. Dragged, the scooper stays where it was under the
finger, scoops the poops it passes over (three at most; asked for a fourth,
the can calls and Randy says where they go), opens the can's lid when held
over it and tips them in when let go there; let go anywhere else, it goes
back to the can still holding them, through a reload, and the can's lid
lifts now and then as a hint. Tapped, a poop sends the scooper for it and
the can sends it to tip them in, and a clean yard is cheered; a tap on the
full scooper empties it; leaving in the middle of a tip finishes it; in a
game the scooper stays put. Sixty spots the picker would choose in a fresh
yard are all clear of the puppy, the ball and the bowl; a poop in front of
the ball (within its wide reach) is tapped and fetched with the ball left
alone, one under the ball is the ball's, and one behind the puppy is the
puppy's until it moves off. On every screen the can, the scooper and a poop
fit their canvases, the can and the scooper sit on the stage clear of the
game's button, and a yardful is laid out as above (the picker takes the
roomiest of 150 clear spots: with 20, a tiny phone's yardful came closer
than 0.3 units in 9 of 25 yards). Thirty-five faults planted
one at a time in a copy of the site (among them one poop for a long time
away, no limit to a yardful, the scooper's load forgotten, no meal poop, no
squat, the poop in front of it, poops in a heap, in the bowl, behind the
puppy or under the ball, the ball taking a poop in front of it, no hints, the
scooper jumping to the finger, a full scooper going unsaid, the lid shut over
the can, taps that do nothing, a tip lost on leaving, the scooper picked up
in a game and the scooper cut off) are each caught, by this part or the
unit tests.
`ONLY=layout,puppy,doghouse,turtle,swim,frog,kittens,yarn,leaps,barn,stalls,hay,song,care,games,bones,bone-spots,bowl,poop,markings,hose,hose-fit,winter,festive,gifts,fingers,life,recordings,paint` runs
some parts.

```bash
python3 -m http.server 8642
# open http://localhost:8642
```

Deploy: `vercel --prod` (static site, no configuration needed).

## Credits

Robot artwork in `images/robots/` is original, drawn in OpenMoji's style.
Dinosaur puzzle cutouts are modified from the illustrations listed in
[DINOSAUR_CREDITS.md](DINOSAUR_CREDITS.md) and keep their licenses.
The pets' recorded sounds are cut from the recordings listed in
[PETS_CREDITS.md](PETS_CREDITS.md) and keep their licenses.

Animal artwork from [OpenMoji](https://openmoji.org) — the open-source
emoji and icon project, licensed
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Some animals use nearest-species stand-ins (the ferret is an otter, the
yak is a bison, the guinea pig is a hamster, and several birds share the
songbird art with shifted colors) — swap any file in `images/` to change.

"Fredoka" typeface (SIL Open Font License) is self-hosted in `fonts/`.

## Puzzle pictures

- Animals and foods use their tile artwork. Animals that share a name, such
  as the two geese, make one puzzle.
- Dinosaur tiles are wide paintings, mostly on white. Run
  `scripts/build-puzzle-dinosaurs.py` (Pillow with WebP, NumPy, SciPy) to
  rebuild the square cutouts in `images/dinosaurs/puzzle/`. It removes the
  white, keeps soft ground shadows as translucent shade, and centers each
  dinosaur so its feet stand on the puzzle's ground. Brontosaurus is a painted
  scene, so it is cropped to a square instead. The script records each path as
  `puzzleImage` in `dinosaurs.json`.
- Robots exist only as puzzles: `robots.json`, original OpenMoji-style art in
  `images/robots/`, and name recordings in `audio/`. They were made with
  `randysay --voice-id-env ELEVENLABS_RANDY_VOICE_ID --text "Robot Dog" -o audio/robot-dog.mp3`,
  keeping the take Whisper heard correctly whose pitch best matched the
  existing names.

## Lessons and alphabet speech

Lessons contains **Chicken Wing** and **Wash Hands**. Tapping a card plays its
recorded name and animates its illustration inline for five seconds. Tapping
again restarts it. No additional screen, captions, timers, or controls appear.
Leaving the tab, hiding the app, or reaching a screen-time limit stops it.
Reduced-motion settings keep the instructional poses without repetitive motion.
Chicken Wing uses a front-facing child in matching long sleeves, a connected
shoulder/elbow/wrist chain, and a bent arm crossing the chest to the mouth.
Wash Hands is a condensed visual demonstration of wetting, soap, scrubbing,
rinsing and drying, not a timer for actual handwashing.

Alphabet recordings use explicit American letter names from
`alphabet-pronunciations.json`, including **Why** and **Zee**. Each group stores
its `spokenLetter` for browser speech fallback, which also selects `en-US`.
The refreshed `-us.mp3` filenames prevent cached older recordings from playing.
Display labels remain unchanged, such as `Yy Yak` and `Zz Zebra`.

Lesson audio uses one local five-second track per card, combining the spoken
name with synchronized effects. Chicken Wing coughs at 1.8 and 2.6 seconds;
Wash Hands runs water during wetting and rinsing and bubbles during scrubbing.
The animation follows the audio clock when playback is available. Leaving,
restarting, idle dimming, or a time limit stops the complete track.

The cough is trimmed from [Cough 2 by ezwa](https://commons.wikimedia.org/wiki/File:Cough_2.ogg),
released into the public domain. Water and bubbles are synthesized locally.
`scripts/build-lesson-audio.py` rebuilds the mixes with numpy, scipy, and ffmpeg.

Alphabet Banana's current recording uses `eleven_flash_v2` with the explicit
CMU phonemes `B AA0 N AE1 N AH0`, placing primary stress on the Apple vowel
in the middle syllable. Its versioned filename is `b-banana-us-v3.mp3`.
Chicken Wing's initial and reset artwork use the same rest pose as animation
completion, so switching to Wash Hands cannot restore the coughing pose.
