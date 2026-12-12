// ── Bob vs. the Health Food — Chapter 1: The Candy Forest ─────────────
// Bob is a grumpy, always-hungry, brave-but-clumsy blob with legs. The
// Vegetable Council stole every snack in the magic land, and Bob wants
// them back. LOUDLY. 3D open world: explore, gobble & spit, roll, build
// up the swamp, race Gus, and take down King Broccoli.

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import * as THREE from 'three'
import styles from './BobGame.module.css'
import { SAVE_KEY, BUILDS, SHOP, HATS, COPY, QUESTS, NPCS, RACE_RINGS, CHECKPOINTS, CHIPS, LOLLIPOPS, DECOR_SPOTS, SHOUTS, pick } from './data.js'
import { goDown, newSave, createWorld, step, nearby, acceptQuest, completeQuest, questReady, build, startRace, terrainH, groundH, caveFloor, KING_HP, WIZARD_HP, MECH_VENT_HP, EMPEROR_HP, ALL_QUESTS, ALL_BUILDS, startYeti, BOWL_HP, PART_HP, ONION_LAYERS, geyserOn } from './world.js'
import { LX, LAVA_X, LAVA_NPCS, LAVA_CHIPS, GEYSERS, ONION, CONE, CRATER } from './lava.js'
import { buildLava, makeSalamander, makeTurtle, makeRadish, makeLentil, makeEggplant, makeFireball, makeOnion, lavaMat } from './models5.js'
import { OX, ICE_X, ICE_NPCS, ICE_CHIPS, MAGIC, SALAD } from './ice.js'
import { buildIce, makeSnowCone, makeYeti, makeRideSnail, makeSnowCauli, makeTomato, makeCrouton, makeIceBlock, makeIceBolt, makeSnowball, makeIceCube, makeCucumberDisc, makeMegaSalad, makeLettuceLord, makeCucumberCaptain } from './models4.js'
import { SKY_Y, SKY_NPCS, SKY_QUESTS, SKY_CHIPS, BABY_CLOUDS, TOWER, COLOSSEUM } from './sky.js'
import { createBattle, stepBattle, heroMove, press, MOVES } from './battle.js'
import { CAVE_Y, CAVE_NPCS, CAVE_CHIPS, GLOW_CRYSTALS, FORMS, THRONE, CART_LAPS } from './cave.js'
import { buildCave, makeMole, makeCarrotBot, makeTurnip, makeBoulder, makeEmperor, makeMech, makeMissile, makeLaserShot, makeCart } from './models3.js'
import { buildSky, makePuff, makeBull, makeCopter, makeKaleWizard, makeLeaf, makeSeed, makeRideCloud } from './models2.js'
import { makeBob, setBobHat, makeDonut, makeFrog, makeMuffin, makeGus, makePea, makeCarrot, makeCelery, makeKing, makeBomb, makeSpear, makeShot, makePet, makeDecor, makeCandy, buildWorld } from './models.js'
import { audio, sfx, setMuted, isMuted, playMusic, stopMusic } from './sound.js'
import { earn } from '../../hub/coins.js'
import { UNLOCK_ALL } from '../../shared/devUnlock.js'

// on localhost (while building/testing): infinite candy
const INFINITE_CANDY = UNLOCK_ALL
const topUp = (s) => { if (INFINITE_CANDY && s.candy < 9999) s.candy = 9999 }

function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.got) return { ...newSave(), ...s } } catch { /* ignore */ }
  return null
}
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch { /* ignore */ } }

// ── what Glazey (the wise old donut) suggests doing next ──
// Once a chapter's boss is beaten, every step of that chapter counts as done
// (so the objective never gets stuck on an old step you skipped).
function progressView(s0) {
  const s = { ...s0, builds: { ...s0.builds }, powers: { ...s0.powers }, forms: { ...s0.forms }, frozen: { ...s0.frozen }, beaten: { ...s0.beaten } }
  const b = s.beaten
  if (b.king) { s.builds.bridge = true; s.wallSmashed = true; b.crunch = true; s.powers.spring = true }
  if (b.wizard) { s.intro2 = true; s.powers.glide = true; b.bruiser = true; s.hedgeBurned = true }
  if (b.emperor) { s.intro3 = true; s.builds.rope = true; s.forms.hot = true; s.forms.jelly = true; s.escaped = true }
  if (b.salad) { s.intro4 = true; b.yeti = true; s.frozen.lake = true; s.frozen.falls = true; s.done3 = true }
  if (b.onion) { s.intro5 = true; s.builds.obsidian = true; s.forms.popcorn = true; s.done4 = true }
  return s
}
function objective(s0) {
  const s = progressView(s0)
  if (!s.builds.bridge) return s.candy < BUILDS.bridge.cost ? `Collect candy for the bridge (${s.candy} / ${BUILDS.bridge.cost} 🍬)` : 'Build the bridge! Go to the sign by the river and press E'
  if (!s.wallSmashed) return 'Cross the Candy Forest and ROLL (Shift) through the rock-candy wall to the north'
  if (!s.beaten.crunch) return 'Defeat Sir Crunchalot in the west of the Deep Candy Woods'
  if (!s.powers.spring) return 'Grab the Spring Pudding at the shrine!'
  if (!s.beaten.king) return 'BOING up onto King Broccoli\'s cliff (hold SPACE, let go) and take back the snacks!'
  if (!s.intro2) return 'Ride the giant Sky Mushroom in the Candy Forest up to the Floating Sky Islands!'
  if (!s.powers.glide) return 'Cross the rainbow to Pancake Peak and eat the magic pancakes'
  if (!s.beaten.bruiser) return 'GLIDE to Beetroot Ranch, then beat Bruiser in the Cloud Colosseum'
  if (!s.hedgeBurned) return 'Bounce up the mushrooms to Kale Tower and ZAP (L) the thorny hedge'
  if (!s.beaten.wizard) return 'Defeat the Kale Wizard! Zap his shield, then attack him while he\'s down'
  if (!s.intro3) return 'A Mole Hole opened by Bob\'s hut in the swamp — jump in!'
  if (!s.builds.rope) return 'Build the Rope Bridge over the chasm south of Diggington (40 🍬)'
  if (!s.forms.hot) return 'Find the Chili Shrine in the Chili Cavern (southwest)'
  if (!s.forms.jelly) return 'Burn the roots east of Diggington (Hot Sauce Bob: J) and find the Jelly Pool'
  if (!s.escaped) return 'As Jelly Bob, BOING up the High Ledge past the chasm (hold SPACE)'
  if (!s.beaten.emperor) return 'Defeat Emperor Brussels in his throne room!'
  if (!s.intro4) return 'Ride the Ice-Cream Express gondola — its station is on the east side of the swamp'
  if (!s.beaten.yeti) return 'Win a snowball fight against Big Scoop the yeti (east of Brrrville)'
  if (!s.frozen.lake) return 'FREEZE Mint Lake (Q picks ❄️, L casts) and cross it'
  if (!s.frozen.falls) return 'Climb the snowy ramp on the mountain\'s east side, then FREEZE the pink syrup waterfall'
  if (!s.beaten.salad) return 'Climb the frozen waterfall and defeat MEGA SALAD!'
  if (!s.intro5) return 'Take the hot-air balloon from the WEST side of the swamp to the Lava Volcano'
  if (!s.builds.obsidian) return 'Build the Obsidian Bridge across the lava river (sign by the river)'
  if (!s.forms.popcorn) return 'Ride a lava geyser up the volcano and find the Kernel Kiln'
  if (!s.beaten.onion) return 'As Popcorn Bob, squeeze through the crack to the next geyser — then defeat Sir Onion in the crater!'
  return 'Chapter 5 complete! Find any secrets you missed.'
}
function hint(s0) {
  const s = progressView(s0)
  const sneaky = Math.random() < 0.3 ? pick(['…heh heh heh.', '(Glazey is definitely not up to anything.)', 'Trust me, Bob. I\'m a donut. What could go wrong?', 'I am VERY wise. And VERY sprinkled.']) : null
  let lines
  if (!s.builds.bridge) lines = s.candy < BUILDS.bridge.cost ? ['We need 30 candy to build a bridge over the river.', 'Candy is everywhere in the swamp. And peas drop candy when you squash them!', 'Press J to GOBBLE a pea, then J again to SPIT it at another one.'] : ['You have enough candy! Go to the bridge sign by the river and press E.']
  else if (!s.wallSmashed) lines = ['Head north through the Candy Forest.', 'A big rock-candy wall blocks the canyon. Hold SHIFT to roll into a ball, get some speed, and SMASH it!']
  else if (!s.beaten.crunch) lines = ['Sir Crunchalot, the giant celery knight, guards the Spring Pudding in the west woods.', 'When he charges, get out of the way! When he crashes and gets dizzy, ROLL into him (Shift)!', 'If he calls peas, gobble them and spit them at him!']
  else if (!s.powers.spring) lines = ['The Spring Pudding is on the shrine where Sir Crunchalot was. Go eat it!']
  else if (!s.beaten.king) lines = ['Hold SPACE to squish down, then let go to BOING up high!', 'King Broccoli is on the big cliff at the far north. BOING up there!', 'When he throws broccoli bombs, GOBBLE one (J) and SPIT it back at him (J)!', 'When he stomps, jump over the shockwave!']
  else if (!s.intro2) lines = ['The Kale Wizard lives up in the Floating Sky Islands!', 'A giant Sky Mushroom just popped up in the Candy Forest, near the forest signpost. Jump on it!']
  else if (!s.powers.glide) lines = ['To go back down to the ground, jump off the edge of Puffton Village.', 'Walk across the rainbow bridge to Pancake Peak.', 'Eat the magic pancakes and you\'ll be able to GLIDE: hold SPACE while you\'re falling!', 'If you fall off an island, you\'ll float back down to the ground — so be careful!']
  else if (!s.beaten.bruiser) lines = ['From Pancake Peak, jump off toward Beetroot Ranch (the big island far below) and HOLD SPACE to glide!', 'Then cross the rainbow to the Cloud Colosseum and talk to Bruiser.', 'In the battle, press J just as your attack hits, and SPACE just as Bruiser reaches you!']
  else if (!s.hedgeBurned) lines = ['Use the bouncy mushrooms by the Colosseum to hop up to Kale Tower. Glide between them!', 'The tower has a thorny kale hedge. Press L to ZAP it with Soda Lightning!']
  else if (!s.beaten.wizard) lines = ['The Kale Wizard hides behind a leaf shield. ZAP it (L) to knock him down!', 'While he\'s down, stomp him, roll into him, or spit things at him!', 'You can gobble his flying leaves and spit them back too!']
  else if (!s.intro3) lines = ['Emperor Brussels is hiding UNDERGROUND, Bob!', 'The moles dug a Mole Hole right next to your hut in the swamp. Jump in!']
  else if (!s.builds.rope) lines = ['A deep chasm splits the caves south of Diggington.', 'Build a Rope Bridge at the sign by the chasm. It costs 40 candy.', 'Falling in is okay — the moles will catch you. They\'re very good catchers.']
  else if (!s.forms.hot) lines = ['Across the bridge, take the tunnel to the southwest. That\'s the Chili Cavern.', 'Eat the giant chili at the shrine and you\'ll become HOT SAUCE BOB!']
  else if (!s.forms.jelly) lines = ['As Hot Sauce Bob, press J to breathe FIRE.', 'Burn the roots in the tunnel east of Diggington. The Jelly Pool is behind them!', 'Press F any time to switch between your food forms.']
  else if (!s.escaped) lines = ['Jelly Bob jumps WAY higher. Hold SPACE to squish, let go to BOING!', 'Jump up the High Ledge, just past the chasm. And Bob… I hear rumbling down there. When it starts, ROLL (Shift)!']
  else if (!s.beaten.emperor) lines = ['Emperor Brussels hides inside a giant carrot robot!', 'Gobble his missiles and spit them back at the robot to stun it — or jump over its laser and wait for it to overheat.', 'When the vents on its back glow, switch to HOT SAUCE BOB (F) and burn them with fire (J)!', 'When he pops out, he\'s tiny. Jelly Slam him: jump, then J in the air!']
  else if (!s.intro4) lines = ['Mega Salad lives on top of Frozen Ice-Cream Mountain, far to the east!', 'Take the Ice-Cream Express — the gondola station on the east side of your swamp.']
  else if (!s.beaten.yeti) lines = ['Big Scoop the yeti knows ICE MAGIC. He lives east of Brrrville.', 'Talk to him — he loves snowball fights! Gobble snow from the piles (J) and spit it at him (J).']
  else if (!s.frozen.lake) lines = ['Press Q to pick Ice-Cream Freeze ❄️, then L to cast it.', 'Freeze Mint Lake and walk across. It\'s slippery!']
  else if (!s.frozen.falls) lines = ['The snowy ramp up the mountain is on the EAST side.', 'Up on the ledge, a pink syrup waterfall pours down. FREEZE it (L) and climb it!']
  else if (!s.beaten.salad) lines = ['Mega Salad hides in a giant bowl. FREEZE him, then roll into him or jump on him!', 'If he splits up: the Lettuce Lord only hates FIRE (Hot Sauce Bob, J). The Tomato Titan: freeze him, then smash. The Cucumber Captain: only LIGHTNING (⚡ zap)!', 'Gobble his tomatoes and spit them back too!']
  else if (!s.done3) lines = ['Three Council members down. Only Mega Salad is left, Bob.']
  else if (s.done4 && !s.intro5) lines = ['The boss took all the snacks past the Lava Volcano, Bob.', 'There\'s a hot-air balloon on the WEST side of your swamp. Hop in!']
  else if (s.done4 && !s.builds.obsidian) lines = ['A river of LAVA blocks the way to the volcano.', 'Build the Obsidian Bridge at the sign by the river!', 'Careful: lava pools burn! Unless you\'re Hot Sauce Bob (F) — he LOVES lava.']
  else if (s.done4 && !s.forms.popcorn) lines = ['Lava geysers erupt every few seconds. Stand on one and WHOOSH up the volcano!', 'Up on the first ledge, the Kernel Kiln is SO hot it\'ll pop you into Popcorn Bob!']
  else if (s.done4 && !s.beaten.onion) lines = ['Popcorn Bob is tiny! Squeeze through the gap in the rock ring to reach the next geyser.', 'Popcorn Bob\'s J goes POP and hits everything around him.', 'Sir Onion has 4 layers: FREEZE then smash, then FIRE, then POPCORN POP, then anything!']
  else if (s.done4 && s.done5) lines = ['Sir Onion is peeled, Bob. Heh heh.', 'There are 5 golden chips in the volcano — some are IN the lava. Hot Sauce Bob can grab those!']
  else lines = ['ALL FOUR Council members are beaten, Bob. Heh. Heh heh.', 'There are 5 golden chips on the mountain. Find them all for a Frost Crown!']
  if (sneaky) lines = [...lines, sneaky]
  return lines
}

// ── dialog for each villager ──
function npcDialog(w, id) {
  const s = w.save, q = s.quests
  const L = (who, text) => ({ who, text })
  if (id === 'ribbit') {
    const st = q.lollipops
    if (!st) return { lines: [L('Ribbit', 'Oh, Bob! The carrots knocked over my lollipop stand and my 3 GOLDEN LOLLIPOPS rolled into the Candy Forest!'), L('Bob', 'GOLDEN LOLLIPOPS?! CAN I EAT THEM?'), L('Ribbit', 'No! But I\'ll give you 25 candy if you bring them back.'), L('Bob', 'FINE. BUT ONLY FOR THE CANDY.')], options: [{ label: 'OK, I\'ll find them', act: () => acceptQuest(w, 'lollipops') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'lollipops')) return { lines: [L('Ribbit', 'My lollipops! All three! You\'re a hero, Bob!'), L('Bob', pick(SHOUTS.thanks))], after: () => completeQuest(w, 'lollipops') }
    if (st.s === 'active') return { lines: [L('Ribbit', `You've found ${s.got.lollipops.length} of 3 golden lollipops. They're somewhere across the river in the Candy Forest!`)] }
    return { lines: [L('Ribbit', s.builds.houseRibbit ? 'I love my new house, Bob! Ribbit!' : 'Thanks again, Bob! If only I had a house… (build one with the sign by the pond!)')] }
  }
  if (id === 'croaky') {
    const st = q.peas
    if (!st) return { lines: [L('Croaky', 'Hmph. Those bouncing peas keep hopping in my pond. Squash 8 of them and I\'ll pay you.'), L('Bob', 'PEAS. UGH. THE WORST LITTLE GREEN BALLS.'), L('Croaky', 'Hmph. We agree on something.')], options: [{ label: 'Squash 8 peas', act: () => acceptQuest(w, 'peas') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'peas')) return { lines: [L('Croaky', 'Hmph. Fine. Good job. Here\'s your candy.'), L('Bob', 'WAS THAT A COMPLIMENT?'), L('Croaky', 'Hmph.')], after: () => completeQuest(w, 'peas') }
    if (st.s === 'active') return { lines: [L('Croaky', `Hmph. ${st.n || 0} of 8 peas squashed. Keep going.`)] }
    return { lines: [L('Croaky', s.builds.houseCroaky ? 'Hmph. Nice house. …Thanks, Bob.' : 'Hmph. A house would be nice. Not that I\'m asking.')] }
  }
  if (id === 'gus') {
    const st = q.race
    if (st?.s === 'active') return { lines: [L('Gus', 'Wow, you beat me! Here\'s your prize, champ!'), L('Bob', 'I KNEW IT. FASTEST. BLOB. ALIVE.')], after: () => completeQuest(w, 'race') }
    return { lines: [L('Gus', st?.s === 'done' ? 'Rematch? I\'ve been practicing my slither!' : 'Heyyy, I\'m Gus! Wanna race? Roll into a ball (hold Shift) and go through all 10 rings before me!'), ...(st ? [] : [L('Bob', 'A RACE? WHAT DO I GET?'), L('Gus', '30 candy and a racing helmet!'), L('Bob', 'YOU\'RE ON, WORM.')])], options: [{ label: '🏁 Race!', act: () => startRace(w) }, { label: 'Maybe later', act: () => {} }] }
  }
  if (id === 'nimbus') {
    const st = q.babies
    if (!st) return { lines: [L('Chief Nimbus', 'Welcome to Puffton, little blob. I am Chief Nimbus. I am very old. Possibly a thousand. I lost count.'), L('Bob', 'HAVE YOU SEEN ANY SNACKS?'), L('Chief Nimbus', 'The Kale Wizard took ours too. And three of our baby clouds floated away in the wind!'), L('Bob', 'I\'LL FIND THEM. IF THERE\'S CANDY IN IT.'), L('Chief Nimbus', '30 candy. And our thanks. Mostly the candy, I suspect.')], options: [{ label: 'Find the baby clouds', act: () => acceptQuest(w, 'babies') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'babies')) return { lines: [L('Chief Nimbus', 'Our babies! All three! Puffton thanks you, Bob.'), L('Bob', pick(SHOUTS.thanks))], after: () => completeQuest(w, 'babies') }
    if (st.s === 'active') return { lines: [L('Chief Nimbus', `You have found ${s.got.babies.length} of 3 baby clouds. One is on Little Puff Island, one wandered to the ranch, and one is up on the Mushroom Hop.`)] }
    return { lines: [L('Chief Nimbus', 'May the wind be at your back, little blob. And may it smell of snacks.')] }
  }
  if (id === 'drizzle') {
    const st = q.copters
    if (!st) return { lines: [L('Drizzle', '*sigh* Those Sprout Copters keep dropping seeds on my head. It\'s ruining my rainy mood. Defeat 6 of them?'), L('Bob', 'FLYING BRUSSELS SPROUTS?! THIS WORLD IS A NIGHTMARE.'), L('Drizzle', 'Knock them down with a spit or a zap, then gobble them. *sigh*')], options: [{ label: 'Defeat 6 copters', act: () => acceptQuest(w, 'copters') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'copters')) return { lines: [L('Drizzle', 'You did it. I\'m… almost happy. Here, candy.'), L('Bob', 'CHEER UP, CLOUD. YOU HAVE CANDY. WAIT, NO, I HAVE CANDY.')], after: () => completeQuest(w, 'copters') }
    if (st.s === 'active') return { lines: [L('Drizzle', `${st.n || 0} of 6 copters down. *sigh* Keep going.`)] }
    return { lines: [L('Drizzle', 'It\'s raining. Good. That\'s how I like it.')] }
  }
  if (id === 'zippy') {
    const st = q.skyrace
    if (st?.s === 'active') return { lines: [L('Zippy', 'WHOA, you\'re fast for a blob! Here\'s your prize!')], after: () => completeQuest(w, 'skyrace') }
    return { lines: [L('Zippy', st?.s === 'done' ? 'Rematch? Cloud racing is LIFE!' : 'Yo! I\'m Zippy, fastest Puff in the sky! Race me on a cloud! LEFT/RIGHT to steer, UP/DOWN to climb and dive. Fly through all 10 rings!'), ...(st ? [] : [L('Bob', 'I\'VE NEVER RIDDEN A CLOUD.'), L('Zippy', 'It\'s easy! Probably! 35 candy and some sweet goggles if you win!')])], options: [{ label: '☁️ Race!', act: () => startRace(w, 'zippy') }, { label: 'Maybe later', act: () => {} }] }
  }
  if (id === 'mayor') {
    const st = q.crystals
    if (!st) return { lines: [L('Mayor Mole', 'Welcome to Diggington, stranger! I am Mayor Mole. Please excuse the dark — Emperor Brussels stole our glow crystals!'), L('Bob', 'DID HE STEAL SNACKS TOO?'), L('Mayor Mole', 'Every last worm-cookie. Find 3 glow crystals and I\'ll pay you 30 candy!'), L('Bob', 'WORM-COOKIES. GROSS. BUT ALSO… INTERESTING.')], options: [{ label: 'Find the crystals', act: () => acceptQuest(w, 'crystals') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'crystals')) return { lines: [L('Mayor Mole', 'The crystals! Diggington glows again! Thank you, Bob!'), L('Bob', pick(SHOUTS.thanks))], after: () => completeQuest(w, 'crystals') }
    if (st.s === 'active') return { lines: [L('Mayor Mole', `${s.got.crystals.length} of 3 crystals. Two are in the Crystal Grotto to the west — and one fell into the Jelly Pool, past the roots.`)] }
    return { lines: [L('Mayor Mole', 'Diggington is forever grateful. Have a worm-cookie. No? More for me.')] }
  }
  if (id === 'doug') {
    const st = q.bots
    if (!st) return { lines: [L('Digger Doug', 'Those Carrot-Bots keep wrecking my tunnels! Robots! CARROT robots!'), L('Bob', 'HEALTHY ROBOTS?! WHAT KIND OF NIGHTMARE…'), L('Digger Doug', 'Zap \'em or burn \'em to short-circuit them, then gobble \'em up! Get 6 and I\'ll pay ya.')], options: [{ label: 'Defeat 6 Carrot-Bots', act: () => acceptQuest(w, 'bots') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'bots')) return { lines: [L('Digger Doug', 'HA! Scrap metal! Nice work, blob!')], after: () => completeQuest(w, 'bots') }
    if (st.s === 'active') return { lines: [L('Digger Doug', `${st.n || 0} of 6 bots scrapped. Keep at it!`)] }
    return { lines: [L('Digger Doug', 'My tunnels are safe! Now I can dig in peace. Dig dig dig.')] }
  }
  if (id === 'dusty') {
    const st = q.cartrace
    if (!s.builds.rails) return { lines: [L('Dusty', 'Yo! I\'m Dusty, mine cart CHAMPION! But the rails are busted. Fix \'em at the sign and we can race!')] }
    if (st?.s === 'active') return { lines: [L('Dusty', 'You beat me?! Nobody beats Dusty! …Here\'s your prize, champ.')], after: () => completeQuest(w, 'cartrace') }
    return { lines: [L('Dusty', st?.s === 'done' ? 'Rematch?! I\'ve been oiling my wheels!' : 'Mine cart race! Two laps! UP to go faster, DOWN to brake, SPACE to jump the broken rails. Too fast on the corners and you\'ll fly off!'), ...(st ? [] : [L('Bob', 'I LOVE CARTS. I THINK. I\'VE NEVER BEEN IN ONE.'), L('Dusty', '35 candy and a miner\'s helmet if you win!')])], options: [{ label: '🛒 Race!', act: () => startRace(w, 'dusty') }, { label: 'Maybe later', act: () => {} }] }
  }
  if (id === 'sundae') {
    const st = q.sprinkles
    if (!st) return { lines: [L('Mayor Sundae', 'Ahem! Welcome to Brrrville, the coolest town in the land. I am Mayor Sundae.'), L('Bob', 'YOU\'RE A SNOW CONE. CAN I LICK YOU?'), L('Mayor Sundae', 'Absolutely NOT. But if you find our 3 jars of magic sprinkles, I\'ll give you 30 candy.')], options: [{ label: 'Find the sprinkles', act: () => acceptQuest(w, 'sprinkles') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'sprinkles')) return { lines: [L('Mayor Sundae', 'Our sprinkles! Brrrville is sparkly again! Thank you, Bob.'), L('Bob', pick(SHOUTS.thanks))], after: () => completeQuest(w, 'sprinkles') }
    if (st.s === 'active') return { lines: [L('Mayor Sundae', `${s.got.sprinkles.length} of 3 jars. One is by the frozen pond, one is far past the lake, and one is up on the mountain ledge.`)] }
    return { lines: [L('Mayor Sundae', 'You may lick… ONE corner. Of the town sign. That is all.')] }
  }
  if (id === 'slush') {
    const st = q.melt
    if (!st) return { lines: [L('Slush', 'Eek! Th-those snow-cauliflowers are SO scary! They throw snowballs at me!'), L('Bob', 'I\'LL MELT THEM. WITH HOT SAUCE.'), L('Slush', 'M-melt 5 of them with fire? Please? I\'ll pay 30 candy!')], options: [{ label: 'Melt 5 snow-caulis', act: () => acceptQuest(w, 'melt') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'melt')) return { lines: [L('Slush', 'You did it! I\'m not scared anymore! …Mostly!')], after: () => completeQuest(w, 'melt') }
    if (st.s === 'active') return { lines: [L('Slush', `${st.n || 0} of 5 melted. Use Hot Sauce Bob\'s fire (F to switch, J to breathe)!`)] }
    return { lines: [L('Slush', 'Thanks, Bob! You\'re my hero! My hot hero!')] }
  }
  if (id === 'shelly') {
    const st = q.snailrace
    if (st?.s === 'active') return { lines: [L('Shelly', 'WHAT A RACE! You and that snail were MADE for each other! Here\'s your prize!')], after: () => completeQuest(w, 'snailrace') }
    return { lines: [L('Shelly', st?.s === 'done' ? 'Another lap, champ?' : 'Welcome to the TURBO SNAIL DERBY! Ride a snail around the frozen pond — 2 laps through the rings!'), ...(st ? [] : [L('Bob', 'SNAILS ARE SLOW.'), L('Shelly', 'Not TURBO snails! UP to speed up, LEFT/RIGHT to steer. It\'s icy, so it slides! Beat Slick and win 35 candy and a beanie!')])], options: [{ label: '🐌 Race!', act: () => startRace(w, 'slick') }, { label: 'Maybe later', act: () => {} }] }
  }
  if (id === 'ember') {
    const st = q.gems
    if (!st) return { lines: [L('Chief Ember', 'Ahhh, a visitor! Welcome to Sizzleton, little blob. I am Chief Ember. I am very old and very warm.'), L('Bob', 'HAVE YOU SEEN A MOUNTAIN OF SNACKS GO BY?'), L('Chief Ember', 'A strange cart full of snacks rolled past, yes… And it knocked our 3 fire gems out of their shrine! Find them and I\'ll pay 35 candy.')], options: [{ label: 'Find the fire gems', act: () => acceptQuest(w, 'gems') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'gems')) return { lines: [L('Chief Ember', 'Our fire gems! Sizzleton glows again. Thank you, Bob.'), L('Bob', pick(SHOUTS.thanks))], after: () => completeQuest(w, 'gems') }
    if (st.s === 'active') return { lines: [L('Chief Ember', `${s.got.gems.length} of 3 gems. One is far west, one is far east past the river, and one is up on the volcano ledge.`)] }
    return { lines: [L('Chief Ember', 'Stay warm, little blob. Stay warm.')] }
  }
  if (id === 'sparky') {
    const st = q.radishes
    if (!st) return { lines: [L('Sparky', 'AAAH! Radish cannons! They shoot FIREBALLS! And I\'m a salamander and even I think that\'s too hot!'), L('Bob', 'RADISHES. THE SPICY VEGETABLE. SO CLOSE TO BEING A SNACK.'), L('Sparky', 'Freeze \'em first, then smash \'em! Get 6 and I\'ll give you 35 candy!')], options: [{ label: 'Defeat 6 radish cannons', act: () => acceptQuest(w, 'radishes') }, { label: 'Not now', act: () => {} }] }
    if (st.s === 'active' && questReady(w, 'radishes')) return { lines: [L('Sparky', 'WOO! No more fireballs! You\'re the best!')], after: () => completeQuest(w, 'radishes') }
    if (st.s === 'active') return { lines: [L('Sparky', `${st.n || 0} of 6 radishes! Freeze, then smash!`)] }
    return { lines: [L('Sparky', 'Thanks again! I can finally take my afternoon lava nap!')] }
  }
  if (id === 'torchy') {
    const st = q.turtlerace
    if (st?.s === 'active') return { lines: [L('Torchy', 'You beat me AND my turtle! Respect. Here\'s your prize!')], after: () => completeQuest(w, 'turtlerace') }
    return { lines: [L('Torchy', st?.s === 'done' ? 'Another lava run?' : 'Yo! Lava Turtle Run! Ride a lava turtle across the lava lake — turtles don\'t mind the heat! 2 laps through the rings!'), ...(st ? [] : [L('Bob', 'TURTLES ARE EVEN SLOWER THAN SNAILS.'), L('Torchy', 'LAVA turtles! UP to go, LEFT/RIGHT to steer. Win 40 candy and a Flame Hat!')])], options: [{ label: '🐢 Race!', act: () => startRace(w, 'torchy') }, { label: 'Maybe later', act: () => {} }] }
  }
  if (id === 'yeti') return { lines: [L('Big Scoop', 'HOO HOO! Snowball buddy! You\'re the coolest blob I know. Get it? COOL?'), L('Bob', 'I GET IT. IT\'S NOT FUNNY.'), L('Big Scoop', 'HOO HOO HOO!')] }
  if (id === 'bruiser') return { lines: [L('Bruiser', 'Heh. You beat me fair and square, little blob. You\'re a real champion.'), L('Bob', 'I KNOW. WHERE\'S THE KALE WIZARD?'), L('Bruiser', 'Up the mushrooms, on Kale Tower. Zap that hedge!')] }
  return { lines: [L('?', '…')] }
}

const SPEC_SIZE = { pea: 1.1, carrot: 1.4, carrotbot: 1.5, celery: 1.8, bull: 2.4, crouton: 1.8, tomato: 1.3, turnip: 1.3, copter: 1.5 }
const KEYS_MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }

function Game({ save, onEnd, onQuit }) {
  const mountRef = useRef(null)
  const bubbleRef = useRef(null)
  const [ui, setUi] = useState({})
  const [toast, setToast] = useState(null)
  const [dialog, setDialog] = useState(null) // { lines, i, options, after }
  const [panel, setPanel] = useState(null) // shop | inv | pause
  const [battle, setBattle] = useState(null)
  const battleRef = useRef(null)
  battleRef.current = battle
  const [, force] = useState(0)
  const wRef = useRef(null)
  if (!wRef.current) wRef.current = createWorld(save, { dev: UNLOCK_ALL })
  const blockRef = useRef(false)
  blockRef.current = !!(dialog || panel || battle)
  const actRef = useRef({})

  const showToast = (text, kind = 'info') => setToast({ text, kind, k: Math.random() })
  const persist = () => writeSave(wRef.current.save)

  // E: talk / build / shop — H: ask Glazey
  actRef.current.interact = () => {
    const w = wRef.current
    const nb = nearby(w)
    if (!nb) return
    sfx.talk()
    if (nb.kind === 'build') {
      const b = ALL_BUILDS[nb.id], can = UNLOCK_ALL || w.save.candy >= b.cost, price = UNLOCK_ALL ? 'FREE' : `${b.cost} 🍬`
      setDialog({ i: 0, lines: [{ who: '🔨 ' + b.name, text: `${b.desc}  Costs ${price}${UNLOCK_ALL ? '' : ` (you have ${w.save.candy})`}.` }], options: can ? [{ label: `Build it! (${price})`, act: () => { if (build(w, nb.id)) { sfx.build(); persist() } } }, { label: 'Not yet', act: () => {} }] : [{ label: 'I need more candy', act: () => {} }] })
    } else if (nb.kind === 'shop') setPanel('shop')
    else if (nb.kind === 'yeti') setDialog({ i: 0, lines: [{ who: '🦍 Big Scoop', text: 'HOO HOO! A little green blob! Hello, little blob! I am Big Scoop, the ice-cream yeti!' }, { who: '🟢 Bob', text: 'I HEARD YOU KNOW ICE MAGIC. TEACH ME. I NEED TO FREEZE A LAKE AND BEAT A SALAD.' }, { who: '🦍 Big Scoop', text: 'Only my snowball-fight champions learn my ICE-CREAM FREEZE! Beat me in a snowball fight!' }, { who: '🍩 Glazey', text: 'Gobble snow from the piles (J), then spit it at him (J)! Hit him 5 times before he hits you 5 times.' }], options: [{ label: '❄️ Snowball fight!', act: () => startYeti(w) }, { label: 'Not yet', act: () => {} }] })
    else if (nb.kind === 'battle') setDialog({ i: 0, lines: [{ who: '🐂 Bruiser', text: 'WHO DARES ENTER MY COLOSSEUM?! A BLOB? HAH! I am BRUISER, Beetroot Champion of the Sky!' }, { who: '🟢 Bob', text: 'I HEARD THE WINNER GETS A PRIZE.' }, { who: '🐂 Bruiser', text: 'The winner gets the FIZZY SODA GAUNTLET! But you\'ll never win! Nobody beats a beet!' }, { who: '🍩 Glazey', text: 'Bob! Press J just as your attack lands, and SPACE just as he charges into you!' }], options: [{ label: '⚔️ FIGHT!', act: () => setBattle(createBattle(w.save)) }, { label: 'Not yet', act: () => {} }] })
    else setDialog({ i: 0, ...npcDialog(w, nb.id) })
  }
  actRef.current.hint = () => { sfx.talk(); setDialog({ i: 0, lines: hint(wRef.current.save).map(text => ({ who: '🍩 Glazey', text })) }) }

  useEffect(() => {
    const mount = mountRef.current
    const w = wRef.current
    if (import.meta.env.DEV) window.__bob = { w, act: actRef.current }
    // ── three.js ──
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const skySwamp = new THREE.Color('#a8dcc8'), skyCandy = new THREE.Color('#ffd0ea'), skyBoss = new THREE.Color('#d8f0c0')
    scene.background = skySwamp.clone()
    scene.fog = new THREE.Fog(scene.background, 45, 150)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a7a, 1.5))
    const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(40, 80, 30); scene.add(sun)
    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.3, 400)
    const dyn = buildWorld(scene)
    const sky = buildSky(scene)
    const skyNpcs = { nimbus: makePuff('#ffffff', { beard: true }), drizzle: makePuff('#a8b8c8', { rain: true }), zippy: makePuff('#e8f4ff', { goggles: true }), muffinbottom: makeMuffin(), bruiser: makeBull(true) }
    for (const [id, m] of Object.entries(skyNpcs)) { const n = SKY_NPCS[id]; m.position.set(n.x, n.y, n.z); scene.add(m) }
    const wizardModel = makeKaleWizard(); wizardModel.visible = false; scene.add(wizardModel)
    const rideCloud = makeRideCloud(); rideCloud.visible = false; scene.add(rideCloud)
    const zippyRide = makeRideCloud(); zippyRide.visible = false; scene.add(zippyRide)
    const skyBlue = new THREE.Color('#8ad0ff')
    const cave = buildCave(scene)
    const ice = buildIce(scene)
    const iceSky = new THREE.Color('#d8ecff')
    const lava = buildLava(scene)
    const lavaSky = new THREE.Color('#5a2a2a')
    const lavaNpcs = { ember: makeSalamander('#ff8a3a', { beard: true }), sparky: makeSalamander('#ffd23a'), torchy: makeSalamander('#e8433a', { goggles: true }), muffincrisp: makeMuffin() }
    for (const [id, m] of Object.entries(lavaNpcs)) { const n = LAVA_NPCS[id]; m.position.set(n.x, terrainH(n.x, n.z), n.z); lava.group.add(m) }
    const torchyTurtle = makeTurtle(); torchyTurtle.position.set(LAVA_NPCS.torchy.x + 3, terrainH(LAVA_NPCS.torchy.x + 3, LAVA_NPCS.torchy.z), LAVA_NPCS.torchy.z); lava.group.add(torchyTurtle)
    const bobTurtle = makeTurtle('#3a2a4a'); bobTurtle.visible = false; scene.add(bobTurtle)
    const rivalTurtle = makeTurtle('#4a2222'); rivalTurtle.visible = false; scene.add(rivalTurtle)
    const onionModel = makeOnion(); onionModel.visible = false; scene.add(onionModel)
    const onionIce = makeIceBlock(); onionIce.visible = false; scene.add(onionIce)
    const iceNpcs = { sundae: makeSnowCone('#ff9ac8', { hat: 'top' }), slush: makeSnowCone('#8ad8ff'), shelly: makeSnowCone('#8affc8', { whistle: true }), muffinfrost: makeMuffin(), yeti: makeYeti() }
    for (const [id, m] of Object.entries(iceNpcs)) { const n = ICE_NPCS[id]; m.position.set(n.x, terrainH(n.x, n.z), n.z); ice.group.add(m) }
    const shellySnail = makeRideSnail('#8affc8'); shellySnail.position.set(ICE_NPCS.shelly.x + 2.5, terrainH(ICE_NPCS.shelly.x + 2.5, ICE_NPCS.shelly.z), ICE_NPCS.shelly.z); ice.group.add(shellySnail)
    const bobSnail = makeRideSnail('#e88a3a'); bobSnail.visible = false; scene.add(bobSnail)
    const slick = makeRideSnail('#8a5aff'); slick.visible = false; scene.add(slick)
    const saladModel = makeMegaSalad(); saladModel.visible = false; scene.add(saladModel)
    const partModels = { lettuce: makeLettuceLord(), tomato: makeTomato(true), cucumber: makeCucumberCaptain() }
    for (const m of Object.values(partModels)) { m.visible = false; scene.add(m) }
    const bigIce = makeIceBlock(); bigIce.visible = false; scene.add(bigIce)
    const partIce = makeIceBlock(); partIce.visible = false; scene.add(partIce)
    // falling snow (follows the camera around the ice land)
    const snowGeo = new THREE.BufferGeometry(), snowN = 500, snowPos = new Float32Array(snowN * 3)
    for (let i = 0; i < snowN; i++) { snowPos[i * 3] = (Math.random() - 0.5) * 80; snowPos[i * 3 + 1] = Math.random() * 30; snowPos[i * 3 + 2] = (Math.random() - 0.5) * 80 }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3))
    const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25 })); snow.visible = false; scene.add(snow)
    const fade = document.createElement('div'); fade.style.cssText = 'position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:3'; mount.appendChild(fade)
    const caveDark = new THREE.Color('#1a1028')
    const hemi = scene.children.find(o => o.isHemisphereLight)
    const bobLight = new THREE.PointLight(0xffd8a8, 0, 28, 1.2); scene.add(bobLight)
    const caveNpcs = { mayor: makeMole({ hat: 'top' }), doug: makeMole({ hat: 'hard' }), dusty: makeMole({ scarf: true }), muffinmiddle: makeMuffin() }
    for (const [id, m] of Object.entries(caveNpcs)) { const n = CAVE_NPCS[id]; m.position.set(n.x, n.y, n.z); cave.group.add(m) }
    const boulder = makeBoulder(); boulder.visible = false; scene.add(boulder)
    const mechModel = makeMech(); mechModel.visible = false; scene.add(mechModel)
    const emperorModel = makeEmperor(); emperorModel.visible = false; scene.add(emperorModel)
    const bobCart = makeCart(); bobCart.visible = false; scene.add(bobCart)
    const dustyCart = makeCart('#5a7a9a'); dustyCart.visible = false; scene.add(dustyCart)
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, THRONE.r * 2), new THREE.MeshBasicMaterial({ color: 0xff2a3a })); beam.geometry.translate(0, 0, THRONE.r); beam.visible = false; scene.add(beam)
    const flamePool = []
    const flame = (i) => { while (flamePool.length <= i) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.5, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.geometry.rotateX(Math.PI / 2); m.geometry.translate(0, 0, 2.25); scene.add(m); flamePool.push(m) } flamePool[i].visible = true; return flamePool[i] }

    // characters
    const bob = makeBob(); scene.add(bob)
    const donut = makeDonut(); scene.add(donut)
    const npcs = { ribbit: makeFrog('#6ad84a'), croaky: makeFrog('#b8a84a', true), muffin: makeMuffin(), gus: makeGus() }
    for (const [id, m] of Object.entries(npcs)) { const n = NPCS[id]; m.position.set(n.x, terrainH(n.x, n.z), n.z); m.rotation.y = Math.atan2(-n.x, 10 - n.z); scene.add(m) }
    const pets = {}
    let petModel = null, petId = null
    const candyMeshes = new Map()
    w.candies.forEach((c, i) => { const m = makeCandy(i, c.big); m.position.set(c.x, terrainH(c.x, c.z), c.z); scene.add(m); candyMeshes.set(c, m) })
    const enemyModels = new Map()
    const mkEnemyModel = (e) => e.type === 'pea' ? makePea(e.fromBoss) : e.type === 'carrot' ? makeCarrot() : e.type === 'bull' ? makeBull() : e.type === 'copter' ? makeCopter() : e.type === 'carrotbot' ? makeCarrotBot() : e.type === 'turnip' ? makeTurnip() : e.type === 'snowcauli' ? makeSnowCauli() : e.type === 'radish' ? makeRadish() : e.type === 'lentil' ? makeLentil() : e.type === 'eggplant' ? makeEggplant() : e.type === 'tomato' ? makeTomato() : e.type === 'crouton' ? makeCrouton() : makeCelery(e.type === 'crunch')
    let kingModel = null
    // pools
    const pool = (maker) => { const list = []; return { get(i) { while (list.length <= i) { const m = maker(); scene.add(m); list.push(m) } list[i].visible = true; return list[i] }, hideFrom(i) { for (let k = i; k < list.length; k++) list[k].visible = false } } }
    const shotPools = { pea: pool(() => makeShot('pea')), carrot: pool(() => makeShot('carrot')), celery: pool(() => makeShot('celery')), bomb: pool(() => makeShot('bomb')) }
    const bombPool = pool(makeBomb), spearPool = pool(makeSpear), leafPool = pool(makeLeaf), seedPool = pool(makeSeed), missilePool = pool(makeMissile), laserPool = pool(makeLaserShot)
    const shotPoolsExtra = { bull: pool(() => makeShot('celery')), copter: pool(() => makeCopter()), kale: pool(makeLeaf), carrotbot: pool(makeCarrotBot), turnip: pool(makeTurnip), laser: pool(makeLaserShot), icebolt: pool(makeIceBolt), snowball: pool(makeSnowball), icecube: pool(makeIceCube), tomato: pool(() => makeTomato()), crouton: pool(makeCrouton), snowcauli: pool(makeSnowCauli), radish: pool(makeRadish), lentil: pool(makeLentil), eggplant: pool(makeEggplant), fireball: pool(makeFireball) }
    const fireballPool = pool(makeFireball)
    const snowballPool = pool(makeSnowball), tomatoBombPool = pool(() => makeTomato()), discPool = pool(makeCucumberDisc)
    const warnPool = pool(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0xff3a3a, transparent: true, opacity: 0.45, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m })
    const boltPool = pool(() => new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 40), 3)), new THREE.LineBasicMaterial({ color: 0xfff26a })))
    const dropPool = pool(() => { const m = makeCandy(Math.floor(Math.random() * 6), false); m.scale.setScalar(0.8); return m })
    const wavePool = pool(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; return m })
    // particles
    const partGeo = new THREE.SphereGeometry(0.12, 6, 4)
    const parts = []
    const burst = (x, y, z, color, n = 12, sp = 5, size = 1) => {
      for (let i = 0; i < n; i++) {
        let p = parts.find(q => q.life <= 0)
        if (!p) { p = { mesh: new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color })), life: 0 }; scene.add(p.mesh); parts.push(p) }
        p.mesh.material.color.set(color); p.mesh.visible = true
        p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(size * (0.6 + Math.random() * 0.8))
        const a = Math.random() * Math.PI * 2, u = Math.random()
        p.v = new THREE.Vector3(Math.cos(a) * sp * u, sp * (0.4 + Math.random()), Math.sin(a) * sp * u); p.life = 0.6 + Math.random() * 0.5
      }
    }
    const ringFx = [] // expanding rings (burps, booms)
    const ringFX = (x, y, z, r, color) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 32), new THREE.MeshBasicMaterial({ color, transparent: true })); m.rotation.x = Math.PI / 2; m.position.set(x, y + 0.5, z); scene.add(m); ringFx.push({ m, r, t: 0 }) }

    // ── input ──
    const keys = new Set(), tapped = new Set(), released = new Set()
    const onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault()
      audio()
      if (battleRef.current) { if (!e.repeat) tapped.add(e.code); return }
      if (blockRef.current) return
      if (!e.repeat) tapped.add(e.code)
      keys.add(e.code)
      if (e.code === 'KeyE' && !e.repeat) actRef.current.interact()
      if (e.code === 'KeyH' && !e.repeat) actRef.current.hint()
      if ((e.code === 'KeyI' || e.code === 'Tab') && !e.repeat) setPanel('inv')
      if (e.code === 'Escape') setPanel('pause')
      if (e.code === 'KeyM') { setMuted(!isMuted()); force(x => x + 1) }
    }
    const onKeyUp = (e) => { if (keys.has(e.code)) released.add(e.code); keys.delete(e.code) }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    let camYaw = 0, camPitch = 0.38, dragging = null
    const onDown = (e) => { dragging = { x: e.clientX, y: e.clientY } }
    const onMove = (e) => { if (!dragging) return; camYaw -= (e.clientX - dragging.x) * 0.006; camPitch = Math.max(0.1, Math.min(1.1, camPitch + (e.clientY - dragging.y) * 0.004)); dragging = { x: e.clientX, y: e.clientY } }
    const onUp = () => { dragging = null }
    renderer.domElement.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    const onResize = () => { renderer.setSize(mount.clientWidth, mount.clientHeight); camera.aspect = mount.clientWidth / mount.clientHeight; camera.updateProjectionMatrix() }
    window.addEventListener('resize', onResize)

    playMusic('swamp')
    if (!w.save.intro) {
      w.save.intro = true
      setDialog({ i: 0, lines: [
        { who: '🍩 Glazey', text: 'Bob! BOB! Wake up! Terrible news!' },
        { who: '🟢 Bob', text: 'GO AWAY, DONUT. I\'M SLEEPING. AND HUNGRY. MOSTLY HUNGRY.' },
        { who: '🍩 Glazey', text: 'The Vegetable Council — King Broccoli, the Kale Wizard, Emperor Brussels and Mega Salad — they stole EVERY SNACK in the land!' },
        { who: '🟢 Bob', text: 'THEY TOOK MY SNACKS?!?!' },
        { who: '🍩 Glazey', text: 'Also the kingdom is in danger and you\'re a bit lost, but yes. Mainly the snacks.' },
        { who: '🟢 Bob', text: 'NOBODY TAKES BOB\'S SNACKS! I\'M GOING TO GET THEM BACK! ALL OF THEM! LOUDLY!' },
        { who: '🍩 Glazey', text: 'I\'ll come with you. I\'m a very wise old donut. Press H any time and I\'ll tell you what to do. Heh heh.' },
        { who: '🍩 Glazey', text: 'First: we need 30 candy to build a bridge over the river. Let\'s explore the swamp!' },
      ] })
    }

    // ── loop ──
    let last = performance.now(), raf = 0, t = 0, uiT = 0, saveT = 0, shake = 0
    const bubble = { text: null, t: 0 }
    let wasRolling = false, roll = 0, walk = 0
    const trail = [] // Gus's body follows his head
    const v3 = new THREE.Vector3()
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
      const b = w.bob, s = w.save
      topUp(s)
      // input → world direction (relative to the camera)
      let ix = 0, iz = 0
      for (const [k, [x, z]] of Object.entries(KEYS_MOVE)) if (keys.has(k)) { ix += x; iz += z }
      const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw)
      const mx = fx * iz + rx * ix, mz = fz * iz + rz * ix
      if (keys.has('KeyZ')) camYaw += dt * 2.2
      if (keys.has('KeyX')) camYaw -= dt * 2.2
      if (!blockRef.current) {
        step(w, {
          mx, mz,
          jump: keys.has('Space'), jumpPressed: tapped.has('Space'), jumpReleased: released.has('Space'),
          roll: keys.has('ShiftLeft') || keys.has('ShiftRight'),
          gobble: tapped.has('KeyJ'), swallow: tapped.has('KeyK'), zap: tapped.has('KeyL'), form: tapped.has('KeyF'), magic: tapped.has('KeyQ'), ix, iz,
        }, dt)
      }
      // the turn-based battle runs instead of the world
      const bt = battleRef.current
      if (bt) {
        if (tapped.has('KeyJ') && bt.act?.who === 'hero') press(bt)
        if ((tapped.has('Space') || tapped.has('KeyJ')) && bt.act?.who === 'foe') press(bt)
        const before = bt.act?.done
        stepBattle(bt, dt)
        if (bt.act && bt.act.done && !before) { const tm = bt.lastTiming; if (bt.act.who === 'hero') { if (bt.act.id === 'snack') sfx.heal?.() || sfx.bigCandy(); else if (bt.act.id === 'burp') sfx.burp(); else sfx.hit() } else sfx[tm === 'perfect' ? 'boing' : 'hurt']() ; if (tm === 'perfect') sfx.power(); shake = bt.act.who === 'foe' && tm !== 'perfect' ? 0.3 : 0.15 }
        if (bt.phase !== bt.lastPhase) { bt.lastPhase = bt.phase; setBattle({ ...bt }) }
      }
      tapped.clear(); released.clear()
      // the camera drifts behind Bob while he moves forward (and while rolling)
      const moving = Math.hypot(mx, mz) > 0.1
      if (w.race?.mode === 'fly' || w.race?.mode === 'cart' || w.race?.mode === 'snail' || w.race?.mode === 'turtle' || w.chase) { let d = (b.yaw + Math.PI) - camYaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; camYaw += d * Math.min(1, dt * 5) }
      else if (moving && iz >= 0 && !dragging && !keys.has('KeyZ') && !keys.has('KeyX')) {
        let d = (b.yaw + Math.PI) - camYaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2
        camYaw += d * Math.min(1, dt * (b.rolling ? 2.2 : 0.9) * (Math.abs(ix) > 0 && iz === 0 ? 0.6 : 1))
      }

      // ── events → sounds, particles, toasts ──
      for (const ev of w.events) {
        switch (ev.type) {
          case 'jump': sfx.jump(); break
          case 'spring': sfx.spring(); burst(b.x, b.y + 0.2, b.z, '#ffffff', 10, 4); break
          case 'land': sfx.land(); if (ev.hard) { shake = 0.2; burst(b.x, b.y + 0.1, b.z, '#d8c8a8', 10, 4) } break
          case 'candy': sfx.candy(); break
          case 'bigCandy': sfx.bigCandy(); burst(ev.x, b.y + 1, ev.z, '#ffd23a', 14, 5); break
          case 'gobble': sfx.gobble(); burst(ev.x, (ev.y || b.y) + 0.6, ev.z, '#ffffff', 8, 3); break
          case 'gobbleMiss': sfx.miss(); break
          case 'spit': sfx.spit(); break
          case 'swallow': sfx.swallow(); setTimeout(() => sfx.gross(), 150); break
          case 'copy': showToast(`${COPY[ev.kind].icon} ${COPY[ev.kind].name}! ${COPY[ev.kind].desc}`, 'power'); break
          case 'copyEnd': showToast('Your copied power wore off.'); break
          case 'burp': sfx.burp(); ringFX(ev.x, ev.y, ev.z, ev.r, '#c8ff8a'); shake = 0.3; break
          case 'enemyHit': sfx.hit(); burst(ev.x, ev.y + 1, ev.z, '#ffffff', 5, 3); break
          case 'enemyDie': sfx.poof(); burst(ev.x, ev.y + 0.6, ev.z, ev.type === 'carrot' ? '#ff8a1a' : '#6ad84a', 16, 6); break
          case 'hurt': sfx.hurt(); shake = 0.25; break
          case 'faint': showToast('😵 Bob fainted! Back to the last signpost (and you dropped some candy).', 'bad'); break
          case 'bonk': case 'trip': sfx.bonk(); burst(b.x, b.y + 1.5, b.z, '#ffe46a', 6, 2); break
          case 'smash': sfx.smash(); shake = 0.5; for (let k = 0; k < 4; k++) burst(ev.x + (k - 1.5) * 2, 2, ev.z, k % 2 ? '#d8b8ff' : '#b8e8ff', 16, 9, 2); showToast('💥 SMASH! The way north is open!', 'good'); persist(); break
          case 'splash': sfx.splash(); burst(b.x, 0, b.z, '#8ad8ff', 14, 5); break
          case 'throw': sfx.throw(); break
          case 'boom': sfx.boom(); burst(ev.x, ev.y + 0.5, ev.z, '#ff8a2a', 18, 7, 1.5); ringFX(ev.x, ev.y, ev.z, 3, '#ffaa3a'); shake = Math.max(shake, 0.2); break
          case 'stomp': sfx.squish(); break
          case 'checkpoint': sfx.coin(); showToast(`📍 ${ev.name} — checkpoint! Hearts refilled.`); persist(); break
          case 'lollipop': sfx.bigCandy(); showToast(`🍭 Golden lollipop! (${ev.n} / 3)`, 'good'); persist(); break
          case 'chip': sfx.power(); showToast(`✨ Secret GOLDEN CHIP! +10 candy (${ev.n} / ${ev.ice ? ICE_CHIPS.length : ev.lava ? LAVA_CHIPS.length : ev.sky ? SKY_CHIPS.length : ev.cave ? CAVE_CHIPS.length : CHIPS.length})`, 'good'); persist(); break
          case 'hat': sfx.power(); showToast(`🎩 New hat: ${HATS[ev.id].icon} ${HATS[ev.id].name}! (Press I to wear it)`, 'good'); persist(); break
          case 'power': sfx.power(); if (ev.id === 'popcorn') { setDialog({ i: 0, lines: [{ who: '🍿 THE KERNEL KILN', text: 'POP! POP-POP-POP! Bob became POPCORN BOB!' }, { who: '🟢 Bob', text: 'I\'M POPCORN! I\'M A SNACK! I\'M MY OWN FAVORITE SNACK!' }, { who: '🍩 Glazey', text: 'Popcorn Bob is tiny — he fits through cracks in the rock! And J goes POP, hitting everything around you.' }, { who: '🍩 Glazey', text: 'Find the ring of rocks with a tiny gap. Squeeze in and ride that geyser up! Press F to change forms.' }] }); persist(); break }
            if (ev.id === 'hot') { setDialog({ i: 0, lines: [{ who: '🌶️ GIANT CHILI', text: 'Bob became HOT SAUCE BOB!' }, { who: '🟢 Bob', text: 'HOT HOT HOT HOT HOT!! I LOVE IT! I HATE IT! I LOVE IT!' }, { who: '🍩 Glazey', text: 'Hot Sauce Bob runs super fast and breathes FIRE with J! Press F to switch back to normal Bob.' }, { who: '🍩 Glazey', text: 'Now go burn those roots east of Diggington!' }] }); persist(); break }
            if (ev.id === 'jelly') { setDialog({ i: 0, lines: [{ who: '🍮 MAGIC JELLY', text: 'Bob became JELLY BOB!' }, { who: '🟢 Bob', text: 'I\'M SO WOBBLY! THIS IS THE BEST DAY OF MY LIFE!' }, { who: '🍩 Glazey', text: 'Jelly Bob jumps WAY higher! Hold SPACE and let go to BOING. In the air, press J to JELLY SLAM!' }, { who: '🍩 Glazey', text: 'Use it to jump up the High Ledge past the chasm. Press F to switch forms.' }] }); persist(); break }
            if (ev.id === 'glide') { setDialog({ i: 0, lines: [{ who: '🥞 MAGIC PANCAKES', text: 'Bob learned PANCAKE GLIDE!' }, { who: '🍩 Glazey', text: 'Hold SPACE while you\'re falling and you\'ll flatten into a pancake and float!' }, { who: '🟢 Bob', text: 'I\'M A PANCAKE! THE BEST KIND OF FOOD! WAIT—' }, { who: '🍩 Glazey', text: 'Now glide down to Beetroot Ranch — the big island below Pancake Peak.' }] }); persist(); break } setDialog({ i: 0, lines: [{ who: '🍮 SPRING PUDDING', text: 'Bob learned SPRING JUMP!' }, { who: '🍩 Glazey', text: 'Hold SPACE to squish down… then LET GO to BOING way up high!' }, { who: '🟢 Bob', text: 'BOING! …THAT PUDDING WAS DELICIOUS, BY THE WAY.' }, { who: '🍩 Glazey', text: 'Now BOING up onto King Broccoli\'s cliff, far to the north!' }] }); persist(); break
          case 'factory': sfx.coin(); showToast(`🏭 The snack factory made ${ev.n} candy!`); break
          case 'built': sfx.build(); burst(BUILDS[ev.id].x, 1, BUILDS[ev.id].z, '#ffd23a', 24, 8, 1.5); showToast(`🔨 Built the ${BUILDS[ev.id].name}!`, 'good'); persist(); break
          case 'quest': { const qq = w.save.quests[ev.id]; if (ev.id === 'carrots' && qq.n >= QUESTS.carrots.goal) { completeQuest(w, 'carrots'); showToast(`🥕 Carrot Camp cleared! +${QUESTS.carrots.reward} candy`, 'good'); persist() } else if (qq) showToast(`${ALL_QUESTS[ev.id].name}: ${qq.n} / ${ALL_QUESTS[ev.id].goal}`) } break
          case 'questStart': sfx.coin(); showToast(`📜 New quest: ${ALL_QUESTS[ev.id].name}`); persist(); break
          case 'questDone': sfx.fanfare(); showToast(`✅ ${ALL_QUESTS[ev.id].name} done! +${ALL_QUESTS[ev.id].reward} candy`, 'good'); persist(); break
          case 'raceStart': sfx.beep(); break
          case 'raceGo': sfx.go(); break
          case 'ring': sfx.ring(); break
          case 'raceWin': sfx.fanfare(); showToast(`🏁 YOU WIN! Talk to ${{ zippy: 'Zippy', dusty: 'Dusty', slick: 'Shelly', torchy: 'Torchy' }[ev.id] || 'Gus'} for your prize!`, 'good'); persist(); break
          case 'raceLose': sfx.hurt(); showToast(`${{ zippy: '☁️ Zippy', dusty: '🦔 Dusty', slick: '🐌 Slick', torchy: '🦎 Torchy' }[ev.id] || '🐛 Gus'} won this time. Talk to them for a rematch!`, 'bad'); break
          case 'crunchWake': sfx.bossRoar(); showToast('🥬 SIR CRUNCHALOT, the giant celery knight!', 'boss'); break
          case 'thud': sfx.bonk(); shake = 0.25; break
          case 'crunchDefeated': sfx.fanfare(); showToast('🥬 Sir Crunchalot is defeated! The Spring Pudding appeared at the shrine!', 'good'); persist(); break
          case 'bossStart': sfx.bossRoar(); setDialog({ i: 0, lines: [{ who: '👑 King Broccoli', text: 'WHO DARES CLIMB MY THRONE?! Oh. It\'s a… blob. With legs.' }, { who: '🟢 Bob', text: 'GIVE ME BACK MY SNACKS, YOU BIG TREE!' }, { who: '👑 King Broccoli', text: 'NEVER! Snacks are UNHEALTHY! I shall turn you into a SIDE SALAD!' }, { who: '🍩 Glazey', text: 'Bob! When he throws broccoli bombs, GOBBLE one and SPIT it back at him!' }] }); break
          case 'bossThrow': sfx.throw(); break
          case 'bossStomp': sfx.stomp(); shake = 0.45; break
          case 'bossHit': sfx.hit(); break
          case 'bossStun': sfx.bonk(); break
          case 'kingDefeated': sfx.fanfare(); shake = 0.6; break
          case 'chapterClear': persist(); onEnd(1); break
          case 'shout': bubble.text = ev.text; bubble.t = 2.6; break
          case 'launch': sfx.boing(); setTimeout(() => sfx.whoosh(), 200); burst(b.x, b.y, b.z, '#ffffff', 20, 8); break
          case 'cloudDown': sfx.whoosh(); break
          case 'skyArrive': sfx.fanfare(); persist(); if (!w.save.intro2) { w.save.intro2 = true; persist(); setDialog({ i: 0, lines: [{ who: '🟢 Bob', text: 'WHOOOAAA! I\'M IN THE SKY! THERE ARE NO SNACKS IN THE SKY!' }, { who: '🍩 Glazey', text: 'Welcome to the Floating Sky Islands, Bob. The Kale Wizard lives at the top of Kale Tower.' }, { who: '☁️ Chief Nimbus', text: 'A visitor! Welcome to Puffton. Careful near the edges — if you fall off, you\'ll float all the way down to the ground!' }, { who: '🍩 Glazey', text: 'First, cross the rainbow to Pancake Peak. The magic pancakes there will teach you to GLIDE. Heh heh.' }, { who: '🍩 Glazey', text: 'Want to go back down to the ground? Just jump off the edge of any island — a cloud will float you down. (Or use the Esc menu.)' }] }) } break
          case 'groundArrive': sfx.land(); break
          case 'caught': sfx.whoosh(); burst(b.x, b.y, b.z, '#ffffff', 16, 4, 2); break
          case 'boing': sfx.boing(); break
          case 'glide': sfx.glide(); break
          case 'baby': sfx.bigCandy(); showToast(`☁️ Found a baby cloud! (${ev.n} / 3)`, 'good'); persist(); break
          case 'zap': sfx.zap(); break
          case 'hedgeBurn': sfx.smash(); shake = 0.4; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; burst(TOWER.x + Math.cos(a) * TOWER.hedge, TOWER.y + 2, TOWER.z + Math.sin(a) * TOWER.hedge, k % 2 ? '#3ab83a' : '#fff26a', 10, 6, 1.5) } showToast('⚡ The thorny kale hedge fizzled away!', 'good'); persist(); break
          case 'wizardStart': sfx.bossRoar(); setDialog({ i: 0, lines: [{ who: '🥬 Kale Wizard', text: 'Who dares burn my beautiful hedge?! It took me SIX HUNDRED YEARS to grow!' }, { who: '🟢 Bob', text: 'IT WAS UGLY. GIVE ME MY SNACKS.' }, { who: '🥬 Kale Wizard', text: 'Snacks?! SNACKS?! You shall eat your GREENS, blob! ALL of them! FOREVER!' }, { who: '🍩 Glazey', text: 'Bob! ZAP his leaf shield with L, then attack him while he\'s down!' }] }); break
          case 'wizardCast': sfx.shield(); break
          case 'wizardPoof': sfx.poof(); burst(ev.x, ev.y + 1, ev.z, '#8aff6a', 14, 5); break
          case 'wizardSummon': sfx.throw(); break
          case 'shieldBreak': sfx.smash(); shake = 0.3; break
          case 'shieldBlock': sfx.shield(); break
          case 'shieldUp': sfx.shield(); break
          case 'leafCrash': sfx.land(); burst(ev.x, ev.y + 0.3, ev.z, '#3ab83a', 10, 5); break
          case 'pop': sfx.squish(); burst(ev.x, ev.y + 0.3, ev.z, '#8a6a2a', 8, 3); break
          case 'drop': sfx.throw(); break
          case 'enemyFall': sfx.whoosh(); break
          case 'wizardDefeated': sfx.fanfare(); shake = 0.6; break
          case 'chapter2Clear': persist(); onEnd(2); break
          case 'holeDown': sfx.whoosh(); break
          case 'elevator': sfx.build(); break
          case 'caveArrive': sfx.land(); persist(); if (!w.save.intro3) { w.save.intro3 = true; persist(); setDialog({ i: 0, lines: [{ who: '🟢 Bob', text: 'IT\'S DARK DOWN HERE! AND IT SMELLS LIKE… DIRT. AND WORMS.' }, { who: '🦔 Mayor Mole', text: 'A visitor! Welcome to Diggington, the finest mole town under the swamp!' }, { who: '🍩 Glazey', text: 'Emperor Brussels is somewhere down here, Bob. Deep down. In his throne room.' }, { who: '🦔 Mayor Mole', text: 'Past the great chasm! You\'ll need a bridge. Talk to us if you need help, little blob.' }, { who: '🍩 Glazey', text: 'The Mole Elevator takes you back up to the swamp any time. Heh heh.' }] }) } break
          case 'form': sfx.form(); burst(b.x, b.y + 1, b.z, w.save.form === 'hot' ? '#ff5a1a' : w.save.form === 'jelly' ? '#ff8ac8' : '#6ad84a', 16, 5); showToast(w.save.form ? `${FORMS[w.save.form].icon} ${FORMS[w.save.form].name}! ${FORMS[w.save.form].desc}` : '🟢 Normal Bob', 'power'); break
          case 'noForm': showToast('You don\'t have any food forms yet!'); break
          case 'fire': sfx.fire(); break
          case 'rootsBurn': sfx.smash(); shake = 0.3; burst(30, -38, 5, '#ff8a1a', 30, 7, 1.5); showToast('🔥 The roots burned away! The Jelly Pool is that way!', 'good'); persist(); break
          case 'slamStart': sfx.jump(); break
          case 'slam': sfx.stomp(); shake = 0.35; ringFX(ev.x, ev.y, ev.z, 4.5, '#ff8ac8'); break
          case 'wobble': sfx.wobble(); break
          case 'turnipUp': sfx.squish(); burst(ev.x, b.y + 0.2, ev.z, '#8a6a4a', 10, 4); break
          case 'turnipDown': sfx.squish(); break
          case 'crystal': sfx.bigCandy(); showToast(`💎 Found a glow crystal! (${ev.n} / 3)`, 'good'); persist(); break
          case 'chaseStart': sfx.rumble(); shake = 0.6; showToast('😱 A GIANT BRUSSELS SPROUT! ROLL (SHIFT) TO ESCAPE!', 'boss'); break
          case 'chaseReset': sfx.crash(); shake = 0.5; showToast('SQUASHED! Try again — hold SHIFT to roll!', 'bad'); break
          case 'escaped': sfx.fanfare(); shake = 0.6; showToast('🎉 You escaped the giant sprout!', 'good'); persist(); break
          case 'cartCrash': sfx.crash(); shake = 0.35; break
          case 'emperorStart': sfx.bossRoar(); setDialog({ i: 0, lines: [{ who: '🌱 Emperor Brussels', text: 'SO! The blob who ruined King Broccoli AND the Kale Wizard! I have been expecting you!' }, { who: '🟢 Bob', text: 'YOU\'RE A SPROUT. A TINY SPROUT. IN A… WHAT IS THAT.' }, { who: '🌱 Emperor Brussels', text: 'BEHOLD! THE CARROT-TRON 3000! Built by my robot carrot army! Prepare to be… NOURISHED!' }, { who: '🍩 Glazey', text: 'Gobble its missiles and spit them back to stun it! When the vents glow, switch to Hot Sauce Bob (F) and BURN them (J)!' }] }); break
          case 'mechStun': sfx.bonk(); break
          case 'overheat': sfx.whoosh(); break
          case 'laserOn': sfx.laser(); showToast('⚡ LASER! Jump over it!', 'boss'); break
          case 'ventHit': sfx.hit(); burst(mechModel.position.x, mechModel.position.y + 4.4, mechModel.position.z, '#ff8a1a', 10, 4); break
          case 'mechBoom': sfx.boom(); sfx.smash(); shake = 0.8; for (let k = 0; k < 4; k++) burst(ev.x, ev.y + 2 + k, ev.z, k % 2 ? '#ff8a1a' : '#a8a8b8', 20, 9, 2); setDialog({ i: 0, lines: [{ who: '🌱 Emperor Brussels', text: 'MY CARROT-TRON! You… you… BLOB!' }, { who: '🟢 Bob', text: 'COME HERE, LITTLE SPROUT.' }, { who: '🍩 Glazey', text: 'He\'s tiny and fast! Turn into Jelly Bob (F), jump, and press J in the air to JELLY SLAM him!' }] }); break
          case 'emperorDefeated': sfx.fanfare(); shake = 0.6; break
          case 'chapter3Clear': persist(); onEnd(3); break
          case 'gondola': sfx.whoosh(); break
          case 'iceArrive': sfx.land(); persist(); if (!w.save.intro4) { w.save.intro4 = true; persist(); setDialog({ i: 0, lines: [{ who: '🟢 Bob', text: 'BRRRRR! IT\'S FREEZING! …WAIT. IS THAT SNOW… ICE CREAM?!' }, { who: '🍧 Mayor Sundae', text: 'Welcome to Brrrville, traveler! Please do not lick the buildings.' }, { who: '🍩 Glazey', text: 'Mega Salad is on top of Frozen Ice-Cream Mountain, Bob. The last member of the Vegetable Council.' }, { who: '🍧 Mayor Sundae', text: 'Nobody can cross Mint Lake to the mountain! Unless… Big Scoop the yeti teaches you his ice magic. He lives east of town.' }, { who: '🍩 Glazey', text: 'The gondola takes you back to the swamp any time. Heh heh.' }] }) } else showToast('🚡 Brrrville — welcome back!'); break
          case 'skilift': sfx.build(); break
          case 'liftArrive': sfx.land(); showToast('⛷️ Up on the mountain ledge!'); break
          case 'magic': sfx.form(); showToast(`${MAGIC[w.save.magic].icon} ${MAGIC[w.save.magic].name} — press L to cast`, 'power'); break
          case 'noMagic': showToast('You only know one kind of snack magic so far!'); break
          case 'freezeCast': sfx.freeze(); break
          case 'freezeHit': sfx.freeze(); burst(ev.x, (ev.y || b.y) + 1, ev.z, '#bff4ff', 16, 5); break
          case 'shatter': sfx.shatter(); burst(ev.x, (ev.y || b.y) + 1, ev.z, '#bff4ff', 24, 7, 1.3); shake = 0.25; break
          case 'thaw': break
          case 'melt': sfx.fire(); burst(ev.x, ev.y + 1.5, ev.z, '#ffffff', 12, 4); break
          case 'lakeFreeze': sfx.shatter(); sfx.power(); shake = 0.3; showToast('❄️ Mint Lake froze solid! Walk across — it\'s slippery!', 'good'); persist(); break
          case 'fallsFreeze': sfx.shatter(); sfx.power(); shake = 0.3; showToast('❄️ The syrup waterfall froze into an ice ramp!', 'good'); persist(); break
          case 'yetiStart': sfx.go(); showToast('❄️ SNOWBALL FIGHT! Gobble snow (J), spit it at Big Scoop (J). First to 5 hits!', 'boss'); break
          case 'yetiHit': sfx.snow(); showToast(`⛄ HIT! Big Scoop: ${ev.n} / 5`); break
          case 'yetiHitBob': sfx.snow(); burst(b.x, b.y + 1.2, b.z, '#ffffff', 12, 4); break
          case 'snowSplat': sfx.snow(); burst(ev.x, ev.y + 0.3, ev.z, '#ffffff', 8, 3); break
          case 'yetiWin': sfx.fanfare(); persist(); setDialog({ i: 0, lines: [{ who: '🦍 Big Scoop', text: 'HOO HOO HOO! You win, little blob! You\'re a snowball CHAMPION!' }, { who: '❄️ ICE-CREAM FREEZE', text: 'Bob learned ICE-CREAM FREEZE! Press Q to switch your snack magic, and L to cast it. (+ Fluffy Earmuffs hat!)' }, { who: '🟢 Bob', text: 'COLD MAGIC! IT TASTES LIKE MINT CHOCOLATE CHIP!' }, { who: '🍩 Glazey', text: 'Freeze enemies into ice blocks, then smash them. And freeze Mint Lake to cross it!' }] }); break
          case 'yetiLose': sfx.hurt(); setDialog({ i: 0, lines: [{ who: '🦍 Big Scoop', text: 'HOO HOO! Got you! Again? Again! Talk to me any time for another snowball fight!' }, { who: '🍩 Glazey', text: 'Keep moving so his snowballs miss, Bob — and stay close to him!' }] }); break
          case 'fuse': sfx.squish(); break
          case 'sprinkles': sfx.bigCandy(); showToast(`✨ Found a jar of magic sprinkles! (${ev.n} / 3)`, 'good'); persist(); break
          case 'saladStart': sfx.bossRoar(); setDialog({ i: 0, lines: [{ who: '🥗 MEGA SALAD', text: 'SO. You beat my friends. Broccoli. Kale. Brussels. Now face the BIGGEST, LEAFIEST, HEALTHIEST of us all!' }, { who: '🟢 Bob', text: 'YOU\'RE A BOWL OF LETTUCE.' }, { who: '🥗 MEGA SALAD', text: 'I AM SO MUCH MORE THAN LETTUCE! I have TOMATOES! CUCUMBERS! CROUTONS! And a LIGHT VINAIGRETTE!' }, { who: '🍩 Glazey', text: 'FREEZE him (Q, then L), then roll into him or jump on him! Jump over his dressing waves!' }] }); break
          case 'dressing': sfx.whoosh(); break
          case 'immune': { const now = performance.now(); if (now - (window.__lastImmune || 0) > 2500) { window.__lastImmune = now; showToast(ev.kind === 'onion0' ? '🧅 FREEZE Sir Onion first (❄️ L), then smash him!' : ev.kind === 'onion1' ? '🧅 This layer needs FIRE! (Hot Sauce Bob: F, then J)' : ev.kind === 'onion2' ? '🧅 This layer needs a POPCORN POP! (Popcorn Bob: F, then J)' : ev.kind === 'lettuce' ? '🥬 Only FIRE hurts the Lettuce Lord! (Hot Sauce Bob: F, then J)' : ev.kind === 'cucumber' ? '🥒 Only LIGHTNING hurts the Cucumber Captain! (Q for ⚡, then L)' : ev.kind === 'tomato' ? '🍅 FREEZE the Tomato Titan first (❄️ L), then smash him!' : '🥗 FREEZE Mega Salad first (❄️ L), then hit him!', 'boss') } sfx.shield() } break
          case 'saladSplit': sfx.boom(); shake = 0.6; burst(ev.x, ev.y + 3, ev.z, '#7ad84a', 30, 9, 1.6); setDialog({ i: 0, lines: [{ who: '🥗 MEGA SALAD', text: 'NOOOO! My bowl! Fine… TOSS THE SALAD! RISE, MY INGREDIENTS!' }, { who: '🟢 Bob', text: 'HE SPLIT INTO THREE?! THAT\'S CHEATING!' }, { who: '🍩 Glazey', text: 'Lettuce Lord: FIRE. Tomato Titan: FREEZE then smash. Cucumber Captain: LIGHTNING. Use everything you\'ve learned, Bob!' }] }); break
          case 'partDown': sfx.poof(); shake = 0.3; burst(ev.x, ev.y + 1, ev.z, ev.kind === 'lettuce' ? '#7ad84a' : ev.kind === 'tomato' ? '#e8203a' : '#d8f0a8', 24, 7, 1.4); showToast(ev.kind === 'lettuce' ? '🥬 The Lettuce Lord is toast!' : ev.kind === 'tomato' ? '🍅 The Tomato Titan is squashed!' : '🥒 The Cucumber Captain is pickled!', 'good'); break
          case 'saladDefeated': sfx.fanfare(); shake = 0.6; break
          case 'chapter4Clear': persist(); onEnd(4); break
          case 'balloon': sfx.whoosh(); break
          case 'lavaArrive': sfx.land(); persist(); if (!w.save.intro5) { w.save.intro5 = true; persist(); setDialog({ i: 0, lines: [{ who: '🟢 Bob', text: 'HOT! HOT HOT HOT! WHY IS EVERYTHING ON FIRE?!' }, { who: '🦎 Chief Ember', text: 'Welcome to Sizzleton, little blob! Mind the lava. It\'s… quite hot.' }, { who: '🍩 Glazey', text: 'The snacks went past this volcano, Bob. And the volcano is guarded by SIR ONION, the Weeping Knight.' }, { who: '🦎 Chief Ember', text: 'You\'ll need a bridge over the lava river. And the volcano\'s geysers will carry you up — if you time it right!' }, { who: '🍩 Glazey', text: 'The balloon takes you home any time. Heh. Heh heh.' }] }) } else showToast('🎈 Sizzleton — welcome back!'); break
          case 'burn': sfx.sizzle(); burst(ev.x, ev.y + 0.5, ev.z, '#ff7a1a', 14, 5); break
          case 'fizzle': sfx.sizzle(); burst(ev.x, ev.y + 0.3, ev.z, '#ff8a2a', 6, 2); break
          case 'geyser': sfx.geyser(); shake = 0.25; burst(ev.x, b.y, ev.z, '#ff8a2a', 20, 6, 1.4); break
          case 'popBurst': sfx.pop(); ringFX(ev.x, ev.y, ev.z, 5, '#fff2a8'); burst(ev.x, ev.y + 0.6, ev.z, '#fff8e0', 22, 7, 1.2); break
          case 'gem': sfx.bigCandy(); showToast(`💎 Found a fire gem! (${ev.n} / 3)`, 'good'); persist(); break
          case 'onionStart': sfx.bossRoar(); setDialog({ i: 0, lines: [{ who: '🧅 Sir Onion', text: '*sniff* Halt, blob! I am SIR ONION, the Weeping Knight! None shall pass to the fortress! *sniff*' }, { who: '🟢 Bob', text: 'WHY ARE YOU CRYING?' }, { who: '🧅 Sir Onion', text: 'I\'M AN ONION! I ALWAYS CRY! And soon YOU will too! I have FOUR LAYERS of armor!' }, { who: '🍩 Glazey', text: 'Peel him one layer at a time, Bob! First FREEZE him and smash him. Then FIRE. Then POPCORN POP. Then anything!' }] }); break
          case 'onionCry': sfx.sob(); break
          case 'onionRings': sfx.whoosh(); break
          case 'peel': sfx.shatter(); shake = 0.45; burst(ev.x, ev.y + 3, ev.z, ['#b878c8', '#e8b8e8', '#f8e8f8', '#fffbe8'][ev.layer], 30, 8, 1.6); showToast(ev.layer < 3 ? `🧅 PEELED! Next: ${['', '🔥 FIRE (Hot Sauce Bob)', '🍿 POPCORN POP', '💥 ANYTHING!'][ev.layer + 1]}` : '🧅 Sir Onion is down to nothing!', 'good'); break
          case 'onionDefeated': sfx.fanfare(); shake = 0.6; break
          case 'chapter5Clear': persist(); onEnd(5); break
          default: break
        }
      }
      w.events.length = 0

      // ── draw Bob ──
      const u = bob.userData
      bob.position.set(b.x, b.y, b.z)
      bob.rotation.y = b.yaw
      const sz = b.size
      let sy = 1, sxz = 1
      if (b.squash > 0) { sy = 0.8; sxz = 1.15 }
      if (b.charge > 0) { sy = 1 - b.charge * 0.45; sxz = 1 + b.charge * 0.25 }
      if (!b.onGround && b.vy > 4) { sy = 1.15; sxz = 0.9 }
      if (b.gliding) { sy = 0.35; sxz = 1.6 }
      rideCloud.visible = b.riding === true || (w.race?.mode === 'fly')
      bobTurtle.visible = w.race?.mode === 'turtle'
      if (bobTurtle.visible) { bobTurtle.position.set(b.x, b.y - 0.9, b.z); bobTurtle.rotation.y = b.yaw }
      rivalTurtle.visible = w.race?.mode === 'turtle'
      if (rivalTurtle.visible) { const g2 = w.race.gus; rivalTurtle.position.set(g2.x, terrainH(g2.x, g2.z), g2.z); rivalTurtle.rotation.y = g2.yaw || 0; lavaNpcs.torchy.position.set(g2.x, terrainH(g2.x, g2.z) + 0.9, g2.z); lavaNpcs.torchy.rotation.y = g2.yaw || 0 } else lavaNpcs.torchy.position.set(LAVA_NPCS.torchy.x, terrainH(LAVA_NPCS.torchy.x, LAVA_NPCS.torchy.z), LAVA_NPCS.torchy.z)
      bobSnail.visible = w.race?.mode === 'snail'
      if (bobSnail.visible) { bobSnail.position.set(b.x, b.y, b.z); bobSnail.rotation.y = b.yaw }
      slick.visible = w.race?.mode === 'snail'
      if (slick.visible) { const g2 = w.race.gus; slick.position.set(g2.x, terrainH(g2.x, g2.z), g2.z); slick.rotation.y = g2.yaw || 0 }
      bobCart.visible = w.race?.mode === 'cart'
      if (bobCart.visible) { bobCart.position.set(b.x, b.y - 0.75, b.z); bobCart.rotation.y = b.yaw }
      dustyCart.visible = w.race?.mode === 'cart'
      if (dustyCart.visible) { const g2 = w.race.gus; dustyCart.position.set(g2.x, -39.95, g2.z); dustyCart.rotation.y = g2.yaw || 0; caveNpcs.dusty.position.set(g2.x, -39.4, g2.z); caveNpcs.dusty.rotation.y = g2.yaw || 0 } else caveNpcs.dusty.position.set(CAVE_NPCS.dusty.x, CAVE_NPCS.dusty.y, CAVE_NPCS.dusty.z)
      if (b.slamming) { sy = 0.7; sxz = 1.25 }
      if (rideCloud.visible) { rideCloud.position.set(b.x, b.y - 0.2, b.z); rideCloud.rotation.y = b.yaw }
      bob.scale.set(sz * sxz, sz * sy, sz * sxz)
      if (b.rolling) { roll += b.speed * dt / 0.8; u.rig.rotation.x = roll; u.rig.position.y = 0.15 * Math.abs(Math.sin(roll)) } else { roll = 0; u.rig.rotation.x = b.trip > 0 ? 1.3 : 0; u.rig.position.y = 0 }
      if (b.rolling !== wasRolling) { wasRolling = b.rolling; for (const l of u.legs) l.visible = !b.rolling }
      walk += b.speed * dt * 1.6
      u.legs.forEach((l, i) => { l.rotation.x = b.onGround && b.speed > 0.5 ? Math.sin(walk + i * Math.PI) * 0.8 : !b.onGround ? -0.4 : 0 })
      const open = b.gobbleT > 0 ? 3.2 : b.spitT > 0 ? 2.2 : b.gross > 0 ? 1.8 : 1
      u.mouth.scale.set(b.gobbleT > 0 ? 1.4 : 1, open, 1)
      u.tongue.visible = b.gross > 0.2
      for (const e of u.eyes) e.scale.y = b.gross > 0 ? 0.25 : b.trip > 0 ? 0.15 : 1
      for (const c of u.cheeks) c.visible = !!b.held
      const form = s.form
      u.bodyMat.transparent = form === 'jelly'; u.bodyMat.opacity = form === 'jelly' ? 0.72 : 1
      if (form === 'jelly' && b.onGround) { const wob = Math.sin(t * 14) * 0.05; bob.scale.x *= 1 + wob; bob.scale.y *= 1 - wob }
      if (form === 'hot' && Math.random() < dt * 14) burst(b.x + (Math.random() - 0.5) * 0.8, b.y + 1.5 * b.size, b.z + (Math.random() - 0.5) * 0.8, Math.random() < 0.5 ? '#ff5a1a' : '#ffd23a', 1, 2, 0.8)
      if (form === 'popcorn' && Math.random() < dt * 4) burst(b.x + (Math.random() - 0.5) * 0.6, b.y + 0.7, b.z + (Math.random() - 0.5) * 0.6, '#fff8e0', 1, 2, 1.2)
      const tint = form === 'popcorn' ? new THREE.Color('#fff2b8') : form === 'hot' ? new THREE.Color('#ff3a1a') : form === 'jelly' ? new THREE.Color('#ff7ab8') : b.gross > 0 ? new THREE.Color('#b8d84a') : b.copy ? new THREE.Color({ pea: '#5ad84a', carrot: '#ffaa4a', celery: '#c8ffaa', bomb: '#6ad84a' }[b.copy.kind]) : u.base
      u.bodyMat.color.lerp(tint, Math.min(1, dt * 8))
      bob.visible = !(b.inv > 0 && Math.floor(t * 14) % 2 === 0)
      const sh = groundH(w, b.x, b.z, b.y + 0.3)
      u.shadow.visible = sh > -900 && b.y - sh < 30
      u.shadow.position.y = sh - b.y + 0.03
      setBobHat(bob, s.hat)
      if (u.hat?.userData.spin) u.hat.userData.spin.rotation.y += dt * (4 + b.speed * 2)

      // Glazey floats beside Bob
      const dx = b.x - Math.sin(b.yaw) * 1.4 + Math.cos(b.yaw) * 1.4, dz = b.z - Math.cos(b.yaw) * 1.4 - Math.sin(b.yaw) * 1.4
      donut.position.x += (dx - donut.position.x) * Math.min(1, dt * 3)
      donut.position.z += (dz - donut.position.z) * Math.min(1, dt * 3)
      donut.position.y += (b.y + 2.1 + Math.sin(t * 2) * 0.2 - donut.position.y) * Math.min(1, dt * 3)
      donut.lookAt(camera.position.x, donut.position.y, camera.position.z)
      donut.userData.ring.rotation.z = Math.sin(t * 1.3) * 0.15

      // NPCs
      for (const [id, m] of Object.entries(npcs)) {
        if (id === 'gus' && w.race) continue
        const n = NPCS[id], d = Math.hypot(b.x - n.x, b.z - n.z)
        if (d < 12) { const want = Math.atan2(b.x - n.x, b.z - n.z); let dd = want - m.rotation.y; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2; m.rotation.y += dd * Math.min(1, dt * 4) }
        m.position.y = terrainH(n.x, n.z) + Math.abs(Math.sin(t * 2 + n.x)) * (id === 'muffin' ? 0.08 : 0.04)
      }
      // Gus (races!)
      {
        const g = npcs.gus
        let gx = NPCS.gus.x, gz = NPCS.gus.z, gyaw = g.rotation.y
        if (w.race) { gx = w.race.gus.x; gz = w.race.gus.z; gyaw = w.race.gus.yaw ?? gyaw; g.position.set(gx, terrainH(gx, gz), gz); g.rotation.y = gyaw }
        trail.unshift([g.position.x, g.position.z]); if (trail.length > 60) trail.pop()
        g.userData.segs.forEach((sg, k) => { if (!k) return; sg.position.set(0, Math.abs(Math.sin(t * 8 + k)) * 0.15, -k * 0.55) })
      }
      // the sky folks
      for (const [id, m] of Object.entries(skyNpcs)) {
        const n = SKY_NPCS[id]
        if (id === 'zippy' && w.race?.mode === 'fly') { m.position.set(w.race.gus.x, w.race.gus.y + 0.2, w.race.gus.z); m.rotation.y = w.race.gus.yaw ?? 0; zippyRide.visible = true; zippyRide.position.set(m.position.x, m.position.y - 0.3, m.position.z); zippyRide.rotation.y = m.rotation.y; continue }
        if (id === 'zippy') zippyRide.visible = false
        if (id === 'bruiser' && battleRef.current) continue
        m.position.set(n.x, n.y + (id === 'bruiser' ? 0 : Math.sin(t * 2 + n.x) * 0.15), n.z)
        if (Math.hypot(b.x - n.x, b.z - n.z) < 14) m.rotation.y = Math.atan2(b.x - n.x, b.z - n.z)
      }
      // the Kale Wizard
      const wz = w.wizard
      wizardModel.visible = !!wz && !(wz.flash > 0 && Math.floor(t * 30) % 2 === 0)
      if (wz) {
        wizardModel.position.set(wz.x, wz.y, wz.z); wizardModel.rotation.y = wz.yaw
        const wu = wizardModel.userData
        wu.shield.visible = wz.shield; wu.leafRing.visible = wz.shield; wu.leafRing.rotation.y = t * 2
        wu.staff.rotation.x = wz.state === 'leaves' || wz.state === 'rain' ? -Math.sin(t * 12) * 0.6 : 0
        wizardModel.rotation.z = wz.state === 'grounded' ? Math.sin(t * 6) * 0.25 : wz.state === 'dead' ? Math.min(1.4, (3 - wz.st) * 0.6) : 0
        wizardModel.scale.setScalar(wz.angry ? 1.12 : 1)
      }
      // sky things that change
      sky.skyMushroom.visible = !!s.beaten.king || UNLOCK_ALL
      if (sky.skyMushroom.visible) sky.skyMushroom.userData.cap.scale.y = 0.6 + Math.sin(t * 3) * 0.04
      sky.rainbows.rainbow.visible = !!s.builds.rainbow
      sky.plots.rainbow.visible = !s.builds.rainbow
      sky.hedge.visible = !s.hedgeBurned
      sky.babies.forEach((m, i) => { m.visible = !s.got.babies.includes(i); m.position.y = BABY_CLOUDS[i][2] + Math.sin(t * 2 + i) * 0.3; m.rotation.y = t })
      sky.chips.forEach((m, i) => { m.visible = !s.got.skychips.includes(i); m.rotation.y = t * 2 })
      sky.rings.forEach((r, i) => { r.visible = w.race?.mode === 'fly' && w.race.state === 'go' && i >= w.race.ring; if (r.visible) r.scale.setScalar(i === w.race.ring ? 1 + Math.sin(t * 8) * 0.06 : 0.85) })
      sky.downArrow.position.y = 72.4 + Math.sin(t * 3) * 0.3
      sky.clouds.forEach((c, i) => { c.position.x += dt * (0.6 + (i % 3) * 0.3); if (c.position.x > 130) c.position.x = -130 })
      // the ice land
      const inIce = b.x > ICE_X || (w.flight?.kind === 'gondola' && w.flight.tx > ICE_X)
      ice.group.visible = b.x > ICE_X - 300
      ice.swampStation.visible = !!s.beaten.emperor || UNLOCK_ALL
      ice.lake.visible = !s.frozen.lake; ice.lakeIce.visible = !!s.frozen.lake
      ice.fallsIce.visible = !!s.frozen.falls; ice.fallsFlow.visible = !s.frozen.falls
      ice.fallsFlow.children.forEach((c, i) => { c.material.opacity = 0.55 + Math.sin(t * 6 + i) * 0.1 })
      ice.skilift.visible = !!s.builds.skilift; ice.plots.skilift.visible = !s.builds.skilift
      ice.igloos.visible = !!s.builds.igloos; ice.plots.igloos.visible = !s.builds.igloos
      ice.sprinkles.forEach((m, i) => { m.visible = !s.got.sprinkles.includes(i); m.rotation.y = t * 1.5 })
      ice.chips.forEach((m, i) => { m.visible = !s.got.icechips.includes(i); m.rotation.y = t * 2 })
      ice.snailRings.forEach((r2, i) => { r2.visible = w.race?.mode === 'snail' && w.race.state === 'go' && (w.race.ring % 6) === i })
      for (const [id, m] of Object.entries(iceNpcs)) {
        const n = ICE_NPCS[id]
        if (id === 'yeti' && w.yetiFight) { const f = w.yetiFight; m.position.set(f.x, f.y, f.z); m.rotation.y = Math.atan2(b.x - f.x, b.z - f.z); m.userData.arms[1].rotation.x = Math.sin(t * 6) * 0.8; continue }
        if (id === 'yeti') m.position.set(n.x, terrainH(n.x, n.z), n.z)
        if (Math.hypot(b.x - n.x, b.z - n.z) < 14) m.rotation.y = Math.atan2(b.x - n.x, b.z - n.z)
      }
      const fl = w.flight
      fade.style.background = fl?.kind === 'balloon' ? '#ffb070' : '#fff'
      fade.style.opacity = fl?.kind === 'gondola' || fl?.kind === 'balloon' ? String(Math.max(0, Math.sin(Math.min(1, fl.t / fl.dur) * Math.PI) * 1.6 - 0.3)) : '0'
      snow.visible = inIce
      if (inIce) { snow.position.set(camera.position.x, camera.position.y - 10, camera.position.z); const sp = snowGeo.attributes.position.array; for (let i = 0; i < snowN; i++) { sp[i * 3 + 1] -= dt * 3; sp[i * 3] += Math.sin(t + i) * dt * 0.5; if (sp[i * 3 + 1] < 0) sp[i * 3 + 1] = 30 } snowGeo.attributes.position.needsUpdate = true }
      // the volcano land
      const inLava = b.x < LAVA_X || (w.flight?.kind === 'balloon' && w.flight.tx < LAVA_X)
      lava.group.visible = b.x < LAVA_X + 300
      lava.swampBalloon.visible = !!s.beaten.salad || UNLOCK_ALL
      lava.swampBalloon.userData.bal.position.y = 6 + Math.sin(t * 1.5) * 0.3; lava.balloonBack.userData.bal.position.y = 6 + Math.sin(t * 1.5 + 1) * 0.3
      lavaMat.color.setHSL(0.05 + Math.sin(t * 2) * 0.015, 1, 0.52 + Math.sin(t * 3) * 0.04)
      lava.obsidian.visible = !!s.builds.obsidian; lava.plots.obsidian.visible = !s.builds.obsidian
      lava.spa.visible = !!s.builds.spa; lava.plots.spa.visible = !s.builds.spa
      lava.geysers.forEach((gg, i) => { const on = geyserOn(w, GEYSERS[i]); gg.col.visible = on; if (on) gg.col.scale.set(1 + Math.sin(t * 30) * 0.1, 1, 1 + Math.sin(t * 30) * 0.1); else if (((w.t + GEYSERS[i].phase) % 3.2) > 2.6 && Math.random() < dt * 20 && inLava) burst(GEYSERS[i].x, GEYSERS[i].y + 0.4, GEYSERS[i].z, '#ff8a2a', 1, 3) })
      lava.smoke.forEach((p, i) => { const k = ((t * 0.12 + i / lava.smoke.length) % 1); p.position.set(CONE.x + Math.sin(i * 2.3) * 4 + k * 6, CRATER.h + 4 + k * 26, CONE.z + Math.cos(i * 1.7) * 4); p.scale.setScalar(0.6 + k * 1.6); p.material.opacity = 0.45 * (1 - k) })
      lava.turtleRings.forEach((r2, i) => { r2.visible = w.race?.mode === 'turtle' && w.race.state === 'go' && (w.race.ring % 6) === i })
      lava.gems.forEach((m, i) => { m.visible = !s.got.gems.includes(i); m.rotation.y = t * 2 })
      lava.chips.forEach((m, i) => { m.visible = !s.got.lavachips.includes(i); m.rotation.y = t * 2 })
      lava.kiln.children.forEach((c, i) => { if (c.geometry?.type === 'SphereGeometry' && i > 3) c.position.y = 4.3 + Math.abs(Math.sin(t * 6 + i)) * 0.8 })
      for (const [id, m] of Object.entries(lavaNpcs)) { if (id === 'torchy' && w.race?.mode === 'turtle') continue; const n = LAVA_NPCS[id]; if (Math.hypot(b.x - n.x, b.z - n.z) < 14) m.rotation.y = Math.atan2(b.x - n.x, b.z - n.z) }
      // Sir Onion
      const on = w.onion
      onionModel.visible = !!on && on.state !== 'gone' && !(on.flash > 0 && Math.floor(t * 30) % 2 === 0)
      if (on) {
        const u2 = onionModel.userData
        onionModel.position.set(on.x, on.y - (on.state === 'dead' ? (3 - on.st) * 1.2 : 0), on.z); onionModel.rotation.y = on.yaw || 0
        u2.layers.forEach((l, i) => { l.visible = i >= on.layer })
        const rTop = u2.rad[on.layer]
        u2.face.position.z = rTop * 0.95; u2.face.position.y = (rTop - 2.5) * 1.2
        u2.helm.position.y = rTop * 2 - 0.1; u2.sword.rotation.x = on.state === 'charge' ? -1.2 : Math.sin(t * 2) * 0.2
        u2.face.children.forEach(c => { if (c.material?.color?.getHex?.() === 0x8ad8ff) c.position.y = 2.6 - ((t * 1.5) % 1) * 1.2 })
        onionIce.visible = on.frozen > 0; if (onionIce.visible) { onionIce.position.set(on.x, on.y, on.z); onionIce.scale.set(rTop * 2.4, rTop * 2.6, rTop * 2.4) }
        if (on.state === 'tears' && Math.random() < dt * 25) burst(on.x + (Math.random() - 0.5) * 2, on.y + rTop * 1.6, on.z + 1.5, '#8ad8ff', 1, 3)
      } else onionIce.visible = false
      // Mega Salad
      const sk = w.salad
      saladModel.visible = !!sk && sk.hp > 0 && !(sk.flash > 0 && Math.floor(t * 30) % 2 === 0)
      if (sk && sk.hp > 0) { saladModel.position.set(sk.x, sk.y + (sk.state === 'dressing' && sk.st > 1 ? Math.sin(t * 20) * 0.1 : 0), sk.z); saladModel.rotation.y = sk.yaw || 0; saladModel.scale.setScalar(1 + Math.sin(t * 3) * 0.02) }
      bigIce.visible = !!sk && sk.hp > 0 && sk.frozen > 0
      if (bigIce.visible) { bigIce.position.set(sk.x, sk.y, sk.z); bigIce.scale.set(7.5, 6.5, 7.5) }
      partIce.visible = false
      for (const [kind, m] of Object.entries(partModels)) {
        const p = w.saladParts.find(q => q.kind === kind)
        m.visible = !!p && p.hp > 0 && !(p.flash > 0 && Math.floor(t * 30) % 2 === 0)
        if (p && p.hp > 0) { m.position.set(p.x, p.y, p.z); m.rotation.y = p.yaw || 0; if (kind === 'cucumber') m.rotation.y += t * 3; if (p.frozen > 0) { partIce.visible = true; partIce.position.set(p.x, p.y, p.z); partIce.scale.set(3.2, 3.4, 3.2) } }
      }
      // the caves
      for (const [id, m] of Object.entries(caveNpcs)) { if (id === 'dusty' && w.race?.mode === 'cart') continue; const n = CAVE_NPCS[id]; if (Math.hypot(b.x - n.x, b.z - n.z) < 14 && b.y < CAVE_Y) m.rotation.y = Math.atan2(b.x - n.x, b.z - n.z) }
      cave.hole.visible = !!s.beaten.wizard || UNLOCK_ALL
      cave.rope.visible = !!s.builds.rope
      cave.plots.rope.visible = !s.builds.rope; cave.plots.rails.visible = !s.builds.rails
      cave.roots.visible = !s.rootsBurned
      cave.jelly.scale.set(1 + Math.sin(t * 5) * 0.08, 1 - Math.sin(t * 5) * 0.08, 1 + Math.sin(t * 5) * 0.08)
      cave.chili.visible = true
      cave.crystals.forEach((m, i) => { m.visible = !s.got.crystals.includes(i); m.rotation.y = t * 1.5 })
      cave.chips.forEach((m, i) => { m.visible = !s.got.cavechips.includes(i); m.rotation.y = t * 2 })
      boulder.visible = !!(w.chase && w.chase.x != null)
      if (boulder.visible) { boulder.position.set(w.chase.x, w.chase.y + 3.1, w.chase.z); boulder.rotation.y = w.chase.yaw; boulder.children[0].rotation.x += dt * w.chase.v / 3.1; boulder.rotation.x = 0 }
      const mc = w.mech
      mechModel.visible = !!mc
      if (mc) {
        mechModel.position.set(mc.x, mc.y + (mc.state === 'stomp' ? Math.max(0, Math.sin(Math.min(1, (1.3 - mc.st) / 0.9) * Math.PI)) * 3 : 0), mc.z); mechModel.rotation.y = mc.yaw
        const steaming = mc.open > 0 || mc.stun > 0
        mechModel.userData.vents.forEach((v, i) => { v.group.visible = mc.vents[i].hp > 0; v.grill.material.color.set(steaming ? (Math.floor(t * 8) % 2 ? '#ff6a1a' : '#ffd23a') : '#3a1a1a') })
        if (steaming && Math.random() < dt * 10) burst(mc.x + (Math.random() - 0.5) * 3, mc.y + 5, mc.z + (Math.random() - 0.5) * 3, '#dddddd', 1, 3, 1.5)
        mechModel.userData.arms.forEach((a, i) => { a.rotation.x = mc.state === 'missiles' ? -0.6 : Math.sin(t * 2 + i) * 0.1 })
        mechModel.rotation.z = mc.stun > 0 ? Math.sin(t * 20) * 0.04 : 0
      }
      beam.visible = !!w.beams.length && !!mc
      if (beam.visible) { beam.position.set(mc.x, THRONE.y + 0.5, mc.z); beam.rotation.y = w.beams[0].a }
      const em = w.emperor
      emperorModel.visible = !!em && !(em.flash > 0 && Math.floor(t * 30) % 2 === 0)
      if (em) { emperorModel.position.set(em.x, em.y, em.z); emperorModel.rotation.y = em.yaw; emperorModel.rotation.z = em.state === 'dead' ? Math.min(1.5, (3 - em.st)) : 0 }
      w.fires.forEach((f, i) => { const m = flame(i); m.position.set(f.x, f.y, f.z); m.rotation.y = f.yaw; const k = f.t / 0.5; m.scale.set(0.4 + k * 0.8, 0.4 + k * 0.8, 0.5 + k * 0.6); m.material.opacity = 0.55 * (1 - k); if (Math.random() < 0.5) burst(f.x + Math.sin(f.yaw) * (1 + k * 4), f.y, f.z + Math.cos(f.yaw) * (1 + k * 4), k < 0.4 ? '#ffd23a' : '#ff5a1a', 1, 2, 0.9); m.material.color.set(k < 0.3 ? '#ffd23a' : '#ff5a1a') }); for (let i = w.fires.length; i < flamePool.length; i++) flamePool[i].visible = false
      // pets follow
      if (s.pet !== petId) { if (petModel) scene.remove(petModel); petId = s.pet; petModel = petId ? (pets[petId] ||= makePet(petId)) : null; if (petModel) { scene.add(petModel); petModel.position.set(b.x, b.y, b.z) } }
      if (petModel) {
        const px = b.x - Math.sin(b.yaw) * 2 - Math.cos(b.yaw) * 1, pz = b.z - Math.cos(b.yaw) * 2 + Math.sin(b.yaw) * 1
        const d = Math.hypot(px - petModel.position.x, pz - petModel.position.z)
        if (d > 0.5) { petModel.position.x += (px - petModel.position.x) * Math.min(1, dt * 3); petModel.position.z += (pz - petModel.position.z) * Math.min(1, dt * 3); petModel.rotation.y = Math.atan2(px - petModel.position.x, pz - petModel.position.z) }
        if (d > 30) petModel.position.set(px, 0, pz)
        const pg = groundH(w, petModel.position.x, petModel.position.z, b.y + 0.5)
        petModel.position.y = (pg > -900 ? pg : b.y) + Math.abs(Math.sin(t * 9)) * 0.12
      }

      // candies
      for (const [c, m] of candyMeshes) { if (c.taken) { if (m.visible) m.visible = false; continue } const near = Math.abs(c.x - b.x) < 80 && Math.abs(c.z - b.z) < 80; m.visible = near; if (near) { m.rotation.y = t * 2 + c.x; m.position.y = terrainH(c.x, c.z) + (c.big ? 0.2 : 0.5) + Math.sin(t * 3 + c.z) * 0.12 } }
      w.drops.forEach((d, i) => { const m = dropPool.get(i); m.position.set(d.x, d.y, d.z); m.rotation.y = t * 4 }); dropPool.hideFrom(w.drops.length)

      // enemies
      const seen = new Set()
      for (const e of w.enemies) {
        if (!e.alive) continue
        if (Math.abs(e.x - b.x) > 90 || Math.abs(e.z - b.z) > 90) continue
        seen.add(e.id)
        let m = enemyModels.get(e.id)
        if (!m) { m = mkEnemyModel(e); scene.add(m); enemyModels.set(e.id, m) }
        m.position.set(e.x, e.y, e.z)
        m.rotation.y = e.yaw
        m.visible = !(e.flash > 0 && Math.floor(t * 30) % 2 === 0)
        if (e.type === 'pea') { const st = e.y > terrainH(e.x, e.z) + 0.05 ? 1.15 : 0.85; m.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st)) }
        else if (e.type === 'carrot') { m.rotation.z = Math.sin(e.t * 8) * 0.06; m.userData.spear.rotation.x = Math.sin(e.t * 2) * 0.2 }
        if (e.frozen > 0) { if (!m.userData.ice) { m.userData.ice = makeIceBlock(); m.add(m.userData.ice) } m.userData.ice.visible = true; const sc = SPEC_SIZE[e.type] || 1.6; m.userData.ice.scale.set(sc, sc * 1.2, sc) } else if (m.userData.ice) m.userData.ice.visible = false
        if (e.type === 'tomato' && e.fuse != null) m.scale.setScalar(1 + (1.2 - e.fuse) * 0.5 + Math.sin(t * 30) * 0.05)
        else if (e.type === 'copter') { m.userData.prop.rotation.y += dt * (e.stun > 0 ? 3 : 30); m.rotation.z = e.stun > 0 ? 1.2 : Math.sin(t * 3 + e.id) * 0.1 }
        else {
          const big = e.type === 'crunch' ? 1.8 : 1
          m.rotation.x = e.state === 'windup' ? -0.25 : e.state === 'charge' ? 0.3 : 0
          if (e.state === 'windup') m.position.x += Math.sin(t * 60) * 0.06 * big
          if (e.state === 'dizzy' || e.stun > 0) m.rotation.y = e.yaw + Math.sin(t * 10) * 0.4
        }
      }
      for (const [id, m] of enemyModels) if (!seen.has(id)) { scene.remove(m); enemyModels.delete(id) }
      // King Broccoli
      if (w.boss && !kingModel) { kingModel = makeKing(); scene.add(kingModel); playMusic('boss') }
      if (kingModel) {
        const k = w.boss
        if (!k) { scene.remove(kingModel); kingModel = null } else {
          kingModel.position.set(k.x, k.y, k.z)
          kingModel.rotation.y = k.yaw
          const st = k.state
          if (st === 'stomp') kingModel.position.y = k.y + Math.max(0, Math.sin(Math.min(1, (1.3 - k.st) / 0.85) * Math.PI)) * 4
          if (st === 'throw') kingModel.userData.arms.forEach((a, i) => { a.rotation.x = -Math.sin(t * 10 + i) * 1.2 })
          else kingModel.userData.arms.forEach((a) => { a.rotation.x *= 0.9 })
          if (st === 'stunned') { kingModel.rotation.y = k.yaw + Math.sin(t * 8) * 0.5; kingModel.rotation.z = Math.sin(t * 5) * 0.12 } else kingModel.rotation.z = 0
          if (st === 'dead') { kingModel.rotation.z = Math.min(1.5, kingModel.rotation.z + dt * 1.2); kingModel.position.y = k.y - (3 - k.st) * 0.6 }
          kingModel.visible = !(k.flash > 0 && Math.floor(t * 30) % 2 === 0)
          kingModel.scale.setScalar(k.angry ? 1.12 : 1)
        }
      }
      // projectiles
      const counts = { pea: 0, carrot: 0, celery: 0, bomb: 0 }
      const cx2 = {}
      for (const sh of w.shots) { const P = shotPools[sh.kind] || shotPoolsExtra[sh.kind]; const m = P.get(sh.kind in counts ? counts[sh.kind]++ : (cx2[sh.kind] = (cx2[sh.kind] || 0) + 1) - 1); if (sh.kind in shotPoolsExtra) m.scale.setScalar(sh.kind === 'laser' ? 1 : 0.6); m.position.set(sh.x, sh.y, sh.z); m.rotation.y = Math.atan2(sh.vx, sh.vz); if (sh.kind === 'pea') m.rotation.x = t * 10 }
      for (const k of Object.keys(counts)) shotPools[k].hideFrom(counts[k])
      for (const k of Object.keys(shotPoolsExtra)) shotPoolsExtra[k].hideFrom(cx2[k] || 0)
      let nb = 0, ns = 0, nl = 0, nsd = 0, nm = 0, nla = 0, nsb = 0, ntb = 0, ndc = 0, nfb = 0
      for (const sh of w.eshots) {
        if (sh.kind === 'fireball') { const m = fireballPool.get(nfb++); m.position.set(sh.x, sh.y, sh.z); continue }
        if (sh.kind === 'snowball') { const m = snowballPool.get(nsb++); m.position.set(sh.x, sh.y, sh.z); continue }
        if (sh.tomato) { const m = tomatoBombPool.get(ntb++); m.position.set(sh.x, sh.y - 0.5, sh.z); m.scale.setScalar(sh.landed && sh.fuse < 0.8 ? 1 + (0.8 - sh.fuse) * 0.6 : 1); continue }
        if (sh.disc) { const m = discPool.get(ndc++); m.position.set(sh.x, sh.y, sh.z); m.rotation.y = t * 15; continue }
        if (sh.missile) { const m = missilePool.get(nm++); m.position.set(sh.x, sh.y, sh.z); m.userData.fuse.visible = !sh.landed || Math.floor(t * (sh.fuse < 1 ? 14 : 6)) % 2 === 0; if (!sh.landed) m.lookAt(sh.x + sh.vx, sh.y + sh.vy, sh.z + sh.vz); else m.rotation.set(0, 0, 0); continue }
        if (sh.kind === 'laser') { const m = laserPool.get(nla++); m.position.set(sh.x, sh.y, sh.z); m.lookAt(sh.x + sh.vx, sh.y + sh.vy, sh.z + sh.vz); continue }
        if (sh.kind === 'leaf') { const m = leafPool.get(nl++); m.position.set(sh.x, sh.y, sh.z); m.rotation.y = t * 12; continue }
        if (sh.kind === 'seed') { const m = seedPool.get(nsd++); m.position.set(sh.x, sh.y, sh.z); continue }
        if (sh.kind === 'bomb') { const m = bombPool.get(nb++); m.position.set(sh.x, sh.y, sh.z); const blink = sh.landed && Math.floor(t * (sh.fuse < 1 ? 14 : 6)) % 2 === 0; m.userData.fuse.visible = !sh.landed || blink; m.scale.setScalar(sh.landed && sh.fuse < 0.8 ? 1 + (0.8 - sh.fuse) * 0.6 : 1); m.rotation.y = t * (sh.landed ? 0 : 6) }
        else { const m = spearPool.get(ns++); m.position.set(sh.x, sh.y, sh.z); m.lookAt(sh.x + sh.vx, sh.y + sh.vy, sh.z + sh.vz) }
      }
      bombPool.hideFrom(nb); spearPool.hideFrom(ns); leafPool.hideFrom(nl); seedPool.hideFrom(nsd); missilePool.hideFrom(nm); laserPool.hideFrom(nla); snowballPool.hideFrom(nsb); tomatoBombPool.hideFrom(ntb); discPool.hideFrom(ndc); fireballPool.hideFrom(nfb)
      w.warns.forEach((r, i) => { const m = warnPool.get(i); m.position.set(r.x, r.y + 0.12, r.z); m.scale.setScalar(r.r * (1.2 - Math.max(0, r.t) * 0.3)); m.material.opacity = r.done ? 0 : 0.3 + Math.sin(t * 20) * 0.15; m.material.color.set(r.tear ? '#3a8aff' : '#ff3a3a') }); warnPool.hideFrom(w.warns.length)
      // lightning bolts
      w.zaps.forEach((z, i) => {
        const line = boltPool.get(i), arr = line.geometry.attributes.position.array
        let n = 0
        for (let k = 0; k < z.pts.length - 1 && n < 38; k++) { const [ax, ay, az] = z.pts[k], [bx, by, bz] = z.pts[k + 1]; for (let j = 0; j <= 6 && n < 40; j++) { const f = j / 6, jit = j && j < 6 ? 0.6 : 0; arr[n * 3] = ax + (bx - ax) * f + (Math.random() - 0.5) * jit; arr[n * 3 + 1] = ay + (by - ay) * f + (Math.random() - 0.5) * jit; arr[n * 3 + 2] = az + (bz - az) * f + (Math.random() - 0.5) * jit; n++ } }
        line.geometry.setDrawRange(0, n); line.geometry.attributes.position.needsUpdate = true
      }); boltPool.hideFrom(w.zaps.length)
      w.waves.forEach((r, i) => { const m = wavePool.get(i); m.position.set(r.x, r.y + 0.15, r.z); m.scale.setScalar(r.r) }); wavePool.hideFrom(w.waves.length)
      // particles + rings
      for (const p of parts) { if (p.life <= 0) continue; p.life -= dt; p.v.y -= 14 * dt; p.mesh.position.addScaledVector(p.v, dt); if (p.life <= 0) p.mesh.visible = false }
      for (const r of ringFx) { r.t += dt; const k = r.t / 0.45; r.m.scale.setScalar(0.5 + r.r * k); r.m.material.opacity = 1 - k; if (k >= 1) { scene.remove(r.m); r.dead = true } }
      for (let i = ringFx.length - 1; i >= 0; i--) if (ringFx[i].dead) ringFx.splice(i, 1)

      // world changes
      dyn.bridge.visible = !!s.builds.bridge
      for (const [id, p] of Object.entries(dyn.plots)) p.visible = !s.builds[id]
      for (const [id, bd] of Object.entries(dyn.buildings)) { bd.visible = !!s.builds[id]; if (bd.userData.puff) bd.userData.puff.children.forEach((c, i) => { c.position.y = 7.4 + ((t * 0.8 + i / 3) % 1) * 3; c.scale.setScalar(0.6 + ((t * 0.8 + i / 3) % 1)) }) }
      dyn.wall.visible = !s.wallSmashed
      dyn.decor.forEach((g, i) => { const id = s.decor[i]; if (g.userData.id !== id) { g.clear(); g.userData.id = id; if (id) g.add(makeDecor(id)) } })
      dyn.lollipops.forEach((m, i) => { m.visible = !s.got.lollipops.includes(i); m.rotation.y = t * 1.5 })
      dyn.chips.forEach((m, i) => { m.visible = !s.got.chips.includes(i); m.rotation.y = t * 2; m.position.y = terrainH(CHIPS[i][0], CHIPS[i][1]) + Math.sin(t * 2 + i) * 0.2 })
      dyn.pudding.visible = !!s.beaten.crunch && !s.powers.spring
      dyn.rings.forEach((r, i) => { r.visible = !!w.race && w.race.state === 'go' && i >= w.race.ring; if (r.visible) r.scale.setScalar(i === w.race.ring ? 1 + Math.sin(t * 8) * 0.08 : 0.85) })

      // sky + music by area
      const inCave = b.y < CAVE_Y + 2 && !(w.flight && w.flight.kind !== 'cavein' && b.y > CAVE_Y - 4)
      const inCandy = b.z < -50, inSky = (b.y > SKY_Y - 10 || !!w.flight) && !inCave
      const bossy = (!!w.onion && w.onion.state !== 'dead') || !!w.yetiFight || (!!w.salad && w.salad.hp > 0) || w.saladParts.some(p => p.hp > 0) || !!w.mech || (w.emperor && w.emperor.state !== 'dead') || !!w.chase || (w.boss && w.boss.state !== 'dead') || (w.crunch?.awake && Math.hypot(b.x - w.crunch.x, b.z - w.crunch.z) < 26) || (w.wizard && w.wizard.state !== 'dead') || !!battleRef.current
      scene.background.lerp(inCave ? caveDark : inLava ? lavaSky : inIce ? iceSky : bossy ? skyBoss : inSky ? skyBlue : inCandy ? skyCandy : skySwamp, Math.min(1, dt * (inCave ? 4 : 1.5))); scene.fog.color.copy(scene.background)
      scene.fog.far += ((inCave ? 75 : inSky ? 260 : 150) - scene.fog.far) * Math.min(1, dt * 2); scene.fog.near = inCave ? 12 : inSky ? 80 : 45
      if (hemi) hemi.intensity += ((inCave ? 0.75 : 1.5) - hemi.intensity) * Math.min(1, dt * 3)
      sun.intensity += ((inCave ? 0.2 : 1.5) - sun.intensity) * Math.min(1, dt * 3)
      bobLight.intensity = inCave ? 2.2 : 0; bobLight.position.set(b.x, b.y + 3, b.z)
      cave.group.visible = inCave || b.y < -5
      playMusic(bossy ? 'boss' : inLava ? 'lava' : inIce ? 'ice' : inCave ? 'cave' : inSky ? 'sky' : inCandy ? 'candy' : 'swamp')

      // camera
      if (shake > 0) shake -= dt
      const bt2 = battleRef.current
      if (bt2) {
        // the battle: a side-on view of the Colosseum
        const ax = COLOSSEUM.x, az = COLOSSEUM.z, ay = COLOSSEUM.y
        const heroX = ax - 4.5, foeX = ax + 4.5
        const a = bt2.act, k = a ? Math.min(1, a.t / a.impactAt) : 0, back = a && a.t > a.impactAt ? Math.min(1, (a.t - a.impactAt) / 0.4) : 0
        let hx = heroX, hy = ay, fxp = foeX
        if (a?.who === 'hero' && a.id !== 'snack' && a.id !== 'burp') hx = heroX + (foeX - heroX - 2.2) * (k - back)
        if (a?.who === 'foe' && (a.id === 'charge' || a.id === 'stomp')) { fxp = foeX - (foeX - heroX - 2.4) * (k - back); if (a.pressedAt != null && bt2.lastTiming !== 'miss' && a.t > a.pressedAt) hy = ay + Math.max(0, Math.sin(Math.min(1, (a.t - a.pressedAt) / 0.55) * Math.PI)) * 2.6 }
        bob.position.set(hx, hy, az); bob.rotation.y = Math.PI / 2; bob.visible = true
        if (a?.who === 'hero' && a.id === 'roll' && a.t < a.impactAt + 0.3) u.rig.rotation.x = a.t * 14
        u.mouth.scale.y = a?.who === 'hero' && a.id === 'chomp' && Math.abs(a.t - a.impactAt) < 0.25 ? 3 : a?.id === 'burp' ? 2.4 : 1
        const br = skyNpcs.bruiser; br.position.set(fxp, ay, az); br.rotation.y = -Math.PI / 2
        if (a?.who === 'foe' && a.id === 'stomp' && a.t < a.impactAt) br.position.y = ay + Math.sin(k * Math.PI) * 2
        if (a?.who === 'hero' && a.done && a.t - a.impactAt < 0.3) br.rotation.z = Math.sin(t * 40) * 0.1; else br.rotation.z = 0
        donut.position.set(heroX - 1.6, ay + 2.6 + Math.sin(t * 2) * 0.2, az - 1.5); donut.lookAt(ax, ay + 2.6, az + 9)
        camera.position.lerp(v3.set(ax, ay + 3.2, az + 9.5), Math.min(1, dt * 4))
        if (shake > 0) camera.position.add(v3.set((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0))
        camera.lookAt(ax, ay + 1.6, az)
      } else {
      let dist = (w.boss || w.wizard || w.mech || w.emperor ? 13 : w.race?.mode === 'fly' ? 11 : 9.5) * (0.85 + b.size * 0.15)
      if (b.y < CAVE_Y && !w.flight) {
        // keep the camera inside the cave (pull in closer when there's rock behind Bob)
        let ok = dist
        for (let k = 1; k <= 12; k++) { const d = dist * k / 12; const px = b.x + Math.sin(camYaw) * Math.cos(camPitch) * d, pz = b.z + Math.cos(camYaw) * Math.cos(camPitch) * d; if (caveFloor(px, pz) > b.y + 2.5) { ok = Math.max(2.5, d - 1.5); break } }
        dist = ok
      }
      const cx = b.x + Math.sin(camYaw) * Math.cos(camPitch) * dist, cz = b.z + Math.cos(camYaw) * Math.cos(camPitch) * dist
      let cy = b.y + 1.2 + Math.sin(camPitch) * dist
      if (b.y < CAVE_Y && !w.flight) cy = Math.min(cy, -23, Math.max(cy, caveFloor(cx, cz) + 1))
      else if (b.y < SKY_Y && b.y > CAVE_Y && !(w.flight && (w.flight.kind === 'cavein' || w.flight.kind === 'caveout'))) cy = Math.max(cy, terrainH(cx, cz) + 1.2)
      camera.position.lerp(v3.set(cx, cy, cz), Math.min(1, dt * (w.flight ? (w.flight.kind === 'cavein' || w.flight.kind === 'caveout' ? 10 : 3) : 8)))
      if (shake > 0) camera.position.add(v3.set((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0))
      camera.lookAt(b.x, b.y + 1.3 * b.size, b.z)
      }
      renderer.render(scene, camera)

      // Bob's speech bubble follows him on screen
      if (bubble.t > 0) {
        bubble.t -= dt
        v3.set(b.x, b.y + 2.6 * b.size, b.z).project(camera)
        const el = bubbleRef.current
        if (el) { el.style.display = 'block'; el.style.left = `${(v3.x * 0.5 + 0.5) * 100}%`; el.style.top = `${(-v3.y * 0.5 + 0.5) * 100}%`; if (el.textContent !== bubble.text) el.textContent = bubble.text; el.style.opacity = Math.min(1, bubble.t * 2) }
      } else if (bubbleRef.current) bubbleRef.current.style.display = 'none'

      // HUD (10× a second)
      uiT -= dt; saveT += dt
      if (saveT > 20) { saveT = 0; persist() }
      if (uiT <= 0) {
        uiT = 0.1
        const nbI = blockRef.current ? null : nearby(w)
        const r = w.race
        setUi({
          hp: b.hp, maxHp: s.maxHp, candy: s.candy, held: b.held, copy: b.copy ? { ...b.copy } : null, size: b.size, spring: s.powers.spring, charge: b.charge, glide: s.powers.glide, zap: s.powers.zap, form: s.form, magic: s.magic, magics: (s.powers.zap ? 1 : 0) + (s.powers.freeze ? 1 : 0), yeti: w.yetiFight ? { a: w.yetiFight.yetiHits, b: w.yetiFight.bobHits } : null, forms: Object.values(s.forms).filter(Boolean).length,
          prompt: nbI ? (nbI.kind === 'build' ? `E — Build ${ALL_BUILDS[nbI.id].name} (${UNLOCK_ALL ? 'FREE' : ALL_BUILDS[nbI.id].cost + ' 🍬'})` : nbI.kind === 'shop' ? `E — Shop at ${nbI.id === 'muffinbottom' ? 'Muffinbottom' : 'Muffintop'}'s` : nbI.kind === 'battle' ? 'E — Challenge Bruiser!' : `E — Talk to ${(NPCS[nbI.id] || SKY_NPCS[nbI.id]).name}`) : null,
          objective: objective(s),
          quests: Object.entries(s.quests).filter(([, q]) => q.s === 'active').map(([id, q]) => ({ id, name: ALL_QUESTS[id].name, n: id === 'race' || id === 'skyrace' ? (q.n ? `Talk to ${id === 'race' ? 'Gus' : 'Zippy'}!` : '') : `${q.n || 0} / ${ALL_QUESTS[id].goal}`, ready: questReady(w, id) })),
          boss: w.onion && w.onion.state !== 'dead' && w.onion.state !== 'intro' ? { name: `SIR ONION — layer ${w.onion.layer + 1}/4: ${['❄️ freeze, then smash', '🔥 fire', '🍿 popcorn POP', '💥 anything!'][w.onion.layer]}${w.onion.frozen > 0 ? ' (FROZEN!)' : ''}`, hp: w.onion.hp / ONION_LAYERS[w.onion.layer].hp } : w.salad && w.salad.hp > 0 && w.salad.state !== 'intro' ? { name: `MEGA SALAD${w.salad.frozen > 0 ? ' ❄️ FROZEN — HIT HIM!' : ''}`, hp: w.salad.hp / BOWL_HP } : w.saladParts.some(p => p.hp > 0) ? { name: w.saladParts.filter(p => p.hp > 0).map(p => ({ lettuce: '🥬🔥', tomato: '🍅❄️', cucumber: '🥒⚡' })[p.kind]).join('  ·  '), hp: w.saladParts.reduce((a2, p) => a2 + p.hp, 0) / (PART_HP * 3) } : w.mech ? { name: `THE CARROT-TRON 3000${w.mech.open > 0 || w.mech.stun > 0 ? ' 🔥 VENTS OPEN!' : ''}`, hp: w.mech.vents.reduce((a2, v) => a2 + Math.max(0, v.hp), 0) / (MECH_VENT_HP * 3) } : w.emperor && w.emperor.state !== 'dead' ? { name: 'EMPEROR BRUSSELS', hp: w.emperor.hp / EMPEROR_HP } : w.boss && w.boss.state !== 'dead' ? { name: 'KING BROCCOLI', hp: w.boss.hp / KING_HP } : w.wizard && w.wizard.state !== 'dead' ? { name: `THE KALE WIZARD${w.wizard.shield ? ' 🛡️' : ''}`, hp: w.wizard.hp / WIZARD_HP } : w.crunch?.awake && w.crunch.alive && Math.hypot(b.x - w.crunch.x, b.z - w.crunch.z) < 28 ? { name: 'SIR CRUNCHALOT', hp: w.crunch.hp / 12 } : null,
          race: r ? { state: r.state, count: Math.ceil(r.t), ring: r.ring, total: r.mode === 'fly' ? 10 : RACE_RINGS.length, gus: r.gus.seg, time: r.time, fly: r.mode === 'fly', snail: r.mode === 'snail' || r.mode === 'turtle', turtle: r.mode === 'turtle', cart: r.mode === 'cart' ? { lap: Math.min(CART_LAPS, (r.lap || 0) + 1), dlap: Math.min(CART_LAPS, (r.gus.lap || 0) + 1), v: r.cart.v, crash: r.cart.crashT > 0, ahead: r.cart.s > r.gus.s } : null } : null,
          factory: s.builds.factory ? Math.floor(s.factoryClock / 8) : null,
        })
      }
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      stopMusic()
      writeSave(w.save)
      window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('resize', onResize)
      renderer.dispose(); renderer.forceContextLoss(); mount.removeChild(renderer.domElement)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // dialog keys
  useEffect(() => {
    if (!dialog) return
    const k = (e) => {
      const cur = dialog.lines[dialog.i]
      if (!cur) return
      const last = dialog.i >= dialog.lines.length - 1
      if (['Space', 'Enter', 'KeyE'].includes(e.code) && !e.repeat) {
        e.preventDefault()
        if (!last) { sfx.talk(); setDialog({ ...dialog, i: dialog.i + 1 }) } else if (!dialog.options) { dialog.after?.(); setDialog(null) }
      }
      const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)
      if (last && dialog.options && n >= 0 && dialog.options[n]) { dialog.options[n].act(); setDialog(null) }
      if (e.code === 'Escape') { if (!dialog.options) dialog.after?.(); setDialog(null) }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [dialog])

  const w = wRef.current, s = w.save
  return (
    <div className={styles.stage}>
      <div ref={mountRef} className={styles.mount} />
      <div ref={bubbleRef} className={styles.bubble} />
      {/* top-left: hearts, candy, powers */}
      <div className={styles.hud}>
        <div className={styles.hearts}>{Array.from({ length: ui.maxHp || 5 }, (_, i) => <span key={i} className={i < ui.hp ? '' : styles.heartEmpty}>❤️</span>)}</div>
        <div className={styles.candy}>🍬 {INFINITE_CANDY ? '∞' : ui.candy}</div>
        <div className={styles.powers}>
          <span title="Ball Roll (Shift)">⚪ Roll</span>
          {ui.spring && <span title="Spring Jump (hold Space)">🍮 Spring</span>}
          {ui.glide && <span title="Pancake Glide (hold Space while falling)">🥞 Glide</span>}
          {ui.zap && ui.magics < 2 && <span title="Soda Lightning (L)">⚡ Zap (L)</span>}
          {ui.magics > 1 && <span title="Snack magic (Q switches, L casts)">{MAGIC[ui.magic].icon} {MAGIC[ui.magic].name} (Q)</span>}
          {ui.forms > 0 && <span className={ui.form ? styles.copy : ''} title="Food forms (F)">{ui.form ? `${FORMS[ui.form].icon} ${FORMS[ui.form].name}` : '🟢 Normal'} (F)</span>}
          {ui.held && <span className={styles.held}>😮 Holding: {ui.held} — J spit · K swallow</span>}
          {ui.copy && <span className={styles.copy}>{COPY[ui.copy.kind].icon} {COPY[ui.copy.kind].name} {Math.ceil(ui.copy.t)}s</span>}
        </div>
        <div className={styles.size}>Bob size <i style={{ width: `${((ui.size || 1) - 1) / 0.5 * 100}%` }} /> <small>(full = BURP!)</small></div>
        {ui.charge > 0 && <div className={styles.charge}>BOING power <i style={{ width: `${ui.charge * 100}%` }} /></div>}
      </div>
      {/* top-right: objective + quests */}
      <div className={styles.questBox}>
        <div className={styles.objective}>⭐ {ui.objective}</div>
        {ui.quests?.map(q => <div key={q.id} className={q.ready ? styles.qReady : ''}>📜 {q.name} <b>{q.ready ? '✓ Go back!' : q.n}</b></div>)}
        {ui.factory != null && ui.factory > 0 && <div>🏭 Factory has {ui.factory} candy waiting</div>}
      </div>
      {ui.boss && <div className={styles.bossBar}><b>{ui.boss.name}</b><div className={styles.bar}><i style={{ width: `${Math.max(0, ui.boss.hp) * 100}%` }} /></div></div>}
      {ui.race && (
        <div className={styles.race}>
          {ui.race.state === 'count' ? <div className={styles.count}>{ui.race.count}</div> : ui.race.state === 'go' && ui.race.cart ? <>🛒 Lap {ui.race.cart.lap} / {CART_LAPS} &nbsp; {ui.race.cart.ahead ? '🥇 You\'re ahead!' : '🦔 Dusty is ahead!'} &nbsp; ⚡ {Math.round(ui.race.cart.v * 3.6)} km/h {ui.race.cart.crash ? '💥' : ''}<br /><small>↑ faster · ↓ brake for corners · SPACE jump the broken rails</small></> : ui.race.state === 'go' ? <>🏁 Ring {ui.race.ring} / {ui.race.total} &nbsp; {ui.race.fly ? '☁️ Zippy' : ui.race.turtle ? '🦎 Torchy' : ui.race.snail ? '🐌 Slick' : '🐛 Gus'}: {ui.race.gus} / {ui.race.total} &nbsp; ⏱ {ui.race.time.toFixed(1)}s<br /><small>{ui.race.fly ? '←→ steer · ↑↓ climb / dive — fly through the rings!' : ui.race.turtle ? '↑ go · ←→ steer · lava turtles don\'t mind the heat!' : ui.race.snail ? '↑ go · ←→ steer · it\'s icy, so it slides!' : 'Hold SHIFT to roll — go through the glowing rings!'}</small></> : ui.race.state === 'won' ? '🏆 YOU WIN!' : ui.race.fly ? '☁️ Zippy wins!' : ui.race.turtle ? '🦎 Torchy wins!' : ui.race.snail ? '🐌 Slick wins!' : ui.race.cart ? '🦔 Dusty wins!' : '🐛 Gus wins!'}
        </div>
      )}
      {ui.yeti && <div className={styles.race}>❄️ SNOWBALL FIGHT &nbsp; ⛄ Big Scoop: {ui.yeti.a} / 5 &nbsp; 🟢 You: {ui.yeti.b} / 5<br /><small>Gobble snow from the piles (J) · spit it at him (J) · keep moving!</small></div>}
      {ui.prompt && !dialog && !panel && <div className={styles.prompt}>{ui.prompt}</div>}
      {toast && <div key={toast.k} className={`${styles.toast} ${styles[toast.kind] || ''}`} onAnimationEnd={() => setToast(null)}>{toast.text}</div>}
      {!dialog && !panel && !battle && <div className={styles.controls}>WASD/arrows move · SPACE jump{ui.spring ? ' (hold = BOING)' : ''}{ui.glide ? ' (hold in air = glide)' : ''} · SHIFT roll · J gobble/spit · K swallow{ui.zap ? ' · L magic' : ''}{ui.magics > 1 ? ' · Q switch magic' : ''}{ui.forms ? ' · F form' : ''} · E talk · H ask Glazey · I hats · drag/Z/X camera · Esc menu</div>}
      {battle && <BattleUI battle={battleRef.current} save={s} onMove={(id) => { if (heroMove(battleRef.current, id, s, UNLOCK_ALL)) { sfx.talk(); setBattle({ ...battleRef.current }) } }} onDone={(won) => {
        const bt = battleRef.current
        setBattle(null)
        if (won) {
          s.beaten.bruiser = true; s.powers.zap = true; s.candy += 40
          if (!s.hats.includes('horns')) s.hats.push('horns')
          persist()
          setDialog({ i: 0, lines: [{ who: '🐂 Bruiser', text: 'Ugh… I\'ve been BEET. A champion should lose with honor. Take the FIZZY SODA GAUNTLET!' }, { who: '⚡ SODA GAUNTLET', text: 'Bob learned SODA LIGHTNING! Press L to zap enemies with fizzy lightning! (+40 candy, + Champion Horns hat)' }, { who: '🟢 Bob', text: 'KA-FIZZ! THIS IS THE BEST DRINK I\'VE EVER WORN!' }, { who: '🍩 Glazey', text: 'Now bounce up the mushrooms to Kale Tower and ZAP that hedge. Heh heh.' }] })
        } else { w.bob.hp = Math.max(1, w.bob.hp); setDialog({ i: 0, lines: [{ who: '🐂 Bruiser', text: 'HAH! Nobody beats a beet! Come back when you\'re tougher, blob!' }, { who: '🍩 Glazey', text: 'Press J just as your hit lands, and SPACE right as he reaches you. You can do it, Bob!' }] }) }
        void bt
      }} />}

      {dialog && dialog.lines[dialog.i] && (
        <div className={styles.dialog} onClick={() => { const last = dialog.i >= dialog.lines.length - 1; if (!last) setDialog({ ...dialog, i: dialog.i + 1 }); else if (!dialog.options) { dialog.after?.(); setDialog(null) } }}>
          <div className={styles.who}>{dialog.lines[dialog.i].who}</div>
          <div className={styles.say}>{dialog.lines[dialog.i].text}</div>
          {dialog.i >= dialog.lines.length - 1 && dialog.options ? (
            <div className={styles.options}>{dialog.options.map((o, i) => <button key={i} onClick={(e) => { e.stopPropagation(); o.act(); setDialog(null); force(x => x + 1) }}>{i + 1}. {o.label}</button>)}</div>
          ) : <div className={styles.more}>▶ SPACE</div>}
        </div>
      )}
      {panel === 'shop' && <ShopPanel save={s} bob={w.bob} who={w.bob.x < LAVA_X ? 'Muffincrisp' : w.bob.x > ICE_X ? 'Muffinfrost' : w.bob.y < CAVE_Y ? 'Muffinmiddle' : w.bob.y > SKY_Y ? 'Muffinbottom' : 'Muffintop'} onClose={() => { setPanel(null); writeSave(s) }} />}
      {panel === 'inv' && <InvPanel save={s} onClose={() => { setPanel(null); writeSave(s) }} />}
      {panel === 'pause' && (
        <div className={styles.overlay}><div className={styles.panel}>
          <h2>⏸ Paused</h2>
          <p>{objective(s)}</p>
          <p className={styles.small}>Candy collected: {s.candy} · Golden chips: {s.got.chips.length} / {CHIPS.length} · Golden lollipops: {s.got.lollipops.length} / {LOLLIPOPS.length}</p>
          <div className={styles.row}>
            <button className={styles.btn} autoFocus onClick={() => setPanel(null)}>▶ Keep playing</button>
            {w.bob.y > SKY_Y && !w.race && <button className={styles.btn} onClick={() => { goDown(w); setPanel(null) }}>☁️ Go back down to the ground</button>}
            <button className={styles.btn} onClick={() => { setMuted(!isMuted()); force(x => x + 1) }}>{isMuted() ? '🔇 Sound off' : '🔊 Sound on'}</button>
            <button className={styles.btn} onClick={() => { writeSave(s); onQuit() }}>💾 Save & quit</button>
          </div>
        </div></div>
      )}
    </div>
  )
}

function BattleUI({ battle: b, save, onMove, onDone }) {
  const [, force] = useState(0)
  useEffect(() => { let raf = 0; const f = () => { force(x => x + 1); raf = requestAnimationFrame(f) }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf) }, [])
  useEffect(() => {
    const k = (e) => {
      if (b.phase === 'menu') { const ids = ['chomp', 'roll', 'burp', 'snack']; const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (n >= 0) onMove(ids[n]) }
      if ((b.phase === 'win' || b.phase === 'lose') && ['Space', 'Enter', 'KeyE'].includes(e.code)) onDone(b.phase === 'win')
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })
  const a = b.act
  // the timing ring closes in on the moment of impact
  const ringK = a && !a.done && a.id !== 'snack' && a.id !== 'burp' && a.id !== 'snort' && a.id !== 'juice' ? Math.max(0, (a.impactAt - a.t) / 0.7) : null
  const can = (id) => id === 'burp' ? b.hero.burp >= 3 : id === 'snack' ? b.hero.snacks > 0 && save.candy >= 5 : true
  return (
    <div className={styles.battle}>
      <div className={styles.bHud}>
        <div><b>🟢 Bob</b><div className={styles.bar}><i style={{ width: `${b.hero.hp / b.hero.max * 100}%`, background: 'linear-gradient(#8aff6a,#2e8a2e)' }} /></div><small>{b.hero.hp} / {b.hero.max} · Burp meter {'💨'.repeat(b.hero.burp)}{'·'.repeat(3 - b.hero.burp)}</small></div>
        <div><b>🐂 Bruiser</b><div className={styles.bar}><i style={{ width: `${b.foe.hp / b.foe.max * 100}%`, background: 'linear-gradient(#ff8aa8,#a8204a)' }} /></div><small>{b.foe.hp} / {b.foe.max}{b.foe.buff || b.foe.buffNow ? ' · 😤 FURIOUS' : ''}</small></div>
      </div>
      {ringK != null && <div className={styles.ringWrap}><div className={styles.ring} style={{ transform: `scale(${1 + ringK * 2.5})`, opacity: ringK > 1.4 ? 0.3 : 1, borderColor: a.who === 'hero' ? '#ffe46a' : '#ff5a5a' }} /><div className={styles.ringCore}>{a.who === 'hero' ? 'J' : 'SPACE'}</div></div>}
      {b.pops.map((p, i) => <div key={i} className={`${styles.pop} ${styles['pop_' + p.kind] || ''}`} style={{ left: p.who === 'hero' ? '36%' : '62%', top: `${38 - p.t * 12}%`, opacity: 1 - p.t / 1.2 }}>{p.text}</div>)}
      <div className={styles.bLog}>{b.log.map((l, i) => <div key={i}>{l}</div>)}</div>
      {b.phase === 'menu' && (
        <div className={styles.bMenu}>
          {['chomp', 'roll', 'burp', 'snack'].map((id, i) => <button key={id} disabled={!can(id)} onClick={() => onMove(id)}>{i + 1}. {MOVES[id].icon} {MOVES[id].name}<small>{MOVES[id].desc}{id === 'snack' ? ` (${b.hero.snacks} left)` : ''}</small></button>)}
        </div>
      )}
      {(b.phase === 'win' || b.phase === 'lose') && <div className={styles.bEnd}><h2>{b.phase === 'win' ? '🏆 YOU WIN!' : '😵 Knocked out!'}</h2><button className={styles.bigBtn} autoFocus onClick={() => onDone(b.phase === 'win')}>Continue</button></div>}
    </div>
  )
}

function ShopPanel({ save, bob, who = 'Muffintop', onClose }) {
  const [msg, setMsg] = useState(who === 'Muffintop' ? 'Muffintop: "W-welcome! P-please don\'t eat me."' : who === 'Muffinbottom' ? 'Muffinbottom: "Welcome! Muffintop warned me about you. Please don\'t eat me either."' : who === 'Muffinfrost' ? 'Muffinfrost: "Brrr! W-welcome! I\'m frozen solid, so I\'d taste terrible anyway."' : who === 'Muffincrisp' ? 'Muffincrisp: "Welcome! I\'m a little burnt from the lava. Crispy, even. Please DON\'T eat me."' : 'Muffinmiddle: "Oh no. It\'s the blob my cousins warned me about. W-welcome!"')
  const [, force] = useState(0)
  useEffect(() => { const k = (e) => { if (e.code === 'Escape' || e.code === 'KeyE') onClose() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  topUp(save)
  const owned = (it) => (it.kind === 'hat' && save.hats.includes(it.id)) || (it.kind === 'pet' && save.pets.includes(it.id)) || (it.kind === 'upgrade' && save.maxHp > 5)
  const buy = (it) => {
    if (owned(it)) { setMsg('You already have that!'); return }
    if (it.kind === 'decor' && save.decor.length >= DECOR_SPOTS.length) { setMsg('Your swamp is full of decorations!'); return }
    const price = UNLOCK_ALL ? 0 : it.price
    if (save.candy < price) { sfx.hurt(); setMsg(`Not enough candy! (${it.price} 🍬)`); return }
    save.candy -= price
    if (it.kind === 'snack') { save.cookies = (save.cookies || 0); bob.hp = Math.min(save.maxHp, bob.hp + 2); setMsg('Bob: "MMMM. COOKIE." (+2 hearts)') }
    if (it.kind === 'upgrade') { save.maxHp += 1; bob.hp = save.maxHp; setMsg('Bob feels TOUGHER! (+1 max heart)') }
    if (it.kind === 'hat') { save.hats.push(it.id); save.hat = it.id; setMsg(`Bob is now wearing the ${it.name}!`) }
    if (it.kind === 'pet') { save.pets.push(it.id); save.pet = it.id; setMsg(`${it.name} is following you now!`) }
    if (it.kind === 'decor') { save.decor.push(it.id); setMsg(`The ${it.name} is now in your swamp village!`) }
    topUp(save)
    sfx.coin(); writeSave(save); force(x => x + 1)
  }
  return (
    <div className={styles.overlay}><div className={styles.panel}>
      <h2>🧁 {who}'s Shop <span className={styles.gold}>🍬 {save.candy}</span></h2>
      <p className={styles.small}>{msg}</p>
      <div className={styles.shopGrid}>
        {SHOP.map(it => <button key={it.id} className={`${styles.item} ${owned(it) ? styles.owned : ''}`} onClick={() => buy(it)}><span className={styles.icon}>{it.icon}</span><b>{it.name}</b><small>{it.desc}</small><em>{owned(it) ? 'Owned' : UNLOCK_ALL ? 'FREE' : `${it.price} 🍬`}</em></button>)}
      </div>
      <button className={styles.btn} onClick={onClose}>Leave (Esc)</button>
    </div></div>
  )
}
function InvPanel({ save, onClose }) {
  const [, force] = useState(0)
  useEffect(() => { const k = (e) => { if (e.code === 'Escape' || e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); onClose() } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <div className={styles.overlay}><div className={styles.panel}>
      <h2>🎩 Hats & Pets</h2>
      <h3>Hats</h3>
      <div className={styles.row}>
        <button className={`${styles.chip} ${!save.hat ? styles.on : ''}`} onClick={() => { save.hat = null; force(x => x + 1) }}>No hat</button>
        {save.hats.map(id => <button key={id} className={`${styles.chip} ${save.hat === id ? styles.on : ''}`} onClick={() => { save.hat = id; force(x => x + 1) }}>{HATS[id].icon} {HATS[id].name}</button>)}
        {!save.hats.length && <span className={styles.small}>Buy hats at Muffintop's shop, win the race, or find all the golden chips!</span>}
      </div>
      <h3>Pets</h3>
      <div className={styles.row}>
        <button className={`${styles.chip} ${!save.pet ? styles.on : ''}`} onClick={() => { save.pet = null; force(x => x + 1) }}>No pet</button>
        {save.pets.map(id => { const it = SHOP.find(x => x.id === id); return <button key={id} className={`${styles.chip} ${save.pet === id ? styles.on : ''}`} onClick={() => { save.pet = id; force(x => x + 1) }}>{it.icon} {it.name}</button> })}
      </div>
      <h3>Swamp decorations</h3>
      <p className={styles.small}>{save.decor.length ? save.decor.map(id => SHOP.find(x => x.id === id).icon).join(' ') : 'None yet — buy some at the shop!'}</p>
      <button className={styles.btn} onClick={onClose}>Done (Esc)</button>
    </div></div>
  )
}

export default function BobGame() {
  const [screen, setScreen] = useState('title')
  const [save, setSave] = useState(null)
  const [gameKey, setGameKey] = useState(0)
  const existing = loadSave()
  const start = (s) => { audio(); setSave(s); setGameKey(k => k + 1); setScreen('game') }
  return (
    <div className={styles.page}>
      {screen === 'title' && (
        <div className={styles.title}>
          <div className={styles.logo}>BOB<small>vs. THE</small><span>HEALTH FOOD</span></div>
          <p className={styles.chapter}>{existing?.done4 ? 'Chapter 5: The Lava Volcano' : existing?.done3 ? 'Chapter 4: Frozen Ice-Cream Mountain' : existing?.done2 ? 'Chapter 3: The Underground Mushroom Caves' : existing?.done ? 'Chapter 2: The Floating Sky Islands' : 'Chapter 1: The Candy Forest'}</p>
          <p className={styles.tagline}>The Vegetable Council stole every snack in the magic land. Bob wants them back. <b>LOUDLY.</b></p>
          <div className={styles.row}>
            {existing && <button className={styles.bigBtn} onClick={() => start(existing)}>▶ Continue <small>🍬 {existing.candy}{existing.done5 ? ' · ✓ Chapter 5 done' : existing.done4 ? ' · ✓ Chapter 4 done' : existing.done3 ? ' · ✓ Chapter 3 done' : existing.done2 ? ' · ✓ Chapter 2 done' : existing.done ? ' · ✓ Chapter 1 done' : ''}</small></button>}
            <button className={existing ? styles.btn : styles.bigBtn} onClick={() => { if (existing && !window.confirm('Start over? Your saved game will be erased.')) return; const s = newSave(); writeSave(s); start(s) }}>✦ New game</button>
          </div>
          <div className={styles.controlsBox}>
            <b>Controls</b>
            <span>WASD / arrows — walk</span><span>SPACE — jump</span><span>SHIFT — roll into a ball</span><span>J — GOBBLE, then J to SPIT</span><span>K — swallow (copy its power!)</span><span>E — talk / build / shop</span><span>H — ask Glazey the donut</span><span>Drag mouse or Z / X — turn camera</span>
          </div>
          <Link to="/" className={styles.back}>← Back to GameHub</Link>
        </div>
      )}
      {screen === 'game' && save && <Game key={gameKey} save={save} onEnd={(n) => setScreen(n === 5 ? 'end5' : n === 4 ? 'end4' : n === 3 ? 'end3' : n === 2 ? 'end2' : 'end')} onQuit={() => setScreen('title')} />}
      {screen === 'end' && <Ending save={save} onBack={() => setScreen('title')} onContinue={() => start(save)} />}
      {screen === 'end5' && <Ending5 save={save} onBack={() => setScreen('title')} onContinue={() => start(save)} />}
      {screen === 'end4' && <Ending4 save={save} onBack={() => setScreen('title')} onContinue={() => start(save)} />}
      {screen === 'end3' && <Ending3 save={save} onBack={() => setScreen('title')} onContinue={() => start(save)} />}
      {screen === 'end2' && <Ending2 save={save} onBack={() => setScreen('title')} onContinue={() => start(save)} />}
    </div>
  )
}

function Ending({ save, onBack, onContinue }) {
  const [i, setI] = useState(0)
  useEffect(() => { if (!save.coins1) { save.coins1 = true; earn('bob-vs-health-food', 50); writeSave(save) } sfx.fanfare() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const lines = [
    ['👑 King Broccoli', 'Nooooo! Defeated by a… a BLOB! The Vegetable Council will AVENGE me!'],
    ['🟢 Bob', 'I GOT MY SNACKS BACK! …WAIT. THIS IS ONLY FOUR SNACKS.'],
    ['🍩 Glazey', 'The rest are with the other Council members, Bob. The Kale Wizard. Emperor Brussels. Mega Salad.'],
    ['🟢 Bob', 'THEN I\'LL GET THEM ALL! EVERY CHIP! EVERY COOKIE! EVERY GUMMY WORM!'],
    ['🐛 Gus', '…except me, right?'],
    ['🟢 Bob', '…PROBABLY.'],
    ['🍩 Glazey', 'Heh. Heh heh. Yes, Bob. Let\'s get ALL the snacks. Together. Heh heh heh heh.'],
  ]
  const done = i >= lines.length
  return (
    <div className={styles.title}>
      {!done ? (
        <div className={styles.endDialog} onClick={() => setI(i + 1)}>
          <div className={styles.who}>{lines[i][0]}</div>
          <div className={styles.say}>{lines[i][1]}</div>
          <div className={styles.more}>▶ click</div>
        </div>
      ) : (
        <>
          <div className={styles.logo}>CHAPTER 1<span>COMPLETE!</span></div>
          <p className={styles.tagline}>King Broccoli is defeated! You earned <b>50 GameHub coins</b>.</p>
          <p className={styles.chapter}>Coming soon — Chapter 2: The Floating Sky Islands ☁️</p>
          <p className={styles.small}>Golden chips found: {save.got.chips.length} / {CHIPS.length} · Hats: {save.hats.length}</p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={onContinue}>Keep exploring</button>
            <button className={styles.btn} onClick={onBack}>Title screen</button>
          </div>
        </>
      )}
    </div>
  )
}

function Ending2({ save, onBack, onContinue }) {
  const [i, setI] = useState(0)
  useEffect(() => { if (!save.coins2) { save.coins2 = true; earn('bob-vs-health-food', 50); writeSave(save) } sfx.fanfare() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const lines = [
    ['🥬 Kale Wizard', 'My leaves! My beautiful leaves! Defeated by a… a pancake-shaped blob!'],
    ['🟢 Bob', 'SNACKS. NOW.'],
    ['🥬 Kale Wizard', 'Fine! FINE! Take them! But Emperor Brussels and Mega Salad still have the rest — down in the Mushroom Caves and beyond!'],
    ['☁️ Chief Nimbus', 'Puffton is free! Our snacks are back! You are a hero, Bob!'],
    ['🟢 Bob', 'I KNOW. ALSO THESE ARE MY SNACKS NOW. THAT WAS THE DEAL.'],
    ['☁️ Chief Nimbus', '…That was not the deal.'],
    ['🍩 Glazey', 'Two Council members down. Two to go. Everything is going… exactly as planned. Heh. Heh heh heh.'],
    ['🟢 Bob', 'WHAT PLAN?'],
    ['🍩 Glazey', 'Oh! Er… the plan to get your snacks, Bob. Obviously. Heh.'],
  ]
  const done = i >= lines.length
  return (
    <div className={styles.title}>
      {!done ? (
        <div className={styles.endDialog} onClick={() => setI(i + 1)}>
          <div className={styles.who}>{lines[i][0]}</div>
          <div className={styles.say}>{lines[i][1]}</div>
          <div className={styles.more}>▶ click</div>
        </div>
      ) : (
        <>
          <div className={styles.logo}>CHAPTER 2<span>COMPLETE!</span></div>
          <p className={styles.tagline}>The Kale Wizard is defeated! You earned <b>50 GameHub coins</b>.</p>
          <p className={styles.chapter}>Coming soon — Chapter 3: The Underground Mushroom Caves 🍄</p>
          <p className={styles.small}>Sky chips found: {save.got.skychips.length} / {SKY_CHIPS.length} · Hats: {save.hats.length}</p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={onContinue}>Keep exploring</button>
            <button className={styles.btn} onClick={onBack}>Title screen</button>
          </div>
        </>
      )}
    </div>
  )
}

function Ending3({ save, onBack, onContinue }) {
  const [i, setI] = useState(0)
  useEffect(() => { if (!save.coins3) { save.coins3 = true; earn('bob-vs-health-food', 50); writeSave(save) } sfx.fanfare() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const lines = [
    ['🌱 Emperor Brussels', 'Impossible! My Carrot-Tron! My army! My… my dignity!'],
    ['🟢 Bob', 'SNACKS. HAND THEM OVER, SPROUT.'],
    ['🌱 Emperor Brussels', 'Fine! FINE! But Mega Salad will stop you! He\'s the biggest of us all! He\'s… he\'s made of EVERYTHING!'],
    ['🦔 Mayor Mole', 'Diggington is free! Three cheers for Bob! Hip hip—'],
    ['🟢 Bob', 'HOORAY FOR ME. NOW, ABOUT THOSE WORM-COOKIES…'],
    ['🍩 Glazey', 'Three down… one to go. Then the snacks will all be in one place. Together. Heh heh heh.'],
    ['🟢 Bob', 'WHY DO YOU KEEP LAUGHING LIKE THAT?'],
    ['🍩 Glazey', 'Oh, I just love… snacks. That\'s all, Bob. Heh. Nothing to worry about.'],
  ]
  const done = i >= lines.length
  return (
    <div className={styles.title}>
      {!done ? (
        <div className={styles.endDialog} onClick={() => setI(i + 1)}>
          <div className={styles.who}>{lines[i][0]}</div>
          <div className={styles.say}>{lines[i][1]}</div>
          <div className={styles.more}>▶ click</div>
        </div>
      ) : (
        <>
          <div className={styles.logo}>CHAPTER 3<span>COMPLETE!</span></div>
          <p className={styles.tagline}>Emperor Brussels is defeated! You earned <b>50 GameHub coins</b>.</p>
          <p className={styles.chapter}>Coming soon — Chapter 4: Frozen Ice-Cream Mountain 🍦</p>
          <p className={styles.small}>Cave chips found: {save.got.cavechips.length} / {CAVE_CHIPS.length} · Hats: {save.hats.length}</p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={onContinue}>Keep exploring</button>
            <button className={styles.btn} onClick={onBack}>Title screen</button>
          </div>
        </>
      )}
    </div>
  )
}

function Ending4({ save, onBack, onContinue }) {
  const [i, setI] = useState(0)
  useEffect(() => { if (!save.coins4) { save.coins4 = true; earn('bob-vs-health-food', 50); writeSave(save) } sfx.fanfare() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const lines = [
    ['🥗 Mega Salad', 'Tossed… by a blob… The whole Vegetable Council… defeated…'],
    ['🟢 Bob', 'THAT\'S ALL FOUR! KING BROCCOLI, THE KALE WIZARD, EMPEROR BRUSSELS AND YOU! NOW WHERE ARE ALL MY SNACKS?!'],
    ['🥗 Mega Salad', 'We… we don\'t have them anymore. We gave them ALL to… our boss.'],
    ['🟢 Bob', 'YOUR BOSS? THE COUNCIL HAS A BOSS?!'],
    ['🥗 Mega Salad', 'He took every snack in the land to his fortress, past the Lava Volcano… He said he was a… a very wise—'],
    ['🍩 Glazey', 'WELL! Would you look at the time! Great job, Bob! Let\'s go home! Right now! Heh heh!'],
    ['🟢 Bob', 'WAIT. WISE? LIKE YOU? YOU\'RE WISE.'],
    ['🍩 Glazey', 'Lots of things are wise, Bob. Owls. Turtles. Old trees. …Heh. Heh heh heh.'],
  ]
  const done = i >= lines.length
  return (
    <div className={styles.title}>
      {!done ? (
        <div className={styles.endDialog} onClick={() => setI(i + 1)}>
          <div className={styles.who}>{lines[i][0]}</div>
          <div className={styles.say}>{lines[i][1]}</div>
          <div className={styles.more}>▶ click</div>
        </div>
      ) : (
        <>
          <div className={styles.logo}>CHAPTER 4<span>COMPLETE!</span></div>
          <p className={styles.tagline}>Mega Salad is tossed — the whole Vegetable Council is beaten! You earned <b>50 GameHub coins</b>.</p>
          <p className={styles.chapter}>Coming soon — Chapter 5: The Lava Volcano 🌋</p>
          <p className={styles.small}>Mountain chips found: {save.got.icechips.length} / {ICE_CHIPS.length} · Hats: {save.hats.length}</p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={onContinue}>Keep exploring</button>
            <button className={styles.btn} onClick={onBack}>Title screen</button>
          </div>
        </>
      )}
    </div>
  )
}

function Ending5({ save, onBack, onContinue }) {
  const [i, setI] = useState(0)
  useEffect(() => { if (!save.coins5) { save.coins5 = true; earn('bob-vs-health-food', 50); writeSave(save) } sfx.fanfare() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const lines = [
    ['🧅 Sir Onion', '*sniff* You peeled me… all four layers… I\'m just a little onion now… *sob*'],
    ['🟢 Bob', 'DON\'T CRY. OKAY, CRY A LITTLE. YOU\'RE AN ONION. NOW: WHO HAS MY SNACKS?'],
    ['🧅 Sir Onion', 'The master of the whole Vegetable Council… He waits in the HAUNTED CASTLE, then the Vegetable Fortress beyond…'],
    ['🧅 Sir Onion', 'His name is… the DONUT WIZARD.'],
    ['🟢 Bob', 'THE DONUT… WIZARD?'],
    ['🟢 Bob', '…GLAZEY. YOU\'RE A DONUT.'],
    ['🍩 Glazey', 'Pfff! Lots of donuts are wizards, Bob! It\'s a very common job for a donut!'],
    ['🍩 Glazey', 'I\'m just a plain old donut. With sprinkles. Who is wise. And says heh heh. Heh. Heh heh.'],
    ['🟢 Bob', 'HMMMMMMMMMMM.'],
  ]
  const done = i >= lines.length
  return (
    <div className={styles.title}>
      {!done ? (
        <div className={styles.endDialog} onClick={() => setI(i + 1)}>
          <div className={styles.who}>{lines[i][0]}</div>
          <div className={styles.say}>{lines[i][1]}</div>
          <div className={styles.more}>▶ click</div>
        </div>
      ) : (
        <>
          <div className={styles.logo}>CHAPTER 5<span>COMPLETE!</span></div>
          <p className={styles.tagline}>Sir Onion is peeled! You earned <b>50 GameHub coins</b>.</p>
          <p className={styles.chapter}>Coming soon — Chapter 6: The Haunted Castle 👻</p>
          <p className={styles.small}>Volcano chips found: {save.got.lavachips.length} / {LAVA_CHIPS.length} · Hats: {save.hats.length}</p>
          <div className={styles.row}>
            <button className={styles.bigBtn} onClick={onContinue}>Keep exploring</button>
            <button className={styles.btn} onClick={onBack}>Title screen</button>
          </div>
        </>
      )}
    </div>
  )
}
