import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import styles from './Home.module.css'
import { useSecretUnlock } from './useSecretUnlock.js'
import { loadStats, summarize, fmtDuration } from '../hub/playStats.js'
import { readShelf } from '../hub/trophies.js'
import { PREVIEW_FRAMES } from '../hub/previews.js'
import { GameArt, Token, Medal, shotOf, Floaty, PetPic, Avatar, Coin, CameoArt } from '../hub/Art.jsx'
import { loadProfiles, pkey, setActive, addProfile, editProfile, deleteProfile } from '../hub/profiles.js'
import { loadFavorites, toggleFavorite, loadRatings, rate, forgetProfileRatings, averageOf, loadRateSkips, skipRating, weekIndex, loadVotes, castVote, gameOfWeek, freshness } from '../hub/social.js'
import { TAGS, tagsFor } from '../hub/tags.js'
import { loadSound, saveSound, startMusic, stopMusic, sfx, unlockAudio } from '../hub/sound.js'
import { todaysChallenge, progressOf, completeToday, challengeStreak, secretHint } from '../hub/daily.js'
import { HUB_SECRETS, loadFound, markFound, useTypedSecrets } from '../hub/secrets.js'
import { ProfileChip, ProfilePicker, SurpriseSpin, RatingDialog, StarChip, VoteDialog, DailyCard, Confetti } from '../hub/HubWidgets.jsx'
import extras from '../hub/Extras.module.css'
import CatchGame from '../hub/CatchGame.jsx'
import { loadWallet, earn, earnedToday, buy, equip, spend, ownedAvatars } from '../hub/coins.js'
import { loadBadges, checkBadges, BADGES } from '../hub/badges.js'
import { loadPet, peekPet, petInfo, savePet, feed, TREAT_PRICE } from '../hub/pet.js'
import { PRESETS, DEFAULT_CUSTOM, loadCustom, saveCustom, themeVars } from '../hub/themes.js'
import { specialDay } from '../hub/seasons.js'
import { JOKES, ghostClicks, addGhostClick } from '../hub/ghost.js'
import { loadGallery, deletePhoto } from '../hub/gallery.js'
import { loadMap, saveMap, FIRST_CLUE, PIECES, currentClue } from '../hub/treasureMap.js'
import { loadIdeas, saveIdea, deleteIdea, toggleLike, loadMiniGames, saveMiniGame, deleteMiniGame, recordMiniBest } from '../hub/creations.js'
import { BossCard, MysteryCard, CameoAlbum, MiniGameModal, FoolsLayer, MINI_GAMES } from '../hub/Fun.jsx'
import { foolsOn, setFools, loadCameos, CAMEOS } from '../hub/fun.js'
import funStyles from '../hub/Fun.module.css'
import { Floaters, SeasonBanner, Ghost, CoinChip, ShopDialog, BadgeBook, PlayerCard, ThemeStudio, PetWidget, PetDialog } from '../hub/Extras.jsx'
import { PhotoStrip, PhotoViewer, MapDialog, IdeaBox, IdeaCard, MakerDialog, MiniGameCard, NEW_MINI } from '../hub/Creations.jsx'
import { UNLOCK_ALL } from '../shared/devUnlock.js'
import GlitchText from '../hub/GlitchText.jsx'
import HubWorld, { Postcards } from '../hub/world/HubWorld.jsx'
import worldStyles from '../hub/world/HubWorld.module.css'

// Some games' names and descriptions won't hold still (glitch: true)
const nameOf = (g) => (g.glitch ? <GlitchText text={g.title} /> : g.title)
const descOf = (g) => (g.glitch ? <GlitchText text={g.description} speed={140} /> : g.description)

// Hidden until "123secret" is typed anywhere on this page (see
// useSecretUnlock.js) — not part of CATEGORIES so it never renders, isn't
// searchable, and isn't in the normal grid until unlocked.
export const SECRET_GAMES = [
  {
    id: 'geometry-rush',
    title: 'Geometry Rush',
    description: 'A neon auto-runner. Tap to jump, hold to fly, tap to flip gravity — portals swap you between cube, ship, and ball modes as the course gets faster.',
    emoji: '',
    path: '/geometry-rush',
  },
  {
    id: 'satisfying-toybox',
    title: 'Satisfying Toybox',
    description: 'No score, no goal — 17 fidget toys including bubble wrap, slime, a turnable 3D Rubik’s Cube, kinetic sand, a lava lamp, an Etch A Sketch, a gear train, a spinning top, and a marble labyrinth.',
    emoji: '',
    path: '/satisfying-toybox',
  },
  {
    id: 'snack-squad',
    title: 'Snack Squad',
    description: "Buy packs of snack-food trading cards, flip through the pull, and stash new finds in your binder. Sell duplicates for coins, or meet a real friend online at the Trading Post to trade cards or fight a turn-based card battle.",
    emoji: '',
    path: '/snack-squad',
  },
  {
    // Not part of the 123secret unlock: dug up by solving the treasure map (src/hub/treasureMap.js).
    id: 'treasure-dig',
    title: 'Treasure Dig',
    description: 'The prize at the end of the secret treasure map. Dig for buried chests on four islands — every hole tells you if you’re getting hotter or colder.',
    emoji: '',
    path: '/treasure-dig',
    requires: 'map',
  },
]

export const CATEGORIES = [
  {
    name: 'Knock Offs',
    games: [
      {
        id: 'nitro-ball',
        title: 'Nitro Ball',
        description: "Car soccer in a neon stadium (designed by pdawg). Drive, boost, jump, flip and FLY into a giant ball, drive up the curved walls and across the ceiling, and smash the ball into the other team's goal. Go supersonic and demolish the other cars! 1v1, 2v2 or 3v3 with computer teammates and rivals (Rookie, Pro or All-Star), boost pads, kickoffs, overtime, ball cam, and controller support. Plus Hoops, Puck, Demolition and Ring Race, a garage and shop (cars, paint, wheels, hats, boost trails, goal explosions), 18 stars, 4 secret cars, 2 players on one computer with split screen, and online with friends using a room code.",
        emoji: '',
        path: '/nitro-ball',
      },
      {
        id: 'hollowish-night',
        title: 'Hollow-ish Night',
        description: "A tiny ant in a pointy CRACKED MASK explores a dark underground bug kingdom eaten by the shadow plague. Strike with your stinger (and bounce off things below you), dash, wall-climb, double jump, swing on silk hooks, throw Shadow Bolts and Down Blasts, and when your meter is full, TAKE OFF THE MASK and turn into a horrifying SHADOW SWARM. Glowing mushroom caves, spider webs in the dark, a drowned rainy city and the crystal mines, with the Sporeking, the Spider Queen, the City Guard, the Crystal Golem and the Shadow Plague itself. Badges, collectible masks, shopkeepers, secret walls, and your ghost waiting where you fell with your shells. Hard but fair.",
        emoji: '',
        path: '/hollowish-night',
      },
      {
        id: 'obvious-mario-knockoff',
        title: 'The Obvious Mario Knockoff',
        description: "A mustachioed plumber-guy runs, jumps on grumpy mushroom guys, and grabs a flagpole. It's a knockoff. It knows it's a knockoff. That's the whole bit.",
        emoji: '',
        path: '/obvious-mario-knockoff',
      },
      {
        id: 'shirby-and-the-forgotten-place',
        title: 'Shirby and the Forgotten Place',
        description: "A small pink puffball inhales forgotten creatures and copies their powers — Blade, Ember, Frost, Zap, Rock, or Bubble. It's a knockoff. It knows it's a knockoff. That's the whole bit.",
        emoji: '',
        path: '/shirby-and-the-forgotten-place',
      },
      {
        id: 'obvious-metroid-knockoff',
        title: 'The Obvious Metroid Knockoff',
        description: "A bounty hunter in a knockoff power suit drops onto a crumbling alien world, finding upgrades that unlock new ground on the way down to whatever's guarding the reactor core. It's a knockoff. It knows it's a knockoff. That's the whole bit.",
        emoji: '',
        path: '/obvious-metroid-knockoff',
      },
      {
        id: 'obvious-zelda-knockoff',
        title: 'The Obvious Zelda Knockoff',
        description: "Pick your hero — Knight, Rogue, or Pyromancer — then wander a small overworld collecting a completely different arsenal depending on who you chose, on the way to a short dungeon. It's a knockoff. It knows it's a knockoff. That's the whole bit.",
        emoji: '',
        path: '/obvious-zelda-knockoff',
      },
      {
        id: 'obvious-pokemon-knockoff',
        title: 'The Obvious Pokémon Knockoff',
        description: "A suspiciously generous lab hands out starter critters, then it's off to find wild ones in the tall grass, catch them with a Catch Orb, and challenge the Gym Leader. It's a knockoff. It knows it's a knockoff. That's the whole bit.",
        emoji: '',
        path: '/obvious-pokemon-knockoff',
      },
      {
        id: 'obvious-sonic-knockoff',
        title: 'The Obvious Sonic Knockoff',
        description: "A blue speedster runs, rolls, and spin-dashes across three short zones, grabbing rings and flattening badniks on the way to a hovering boss pod. It's a knockoff. It knows it's a knockoff. That's the whole bit.",
        emoji: '',
        path: '/obvious-sonic-knockoff',
      },
      {
        id: 'obvious-megaman-knockoff',
        title: 'The Obvious Mega Man Knockoff',
        description: 'Pick any Robot Master stage in any order, run and gun to the boss, and steal their signature weapon — which happens to be exactly what the next boss on the list can’t stand. It’s a knockoff. It knows it’s a knockoff. That’s the whole bit.',
        emoji: '',
        path: '/obvious-megaman-knockoff',
      },
      {
        id: 'obvious-pvz-knockoff',
        title: 'The Obvious Plants vs. Zombies Knockoff',
        description: 'Plant Sprout Shooters, Sunblooms, Husk Guards, and more across a 5-row lawn, manage the sun economy, and hold off eight waves of shufflers and bucket heads before they reach the house. It’s a knockoff. It knows it’s a knockoff. That’s the whole bit.',
        emoji: '',
        path: '/obvious-pvz-knockoff',
      },
      {
        id: 'obvious-guitar-hero-knockoff',
        title: 'The Obvious Guitar Hero Knockoff',
        description: 'Five frets, three original synthesized tracks, zero audio files — hit the right key as each note crosses the line to keep your combo alive. It’s a knockoff. It knows it’s a knockoff. That’s the whole bit.',
        emoji: '',
        path: '/obvious-guitar-hero-knockoff',
      },
      {
        id: 'obvious-portal-knockoff',
        title: 'The Obvious Portal Knockoff',
        description: 'Four test chambers, a blue hole and an orange hole in reality, and a Weighted Something-or-Other. Shoot, walk through, keep your momentum. It’s a knockoff. It knows it’s a knockoff. That’s the whole bit.',
        emoji: '',
        path: '/obvious-portal-knockoff',
      },
      {
        id: 'obvious-minecraft-knockoff',
        title: 'The Obvious Minecraft Knockoff',
        description: "A real first-person voxel world that goes on FOREVER: plains, forests, deserts with cactus, snowy hills, giant mountains, oceans to swim in and caves to explore. Make as many worlds as you like (Survival or Creative, pick a seed), switch on mods like Jetpack, Moon Gravity, Candy World and Sky Islands, then mine from wood to diamond tools and survive the shamblers after dark. It's a knockoff. It knows it's a knockoff. That's the whole bit.",
        emoji: '',
        path: '/obvious-minecraft-knockoff',
      },
      {
        id: 'obvious-donkeykong-knockoff',
        title: 'The Obvious Donkey Kong Knockoff',
        description: 'Krunk the ape has snatched Biscuit the dog. Climb the girders, dodge the rolling barrels, grab the hammer, and work up through three single-screen stages to bring Biscuit home. It’s a knockoff. It knows it’s a knockoff. That’s the whole bit.',
        emoji: '',
        path: '/obvious-donkeykong-knockoff',
      },
      {
        id: 'obvious-crossyroad-knockoff',
        title: 'The Obvious Crossy Road Knockoff',
        description: 'Hop a critter forward across an endless, procedurally generated stretch of grass, roads, rivers, and rail crossings. Dodge traffic, ride logs instead of swimming, and don’t dawdle — a hawk gets curious. It’s a knockoff. It knows it’s a knockoff. That’s the whole bit.',
        emoji: '',
        path: '/obvious-crossyroad-knockoff',
      },
      {
        id: 'guugle',
        title: 'Guugle',
        description: "The worst search engine ever. Ask it anything and it confidently answers with the opposite of the truth, with 13 playable doodle games, gaming-site and false-history-site results, and one real link back here hiding in plain sight. It's a knockoff. It knows it's a knockoff. That's the whole bit.",
        emoji: '',
        path: '/guugle',
      },
    ],
  },
  {
    name: 'Action & Arcade',
    games: [
      {
        id: 'ghost-train',
        title: 'Ghost Train Conductor',
        description: "All aboard the haunted express! Drive from the cab of a ghost train and lay the track as you go: left, straight or right, with bridges over glowing rivers. Pick up silly ghosts (and a ghost doggo) and drop them at the Haunted Mansion, Graveyard Gate, Pumpkin Patch and more before the sun comes up. Whistle away bats and giant spiders, slow down for fallen tombstones and wobbly bridges, escape the Ghost Hunter's ghost vacuum, and race the Phantom Express for passengers. Keep the VIPs happy, because a bad review in the Ghostly Gazette is the worst thing that can happen!",
        emoji: '',
        path: '/ghost-train',
      },
      {
        id: 'volcano-surfer',
        title: 'Volcano Surfer',
        description: "Surf rivers of LAVA down five volcanoes! Pick a fire kid, salamander, fire fox, magma turtle, phoenix chick or rock golem, then jump off the waves to spin, flip and grab, and land clean to fill your boost. Dodge flaming rocks, lava snakes, magma crabs and fire bats, race rival surfers, and escape the Lava Whale. If it catches you, you slide right through its belly to rescue swallowed surfers and blast out the blowhole! Beat a boss on every volcano: the Lava Whale, the Frostfire Dragon, the Magma Gorilla, the Magma Octopus and the Sapphire Serpent. Unlock boards and suits with gems. Solo, 2 players split-screen, or online.",
        emoji: '',
        path: '/volcano-surfer',
      },
      {
        id: 'hide-seek-monsters',
        title: 'Hide & Seek Monsters',
        description: "Top-down hide and seek with cute monsters! Hiders turn into the furniture next to them, squeeze into closets, beds and boxes, go invisible, leave fake decoys, taunt for bonus points and use monster powers. The seeker hunts with a flashlight, a beeping radar, a squeaky bonk hammer and a little bat. Found monsters go to jail until a friend pulls the lever. Five maps (haunted house, school at night, toy store, spooky forest camp and a Greek labyrinth) and five boss seekers: the Giant Ghost, the Minotaur, the Robot Janitor, the Toy Soldier General and the Shadow. Play the computer, 2 players split-screen, or online with friends.",
        emoji: '',
        path: '/hide-seek-monsters',
      },
      {
        id: 'gravity-goo',
        title: 'Gravity Goo',
        description: "You're a goo that EATS stuff! Eat snacks to grow big enough to smash crates and gobble bad guys. Eat a spring to bounce, a magnet to stick to ceilings, a hot pepper to breathe fire, or a rubber ball, sugar cube or balloon to turn into one. Flip gravity, split into two tiny goos to fit through vents and press buttons, and stretch to fling yourself over slime pits. Escape Dr. Gloop through the lab, kitchen, sewers, space station and basement, beat his 5 crazy machines, rescue goo friends from jars to unlock colors, and grow GIANT in the end.",
        emoji: '',
        path: '/gravity-goo',
      },
      {
        id: 'snowball-fort',
        title: 'Snowball Fort Battle',
        description: "Build a snow fort, stockpile snowballs, then knock down their walls and grab their flag! Play as kids, penguins, polar bears, living snowmen or an arctic fox. Bring snowman helpers, cannons, catapults, freeze balls, GIANT rolling snowballs and snowplows that drive right through walls. Story Mode has three snowy lands and three bosses: the Yeti, the Frost King and the Snowplow Monster. Play the computer, 2 players on one keyboard, or online with a room code.",
        emoji: '',
        path: '/snowball-fort',
      },
      {
        id: 'redline',
        title: 'Redline',
        description: "Realistic-looking arcade racing for one player, two players on one screen, or online with a room code. 13 tracks, including a volcano, a space station, a glass tube under the sea, Sugar Rush candy land and the impossible 0 Dimension with loops and warp portals. 17 cars (police, rocket, hover car, tank, shopping cart, hot dog, couch, shark, glitch car…), 7 bosses including IGNIS the dragon, MEGA-BOLT the robot and the Phantom Bus, and 9 modes: race, boss battle, time trial, drift, battle with missiles and mines, demolition derby, police chase and stunt show. Plus FREE ROAM: one giant open world with a city, a parking garage and mall you can drive into, a beach, a glass tunnel under the sea, mountains with a ski jump, a volcano, an airport and a stunt park. Get out and walk or swim, borrow any parked car, find 51 hidden stars, and do quests, races and jumps.",
        emoji: '',
        path: '/redline',
      },
      {
        id: 'capeville',
        title: 'Capeville',
        description: 'Design your own superhero — name, catchphrase, suit colors, emblem, cape, mask, and one real power — then take them out on patrol around an original city to try it for real.',
        emoji: '',
        path: '/capeville',
      },
      {
        id: 'retro-arcade',
        title: 'Retro Arcade',
        description: 'A cabinet of 9 arcade classics reimagined: maze-chase, rock shooter, bug formation dive, speed run, platform brawler, brick-breaker, invasion, road-hopper, and a falling-block puzzle.',
        emoji: '',
        path: '/retro-arcade',
      },
      {
        id: 'snake-clash',
        title: 'Snake Clash',
        description: 'Slither through the ocean, eat fruit, grow massive, and outlast 8 rivals.',
        emoji: '',
        path: '/snake-clash',
      },
      {
        id: 'flappy-goose',
        title: 'Flappy Goose',
        description: 'A goose with a propeller hat. Tap to flap. Try not to honk into a pipe.',
        emoji: '',
        path: '/flappy-goose',
      },
      {
        id: 'lil-monster-battles',
        title: "Lil' Monster Battles",
        description: 'Mix-and-match animal monsters throw down in themed arenas. Solo vs the computer or 2 players on one keyboard.',
        emoji: '',
        path: '/lil-monster-battles',
      },
      {
        id: 'kaiju-smash',
        title: 'Kaiju Smash!',
        description: 'You are a GIANT MONSTER! Be Titanor with atomic breath, Grumbo the giant ape who throws cars, Scuttle the speedy lizard, or build your own monster. Stomp through a 3D city and smash the buildings floor by floor, eat food trucks and a giant donut to grow bigger, fight off tanks, helicopters and jets, and battle the army\'s giant robot. Team up or fight a friend on one keyboard!',
        emoji: '',
        path: '/kaiju-smash',
      },
      {
        id: 'ghost-hunters',
        title: 'Grimstone Hotel: Ghost Hunters',
        description: 'The old Grimstone Hotel is full of naughty ghosts! Explore it floor by floor in 3D with your flashlight and ghost vacuum. Flash ghosts to stun them, then vacuum them up in a tug of war. Search the furniture, solve room puzzles, find keys and treasure, buy gadgets from Professor Pepper, and catch the boss ghosts with Wisp, your friendly ghost buddy. A little bit spooky!',
        emoji: '',
        path: '/ghost-hunters',
      },
      {
        id: 'loopy-land',
        title: 'Loopy Land',
        description: 'Build your own 3D theme park! Lay paths, add a carousel, a Ferris wheel and snack stands, and keep your guests happy. Then build roller coasters piece by piece and make them more and more impossible: loops, corkscrews, rocket launches, jumps over gaps, portals into the sky and a rocket straight up with fireworks. Then hop on and ride them yourself!',
        emoji: '',
        path: '/loopy-land',
      },
      {
        id: 'nightfall-knights',
        title: 'Nightfall Knights',
        description: 'Night has fallen and a huge horde of monsters is coming! Pick a medieval hero and survive until dawn. Your swords, arrows, axes and magic attack all by themselves, so just move, dodge and grab the glowing gems to level up. Evolve weapons into super weapons, beat giant bosses for treasure chests, buy upgrades with gold, and play with a friend on the same keyboard.',
        emoji: '',
        path: '/nightfall-knights',
      },
      {
        id: 'squish-ranch',
        title: 'Squish Ranch',
        description: 'Run your very own slime ranch in 3D! Walk around with a slime vacuum, suck up bouncy slimes in the wild pasture and shoot them into pens back home. Feed them the food they love, carrots, pinkberries or eggs, and they pop out shiny gems to sell at the market. Build pens, gardens and an egg coop, and stay up at night to find the glowing Glow Slimes.',
        emoji: '',
        path: '/squish-ranch',
      },
      {
        id: 'birdie-bros',
        title: 'Birdie Bros',
        description: 'The sneaky goblins stole the Birdie Bros shiny eggs! Pull back the slingshot and fling the birds to knock down the goblins towers of wood, ice, stone and crystal. Every Birdie Bro has a power: zoom, split into three, explode, grow huge, freeze, drill or boomerang. Six shiny worlds with a boss at the end of each, three stars to earn on every level, and new Birdie Bros to unlock.',
        emoji: '',
        path: '/birdie-bros',
      },
      {
        id: 'burrowlands',
        title: 'Burrowlands',
        description: 'A huge 2D world to dig, build and explore, with an underground jungle, a fiery underworld, three bosses, friends who move into your houses, magic spells, pets, mounts, blood moons, goblin armies and meteors. Chop trees, dig down through dirt and stone into deep dark caves, mine copper, iron, gold and amethyst, and craft at a workbench, furnace and anvil to make better pickaxes, swords and armor. Build a house with doors, walls, platforms, chests and a bed, light the caves with torches, find treasure chests, and fight slimes, zombies and bats when night falls.',
        emoji: '',
        path: '/burrowlands',
      },
      {
        id: 'pebble-valley',
        title: 'Pebble Valley',
        description: 'An 8-bit farming life in a cozy valley town. Make your farmer, clear your grandpas old farm, and grow turnips, strawberries, corn, pumpkins and more through spring, summer, fall and winter. Water every day (rain does it for you), sell your harvest in the shipping bin, buy seeds at the market, chop trees, break rocks, forage, and make friends with the townspeople by talking and giving gifts.',
        emoji: '',
        path: '/pebble-valley',
      },
      {
        id: 'starship-glitch',
        title: 'Starship Glitch',
        description: 'Little robots fix a spaceship, but a sneaky Glitch is spreading! Find who is secretly the Glitch before it takes over: every robot it infects joins its team. Do tasks like fixing wires and swiping cards, report Glitch sparks, call emergency meetings and vote. As the Glitch, sneak through vents, put on a disguise, and turn off the lights or set off the reactor alarm. Play against bots or online with a room code.',
        emoji: '',
        path: '/starship-glitch',
      },
      {
        id: 'sketchbook-showdown',
        title: 'Sketchbook Showdown',
        description: 'Run-and-gun boss fights drawn in ink and watercolor on notebook paper. The Doodlers Shadow peeled off the page and is drawing bosses! Play as 8 living-object heroes (1 or 2 players), walk a world map with talking characters, quests and secret chests, run through 3 run-and-gun levels, fly a paper airplane against 4 flying bosses, beat 26 bosses on three islands, then roll the dice against Count Checkers and his surprise bosses. DLC: dive down to the Sunken City for 4 new sea heroes, 8 underwater bosses, a swimming level, a seahorse ride, the Clam Shop, a story with a final boss (Blotto the Ink Kraken), and a Boss Rush mode that transform as they get mad, up to the final boss. Double jump, dash, aim, shoot, BOP the pink things and fire your super. Normal or Expert for every boss.',
        emoji: '',
        path: '/sketchbook-showdown',
      },
      {
        id: 'owl-house',
        title: 'Witch of the Boiling Isles',
        description: 'An Owl House fan game in 3D. Make your own witch, pick one of the nine covens and carve a palisman, then explore the Boiling Isles: Bonesborough market, the Owl House with Eda, King and Hooty, Hexside School, the Titan bones and the Knee. Draw glyphs (light, fire, ice, plant and two secret ones) to fight monsters, fly on your palisman staff, take Hexside classes, find human treasures, earn snails and beat the Snaggleback King.',
        emoji: '',
        path: '/owl-house',
      },
      {
        id: 'wings-of-fire',
        title: 'Wings of Fire: Talon Clash',
        description: 'Pick a dragon tribe and fly anywhere in 3D: Pyrrhia, laid out like the map from the books (the Ice Kingdom, the Sky Kingdom mountains, the Kingdom of Sand, the Mud Kingdom, the Rainforest and the Sea Kingdom), then fly across the ocean to Pantala and its giant hives, or south over the stormy sea to the Dungeon Isles, a prison of rocky islands with a kraken in the water. Hatch your OWN dragon (or a hybrid of two tribes), choose its colors, horns and wing pattern, level it up for new powers, find 5 animus treasures, and maybe be born with a super rare gift: animus magic, seeing the future, reading minds, or hatching on the brightest night. Go to Jade Mountain Academy for lessons and make friends who fly with you, visit the volcano of the NightWings, dive underwater to a sunken palace, find 8 secret caves, decorate your own den, and hunt and fish so you do not get hungry. Fight giant bosses (the Great Sea Serpent, the Lava Beast and the Shadow Dragon), pick a side in the war between the Sun and Moon Alliances, and play the 7-chapter story of the prophecy of the three moons. Day turns to night under three moons, with snow, sandstorms and thunderstorms. Play as any of 14 tribes, including the NightWings, including the HiveWings, SilkWings and LeafWings from Pantala and the WildWings and SharpWings from the isles. Fly into each kingdom\'s palace to meet the queen and do her quest, race through rings in the mountains, pop targets with your breath, find 40 treasures, and fight in Scarlet\'s Arena. Or jump into solo CPU waves or a 2-player duel.',
        emoji: '',
        path: '/wings-of-fire',
      },
      {
        id: 'avatar',
        title: 'Avatar: Elemental Grounds',
        description: 'Pick a bending style — Air, Water, Earth, Fire, or the rarer Lava, Metal, Sand, and Lightning — and roam an open-world proving grounds until you find your opponent, then fight. Solo vs CPU waves or 2-player duel.',
        emoji: '',
        path: '/avatar',
      },
      {
        id: 'deep-trilogy',
        title: 'The Deep',
        description: "A pack of underground adventures! Something is stealing the light from under the world. GAME 1, Rootdeep: Thistle the beetle knight slashes, pogos, glides on Leafwings and Rushroot-dashes through a papercut root kingdom to save the Heart of the Deep. GAME 2, Glimmerdeep: Fen the frog knight swims, tongue-grapples, shape-shifts into nine forms and flips gravity across three parts, down to the Moth Monster and a secret golden cave. GAME 3, Geardeep: Cog the mole knight digs, swings on a grappling hook and builds gadgets with Flicker (Mothwick's daughter) in a lost city of gears: bombs, rocket boots, a Magnet Glove, a Light Cannon and a Battle Mech. Team up with Fen and Thistle and wreck the Light Machine to bring the light home. The whole trilogy is here! And NEW, GAME 4, Frostdeep: Flurry the ice spirit shoots ice shards, freezes fire monsters solid, builds ice bridges and makes friends with a snow fox, a polar bear and a snowy owl to ride, while a fire elemental tries to melt the frozen lands. And NEW, GAME 5, Skydeep: Zephyr the winged sky kid flaps, glides, blows wind gusts and makes clouds to stand on across the floating islands, customizes his wings, races his sister and battles sky pirates, while giant roots from the crack reach up to grab the sky. In Part 2 he rides a wind whale into the storm, spins into a tornado, calls down lightning with a baby thunderbird, and takes on the Smog Serpent and the Storm Giant. And in Part 3 he follows the roots all the way down, becomes a glowing SKY SPIRIT, and faces Gnarlroot's big brother with all his friends and his whole family. And NEW, GAME 6, Stardeep: a greedy dragon stole every star in the sky, and Flash, the littlest star, falls into a volcano to get them back, with star shots, a shooting-star dash, a moon kitten who can smell stars, star animals (a wolf, a bear, a whale that swims in lava, and a dragon), Rivet the robot, the STAR GOD, a black hole form, and every old friend from the Deep for the big fight against the Collector. And NEW, GAME 7, Tidedeep: Rivet the robot dives under the sea after the Collector, as a robot on land and a submarine in the water, with an arm cannon, a grabber arm, baby sea creatures to rescue, Sunny the seahorse, shrink and grow, a ghost pirate, the Great Anglerfish, the Shark, Crab, Octopus and Robot Suit mechs, Finnigin the shark mutant, and MEGA RIVET for the final battle against the Collector. And the LAST ONE, GAME 8, Into the Deep: Little Gnarl is all grown up and called Shade, and Shade's own shadow, Umbra, has twisted every Deep world upside-down. Crack a root whip, grow beanstalks, and tag-team with the heroes you free from their own shadow copies.",
        emoji: '',
        path: '/deep-trilogy',
        alsoAt: ['/rootdeep', '/glimmerdeep', '/geardeep', '/frostdeep', '/skydeep', '/stardeep', '/tidedeep', '/into-the-deep'], // the games inside the pack
      },
      {
        id: 'glimmerdeep-clicker',
        title: 'Glimmerdeep Clicker',
        description: "A Glimmerdeep clicker game! Tap the giant Heart Crystal for glimmer, then hire helpers from the caves to mine for you: Jelly Zappers, Glimmerworms, Tiny Fen Miners, Mushroom Farms, Crystal Golems, Bat Couriers, Slime Smelters, Salamander Forges, Dragon Hoards and Heart Crystal Shrines. Choose your path down THREE branching tech trees (Mining, Magic, Critters), but you can only pick one of two at every step. Catch golden moths for frenzies, click Shellcrack, Gloomcap, Gulp, Duskwing, Mothwick and the Crystal Hydra to pieces before time runs out, and your helpers keep mining while you're away.",
        emoji: '',
        path: '/glimmerdeep-clicker',
      },
      {
        id: 'zombie-cats',
        title: 'Night of the Living Zombie Cats',
        description: "Every cat in Hollowbrook turned into a zombie cat overnight. You're Mr. Chubbs, the last normal cat, with a top hat that's ALIVE (it tells terrible jokes). First-person and spooky: climb walls and rooftops, throw your hat like a boomerang, and pull things out of it: rubber chickens, catnip bombs, cream pies, a trumpet, a bowling ball, even a bunny. Collect junk, build traps at your treehouse workbench (cardboard boxes, yarn tangles, laser pointers, fish cages, cucumber scares, boing pads, wind-up mice), then trap zombie cats and CURE them back into happy cats who move in at your treehouse. Ride a skateboard and a bike, and survive the nights, when the Shamblers, Skitters, Hairballers and Big Toms swarm. Coins are scattered all over town: spend them on fairy lights, a flag, a hammock, a telescope and a twisty slide for your treehouse. And find the 20 SECRET coins (the hat has riddles!) to turn it into a two-story treehouse, a real treetop house… and a TREETOP CASTLE. NEW in Part 2: every cured cat gives you a tail, ears or claws for MIX-A-PET, so you can build your own helper monster (sticky paws, boxing gloves, frosty paws, bat ears, a lantern tail…) and grow it into a giant Monster Mount you can ride. Fix up the glowing Ghost Hearse, build base upgrades (a lookout tower with a searchlight, a catapult, an elevator, a smokehouse), and sneak into the school at night to face the HEADLESS PRINCIPAL, who hunts you by sound while his floating head throws chalk. And in Part 3: the mansion on the hill, where CERBERUS waits, with heads that breathe fire, ice and lightning. Trap each head, ring the lullaby bells, then lead it on a wild chase through town into a GIANT box… and find out the shocking truth about Hollowbrook. Beat it to unlock UPSIDE-DOWN TOWN. Pick Easy, Normal or Nightmare. All 3 parts!",
        emoji: '',
        path: '/zombie-cats',
      },
      {
        id: 'questing-kingdom',
        title: 'Dragonspire',
        description: "Make your hero: 18 races (from elves and orcs to frogfolk, skeletons and the Truedragon, who EXPLODES when it falls) and 11 classes. Quest around Brightwater in 3D, raid dungeons for the Spider Queen and the Bone Dragon, forge legendary gear, ride a War Boar or a Giant Chicken, and win gold medals at jousting. Then earn a GRIFFIN, fly up to Morgrath the Dread King's floating fortress and end him for good, free his dragon and ride it, take, build or earn three castles to become Ruler of Dragonspire, and defend the village in surprise invasions, festivals and arena events.",
        emoji: '',
        path: '/dragonspire',
      },
      {
        id: 'tailbound',
        title: 'Tailbound',
        description: "Pip, a little calico cat in a big green hood, sets out across the Thistlewood Isles: meadows, a desert, snowy mountains and a swamp. Visit three towns of animal townsfolk, take quests from the quest boards, swipe with a 3-hit combo, roll out of the way, and learn Mend, Firebolt, Frost Ring and Thunder. Find treasure chests and better swords and armour, clear three dungeons (the Rat King, the Sand Wyrm and the Frost Troll), then storm Gloomfang Keep to face the Shadow Hound.",
        emoji: '',
        path: '/tailbound',
      },
      {
        id: 'rootdeep-clicker',
        title: 'Rootdeep Clicker',
        description: "A Rootdeep clicker game! Tap the glowing Heartroot Seed for pollen, then hire helpers from the root kingdom to gather for you: Glowworm Lanterns, Mossling Gatherers, Beetle Squires, Mushroom Rings, Old Burrow's Diggers, Leafwing Flocks, Snail Caravans, Bark Golems, Windstone Shrines and the Elder Heartroot. Grow a GIANT tech tree that keeps branching until your brain hurts, catch lucky ladybugs for Pollen Storms, click the Sporepuff Giant, King Snapjaw, the Mold Mother, the Thornbat Queen, the Bramble Knight and Gnarlroot to pieces before time runs out, and your helpers keep gathering while you're away.",
        emoji: '',
        path: '/rootdeep-clicker',
      },
      {
        id: 'lights-out-funland',
        title: 'Lights Out at Funland',
        description: "Funland closed on its opening night in 1975, when every light in the park went out. You're a tiny firefly lost inside, and everything is ENORMOUS. Your glow lets you see… and lets THEM see you. Dim it, brighten it, FLASH to stun, flutter up onto booths, hide in trash cans and popcorn carts, and pour your light into dead lamps to light the park back up. Grinny the smiling mascot bear hunts the Midway, the carousel horses turn their heads to watch you, and the Ringmaster in the Big Top always knows when you glow too bright. Rescue lost fireflies, collect tickets for Tilly the Ticket Taker, and find the clues. Part 2: the Funhouse mirror maze (your own Reflection moves when you move), the pitch-black Dark Ride (the Listener hunts by sound) and the Roller Coaster (the Runaway Car rides by itself). Part 3: Storybook Land (stone statues that only move in the dark), the Haunted Aquarium (something huge in the tanks loves light… and has a lure), and backstage behind the STAFF ONLY door, where the costumes stand up. Solve the mystery of the Everlight, give your light, and RUN for the EXIT gate before the darkness catches you. Two endings! REALLY scary!",
        emoji: '',
        path: '/lights-out-at-funland',
      },
      {
        id: 'hollowstar',
        title: 'Hollowstar',
        description: "The night the stars went out, a curse tore a town apart, and now its islands float in a starry void. Pick your hero and a dog or cat, light your lantern, and explore in first person: a haunted town where dolls only move when you look away, a dark forest of wolves, spiders and scarecrows that walk at night. Keep your lantern lit or your courage runs out. Fly between the islands, beat the puzzle bosses (the Hollow Mayor and the Rootmother), brew potions, fill your monster journal, and hunt for secret islands. Part 2: four more heroes (the Knight, the Werewolf Kid who turns into a wolf at night, the Gadget Inventor with a grappling hook and a toaster flamethrower, and the Vampire Hunter Priest), a buddy who fights with you and that you can swap to, decorate your home island, and three new islands: Grimhold Castle (the Painted King hides in his paintings), the lava caves of the Emberdeep (the Cinder Golem) and the Under-Vault (the Bell Warden), with mimics, haunted armour and fire skulls. Part 3: break all five seals and the Dreaming Deep rises out of the dark: upside-down trees, doors to nowhere, Shades that blink up behind you, and the Dreamer itself. Wake it, burn away its eyes with your lantern, and then CHOOSE: three different endings, including a secret one if you've found enough secrets. Pretty scary!",
        emoji: '✦',
        path: '/hollowstar',
      },
      {
        id: 'glow-bug-galaxy',
        title: 'Glow Bug Galaxy',
        description: "You're Nova, a little glow wizard made of light (robes, horns, the works), and one morning your house is GONE. Just a giant glowing footprint. Explore a whole galaxy in first-person pixel 3D: Glow Meadow, Candy Land, the Desert, the Snowy Peaks, Bubble Beach, the Jumbo Jungle, Castle City, a Wacky Theme Park, floating sky islands and the Grumpy Volcano. Bump into monsters (Gary the Slime, Sir Snorts-a-Lot, Toasty the Dragon…) to start CARD BATTLES: Fire Blast, Freeze Ray, Shape-Shift, Teleport, Banana Peel, Tickle Attack and lots more. Win cards, coins and gems, build your deck, climb a skill tree, hatch pets, grow magic orbs, and dress up with hats, robes, wands and rides. Beat four Card Captains to learn DIG, SWIM, FLY and TELEPORT, solve puzzles (levers, pushing blocks, a riddling sphinx, a hedge maze, a memory pillar puzzle, a ring race, a light-beam mirror puzzle), find the secret behind the lava waterfall, and take on THE CARD MASTER deep underground. Day and night, storms, tornadoes, rainbows and weird weather (it rains frogs. And cards.). Play alone, or with a ROOM CODE: see your friends and challenge them to card duels!",
        emoji: '',
        path: '/glow-bug-galaxy',
      },
      {
        id: 'wizard-wars',
        title: 'Wizard Wars',
        description: "You're the newest student at Mixwell Academy of Magic, where wizards learn the secret: MIX two magics and you get a brand-new spell. Fire + ice = Steam Cloud! Fire + wind = Fire Tornado! Cheese + shadow = The Stinky Darkness?! 16 kinds of magic and 136 mixes to find. Explore six huge lands in first person — sneak up on monster camps, open treasure chests, hunt for hidden spell books, then find the boss lair and beat the giant boss inside, pick a pet (an owl, a tiny dragon, a frog, or a talking hat), buy hats and robes… and defeat GRUKK, THE ORC GOD.",
        emoji: '',
        path: '/wizard-wars',
      },
      {
        id: 'the-game',
        title: 'The Game',
        description: "It's a game. You play a game. You're a kid in a room with a TV — jump on the bed, pet the cat, open the toy box and kick a ball INTO the TV, pick up the controller and play the kid on the screen yourself, wave at them (they wave back), climb up to the TV and play a game on it… and now you're the kid inside THAT game… in a kitchen. Then a space station, a castle, an underwater room, a jungle treehouse, a disco — each with its own pet (a chicken, a robot dog, a tiny dragon, a dancing penguin…), its own stuff to throw, and a hat to find. Every game down looks older: 16-bit, 8-bit, a pocket handheld, black and white, made of letters, a text adventure, and finally just a button that says Play a game. And it never ends: after that, every game down is a brand-new room (a sparkly bakery, a snowy wizard tower, a floaty pirate ship…) with new pets and new stuff to throw, forever. You can't win. (But you can lose The Game.)",
        emoji: '',
        path: '/the-game',
      },
      {
        id: 'rabbit-hole',
        title: 'Rabbit Hole',
        description: "Play a little game. Just a little one. Pop some balloons, catch some apples… and then an AD pops up. Ignore it and more ads keep coming (closing them makes MORE) until you have to click one. Then you fall down the rabbit hole to a store that sells whatever super random thing it was for: the ONE (1) Left Sock Superstore, Rent-A-Goose Mart, the Haunted Toaster Emporium… Shop with pretend Rabbit Bucks, read the silly reviews, collect Your Stuff… until the ads pop up again. How deep can you go?",
        emoji: '',
        path: '/rabbit-hole',
      },
      {
        id: 'nobody-knows',
        title: 'Nobody Knows',
        description: "You are a glitching THING. Nobody knows what you are, and nobody knows where this is. The world builds itself out of a white void as you walk around doing whatever you want. Every so often you GLITCH into a monstrosity: a Giant Spiky Beast that smashes, a Many-Eyed Bat Thing that flies and sees hidden things, a Pixel Swarm that buzzes through hedges, a Tentacle Blob that climbs, or a Mega-Mouth whose tongue has its own head. Help the villagers or scare them, smash and eat stuff, find 12 weird secrets, make glitch friends, and meet the mysterious stranger. Things only fight back if you start it.",
        emoji: '',
        path: '/nobody-knows',
        glitch: true, // nobody knows what it's called, either
      },
      {
        id: 'island-escape',
        title: 'Island Escape',
        description: "A 3D survival game. You wash up on Driftwood Isle with NOTHING. Chop trees, mine rock, forage, fish and hunt, and craft your way from a stone axe to iron tools. Keep yourself fed, watered and warm. Nights are freezing and the wolves come out, storms roll in, and boars, crabs and snakes guard the jungle. Every skill levels up as you use it. Farm, tame sheep and foxes, build real houses, and welcome crash survivors into your colony (then give them jobs!). Explore the cave inside the mountain, dive for pearls at the Coral Reef, trade with the trader, and fight pirates. THRIVE on the island… or escape by ship, by rescue boat, or in a plane you built yourself.",
        emoji: '',
        path: '/island-escape',
      },
      {
        id: 'bob-vs-health-food',
        title: 'Bob vs. the Health Food',
        description: "Chapter 1: The Candy Forest. Bob is a grumpy, always-hungry, brave-but-clumsy blob with legs — and the Vegetable Council stole every snack in the land. Explore a 3D open world from Bob's swamp home to the Candy Forest: GOBBLE peas and carrots and SPIT them back, swallow vegetables to copy their powers (gross!), roll into a ball to smash walls, build a bridge and a snack factory, race Gus the gummy worm, beat Sir Crunchalot the celery knight, learn Spring Jump, and take down King Broccoli. With Glazey, a very wise (and not at all suspicious) old donut.",
        emoji: '',
        path: '/bob-vs-health-food',
      },
      {
        id: 'pixelvale-legends',
        title: 'Pixelvale Legends',
        description: "A 16-bit side-scrolling adventure, like the old-school platformers. Choose your race (Human, Elf, Dwarf, Orc, Goblin or Dragonborn) and your class (Warrior, Wizard, Ranger, Ninja, Paladin, Cleric, Monk, Barbarian, Necromancer or Bard), then run and jump through five lands — stomp monsters, swing your sword or shoot spells and arrows, bonk ? blocks for gold, level up and learn new skills, and beat a giant boss at the end of every land, ending with the Shadow King.",
        emoji: '',
        path: '/pixelvale-legends',
      },
      {
        id: 'pixel-beasts',
        title: 'Pixel Beasts',
        description: "You got sucked into a video game… and you're a MONSTER. Race on your feet, in monster karts and flying through the sky across Candy World, Lava Castle, Cloud Sky and a Haunted City. Grab item boxes (homing fireballs, slime, ice bolts, glitch bombs), use your monster's power, find secret portals and hidden golden eggs, and hang on when the game GLITCHES: low gravity, pixel storms, missing track! Hatch mystery eggs for 12 monsters and parts to build your own, win all 4 cups, beat the Glitch Boss and escape. Race computer monsters or friends with a room code.",
        emoji: '',
        path: '/pixel-beasts',
      },
      {
        id: 'five-nights-at-noahs',
        title: "5 Nights at Noah's",
        description: "Noah has turned into an animatronic and hidden his favorite books inside five book worlds: the Eragon dragon-rider peaks, the Wings of Fire dragon kingdom, the Warriors clan forest, the Harry Potter wizard castle, and a Dungeons & Dragons dungeon. Sneak through each one in 3D, find every book and escape, while Noah (dressed as a dragon rider, a dragon, a clan cat, a wizard and a Dungeon Master) hunts you. Shine your flashlight to freeze him… if the battery lasts.",
        emoji: '',
        path: '/five-nights-at-noahs',
      },
      {
        id: 'twisted-fort',
        title: 'Twisted Fort',
        description: "You fell into a cursed, twisted dimension where toys come alive and monsters glitch. Pick 3 superpowers out of 14 (Laser Eyes, Freeze Time, Giant Mode, Clones, Tornado…), then build a fort out of weird cursed stuff: haunted cannons, grabby hands, giggling mirrors, sleepy candles and Doom Ducks from mystery boxes. Survive 20 waves of twisted teddies, wind-up soldiers and glitch blobs and beat a giant boss, build a portal to escape, or go endless. Play alone or make a room code to play with a friend!",
        emoji: '',
        path: '/twisted-fort',
      },
      {
        id: 'soggy-sock',
        title: 'Soggy Sock: The Ugliest Pet Ever',
        description: "Nobody wanted this stinky, soggy old sock… except you. Feed it hot peppers, sushi, carrots, bolt biscuits and lightning lemonade, dress it in bucket helmets, iron armor and thunder hammers, then take it on adventures from the Laundry Room to the Sky Castle and battle monsters. At Lv 5, 12 and 20 it EVOLVES, and what it ate and what it's wearing decides what it becomes: a fire pup that grows into an Inferno Dragon, an otter that becomes an Ocean Leviathan, a Mecha Titan, a Thunder Phoenix… 16 forms, plus one secret. Then win the Royal Pet Show where everyone once laughed at your sock.",
        emoji: '',
        path: '/soggy-sock',
      },
      {
        id: 'mr-pidgy-boi',
        title: 'Mr. Pidgy Boi: Big Apple Builder',
        description: "You're Mr. Pidgy Boi, a pigeon in a tiny business suit with BIG plans for New York City. Waddle the streets, flap up to the rooftops and ride the subway to collect bricks, steel, glass, wood and pizza crusts, then build anything: skyscrapers, pizza shops, a castle, a cheese factory, even a roller coaster. Build a Pigeon Coop for a flock of pigeon friends, spend coins on a jetpack, super speed, Giant Size and fancy hats, win the Pigeon Race, and save the city from Big Tony the Sewer Gator, spaghetti and poop floods, and a giant Meatball Meteor. Finish all 11 quests… but don't trust the suspicious talking hot dog.",
        emoji: '',
        path: '/mr-pidgy-boi',
      },
      {
        id: 'mr-hoppypants',
        title: 'Mr. Hoppypants: Forge of the Ringed Moon',
        description: "You're Mr. Hoppypants, a blacksmith rabbit on a frosty moon of Saturn. Mine space ore, beat crystal creatures for their drops, and forge your own mix-and-match hammers, axes, blasters, bows, armor, gadgets and robots that fight for you, then beat Grumblefrost the Crystal Mammoth, the Centipede Emperor in the Glowbug Caves, the Frog Knight on his goo dragon in the Goo Swamps, Cosmo the Giant Space Whale up in Saturn's Rings (watch out, he swallows you!), and finally, on Saturn itself, a tiny little marshmallow… that is NOT as harmless as it looks. Ride slimes, frogs, snails and ring dragons, zip around with a grappling carrot, hatch a pet, and play in 1st, 2nd or 3rd person.",
        emoji: '',
        path: '/mr-hoppypants',
      },
      {
        id: 'dino-suit-up',
        title: 'Dino Suit Up',
        description: "You're a dinosaur roaming an open world. Chop wood, mine stone, and track down bone, iron, crystal, and tech scrap to craft a suit — but each new tier needs its boss defeated first, all the way up to the final Cyborg Suit.",
        emoji: '',
        path: '/dino-suit-up',
      },
      {
        id: 'totally-scary-horror-game',
        title: 'The Totally Scary Horror Game',
        description: "A 3D crawl through a haunted hotel: 50 numbered doors of Floor 1, then an elevator down to Floor 2's basement and mine tunnels for 50 more. Hide, sneak, look (or don't), pick the right door, and spend your tips at Gloria's gift shops. None of the 20 monsters are actually scary, a Monster Journal keeps track of every one you face, the gift shops might be hiding something, the attic (Floor 3) unlocks for 30 tips, and a walkable lobby has achievements, a photo album, costumes, difficulty levels and a speedrun scoreboard — get caught and they just pull up a stool and explain why they really need this job.",
        emoji: '',
        path: '/totally-scary-horror-game',
      },
    ],
  },
  {
    name: 'Cards, Puzzles & Party Games',
    games: [
      {
        id: 'board-games',
        title: 'Board Game Night',
        description: "A whole shelf of classic board games! Chess (with castling, en passant and checkmate), Checkers, Four in a Row, Reversi, Five in a Row, Mancala, Dots & Boxes, Snakes & Ladders, Ludo, Backgammon, Yacht Dice (roll five dice, fill your scorecard), Money Town (buy streets, collect rent, build houses), Sea Battle, Code Breaker, card games (Crazy Eights, Go Fish, Solitaire, War and Rainbow Stables, a unicorn-collecting magic card game), Memory Match, Bingo, Who Is It?, Chinese Checkers (2 to 6 players), Nine Men's Morris, Dominoes, Go, Mystery Mansion (a detective game), Capture the Flag (hidden armies), Conquer the Map (dice battles for the world), Sweet Trail (a candy race for little kids) and Word Tiles (spell words on the board). Play the computer on easy, medium or hard, or play a friend on the same computer. The dice games work for 2 to 4 players. Undo, new game, and GameHub coins for beating the computer.",
        emoji: '',
        path: '/board-games',
      },
      {
        id: 'dream-machine',
        title: 'Dream Machine',
        description: "Build crazy chain-reaction machines in a 3D workshop! Dominoes, ramps, seesaws, springs, fans and conveyor belts, plus rubber ducks, bowling balls, a sneezing cat and a toast-launching toaster. Blow stuff up with TNT, rockets, cannons and fireworks, or go sci-fi with portals, magnets, lasers and gravity switches. 14 puzzles and silly jobs (make breakfast, feed the doggo, wake up Grandpa, brush a dinosaur's teeth), stars for using fewer parts, new parts to unlock, slow motion, Free Build, and share codes so friends can play your machines.",
        emoji: '',
        path: '/dream-machine',
      },
      {
        id: 'easy-game',
        title: 'Easy Game',
        description: "Click the trophy to win. That's the whole game — except the trophy refuses, and tells you to find other ways. A long list of secret wins is hidden in how you can poke at the page itself. No hints, and no way to tell how many there are.",
        emoji: '',
        path: '/easy-game',
      },
      {
        id: 'ultimate-ttt',
        title: 'Ultimate Tic Tac Toe',
        description: '9 boards in 1. Strategy runs deep.',
        emoji: '',
        path: '/ultimate-ttt',
      },
      {
        id: 'simpsons-tcg',
        title: 'Simpsons TCG Pocket',
        description: 'Pick a Simpson, build a deck, battle through Springfield.',
        emoji: '',
        path: '/simpsons-tcg',
      },
      {
        id: 'treehouse-tcg',
        title: 'Treehouse of Horror TCG',
        description: 'Battle Kang, Dracula Burns, Zombie Ned, and more Halloween nightmares.',
        emoji: '',
        path: '/treehouse-tcg',
      },
      {
        id: 'intergalactic-poker',
        title: 'Intergalactic Poker',
        description: "Locked in a strange cell after Weirdmageddon, Bill Cipher teaches you his own five-card-draw variant — dimension suits, one wild card, and a dealer who bluffs like it's a sport.",
        emoji: '',
        path: '/intergalactic-poker',
      },
      {
        id: 'orbit-maze',
        title: 'Orbit Maze',
        description: "A top-down gravity-maze puzzle — tilt the whole board and let gravity roll the ball through the corridors, past holes both hidden and right on your route, to the goal.",
        emoji: '',
        path: '/orbit-maze',
      },
      {
        id: 'poetry-for-neanderthals',
        title: 'Poetry for Neanderthals',
        description: 'One syllable or bust. Digital card deck for the party game.',
        emoji: '',
        path: '/poetry-for-neanderthals',
      },
      {
        id: 'hangman',
        title: 'Hangman',
        description: 'One player sets the word, the other guesses. Classic.',
        emoji: '',
        path: '/hangman',
      },
      {
        id: 'ship-captain-crew',
        title: 'Ship Captain Crew',
        description: 'Roll a 6, a 5, then a 4 in order — whatever\'s left in your hand is cargo. Soft watercolor nautical dice game for 1 or 2 players, 3 selectable themes.',
        emoji: '',
        path: '/ship-captain-crew',
      },
    ],
  },
  {
    name: 'Exploration',
    games: [
      {
        id: 'zombie-survival',
        title: 'Zombie Survival',
        description: "Survive the zombie city (designed by pdawg)! A dark, spooky first-person game in an abandoned city full of zombies. You and your dog (name them!) search crates, dumpsters, trash cans and old cars for food, bandages, rocks and scrap. Find keys to unlock garages full of good stuff, like a crowbar and an old sword. Swing your bat, shoot rocks with a slingshot, and your dog bites zombies and sniffs out loot. Watch your health, hunger and stamina. Night comes, the zombies get faster and wild dogs come out, so get back to your safe house to sleep. Zombies poof into green goo. Build a bike, a Zombie Van or a Monster Truck from scrap in your workshop and bolt on rockets, spikes, a plow, armor, nitro, spotlights and a mega horn. And tame 5 monsters (Goo Lizard, Ghost Wolf, Bonk the Gorilla, Webby the spider, Moss Bear) to fight zombies with you! Then go through the glowing gates: a Spooky Forest with glowing mushrooms, a snowy Mountain to climb, and Under the Sea (swim, watch your air, dodge zombie sharks) to find 3 golden keys, then face the MEGA ZOMBIE in the Zombie Pit. It stomps, swipes and throws cars!",
        emoji: '',
        path: '/zombie-survival',
      },
      {
        id: 'caves-to-cosmos',
        title: 'From Caves to Cosmos',
        description: "Grow your civilization (designed by pdawg)! Start with a tiny tribe of cave people on a 3D island. Build berry gatherers, woodcutters, quarries, homes and campfires, and watch your people walk to work. Invent fire, the wheel, writing, coins and castles to move through the Stone, Bronze, Iron and Castle Ages, and every home evolves into a new look each age. Farms, gold mines, temples, markets, libraries, windmills, cathedrals, universities and a giant castle. Then keep going: steam factories and trains, skyscrapers and computers, robots and flying cars, floating cities and teleporters, and finally a SPACE EMPIRE: launch rockets and colonize 6 planets. Build 8 giant wonders, from the Great Pyramid to a Space Elevator and a Star Gate. Make friends (or battle) with 3 other nations across the sea, and handle surprises: golden ages, festivals, baby booms, treasure, fires to put out, floods, storms, long winters, volcano ash and meteors.",
        emoji: '',
        path: '/caves-to-cosmos',
      },
      {
        id: 'gamehub-tycoon',
        title: 'GameHub Tycoon',
        description: "Run your own shop (designed by pdawg)! A cozy first-person shop game on Maple Street. Order stock on the counter computer and the delivery truck drops boxes at your door. Carry them in, fill the shelves, fridges and freezers, set your prices, flip the sign to OPEN and ring up customers at the register (count their change!). Make monaaayyy to level up and unlock 20 things to sell, from chips and soda to teddy bears, video games and phones. Paint the walls, pick a floor, name your shop, decorate with plants, fish tanks and arcade machines, and make your shop bigger. Days go from morning to a cozy night.",
        emoji: '',
        path: '/gamehub-tycoon',
      },
      {
        id: 'ruin-your-life',
        title: 'Ruin Your Life',
        description: "The game where you ruin your life (designed by pdawg). Wake up in an alley in neon Glow City with a mask stuck to your face and no memory. Walk, run, jump and CLIMB any building, drive (or borrow…) any car, work pizza, taxi and window-cleaning jobs, buy foam swords, goo blasters, outfits, cars and a penthouse, make friends or make enemies. Cause too much chaos and the very polite Safety Bots chase you. Run out of health and you're a ghost until you float back to your body. Day and night, rain, sneaky pickpockets, rowdies, stray dogs, raccoons, cheat codes, and 29 ways to ruin (or fix) your life. Part 2 adds the forest (fishing lake, a farm, Clover the horse, Glider Cliff), swimming and diving under the sea to a sunken ship, the caves underground, the haunted house with 5 puzzle rooms, cooking, races, the arcade, a piano, building a glider, hoverboard, scuba tank and submarine, seasons with snow, 5 hidden keys and a vault, Big Rocco, and the truth about the mask. Part 3: play online with friends using a room code: see each other in the city, wave and dance, trade, foam-bonk each other, share photos and compare scores on the room leaderboard.",
        emoji: '',
        path: '/ruin-your-life',
      },
      {
        id: 'blacksmith',
        title: "The Blacksmith's Apprentice",
        description: "A first-person forging game. You arrive in the castle town of Highwall with your father's broken sword and an empty forge. Heat the metal with the bellows, hammer it on the anvil, quench, temper, grind and build every hilt by hand. Forge real swords, axes, war hammers, maces, flails, spears, halberds, bows, crossbows, shields, helmets, chainmail and full plate, from iron and bronze up to pattern-welded steel and adamantium, with magic gems. Show your best work on your rack to bring in knights, hunters, mercenaries and the Queen herself. Mine ore, chop wood, spar with the castle guards, win tournaments, learn secret weapons, and reforge the legendary blade. (Plus armored chickens.)",
        emoji: '',
        path: '/blacksmiths-apprentice',
      },
      {
        id: 'planet-pet',
        title: 'My Pocket Planet',
        description: "Land your rocket on a tiny bare planet and explore it in third person! Mine trees, rocks and shiny ore into your backpack (watch the stack grow on your back), then stand on glowing pads to spend it. Unlock 55 little places one at a time, from sunny fields and frosty hills to crystal caves, golden dunes and the Star Crater, and make better pickaxes and bigger backpacks to mine tougher ore. Can you fill the whole planet?",
        emoji: '',
        path: '/my-pocket-planet',
      },
      {
        id: 'shrink-ray-backyard',
        title: 'Shrink Ray Backyard',
        description: "ZAP! You shrank yourself with your own shrink ray, and now your backyard is a GIANT jungle. Pick an animal kid or a bug (bunny, fox, bear cub, cat, frog, ladybug, bee, beetle or ant), then explore the grass jungle, the underground Ant City, the pond, the garden and the dark old shed. Fight with a pin sword, a slingshot and MUD BOMBS, sneak in the tall grass, ride beetles, grasshoppers, leaf boats and a flying fly, help the bug village, beat Queen Wasp and the Spider King, and find all 5 shrink ray pieces. Duchess the sacred cat might even let you ride her. Play alone or online with friends.",
        emoji: '',
        path: '/shrink-ray-backyard',
      },
      {
        id: 'bolt-buddies',
        title: 'Bolt Buddies',
        description: "You're an animal kid on a brand-new random island every time you play. Chop, mine and dig for stuff, build your own town, snap together ROBOT BUDDIES that follow you and fight, scan animals and mix their parts into MONSTERS, and build a go-kart, a boat and a helicopter. Find the 5 rocket pieces hidden in a cave, on an island, in a vault with 3 secret red buttons, in the bad robots' fortress and with the Junk King, then blast off to the next island! Golden robot parts, secret animals, buried treasure, mystery buttons and portals everywhere. 1 player, 2 players on one computer, or online, as a team or a race.",
        emoji: '',
        path: '/bolt-buddies',
      },
      {
        id: 'world3d',
        title: 'Skylight',
        description: 'A dusky first-person world. Gather light to fuel flight and free the spirits. Start in Featherport, a seaside bird village with a lighthouse, boats and a fountain. Explore the Meadow and the Ruins, and after the desert Ruins keep going: each spirit you free opens the portal to the next world. Visit 4 more places: race through glowing rings at the Crystal Lagoon, ride the wind up to the Sky Castle in the Cloud Kingdom, bounce on giant mushrooms and light the lanterns in the Glow Grove, and find the hiding snow bunnies on Frost Peak. Featherport has a ring of portals to every world, and at the very end the giant Starwarden guardian waits at the top of the floating stairs. Every world has its own guardian with a gift: Leaf Glide, Double Jump, Light Magnet, Sky Dash, a Glow Lantern and a Frost Feather.',
        emoji: '',
        path: '/world3d',
      },
      {
        id: 'dog-man-dash',
        title: 'Dog Man Dash',
        description: 'Three game modes with Dog Man and the gang: side-scrolling Classic levels, endless-wave Survivor Island, and top-down Tower Defense at H.Q. Unlock 80-HD, Molly, and Petey as you go.',
        emoji: '',
        path: '/dog-man-dash',
      },
      {
        id: 'loot-and-scoot',
        title: 'Loot & Scoot',
        description: 'An open-world 3D heist game. Take jobs from the Fence, sneak past guards to grab the loot, then spend your cash at the Shop on better gear.',
        emoji: '',
        path: '/loot-and-scoot',
      },
      {
        id: 'dungeon-crawler-max',
        title: 'Dungeon Crawler Max',
        description: "A game-show dungeon crawl through 18 floors. Bonk monsters, loot chests, cast spells you level up over time, pick a class and race on floor 3, and fight a floor boss all the way to the mysterious Producer, while your hamster sidekick heckles supportively.",
        emoji: '',
        path: '/dungeon-crawler-max',
      },
      {
        id: 'dungeon-crawler-free-roam',
        title: 'Dungeon Crawler Max: Free Roam',
        description: "The game show goes 3D open-world, solo, two players on one keyboard, or ONLINE with a room code. Break into secret vaults behind cracked walls, dodge spike traps, swinging axes and arrow walls, and watch out for mimic chests. Tame and ride a horse, giant spider or baby dragon. Fight elite monsters with powers and a mini-boss in every ruin, using dodge-rolls, 3-hit combos, a special move for every class, and team-up moves with a friend. Upgrade and craft gear at the forge with fire, ice and shock gems, evolve your pet, collect hats and auras, and decorate your own house. MC Marv throws in audience twists (giant monsters! tiny mode! mirror mode!), challenge rounds and sponsor crates, and there's a Versus Arena for Player 1 vs Player 2.",
        emoji: '',
        path: '/dungeon-crawler-free-roam',
      },
      {
        id: 'hogwarts-spellbound',
        title: 'Hogwarts: Spellbound',
        description: "A three-act crawl through 21 corridors of Hogwarts, solo or local two-player. Duel dangerous creatures and Death Eaters, loot chests, learn real spells like Incendio and Expelliarmus, get Sorted into a House and pick a wand core, then face Lord Voldemort himself.",
        emoji: '',
        path: '/hogwarts-spellbound',
      },
      {
        id: 'x-marks-the-spot',
        title: 'X Marks the Spot',
        description: "A peaceful pirate scavenger hunt — an island, a compass, and a trail of clues leading to buried treasure. Each clue points to the next, and the last one leads straight to gold. The trail reshuffles every time you play.",
        emoji: '',
        path: '/x-marks-the-spot',
      },
    ],
  },
  {
    name: 'Learning',
    games: [
      {
        id: 'hudson-school-practice',
        title: 'Hudson School Practice',
        description: 'Math practice for grades 1–6, made for Hudson. Multiple choice, no timer, and "I have no idea" is always a real answer.',
        emoji: '',
        path: '/hudson-school-practice',
      },
    ],
  },
  {
    name: 'Tools & Hangouts',
    games: [
      {
        id: 'sound-lab',
        title: "Sound Effect Lab",
        description: "Twenty silly sound buttons (boing, zap, laser, burp, toot, BOOM, ghost, meow, quack, moo\u2026) and sliders to make them squeaky, deep, slow, fast, echoey or wobbly. Record a sound story and play it back!",
        emoji: '',
        path: '/sound-lab',
      },
      {
        id: 'music-maker',
        title: "Music Maker",
        description: "Tap squares on a grid to make an 8-bit song: ten happy notes and three drums. Pick a sound (game, flute, buzzy, bells), change the speed, try the ready-made songs, make a surprise song, and save your own.",
        emoji: '',
        path: '/music-maker',
      },
      {
        id: 'robot-coding',
        title: "Robot Coding",
        description: "Give Bolt the robot a list of arrow commands, press RUN, and watch it do EXACTLY what you said (BONK!). Grab the batteries, reach the flag, and use repeat blocks when there's only room for a few commands. Ten levels, three stars each. Your first taste of coding!",
        emoji: '',
        path: '/robot-coding',
      },
      {
        id: 'monster-builder',
        title: "Monster Builder",
        description: "Mix and match bodies, eyes, mouths, legs (feet, tentacles, wheels, springs!), extras (horns, wings, crowns, top hats) and colours to build your own pixel monster. Name it, give it a secret power, get its trading card, and save it to your collection.",
        emoji: '',
        path: '/monster-builder',
      },
      {
        id: 'card-designer',
        title: "Card Designer",
        description: "Invent your own little-monster card for Glow Bug Galaxy! Pick a picture (from your Monster Builder monsters), a name, attack, health and a special power. Stronger cards cost more glow. Save it and it's REALLY in the game, ready for your deck.",
        emoji: '',
        path: '/card-designer',
      },
      {
        id: 'pet-hatchery',
        title: "Pet Hatchery",
        description: "Tap an egg to keep it warm until it hatches into a random pixel pet. Feed it, play with it, give it baths and naps, and watch it grow from a baby into a kid into a grown-up. How you look after it changes what it grows into!",
        emoji: '',
        path: '/pet-hatchery',
      },
      {
        id: 'trophy-room',
        title: "Trophy Room",
        description: "A room full of shiny pixel trophies for everything you've done in GameHub: games tried, time played, streaks, coins, pets, things you made (animations, monsters, songs, levels, tracks\u2026) and things you won. Bronze, silver and GOLD!",
        emoji: '',
        path: '/trophy-room',
      },
      {
        id: 'level-maker',
        title: "Level Maker",
        description: "Draw your own platformer level with ground, bricks, clouds, spikes, lava, coins, springs, a start and a flag, then press PLAY and run through it as your Pixel Pet! Try the sample levels, change them, and save your own.",
        emoji: '',
        path: '/level-maker',
      },
      {
        id: 'mini-golf',
        title: "Mini Golf Designer",
        description: "Build crazy mini-golf holes with walls, sand, water, lava, slippery ice and speed arrows, then play them: drag back like a slingshot and let go. Can you get a HOLE IN ONE?",
        emoji: '',
        path: '/mini-golf',
      },
      {
        id: 'race-tracks',
        title: "Racing Track Builder",
        description: "Lay down straights, corners and a start line to build a race track, pick your car's colour, then race 3 laps against the clock. A see-through ghost car shows your best lap so you can beat yourself!",
        emoji: '',
        path: '/race-tracks',
      },
      {
        id: 'space-station',
        title: "Space Station Builder",
        description: "Snap rooms together in space (bedrooms, kitchen, science lab, space garden, gym, arcade, star dome, airlock\u2026) and add little pixel astronauts who walk around, climb ladders, eat space pizza and go on spacewalks. Watch out for meteor showers and alien visitors!",
        emoji: '',
        path: '/space-station',
      },
      {
        id: 'world-maker',
        title: "World Maker Top Down",
        description: "A top-down sandbox where YOU are in charge of the whole world! Paint 40+ materials (lava, acid, oil, chocolate rivers, slime, TNT, crystals, castles, rainbow roads…), add 18 kinds of creatures (villagers, cows, bunnies, penguins, dinosaurs, dragons, unicorns, robots, UFOs…) and use 20 god powers: lightning, meteor showers, tornadoes, volcanoes, earthquakes, floods, a giant foot, rainbows, fireworks and more. Villagers chop wood, farm wheat, build houses and roads, and grow their village. Weather, day and night, and saving.",
        emoji: '',
        path: '/world-maker',
      },
      {
        id: 'world-maker-2',
        title: 'World Maker 3D',
        description: "Designed by h dawg. You're an alien scientist with a whole GALAXY to experiment on, drawn like a 3D sketchbook. Make planets (green, ocean, ice, lava, jungle, candy, crystal), spin them around and paint any land you like. Zap the ocean with lightning until something wiggles, then watch life EVOLVE: microbes grow fins, crawl onto land, grow fur in the cold and spikes when they're hunted. Smart species build towns, farm, invent their way to the Space Age, argue, go to war, talk to you and ask for help, and fly rockets to your other planets. Weather, lightning, meteors, earthquakes, volcanoes, tornados and floods; grow and shrink creatures; control time; and a Mix Lab for inventing creatures and new kinds of land.",
        emoji: '',
        path: '/world-maker-2',
      },
      {
        id: 'pixel-pets',
        title: 'Pixel Pets',
        description: "Adopt a little pixel buddy that follows your mouse around GameHub and inside every game! Biscuit the pup brings you coins every day, Mochi the cat sniffs out shiny coins to click, Bolt the robot tells you about games you haven't tried, and some pets give you powers in games: Sparky, Ember, Bloop Jr. and Hoot help in Glow Bug Galaxy battles, and Ribbit the frog unlocks a secret cartoon in Animation Station.",
        emoji: '',
        path: '/pixel-pets',
      },
      {
        id: 'animation-station',
        title: 'Animation Station',
        description: "A pixel movie theater! Watch little cartoons (a bouncy ball, a glow bug under the stars, a walking cat, a rocket launch, a rainy frog, a robot that can DANCE), then make your OWN animations in the flipbook maker: draw a picture, copy the frame, change it a tiny bit, and press play. It has a pencil, eraser, paint bucket, 17 colours, see-through frames, sliding, flipping, undo, a speed slider, and a shelf for everything you make. You can even remix the cartoons!",
        emoji: '',
        path: '/animation-station',
      },
      {
        id: 'dice-roller',
        title: 'Dice Roller',
        description: 'Roll any combination of dice. d4 through d100, built for D&D.',
        emoji: '',
        path: '/dice-roller',
      },
      {
        id: 'chat-lounge',
        title: 'Chat Lounge',
        description: 'Start a private chat and invite people with a short room code, or join one someone shared with you. No accounts, no server — just the room.',
        emoji: '',
        path: '/chat-lounge',
      },
    ],
  },
]

const SUGGESTION_BOX_URL = 'https://claude.ai/code/artifact/5183c891-667a-40dd-be69-644253b10454'

// Look for each section: an icon and a hue that tints its cards.
const CATEGORY_STYLE = {
  'Knock Offs': { icon: '', hue: 280 },
  'Action & Arcade': { icon: '', hue: 340 },
  'Cards, Puzzles & Party Games': { icon: '', hue: 200 },
  'Exploration': { icon: '', hue: 150 },
  'Learning': { icon: '', hue: 45 },
  'Tools & Hangouts': { icon: '', hue: 20 },
  Secret: { icon: '', hue: 50 },
}

// Every card gets its own colour, nudged around its section's hue so a
// section reads as a family but no two neighbours look identical.
function hueFor(game, category) {
  let h = 0
  for (const ch of game.id) h = (h * 31 + ch.charCodeAt(0)) % 997
  const base = CATEGORY_STYLE[category]?.hue ?? 260
  return (base + (h % 150) - 75 + 360) % 360
}

const THEMES = [
  { id: 'midnight', label: 'Midnight' },
  { id: 'daylight', label: 'Daylight' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'spooky', label: 'Spooky' },
]
const THEME_KEY = 'gamehub-theme'
// Built-in themes, shop themes (PRESETS) or 'custom'. Whether a shop theme
// is still owned is checked against the wallet when it's used.
function loadTheme() {
  try { return localStorage.getItem(pkey(THEME_KEY)) || 'midnight' } catch { return 'midnight' }
}

const RECENT_KEY = 'gamehub-recently-played'
function loadRecent() {
  try { return JSON.parse(localStorage.getItem(pkey(RECENT_KEY))) || [] } catch { return [] }
}
function saveRecent(ids) {
  try { localStorage.setItem(pkey(RECENT_KEY), JSON.stringify(ids)) } catch { /* storage unavailable */ }
}

// Asked "who's playing?" once per browser tab session when there's more than one player.
const PICKED_KEY = 'gamehub-picked-this-session'
function pickedThisSession() {
  try { return sessionStorage.getItem(PICKED_KEY) === '1' } catch { return true }
}
function markPicked() {
  try { sessionStorage.setItem(PICKED_KEY, '1') } catch { /* storage unavailable */ }
}

// Everything below the profile switch re-mounts (key) when the player
// changes, so each piece of per-player state reloads from that player's keys.
export default function Home() {
  const [profiles, setProfiles] = useState(loadProfiles)
  const refresh = useCallback(() => setProfiles(loadProfiles()), [])
  return <HomeForPlayer key={profiles.active} profiles={profiles} refreshProfiles={refresh} />
}

function HomeForPlayer({ profiles, refreshProfiles }) {
  const pid = profiles.active
  const profile = profiles.list.find(p => p.id === pid)
  const profilesById = useMemo(() => Object.fromEntries(profiles.list.map(p => [p.id, p])), [profiles])
  const { unlocked, justUnlocked } = useSecretUnlock()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [tags, setTags] = useState([])
  const [recent, setRecent] = useState(loadRecent)
  const [favorites, setFavorites] = useState(loadFavorites)
  const [ratings, setRatings] = useState(loadRatings)
  const [votes, setVotes] = useState(loadVotes)
  const [sound, setSound] = useState(loadSound)
  const [found, setFound] = useState(() => loadFound())
  const [modal, setModal] = useState(() => (profiles.list.length > 1 && !pickedThisSession() ? { kind: 'profiles' } : null))
  const [toast, setToast] = useState(null)
  const [confetti, setConfetti] = useState(0)
  const [fx, setFx] = useState({ disco: false, gravity: false, flip: false })
  const [fools, setFoolsState] = useState(foolsOn)
  const [wallet, setWallet] = useState(() => loadWallet())
  const [coinBump, setCoinBump] = useState(0)
  const [badges, setBadges] = useState(() => loadBadges())
  const [pet, setPet] = useState(loadPet)
  const [custom, setCustom] = useState(loadCustom)
  const [preview, setPreview] = useState(null) // theme studio's live preview
  const [photos, setPhotos] = useState(loadGallery)
  const [map, setMap] = useState(() => loadMap())
  const [ideas, setIdeas] = useState(loadIdeas)
  const [minis, setMinis] = useState(loadMiniGames)
  const [ghostCount, setGhostCount] = useState(() => ghostClicks())
  const season = useMemo(() => specialDay(profiles), [profiles])
  const searchRef = useRef(null)
  const [theme, setTheme] = useState(loadTheme)
  // the island world is the home page; the old list is one button away
  // the island world is the only way to play; the list is just a backup for computers that can't show 3D
  const [view, setView] = useState('world')
  const [worldTune, setWorldTune] = useState('home')
  const [panel, setPanel] = useState(null)
  function pickTheme(t) {
    setTheme(t)
    sfx('click')
    try { localStorage.setItem(pkey(THEME_KEY), t) } catch { /* storage unavailable */ }
  }

  const sections = useMemo(() => {
    const base = CATEGORIES.map(c => ({ name: c.name, games: c.games }))
    const secret = SECRET_GAMES.filter(g => (g.requires === 'map' ? map.solved || UNLOCK_ALL : unlocked))
    if (secret.length) base.push({ name: 'Secret', games: secret, secret: true })
    return base
  }, [unlocked, map.solved])
  const allGames = useMemo(() => sections.flatMap(sec => sec.games.map(g => ({ ...g, category: sec.name, secret: !!sec.secret }))), [sections])
  const total = CATEGORIES.reduce((n, c) => n + c.games.length, 0)
  const catalog = useMemo(() => Object.fromEntries(allGames.map(g => [g.id, g])), [allGames])
  // Everyday pool for Surprise Me, Game of the Week and the daily challenge: no secret or external games.
  const pool = useMemo(() => allGames.filter(g => !g.secret && !g.external), [allGames])
  const sectionsByName = useMemo(() => Object.fromEntries(sections.map(s => [s.name, s.games])), [sections])
  // Read once per visit to the home page (they only change while you're off playing).
  const statsRaw = useMemo(() => loadStats(), [])
  const stats = useMemo(() => summarize(statsRaw, catalog), [statsRaw, catalog])
  const shelf = useMemo(() => readShelf(catalog), [catalog])

  // ── Toasts + celebrations ──
  // Toasts queue up, so two rewards at once (a trophy and a badge) both get seen.
  const toastQueue = useRef([])
  const toastTimer = useRef(null)
  const nextToast = useCallback(() => {
    const t = toastQueue.current.shift()
    setToast(t || null)
    toastTimer.current = t ? setTimeout(nextToast, toastQueue.current.length ? 2600 : 3800) : null
  }, [])
  const showToast = useCallback((text, kind = 'info') => {
    toastQueue.current.push({ text, kind, id: Date.now() + Math.random() })
    if (!toastTimer.current) nextToast()
  }, [nextToast])
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  // ── Coins ── pays each reward key once; several at once share one toast.
  const grant = useCallback((list, quiet) => {
    let got = 0
    const why = []
    let w = null
    for (const [key, n, reason] of list) {
      const next = earn(key, n)
      if (next) { w = next; got += n; if (reason) why.push(reason) }
    }
    if (!w) return 0
    setWallet(w)
    setCoinBump(b => b + 1)
    if (!quiet) showToast(`+${got}${why.length ? ` for ${why.length > 2 ? `${why.slice(0, 2).join(', ')} and more` : why.join(' and ')}` : ''}!`, 'win')
    return got
  }, [showToast])

  // ── Hub secrets ──
  const foundSecret = useCallback((id) => {
    if (!markFound(id)) return
    const f = loadFound()
    setFound(f)
    sfx('secret')
    setConfetti(n => n + 1)
    showToast(`Hub secret found: ${HUB_SECRETS.find(s => s.id === id).name}! (${Object.keys(f).length}/${HUB_SECRETS.length}) +15`, 'secret')
    grant([[`secret:${id}`, 15]], true)
  }, [showToast, grant])
  useEffect(() => { if (justUnlocked) { setQuery(''); foundSecret('123secret') } }, [justUnlocked, foundSecret])
  // Unlocked before secrets were counted: credit it, but not as "found today".
  useEffect(() => { if (unlocked && !loadFound()['123secret']) { markFound('123secret', '0000-00-00'); setFound(loadFound()) } }, [unlocked])

  const fallTimer = useRef(null)
  useTypedSecrets(useCallback((id) => {
    if (id === 'konami') { setModal({ kind: 'catcher' }); foundSecret('konami') }
    if (id === 'gravity') { dropEverything(); setFx(f => ({ ...f, gravity: true })); sfx('boom'); foundSecret('gravity') }
    if (id === 'flip') {
      setFx(f => ({ ...f, flip: true }))
      clearTimeout(fallTimer.current)
      fallTimer.current = setTimeout(() => setFx(f => ({ ...f, flip: false })), 6000)
      foundSecret('flip')
    }
    if (MINI_GAMES[id]) { setModal({ kind: 'mini', id }); foundSecret(id) }
    if (id === 'april') { setFoolsState(f => { setFools(!f); return !f }); sfx('secret'); foundSecret('april') }
  }, [foundSecret]))
  useEffect(() => () => clearTimeout(fallTimer.current), [])

  const chipClicks = useRef({ n: 0, at: 0 })
  function clickGamesChip() {
    const now = Date.now()
    const c = chipClicks.current
    c.n = now - c.at < 1500 ? c.n + 1 : 1
    c.at = now
    sfx('tick')
    if (c.n >= 10) {
      c.n = 0
      setFx(f => ({ ...f, disco: !f.disco }))
      foundSecret('disco')
    }
  }

  // ── Sound ──
  function changeSound(next) {
    unlockAudio()
    setSound(next)
    saveSound(next)
  }
  useEffect(() => {
    if (!sound.music) { stopMusic(); return }
    startMusic(view === 'world' ? 'isle_' + worldTune : theme, fx.disco ? 1.5 : 1)
    return () => stopMusic()
  }, [sound.music, theme, fx.disco, view, worldTune])
  useEffect(() => {
    // Saved "music on" from last time can't start until the first click on the page.
    const onFirst = () => { unlockAudio(); window.removeEventListener('pointerdown', onFirst) }
    window.addEventListener('pointerdown', onFirst)
    return () => window.removeEventListener('pointerdown', onFirst)
  }, [])

  // ── Daily challenge ──
  const [daily, setDaily] = useState(() => todaysChallenge(pid, pool, sections.filter(sec => !sec.secret)))
  const [dailyPop, setDailyPop] = useState(false)
  const progress = useMemo(
    () => progressOf(daily.today, pid, sectionsByName),
    [daily, pid, sectionsByName, ratings, favorites, found], // eslint-disable-line react-hooks/exhaustive-deps
  )
  useEffect(() => {
    if (!progress.done || daily.today.done) return
    const next = completeToday()
    if (!next) return
    setDaily(next)
    setDailyPop(true)
    setConfetti(n => n + 1)
    sfx('win')
    showToast('Daily challenge complete! +10', 'win')
    grant([[`daily:${next.today.date}`, 10]], true)
  }, [progress.done, daily.today.done, showToast, grant])
  const dailyStreak = useMemo(() => challengeStreak(daily.doneDays || []), [daily])
  const dailyGame = daily.today.ch.game && catalog[daily.today.ch.game]

  // ── Rate the game you just came back from ──
  useEffect(() => {
    if (modal) return
    const [id, g] = Object.entries(statsRaw.games).sort((a, b) => b[1].last - a[1].last)[0] || []
    if (!id || !catalog[id] || Date.now() - g.last > 3 * 3600 * 1000 || g.seconds < 30) return
    if (loadRatings()[id]?.[pid] || loadRateSkips().includes(id)) return
    setModal({ kind: 'rate', game: catalog[id], afterPlay: true })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  function saveRating(game, stars, note) {
    setRatings(rate(game.id, pid, stars, note))
    setModal(null)
    sfx('win')
    if (!grant([[`rate:${game.id}`, 2, 'rating a game']])) showToast(`${''.repeat(stars)} saved for ${game.title}`)
  }

  // ── Game of the week ──
  const week = weekIndex()
  const gotw = useMemo(() => gameOfWeek(pool, week), [pool, week, votes]) // eslint-disable-line react-hooks/exhaustive-deps
  function vote(gameId) { setVotes(castVote(week + 1, pid, gameId)) }

  // ── Trophy + birthday coins (checked each visit) ──
  useEffect(() => {
    const pay = { bronze: 5, silver: 10, gold: 20 }
    const list = shelf.map(t => [`trophy:${t.id}:${t.medal}`, pay[t.medal], `a ${t.medal} trophy`])
    if (season?.birthday) list.push([`birthday:${new Date().getFullYear()}`, 25, 'your birthday'])
    grant(list)
    if (season?.birthday) setConfetti(n => n + 1)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── The pet ──
  const petNow = useMemo(() => petInfo(pet), [pet])
  function feedPet() {
    const w = spend(TREAT_PRICE)
    if (!w) return
    setWallet(w)
    setPet(feed(pet))
    sfx('heart')
  }

  // ── Badges ── re-checked whenever something they look at changes.
  const myPhotos = photos.filter(p => p.by === pid).length
  const badgeCtx = {
    stats,
    dailyDone: (daily.doneDays || []).length,
    secrets: HUB_SECRETS.filter(x => found[x.id]).length,
    secretsTotal: HUB_SECRETS.length,
    rated: Object.values(ratings).filter(r => r[pid]).length,
    favs: favorites.length,
    golds: shelf.filter(t => t.medal === 'gold').length,
    trophies: shelf.length,
    coinsTotal: wallet.total,
    owned: wallet.owned.length,
    petStage: petNow.stage,
    photos: myPhotos,
    ideas: ideas.filter(i => i.by === pid).length,
    made: minis.filter(m => m.by === pid).length,
    customTheme: !!custom,
    mapSolved: map.solved,
    ghostClicks: ghostCount,
    birthdayToday: !!season?.birthday,
  }
  const badgeSig = JSON.stringify(badgeCtx)
  useEffect(() => {
    const fresh = checkBadges(badgeCtx)
    if (!fresh.length) return
    setBadges(loadBadges())
    sfx('secret')
    setConfetti(n => n + 1)
    grant(fresh.map(b => [`badge:${b.id}`, 10]), true)
    showToast(`New badge${fresh.length > 1 ? 's' : ''}: ${fresh.map(b => b.name).join(', ')} · +${fresh.length * 10}`, 'secret')
  }, [badgeSig]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── The ghost ── first click starts the treasure map; after that a joke, a hint or a coin.
  function ghostMessage() {
    setGhostCount(addGhostClick())
    if (!map.started) {
      const m = { ...map, started: true }
      saveMap(m)
      setMap(m)
      return `Psst! I dropped my treasure map and the pieces blew into the games! ${FIRST_CLUE}`
    }
    const r = Math.random()
    if (r < 0.25 && earnedToday('ghost:') < 5) {
      const n = 1 + Math.floor(Math.random() * 3)
      grant([[`ghost:${Date.now()}`, n]], true)
      return `Here, have ${n}! Shhh, don’t tell anyone.`
    }
    if (r < 0.55) {
      const hints = []
      if (map.found < PIECES.length) hints.push(`About my map… ${currentClue(map)}`)
      const unfound = HUB_SECRETS.filter(x => !found[x.id])
      if (unfound.length) hints.push(`Want a secret? ${unfound[Math.floor(Math.random() * unfound.length)].hint}`)
      if (!daily.today.done) hints.push(`Have you done today’s challenge? “${daily.today.ch.text}”`)
      if (petNow.mood === 'sleepy') hints.push('Your pet looks sleepy… play a game to wake it up!')
      if (hints.length) return hints[Math.floor(Math.random() * hints.length)]
    }
    return JOKES[Math.floor(Math.random() * JOKES.length)]
  }
  function solveMap() {
    const m = { ...map, solved: true }
    saveMap(m)
    setMap(m)
    sfx('secret')
    setConfetti(n => n + 1)
    grant([['map:solved', 50]], true)
    showToast('You found the treasure! Treasure Dig is unlocked in the Secret section. +50', 'secret')
  }

  // ── Themes ── built-in ids style themselves in CSS; shop presets and the
  // custom theme come from a config and are applied as inline variables.
  const ownedThemes = Object.keys(PRESETS).filter(id => wallet.owned.includes(`theme:${id}`))
  const themeOk = THEMES.some(t => t.id === theme) || ownedThemes.includes(theme) || (theme === 'custom' && custom)
  const themeId = preview ? 'custom' : themeOk ? theme : 'midnight'
  const themeCfg = preview || (themeId === 'custom' ? custom : PRESETS[themeId]) || null

  // ── Profiles ──
  function pickProfile(id) {
    markPicked()
    sfx('click')
    setModal(null)
    if (id !== pid) { setActive(id); refreshProfiles() }
  }

  // Starting a search (or picking a category) jumps back up so results aren't hidden under the sticky bar.
  const filtering = query.trim() !== '' || tags.length > 0
  useEffect(() => {
    if (window.scrollY > 300) window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [filtering, filter])

  // "/" jumps to search, Escape clears it.
  useEffect(() => {
    function onKey(e) {
      if (e.key === '/' && document.activeElement !== searchRef.current && !modal) { e.preventDefault(); searchRef.current?.focus() }
      if (e.key === 'Escape' && document.activeElement === searchRef.current) { setQuery(''); searchRef.current.blur() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modal])

  function played(game) {
    const next = [game.id, ...recent.filter(id => id !== game.id)].slice(0, 6)
    setRecent(next)
    saveRecent(next)
    sfx('click')
  }
  function fav(game) {
    const next = toggleFavorite(game.id)
    setFavorites(next)
    sfx(next.includes(game.id) ? 'heart' : 'unheart')
  }
  function toggleTag(id) {
    sfx('click')
    setTags(t => (t.includes(id) ? t.filter(x => x !== id) : [...t, id]))
  }

  const q = query.trim().toLowerCase()
  const results = filtering
    ? allGames.filter(g =>
      (!q || `${g.title} ${g.description} ${g.category}`.toLowerCase().includes(q)) &&
      tags.every(t => (t === 'new' ? !!freshness(g) : tagsFor(g.id).includes(t))))
    : null
  const recentGames = recent.map(id => catalog[id]).filter(Boolean).slice(0, 4)
  const favGames = favorites.map(id => catalog[id]).filter(Boolean)
  const shownSections = sections.filter(sec => filter === 'All' || sec.name === filter)
  const familyPicks = Object.entries(ratings)
    .filter(([id, r]) => catalog[id] && Object.keys(r).some(p => profilesById[p]))
    .map(([id, r]) => {
      const mine = Object.fromEntries(Object.entries(r).filter(([p]) => profilesById[p]))
      const latest = Object.entries(mine).filter(([, x]) => x.note).sort((a, b) => b[1].at - a[1].at)[0]
      return { game: catalog[id], avg: averageOf(mine), n: Object.keys(mine).length, raters: Object.keys(mine), latest }
    })
    .sort((a, b) => b.avg - a.avg || b.n - a.n)
    .slice(0, 8)
  const hint = daily.today.ch.type === 'secret' && !found[daily.today.ch.secret] ? secretHint(daily.today.ch.secret) : null
  const foundCount = HUB_SECRETS.filter(s => found[s.id]).length

  const cardProps = (game) => ({
    game,
    onPlay: played,
    fav: favorites.includes(game.id),
    onFav: fav,
    rating: ratings[game.id],
    onRate: () => setModal({ kind: 'rate', game }),
    fresh: freshness(game),
    frame: wallet.frame ? extras['frame_' + wallet.frame.split(':')[1]] : '',
  })

  // ── pieces of the home page (the list view shows them all; island buildings show one each) ──
  const bossEl = <BossCard onReward={list => { grant(list); setConfetti(n => n + 1) }} />
  const mysteryEl = <MysteryCard games={pool} catalog={catalog} onPlay={played} />
  const dailyEl = (
              <DailyCard today={daily.today} progress={progress} streak={dailyStreak} hint={hint} gameLink={dailyGame} celebrate={dailyPop} />
  )
  const gotwEl = (gotw.game) && (
              <div className={styles.gotw} style={{ '--h': hueFor(gotw.game, gotw.game.category) }} data-fall>
                <Link to={gotw.game.path} className={styles.gotwMain} onClick={() => played(gotw.game)}>
                  <span className={styles.featuredBadge}>Game of the Week{gotw.votes ? ` · ${gotw.votes} vote${gotw.votes > 1 ? 's' : ''}` : ''}</span>
                  <span className={styles.gotwEmoji}><GameArt id={gotw.game.id} title={gotw.game.title} size={84} /></span>
                  <span className={styles.featuredBody}>
                    <span className={styles.featuredTitle}>{nameOf(gotw.game)}</span>
                    <span className={styles.featuredDesc}>{descOf(gotw.game)}</span>
                  </span>
                  <span className={styles.featuredPlay}>▶ Play</span>
                </Link>
                <button className={styles.voteBtn} onClick={() => { sfx('click'); setModal({ kind: 'vote' }) }}>
                  Vote for next week{votes[week + 1]?.[pid] && catalog[votes[week + 1][pid]] ? ` (you picked ${nameOf(catalog[votes[week + 1][pid]])})` : ''}
                </button>
              </div>
  )
  const favsEl = (favGames.length > 0) && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}><span>{profile.name}’s Favorites</span><span className={styles.count}>{favGames.length}</span></h2>
                <div className={styles.recentRow}>
                  {favGames.map(game => <MiniTile key={game.id} game={game} onPlay={played} />)}
                </div>
              </section>
  )
  const recentEl = (recentGames.length > 0) && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}><span>Jump back in</span></h2>
                <div className={styles.recentRow}>
                  {recentGames.map(game => <MiniTile key={game.id} game={game} onPlay={played} />)}
                </div>
              </section>
  )
  const photosEl = (photos.length > 0) && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}><span>Photo Gallery</span><span className={styles.count}>{photos.length}</span></h2>
                <PhotoStrip photos={photos} catalog={catalog} profilesById={profilesById} onOpen={i => setModal({ kind: 'photo', index: i })} />
              </section>
  )
  const statsEl = (stats.plays > 0) && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}><span>{profile.name}’s Stats</span></h2>
                <div className={styles.statTiles}>
                  <StatTile icon={<Floaty e="star" size={30} />} value={stats.plays} label={stats.plays === 1 ? 'game played' : 'games played'} />
                  <StatTile icon={<Floaty e="sparkle" size={30} />} value={`${stats.tried}/${total}`} label="games tried" />
                  <StatTile icon={<Floaty e="ball" size={30} />} value={fmtDuration(stats.seconds)} label="time played" />
                  <StatTile icon={<Floaty e="fire" size={30} />} value={stats.current} label={`day streak · best ${stats.best}`} />
                  {stats.favorite && catalog[stats.favorite.id] && (
                    <StatTile icon={<GameArt id={stats.favorite.id} size={34} />} value={<span className={styles.statFav}>{nameOf(catalog[stats.favorite.id])}</span>} label={`most played · ${fmtDuration(stats.favorite.seconds)}`} />
                  )}
                </div>
              </section>
  )
  const shelfEl = (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <span>Trophy Shelf</span>
                  {shelf.length > 0 && <span className={styles.count}>{shelf.length}</span>}
                </h2>
                {shelf.length ? (
                  <div className={styles.shelfWrap}>
                    <div className={styles.shelf}>
                      {shelf.map(t => (
                        <Link key={t.id} to={t.game.path} className={styles.trophy} style={{ '--h': hueFor(t.game, t.game.category) }} onClick={() => played(t.game)} data-fall>
                          <span className={styles.trophyTop}>
                            <span className={styles.trophyEmoji}><GameArt id={t.game.id} title={t.game.title} size={48} /></span>
                            <span className={styles.trophyMedal}><Medal kind={t.medal} /></span>
                          </span>
                          <span className={styles.trophyName}>{nameOf(t.game)}</span>
                          {t.stats.map(st => <span key={st} className={styles.trophyStat}>{st}</span>)}
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className={styles.shelfEmpty}>Your best scores and achievements from every game will collect here. Go set some records!</p>
                )}
              </section>
  )
  const madeEl = (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}><span>Made by Us</span>{minis.length > 0 && <span className={styles.count}>{minis.length}</span>}</h2>
                <div className={extras.minis}>
                  {minis.map(g => (
                    <MiniGameCard key={g.id} game={g} profilesById={profilesById} myId={pid}
                      onPlay={game => { sfx('click'); setModal({ kind: 'play', game }) }}
                      onEdit={game => setModal({ kind: 'maker', initial: game })}
                      onDelete={id => setMinis(deleteMiniGame(id))} />
                  ))}
                  <button className={extras.newIdea} onClick={() => { sfx('click'); setModal({ kind: 'maker', initial: NEW_MINI }) }}><span>+</span>Make your own game!</button>
                </div>
              </section>
  )
  const ideasEl = (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}><span>Coming Soon… maybe!</span>{ideas.length > 0 && <span className={styles.count}>{ideas.length}</span>}</h2>
                <div className={extras.ideas}>
                  {ideas.map(i => (
                    <IdeaCard key={i.id} idea={i} profilesById={profilesById} myId={pid}
                      onLike={id => { sfx('heart'); setIdeas(toggleLike(id, pid)) }}
                      onDelete={id => setIdeas(deleteIdea(id))} />
                  ))}
                  <button className={extras.newIdea} onClick={() => { sfx('click'); setModal({ kind: 'idea' }) }}><span>+</span>Got an idea for a game?</button>
                </div>
              </section>
  )

  // ── island buildings open the matching part of the hub ──
  function openThing(kind) {
    sfx('click')
    if (kind === 'shop' || kind === 'badges' || kind === 'cameos' || kind === 'pet') { setModal({ kind }); return }
    if (kind === 'card') { setModal({ kind: 'card', pid }); return }
    if (kind === 'map') {
      if (!map.started) { const m = { ...map, started: true }; saveMap(m); setMap(m); showToast(`The ghost dropped a treasure map and the pieces blew into the games! ${FIRST_CLUE}`, 'secret') }
      setModal({ kind: 'map' })
      return
    }
    setPanel(kind)
  }
  // (each key is a building id from the island world)
  const PANELS = {
    arena: { title: 'Boss Arena', body: () => bossEl },
    mystery: { title: 'Mystery Box', body: () => mysteryEl },
    daily: { title: 'Challenge Board', body: () => dailyEl },
    gotw: { title: 'Game of the Week', body: () => gotwEl || <p>No game of the week yet!</p> },
    trophies: { title: 'Trophy Hall', body: () => <>{statsEl}{shelfEl}<div className={worldStyles.panelBtns}><button className={worldStyles.panelBtn} onClick={() => setModal({ kind: 'badges' })}>Badges {Object.keys(badges).length}/{BADGES.length}</button><button className={worldStyles.panelBtn} onClick={() => setModal({ kind: 'cameos' })}>Cameos {Object.keys(loadCameos()).length}/{CAMEOS.length}</button></div></> },
    workshop: { title: 'Workshop', body: () => <>{madeEl}{ideasEl}</> },
    house: { title: `${profile.name}’s House`, body: () => (
      <>
        <div className={worldStyles.panelBtns}>
          <button className={worldStyles.panelBtn} onClick={() => setModal({ kind: 'pet' })}><PetPic sprite={petNow.sprite} size={22} /> {petNow.name}</button>
          <button className={worldStyles.panelBtn} onClick={() => setModal({ kind: 'card', pid })}><Avatar value={profile.avatar} size={22} /> My player card</button>
          <button className={worldStyles.panelBtn} onClick={() => setModal({ kind: 'badges' })}>Badges</button>
          {map.started && <button className={worldStyles.panelBtn} onClick={() => setModal({ kind: 'map' })}>Treasure map {map.solved ? '✓' : `${map.found}/${PIECES.length}`}</button>}
          <button className={worldStyles.panelBtn} onClick={() => setModal({ kind: 'profiles' })}>Switch player</button>
        </div>
        <h3 className={worldStyles.panelH}>Postcards from the islands</h3>
        <Postcards />
        {favsEl}{recentEl}{photosEl}
      </>
    ) },
  }

  // dialogs, toasts and helpers that both views share
  const overlays = (
    <>
      {justUnlocked && <div className={styles.secretToast}>Secret code accepted! New games unlocked below.</div>}
      {toast && !justUnlocked && <div key={toast.id} className={`${styles.secretToast} ${styles['toast_' + toast.kind] || ''}`}>{toast.text}</div>}
      <Confetti burst={confetti} />

      {modal?.kind === 'profiles' && (
        <ProfilePicker
          profiles={profiles}
          extraAvatars={ownedAvatars(wallet)}
          onCard={id => setModal({ kind: 'card', pid: id })}
          onPick={pickProfile}
          onAdd={(name, avatar) => { addProfile(name, avatar); markPicked(); refreshProfiles() }}
          onEdit={(id, changes) => { editProfile(id, changes); refreshProfiles() }}
          onDelete={(id) => { deleteProfile(id); forgetProfileRatings(id); refreshProfiles() }}
          onClose={() => { markPicked(); setModal(null) }}
        />
      )}
      {modal?.kind === 'surprise' && <SurpriseSpin games={pool} onClose={() => setModal(null)} onPlay={played} />}
      {modal?.kind === 'rate' && (
        <RatingDialog
          game={modal.game}
          profile={profile}
          existing={ratings[modal.game.id]?.[pid]}
          family={ratings[modal.game.id]}
          profilesById={profilesById}
          afterPlay={modal.afterPlay}
          onSave={(stars, note) => saveRating(modal.game, stars, note)}
          onSkip={() => { skipRating(modal.game.id); setModal(null) }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'vote' && (
        <VoteDialog games={pool} votesNext={votes[week + 1]} profile={profile} profilesById={profilesById} onVote={vote} onClose={() => setModal(null)} />
      )}
      {modal?.kind === 'mini' && <MiniGameModal id={modal.id} onClose={() => setModal(null)} onReward={list => grant(list)} />}
      {modal?.kind === 'cameos' && <CameoAlbum catalog={catalog} onClose={() => setModal(null)} />}
      {fools && <FoolsLayer onOff={() => { setFools(false); setFoolsState(false); showToast('April-Fools Mode off. Type it again any time!', 'info') }} />}
      {modal?.kind === 'catcher' && (
        <CatcherModal emojis={pool.map(g => shotOf(g.id)).filter(Boolean)} onClose={() => setModal(null)} />
      )}
      {modal?.kind === 'shop' && (
        <ShopDialog
          wallet={wallet}
          onBuy={item => { const w = buy(item); if (w) { setWallet(w); sfx('win'); setConfetti(n => n + 1); showToast(`You got the ${item.name}!`, 'win') } }}
          onEquip={(field, id) => { setWallet(equip(field, id)); sfx('click') }}
          onUseTheme={id => { pickTheme(id); setModal(null) }}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'badges' && <BadgeBook earned={badges} onClose={() => setModal(null)} />}
      {modal?.kind === 'card' && (() => {
        const who = profilesById[modal.pid] || profile
        const me = who.id === pid
        const s2 = me ? stats : summarize(loadStats(who.id), catalog)
        const fav = s2.favorite && catalog[s2.favorite.id]
        const otherPet = me ? pet : peekPet(who.id)
        return (
          <PlayerCard
            key={who.id}
            profile={who}
            isMe={me}
            wallet={me ? wallet : loadWallet(who.id)}
            badges={me ? badges : loadBadges(who.id)}
            stats={{ plays: s2.plays, tried: s2.tried, time: fmtDuration(s2.seconds) }}
            favorite={fav}
            topTrophies={shelf.slice(0, 5)}
            pet={otherPet ? (me ? petNow : petInfo(otherPet, who.id)) : null}
            onSave={changes => { editProfile(who.id, changes); refreshProfiles() }}
            onSwitch={() => setModal({ kind: 'profiles' })}
            onClose={() => setModal(null)}
          />
        )
      })()}
      {modal?.kind === 'studio' && (
        <ThemeStudio
          initial={preview || custom || DEFAULT_CUSTOM}
          onPreview={setPreview}
          onSave={cfg => { saveCustom(cfg); setCustom(cfg); setPreview(null); pickTheme('custom'); setModal(null); showToast('Your theme is saved! Find it with the other themes.', 'win') }}
          onCancel={() => { setPreview(null); setModal(null) }}
        />
      )}
      {modal?.kind === 'pet' && (
        <PetDialog pet={pet} info={petNow} hat={wallet.petHat?.slice(4)} wallet={wallet} onFeed={feedPet}
          onRename={name => { const p2 = { ...pet, name }; savePet(p2); setPet(p2) }}
          onClose={() => setModal(null)} />
      )}
      {modal?.kind === 'photo' && (
        <PhotoViewer photos={photos} index={modal.index} catalog={catalog} profilesById={profilesById}
          onDelete={id => { const next = deletePhoto(id); setPhotos(next); if (!next.length) setModal(null) }}
          onClose={() => setModal(null)} />
      )}
      {modal?.kind === 'map' && <MapDialog map={map} onSolve={solveMap} onClose={() => setModal(null)} />}
      {modal?.kind === 'idea' && (
        <IdeaBox profile={profile} onClose={() => setModal(null)}
          onSave={idea => { setIdeas(saveIdea(idea)); setModal(null); sfx('win'); setConfetti(n => n + 1); showToast(`“${idea.name}” is on the Coming Soon shelf!`, 'win') }} />
      )}
      {modal?.kind === 'maker' && (
        <MakerDialog initial={modal.initial} profile={profile} onClose={() => setModal(null)}
          onTry={game => setModal({ kind: 'play', game, back: game })}
          onSave={game => { setMinis(saveMiniGame(game)); setModal(null); sfx('win'); setConfetti(n => n + 1); showToast(`“${game.name}” is saved in Made by Us!`, 'win') }} />
      )}
      {modal?.kind === 'play' && (
        <CatchGame
          cfg={modal.game}
          best={modal.game.best?.[pid] || 0}
          onScore={score => { if (modal.game.id && !modal.back) setMinis(recordMiniBest(modal.game.id, pid, score)) }}
          onClose={() => setModal(modal.back ? { kind: 'maker', initial: modal.back } : null)}
        />
      )}

      <PetWidget info={petNow} hat={wallet.petHat?.slice(4)} onOpen={() => setModal({ kind: 'pet' })} />
      <Ghost getMessage={ghostMessage} often={themeId === 'spooky' || season?.id === 'halloween' || season?.id === 'october'} />
    </>
  )

  const pageClass = [styles.page, fx.disco && styles.disco, fx.gravity && styles.gravity, fx.flip && styles.flip, fools && funStyles.foolsPage].filter(Boolean).join(' ')

  if (view === 'world') return (
    <div className={worldStyles.page}>
      <HubWorld
        games={allGames} favorites={favorites} stats={statsRaw} tried={stats.tried} unlockAll={UNLOCK_ALL}
        profile={profile} wallet={wallet} season={season?.id} sound={sound} onSound={changeSound}
        onPlay={played} onOpen={openThing} onFav={fav} onRate={game => setModal({ kind: 'rate', game })} ratings={ratings}
        onList={() => setView('list')}
        onIsland={setWorldTune}
        onPostcard={(isl) => { sfx('win'); setConfetti(n => n + 1); if (!grant([[`postcard:${isl.id}`, 5, `a postcard from ${isl.name}`]])) showToast(`New postcard: ${isl.name}!`, 'win') }}
        onSecret={() => foundSecret('island')}
        blocked={!!modal || !!(panel && PANELS[panel])}
        gotw={gotw.game} petPic={petNow.sprite} toast={(t) => showToast(t, 'info')}
      />
      {panel && PANELS[panel] && (
        <div className={worldStyles.panelWrap} onClick={() => setPanel(null)}>
          <div className={worldStyles.panel} onClick={e => e.stopPropagation()}>
            <div className={worldStyles.panelHead}><h2>{PANELS[panel].title}</h2><button className={worldStyles.panelBtn} onClick={() => setPanel(null)}>✕ Close</button></div>
            <div className={`${styles.page} ${worldStyles.panelBody}`} data-theme={themeCfg ? 'custom' : themeId} style={themeCfg ? themeVars(themeCfg) : undefined}>{PANELS[panel].body()}</div>
          </div>
        </div>
      )}
      {overlays}
    </div>
  )

  return (
    <div className={pageClass} data-theme={themeCfg ? 'custom' : themeId} data-pattern={themeCfg?.pattern} style={themeCfg ? themeVars(themeCfg) : undefined}>
      <div className={styles.backdrop} aria-hidden="true">
        <span className={styles.blobA} />
        <span className={styles.blobB} />
        <span className={styles.blobC} />
        <span className={styles.bats}>
          {[0, 1, 2, 3].map(k => <span key={k} className={styles.bat} style={{ top: `${12 + k * 21}%`, animationDelay: `${-k * 4.7}s`, animationDuration: `${16 + k * 3}s` }}><Floaty e="bat" /></span>)}
        </span>
        {themeCfg?.floaters?.length > 0 && <Floaters items={themeCfg.floaters} mode="fly" count={6} />}
        {season && <Floaters items={season.floaters} mode={season.mode} count={10} />}
        {fx.disco && <span className={styles.discoLights} />}
      </div>

      <a href={SUGGESTION_BOX_URL} target="_blank" rel="noopener noreferrer" className={styles.suggestionBar}>
        <span className={styles.suggestionEmoji}><Floaty e="sparkle" /></span>
        Found a bug or have an idea? Drop an anonymous suggestion →
      </a>

      <header className={styles.header}>
        {fx.disco && <div className={styles.discoBall} aria-hidden="true"><Floaty e="ball" /></div>}
        <h1>
          <Link to="/kaboom-corral" className={styles.logo} onClick={() => foundSecret('logo')}>GameHub</Link>
        </h1>
        <p className={styles.tagline}>Pick a game. Play smart.</p>
        {season?.banner && <SeasonBanner text={season.banner} birthday={season.id === 'birthday'} />}
        <div className={styles.stats}>
          <button className={styles.statChip} onClick={clickGamesChip}>{total} games</button>
          <span>{CATEGORIES.length} categories</span>
          <span>no accounts, no ads</span>
        </div>
        <div className={styles.actions}>
          <ProfileChip profile={profile} onClick={() => { sfx('click'); setModal({ kind: 'card', pid }) }} />
          <CoinChip key={coinBump} balance={wallet.balance} bump={coinBump > 0} onClick={() => { sfx('click'); setModal({ kind: 'shop' }) }} />
          <button className={styles.surpriseBtn} onClick={() => { unlockAudio(); setModal({ kind: 'surprise' }) }}>Surprise me!</button>
          <button className={styles.surpriseBtn} onClick={() => { sfx('click'); setView('world') }}>Island world</button>
        </div>
        <div className={styles.actions} style={{ marginTop: '0.6rem' }}>
          <button className={styles.iconBtn + ' ' + styles.iconOn} onClick={() => { sfx('click'); setModal({ kind: 'badges' }) }}><Medal size={26} /><span className={styles.iconLabel}>Badges {Object.keys(badges).length}/{BADGES.length}</span></button>
          <button className={styles.iconBtn + ' ' + styles.iconOn} onClick={() => { sfx('click'); setModal({ kind: 'shop' }) }}><Coin size={26} /><span className={styles.iconLabel}>Shop</span></button>
          <button className={styles.iconBtn + ' ' + styles.iconOn} onClick={() => { sfx('click'); setModal({ kind: 'cameos' }) }}><CameoArt c={CAMEOS[0]} size={28} /><span className={styles.iconLabel}>Cameos {Object.keys(loadCameos()).length}/{CAMEOS.length}</span></button>
          {map.started && <button className={styles.iconBtn + ' ' + styles.iconOn} onClick={() => { sfx('click'); setModal({ kind: 'map' }) }}><Token label="X" size={26} color={30} /><span className={styles.iconLabel}>Map {map.solved ? '✓' : `${map.found}/${PIECES.length}`}</span></button>}
          <button className={`${styles.iconBtn} ${sound.music ? styles.iconOn : ''}`} onClick={() => changeSound({ ...sound, music: !sound.music })} aria-pressed={sound.music} title={sound.music ? 'Turn music off' : 'Turn music on'}>
            ♪<span className={styles.iconLabel}>{sound.music ? 'Music on' : 'Music off'}</span>
          </button>
          <button className={`${styles.iconBtn} ${sound.sfx ? styles.iconOn : ''}`} onClick={() => changeSound({ ...sound, sfx: !sound.sfx })} aria-pressed={sound.sfx} title={sound.sfx ? 'Mute click sounds' : 'Turn click sounds on'}>
            {sound.sfx ? '♪' : '–'}<span className={styles.iconLabel}>Sounds</span>
          </button>
        </div>
        <div className={styles.themes} role="radiogroup" aria-label="Theme">
          {[...THEMES, ...ownedThemes.map(id => ({ id, label: PRESETS[id].name })), ...(custom ? [{ id: 'custom', label: custom.name || 'Mine' }] : [])].map(t => (
            <button key={t.id} role="radio" aria-checked={themeId === t.id} className={`${styles.themeBtn} ${themeId === t.id ? styles.themeOn : ''}`} onClick={() => pickTheme(t.id)}>
              {t.label}
            </button>
          ))}
          <button className={styles.themeBtn} onClick={() => { sfx('click'); setPreview(custom || DEFAULT_CUSTOM); setModal({ kind: 'studio' }) }} title="Make your own theme">Make one</button>
        </div>
      </header>

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <span className={styles.searchIcon}></span>
          <input
            ref={searchRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search games…"
            aria-label="Search games"
          />
          {query ? <button className={styles.clear} onClick={() => setQuery('')} aria-label="Clear search">✕</button> : <kbd className={styles.kbd}>/</kbd>}
        </label>
        {!filtering && (
          <div className={styles.pills}>
            {['All', ...sections.map(sec => sec.name)].map(name => (
              <button
                key={name}
                className={`${styles.pill} ${filter === name ? styles.pillOn : ''}`}
                style={{ '--h': CATEGORY_STYLE[name]?.hue ?? 255 }}
                onClick={() => { sfx('click'); setFilter(name) }}
              >
                {name === 'All' ? 'All' : `${CATEGORY_STYLE[name]?.icon ?? ''} ${name}`}
              </button>
            ))}
          </div>
        )}
        <div className={styles.tagRow}>
          {TAGS.map(t => (
            <button key={t.id} className={`${styles.tagChip} ${tags.includes(t.id) ? styles.tagOn : ''}`} style={{ '--h': t.hue }} onClick={() => toggleTag(t.id)} aria-pressed={tags.includes(t.id)}>
              {t.label}
            </button>
          ))}
          {tags.length > 0 && <button className={styles.tagClear} onClick={() => setTags([])}>✕ clear</button>}
        </div>
      </div>

      <main className={styles.main}>
        {fx.gravity && (
          <button className={styles.putBack} onClick={() => { setFx(f => ({ ...f, gravity: false })); sfx('win') }}>Put everything back</button>
        )}
        {results ? (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span>
                {q ? `${results.length} result${results.length === 1 ? '' : 's'} for “${query.trim()}”` : `${results.length} game${results.length === 1 ? '' : 's'}`}
                {tags.length > 0 && q ? ' with those tags' : ''}
              </span>
            </h2>
            {results.length ? (
              <div className={styles.grid}>
                {results.map(game => <GameCard key={game.id} {...cardProps(game)} />)}
              </div>
            ) : (
              <div className={styles.empty}>
                <span>?</span>
                <p>No games match that. Try a different word, or fewer tags?</p>
              </div>
            )}
          </section>
        ) : (
          <>
            {filter === 'All' && dailyEl}
            {filter === 'All' && bossEl}
            {filter === 'All' && mysteryEl}

            {filter === 'All' && gotwEl}

            {filter === 'All' && (
              <Link to="/school-prep" className={styles.featured} data-fall>
                <span className={styles.featuredBadge}>Featured</span>
                <span className={styles.featuredEmoji}><GameArt id="hudson-school-practice" title="School Prep" size={84} /></span>
                <span className={styles.featuredBody}>
                  <span className={styles.featuredTitle}>School Prep</span>
                  <span className={styles.featuredDesc}>Timed RWA entrance-exam practice rounds in Math, English &amp; Français — nothing's marked until you submit.</span>
                </span>
                <span className={styles.featuredPlay}>Practice →</span>
              </Link>
            )}

            {filter === 'All' && favsEl}

            {filter === 'All' && recentEl}

            {filter === 'All' && familyPicks.length > 0 && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}><span>Family Picks</span><span className={styles.count}>{familyPicks.length}</span></h2>
                <div className={styles.picks}>
                  {familyPicks.map(({ game, avg, n, raters, latest }) => (
                    <Link key={game.id} to={game.path} className={styles.pick} style={{ '--h': hueFor(game, game.category) }} onClick={() => played(game)} data-fall>
                      <span className={styles.pickTop}>
                        <span className={styles.recentEmoji}><GameArt id={game.id} title={game.title} size={44} /></span>
                        <span className={styles.pickStars}>{'★'.repeat(Math.round(avg))}<span>{'★'.repeat(5 - Math.round(avg))}</span></span>
                      </span>
                      <span className={styles.recentTitle}>{nameOf(game)}</span>
                      <span className={styles.pickWho}>{raters.map(r => <Avatar key={r} value={profilesById[r]?.avatar} size={18} />)} · {avg.toFixed(1)} from {n}</span>
                      {latest && <span className={styles.pickQuote}>“{latest[1].note}” — {profilesById[latest[0]]?.name}</span>}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {filter === 'All' && photosEl}

            {filter === 'All' && statsEl}

            {filter === 'All' && shelfEl}

            {filter === 'All' && madeEl}

            {filter === 'All' && ideasEl}

            {shownSections.map(sec => (
              <section key={sec.name} className={styles.section}>
                <h2 className={`${styles.sectionTitle} ${sec.secret ? styles.secretTitle : ''}`}>
                  <span>{CATEGORY_STYLE[sec.name]?.icon} {sec.name}</span>
                  <span className={styles.count}>{sec.games.length}</span>
                </h2>
                <div className={styles.grid}>
                  {sec.games.map(game => (
                    <GameCard key={game.id} {...cardProps({ ...game, category: sec.name, secret: !!sec.secret })} />
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </main>

      <footer className={styles.footer}>
        Made for family &amp; friends · press <kbd className={styles.kbd}>/</kbd> to search
        <div className={styles.eggs} title="Hub secrets found by this player">
          {foundCount}/{HUB_SECRETS.length} hub secrets found{foundCount === HUB_SECRETS.length ? ' — all of them!' : ''}
        </div>
      </footer>

      {overlays}
    </div>
  )
}

// Gravity secret: work out how far each tile has to fall to land at the
// bottom of the screen, and stash it in CSS variables for the .gravity rule.
// (Tiles already below the screen just drop a little — nobody sees them.)
function dropEverything() {
  const floor = window.innerHeight
  document.querySelectorAll('[data-fall]').forEach(el => {
    const r = el.getBoundingClientRect()
    el.style.setProperty('--fy', `${Math.max(80, floor - r.bottom - 10 - Math.random() * 50)}px`)
    el.style.setProperty('--fr', `${(Math.random() * 70 - 35).toFixed(1)}deg`)
    el.style.setProperty('--fd', `${(Math.random() * 0.6).toFixed(2)}s`)
  })
}

function CatcherModal({ emojis, onClose }) {
  const key = pkey('gamehub-catcher-best')
  const [best, setBest] = useState(() => { try { return Number(localStorage.getItem(key)) || 0 } catch { return 0 } })
  function onBest(n) {
    setBest(n)
    try { localStorage.setItem(key, String(n)) } catch { /* storage unavailable */ }
  }
  const cfg = useMemo(() => ({ name: 'Game Catcher', hero: 'basket', good: emojis, bad: ['bomb'], mode: 'fall', speed: 'medium', goal: { type: 'endless' } }), [emojis])
  return <CatchGame title="Secret: Game Catcher" cfg={cfg} best={best} onScore={n => { if (n > best) onBest(n) }} onClose={onClose} />
}

function MiniTile({ game, onPlay }) {
  return (
    <Link to={game.path} className={styles.recent} style={{ '--h': hueFor(game, game.category) }} onClick={() => onPlay(game)} onMouseEnter={() => sfx('hover')} data-fall>
      <span className={styles.recentEmoji}><GameArt id={game.id} title={game.title} size={44} /></span>
      <span className={styles.recentTitle}>{nameOf(game)}</span>
    </Link>
  )
}

function StatTile({ icon, value, label }) {
  return (
    <div className={styles.statTile} data-fall>
      <span className={styles.statIcon}>{icon}</span>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  )
}

// A few real frames of the game, captured ahead of time, cycling while you
// hover. Images only load the first time you hover a card.
function Preview({ id, active }) {
  const frames = PREVIEW_FRAMES[id] || 0
  const [loaded, setLoaded] = useState(false)
  const [frame, setFrame] = useState(0)
  useEffect(() => { if (active) setLoaded(true) }, [active])
  useEffect(() => {
    if (!active || frames < 2) { setFrame(0); return }
    const t = setInterval(() => setFrame(f => (f + 1) % frames), 900)
    return () => clearInterval(t)
  }, [active, frames])
  if (!frames || !loaded) return null
  const base = import.meta.env.BASE_URL
  return (
    <span className={styles.preview} aria-hidden="true">
      {Array.from({ length: frames }, (_, k) => (
        <img key={k} src={`${base}previews/${id}-${k}.jpg`} alt="" className={k === frame ? styles.frameOn : ''} draggable="false" />
      ))}
      <span className={styles.previewBadge}>▶ PREVIEW</span>
    </span>
  )
}

// External entries (e.g. the Suggestion Box, hosted as a separate artifact)
// need a plain <a>, not a router <Link> — everything else keeps navigating
// internally without a full page reload.
function GameCard({ game, onPlay, fav, onFav, rating, onRate, fresh, frame }) {
  const [hover, setHover] = useState(false)
  const className = `${styles.card} ${game.secret ? styles.secretCard : ''} ${frame}`
  const style = { '--h': hueFor(game, game.category) }
  const hoverProps = {
    onMouseEnter: () => { setHover(true); sfx('hover') },
    onMouseLeave: () => setHover(false),
    onFocus: () => setHover(true),
    onBlur: () => setHover(false),
  }
  const content = (
    <>
      <span className={styles.art}>
        <span className={styles.emoji}><GameArt id={game.id} title={game.title} fill /></span>
        <Preview id={game.id} active={hover} />
        {fresh && <span className={`${styles.fresh} ${fresh === 'new' ? styles.freshNew : ''}`}>{fresh === 'new' ? 'New' : 'Updated'}</span>}
        <button
          className={`${styles.heart} ${fav ? styles.heartOn : ''}`}
          onClick={e => { e.preventDefault(); e.stopPropagation(); onFav(game) }}
          aria-label={fav ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`}
          aria-pressed={fav}
        ><Floaty e="heart" size={20} /></button>
      </span>
      <span className={styles.cardBody}>
        <h3 className={styles.cardTitle}>{nameOf(game)}</h3>
        <p className={styles.cardDesc}>{descOf(game)}</p>
      </span>
      <span className={styles.cardFoot}>
        <span className={styles.tag}>{CATEGORY_STYLE[game.category]?.icon} {game.category}</span>
        {!game.external && <StarChip entry={rating} onClick={onRate} />}
        <span className={styles.play}>{game.external ? 'Open ↗' : '▶ Play'}</span>
      </span>
    </>
  )
  if (game.external) {
    return (
      <a href={game.path} target="_blank" rel="noopener noreferrer" className={className} style={style} {...hoverProps} data-fall data-card>
        {content}
      </a>
    )
  }
  return (
    <Link to={game.path} className={className} style={style} onClick={() => onPlay?.(game)} {...hoverProps} data-fall data-card>
      {content}
    </Link>
  )
}
