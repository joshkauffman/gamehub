import { lazy, Suspense } from 'react'
import useAutoUpdate from './hub/useAutoUpdate.js'
import { Routes, Route, Navigate } from 'react-router-dom'
import { HorrorModeProvider } from './HorrorMode.jsx'
import Home from './pages/Home.jsx'
import { usePlayTracker } from './hub/usePlayTracker.js'
import GameOverlay from './hub/GameOverlay.jsx'
import Redline from './games/redline/Redline.jsx'
import SnowballFort from './games/snowball-fort/SnowballFort.jsx'
import ShrinkRay from './games/shrink-ray/ShrinkRay.jsx'
import GravityGoo from './games/gravity-goo/GravityGoo.jsx'
import HideSeek from './games/hide-seek/HideSeek.jsx'
import DreamMachine from './games/dream-machine/DreamMachine.jsx'
import VolcanoSurfer from './games/volcano-surfer/VolcanoSurfer.jsx'
import GhostTrain from './games/ghost-train/GhostTrain.jsx'
import PlanetPet from './games/planet-pet/PlanetPet.jsx'
import Blacksmith from './games/blacksmith/Blacksmith.jsx'
import RuinYourLife from './games/ruin-your-life/RuinYourLife.jsx'
import GamehubTycoon from './games/gamehub-tycoon/GamehubTycoon.jsx'
import BoardGames from './games/board-games/BoardGames.jsx'
import CavesToCosmos from './games/caves-to-cosmos/CavesToCosmos.jsx'
import ZombieSurvival from './games/zombie-survival/ZombieSurvival.jsx'
import NitroBall from './games/nitro-ball/NitroBall.jsx'
import BoltBuddies from './games/bolt-buddies/BoltBuddies.jsx'
import HollowishNight from './games/hollowish-night/HollowishNight.jsx'
import UltimateTicTacToe from './games/ultimate-ttt/UltimateTicTacToe.jsx'
import DogManDash from './games/dog-man-dash/DogManDash.jsx'
import PoetryForNeanderthals from './games/poetry-for-neanderthals/PoetryForNeanderthals.jsx'
import DiceRoller from './games/dice-roller/DiceRoller.jsx'
import Hangman from './games/hangman/Hangman.jsx'
import SimpsonsTCG from './games/simpsons-tcg/SimpsonsTCG.jsx'
import TreehouseTCG from './games/treehouse-tcg/TreehouseTCG.jsx'
import FlappyGoose from './games/flappy-goose/FlappyGoose.jsx'
import SnakeClash from './games/snake-clash/SnakeClash.jsx'
import World3D from './games/world3d/World3D.jsx'
import LilMonsterBattles from './games/lil-monster-battles/LilMonsterBattles.jsx'
import KaboomCorral from './games/kaboom-corral/KaboomCorral.jsx'
import ChatLounge from './games/chat-lounge/ChatLounge.jsx'
import ObviousMarioKnockoff from './games/obvious-mario-knockoff/ObviousMarioKnockoff.jsx'
import ObviousMetroidKnockoff from './games/obvious-metroid-knockoff/ObviousMetroidKnockoff.jsx'
import ObviousZeldaKnockoff from './games/obvious-zelda-knockoff/ObviousZeldaKnockoff.jsx'
import ObviousPokemonKnockoff from './games/obvious-pokemon-knockoff/ObviousPokemonKnockoff.jsx'
import ObviousSonicKnockoff from './games/obvious-sonic-knockoff/ObviousSonicKnockoff.jsx'
import Capeville from './games/capeville/Capeville.jsx'
import ObviousMegaManKnockoff from './games/obvious-megaman-knockoff/ObviousMegaManKnockoff.jsx'
import ObviousPvZKnockoff from './games/obvious-pvz-knockoff/ObviousPvZKnockoff.jsx'
import ObviousGuitarHeroKnockoff from './games/obvious-guitar-hero-knockoff/ObviousGuitarHeroKnockoff.jsx'
import ObviousPortalKnockoff from './games/obvious-portal-knockoff/ObviousPortalKnockoff.jsx'
import ObviousMinecraftKnockoff from './games/obvious-minecraft-knockoff/ObviousMinecraftKnockoff.jsx'
import ObviousDonkeyKongKnockoff from './games/obvious-donkeykong-knockoff/ObviousDonkeyKongKnockoff.jsx'
import ObviousCrossyRoadKnockoff from './games/obvious-crossyroad-knockoff/ObviousCrossyRoadKnockoff.jsx'
import ShirbyAndTheForgottenPlace from './games/shirby-and-the-forgotten-place/ShirbyAndTheForgottenPlace.jsx'
import RetroArcade from './games/retro-arcade/RetroArcade.jsx'
import LootAndScoot from './games/loot-and-scoot/LootAndScoot.jsx'
import WingsOfFire from './games/wings-of-fire/WingsOfFire.jsx'
import OwlHouse from './games/owl-house/OwlHouse.jsx'
import SketchbookShowdown from './games/sketchbook-showdown/SketchbookShowdown.jsx'
import StarshipGlitch from './games/starship-glitch/StarshipGlitch.jsx'
import PebbleValley from './games/pebble-valley/PebbleValley.jsx'
import Burrowlands from './games/burrowlands/Burrowlands.jsx'
import BirdieBros from './games/birdie-bros/BirdieBros.jsx'
import SquishRanch from './games/squish-ranch/SquishRanch.jsx'
import NightfallKnights from './games/nightfall-knights/NightfallKnights.jsx'
import LoopyLand from './games/loopy-land/LoopyLand.jsx'
import GhostHunters from './games/ghost-hunters/GhostHunters.jsx'
import KaijuSmash from './games/kaiju-smash/KaijuSmash.jsx'
import Avatar from './games/avatar/Avatar.jsx'
import DinoSuitUp from './games/dino-suit-up/DinoSuitUp.jsx'
import EasyGame from './games/easy-game/EasyGame.jsx'
import TotallyScaryHorrorGame from './games/totally-scary-horror-game/TotallyScaryHorrorGame.jsx'
import OrbitMaze from './games/orbit-maze/OrbitMaze.jsx'
import IntergalacticPoker from './games/intergalactic-poker/IntergalacticPoker.jsx'
import GeometryRush from './games/geometry-rush/GeometryRush.jsx'
import SatisfyingToybox from './games/satisfying-toybox/SatisfyingToybox.jsx'
import DungeonCrawlerMax from './games/dungeon-crawler-max/DungeonCrawlerMax.jsx'
import DungeonCrawlerFreeRoam from './games/dungeon-crawler-free-roam/DungeonCrawlerFreeRoam.jsx'
import XMarksTheSpot from './games/x-marks-the-spot/XMarksTheSpot.jsx'
import SnackSquad from './games/snack-squad/SnackSquad.jsx'
import HogwartsSpellbound from './games/hogwarts-spellbound/HogwartsSpellbound.jsx'
import ShipCaptainCrew from './games/ship-captain-crew/ShipCaptainCrew.jsx'
import SchoolPrep from './games/school-prep/SchoolPrep.jsx'
import PrintWorksheet from './games/school-prep/screens/PrintWorksheet.jsx'
import HudsonSchoolPractice from './games/hudson-school-practice/HudsonSchoolPractice.jsx'
import Guugle from './games/guugle/Guugle.jsx'
import TreasureDig from './games/treasure-dig/TreasureDig.jsx'
import MrHoppypants from './games/mr-hoppypants/MrHoppypants.jsx'
import MrPidgyBoi from './games/mr-pidgy-boi/MrPidgyBoi.jsx'
import SoggySock from './games/soggy-sock/SoggySock.jsx'
import TwistedFort from './games/twisted-fort/TwistedFort.jsx'
import FiveNightsAtNoahs from './games/five-nights-at-noahs/FiveNightsAtNoahs.jsx'
import PixelBeasts from './games/pixel-beasts/PixelBeasts.jsx'
import PixelvaleLegends from './games/pixelvale-legends/PixelvaleLegends.jsx'
import BobGame from './games/bob-vs-health-food/BobGame.jsx'
import IslandEscape from './games/island-escape/IslandEscape.jsx'
import NobodyKnows from './games/nobody-knows/NobodyKnows.jsx'
import RabbitHole from './games/rabbit-hole/RabbitHole.jsx'
import TheGame from './games/the-game/TheGame.jsx'
import WizardWars from './games/wizard-wars/WizardWars.jsx'
import QuestingKingdom from './games/questing-kingdom/QuestingKingdom.jsx'
import Hollowstar from './games/hollowstar/Hollowstar.jsx'
import LightsOut from './games/lights-out-funland/LightsOut.jsx'
import Rootdeep from './games/rootdeep/Rootdeep.jsx'
import Tailbound from './games/tailbound/Tailbound.jsx'
import ZombieCats from './games/zombie-cats/ZombieCats.jsx'
import Glimmerdeep from './games/glimmerdeep/Glimmerdeep.jsx'
import DeepTrilogy from './games/deep-trilogy/DeepTrilogy.jsx'
import Geardeep from './games/geardeep/Geardeep.jsx'
import Frostdeep from './games/frostdeep/Frostdeep.jsx'
import Skydeep from './games/skydeep/Skydeep.jsx'
import Stardeep from './games/stardeep/Stardeep.jsx'
import Tidedeep from './games/tidedeep/Tidedeep.jsx'
import IntoTheDeep from './games/into-the-deep/IntoTheDeep.jsx'
import GlowBugGalaxy from './games/glow-bug-galaxy/GlowBugGalaxy.jsx'
import AnimationStation from './games/animation-station/AnimationStation.jsx'
import PixelPets from './games/pixel-pets/PixelPets.jsx'
import SoundLab from './games/sound-lab/SoundLab.jsx'
import MusicMaker from './games/music-maker/MusicMaker.jsx'
import RobotCoding from './games/robot-coding/RobotCoding.jsx'
import MonsterBuilder from './games/monster-builder/MonsterBuilder.jsx'
import CardDesigner from './games/card-designer/CardDesigner.jsx'
import PetHatchery from './games/pet-hatchery/PetHatchery.jsx'
import TrophyRoom from './games/trophy-room/TrophyRoom.jsx'
import LevelMaker from './games/level-maker/LevelMaker.jsx'
import MiniGolf from './games/mini-golf/MiniGolf.jsx'
import RaceTracks from './games/race-tracks/RaceTracks.jsx'
import SpaceStation from './games/space-station/SpaceStation.jsx'
import WorldMaker from './games/world-maker/WorldMaker.jsx'
import WorldMaker2 from './games/world-maker-2/WorldMaker2.jsx'
import PixelPetLayer from './hub/PixelPetLayer.jsx'
import { CursorTrail } from './hub/Fun.jsx'
import GlimmerClicker from './games/glimmer-clicker/GlimmerClicker.jsx'
import RootdeepClicker from './games/rootdeep-clicker/RootdeepClicker.jsx'

// Dev-only tool for comparing every 3D game's characters (never in the production build).
const CharacterLab = import.meta.env.DEV ? lazy(() => import('./dev/CharacterLab.jsx')) : null

// ?shot in the address hides the hub's floating extras (used when taking game screenshots)
const SHOT = typeof location !== 'undefined' && new URLSearchParams(location.search).has('shot')

export default function App() {
  usePlayTracker()
  useAutoUpdate()
  return (
    <HorrorModeProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/ultimate-ttt" element={<UltimateTicTacToe />} />
        <Route path="/dog-man-dash" element={<DogManDash />} />
        <Route path="/poetry-for-neanderthals" element={<PoetryForNeanderthals />} />
        <Route path="/dice-roller" element={<DiceRoller />} />
        <Route path="/hangman" element={<Hangman />} />
        <Route path="/simpsons-tcg" element={<SimpsonsTCG />} />
        <Route path="/treehouse-tcg" element={<TreehouseTCG />} />
        <Route path="/flappy-goose" element={<FlappyGoose />} />
        <Route path="/snake-clash" element={<SnakeClash />} />
        <Route path="/world3d" element={<World3D />} />
        <Route path="/lil-monster-battles" element={<LilMonsterBattles />} />
        <Route path="/kaboom-corral" element={<KaboomCorral />} />
        <Route path="/chat-lounge" element={<ChatLounge />} />
        <Route path="/obvious-mario-knockoff" element={<ObviousMarioKnockoff />} />
        <Route path="/obvious-metroid-knockoff" element={<ObviousMetroidKnockoff />} />
        <Route path="/obvious-zelda-knockoff" element={<ObviousZeldaKnockoff />} />
        <Route path="/obvious-pokemon-knockoff" element={<ObviousPokemonKnockoff />} />
        <Route path="/obvious-sonic-knockoff" element={<ObviousSonicKnockoff />} />
        <Route path="/capeville" element={<Capeville />} />
        <Route path="/obvious-megaman-knockoff" element={<ObviousMegaManKnockoff />} />
        <Route path="/obvious-pvz-knockoff" element={<ObviousPvZKnockoff />} />
        <Route path="/obvious-guitar-hero-knockoff" element={<ObviousGuitarHeroKnockoff />} />
        <Route path="/obvious-portal-knockoff" element={<ObviousPortalKnockoff />} />
        <Route path="/obvious-minecraft-knockoff" element={<ObviousMinecraftKnockoff />} />
        <Route path="/obvious-donkeykong-knockoff" element={<ObviousDonkeyKongKnockoff />} />
        <Route path="/obvious-crossyroad-knockoff" element={<ObviousCrossyRoadKnockoff />} />
        <Route path="/shirby-and-the-forgotten-place" element={<ShirbyAndTheForgottenPlace />} />
        <Route path="/retro-arcade" element={<RetroArcade />} />
        <Route path="/loot-and-scoot" element={<LootAndScoot />} />
        <Route path="/wings-of-fire" element={<WingsOfFire />} />
        <Route path="/owl-house" element={<OwlHouse />} />
        <Route path="/sketchbook-showdown" element={<SketchbookShowdown />} />
        <Route path="/starship-glitch" element={<StarshipGlitch />} />
        <Route path="/pebble-valley" element={<PebbleValley />} />
        <Route path="/burrowlands" element={<Burrowlands />} />
        <Route path="/birdie-bros" element={<BirdieBros />} />
        <Route path="/squish-ranch" element={<SquishRanch />} />
        <Route path="/nightfall-knights" element={<NightfallKnights />} />
        <Route path="/loopy-land" element={<LoopyLand />} />
        <Route path="/ghost-hunters" element={<GhostHunters />} />
        <Route path="/kaiju-smash" element={<KaijuSmash />} />
        <Route path="/avatar" element={<Avatar />} />
        <Route path="/dino-suit-up" element={<DinoSuitUp />} />
        <Route path="/easy-game" element={<EasyGame />} />
        <Route path="/totally-scary-horror-game" element={<TotallyScaryHorrorGame />} />
        <Route path="/orbit-maze" element={<OrbitMaze />} />
        <Route path="/intergalactic-poker" element={<IntergalacticPoker />} />
        <Route path="/geometry-rush" element={<GeometryRush />} />
        <Route path="/satisfying-toybox" element={<SatisfyingToybox />} />
        <Route path="/dungeon-crawler-max" element={<DungeonCrawlerMax />} />
        <Route path="/dungeon-crawler-free-roam" element={<DungeonCrawlerFreeRoam />} />
        <Route path="/x-marks-the-spot" element={<XMarksTheSpot />} />
        <Route path="/snack-squad" element={<SnackSquad />} />
        <Route path="/hogwarts-spellbound" element={<HogwartsSpellbound />} />
        <Route path="/ship-captain-crew" element={<ShipCaptainCrew />} />
        <Route path="/school-prep" element={<SchoolPrep />} />
        <Route path="/treasure-dig" element={<TreasureDig />} />
        <Route path="/mr-hoppypants" element={<MrHoppypants />} />
        <Route path="/mr-pidgy-boi" element={<MrPidgyBoi />} />
        <Route path="/soggy-sock" element={<SoggySock />} />
        <Route path="/twisted-fort" element={<TwistedFort />} />
        <Route path="/five-nights-at-noahs" element={<FiveNightsAtNoahs />} />
        <Route path="/pixel-beasts" element={<PixelBeasts />} />
        <Route path="/pixelvale-legends" element={<PixelvaleLegends />} />
        <Route path="/bob-vs-health-food" element={<BobGame />} />
        <Route path="/island-escape" element={<IslandEscape />} />
        <Route path="/nobody-knows" element={<NobodyKnows />} />
        <Route path="/rabbit-hole" element={<RabbitHole />} />
        <Route path="/the-game" element={<TheGame />} />
        <Route path="/wizard-wars" element={<WizardWars />} />
        <Route path="/dragonspire" element={<QuestingKingdom />} />
        <Route path="/questing-kingdom" element={<Navigate to="/dragonspire" replace />} />
        <Route path="/hollowstar" element={<Hollowstar />} />
        <Route path="/lights-out-at-funland" element={<LightsOut />} />
        <Route path="/rootdeep" element={<Rootdeep />} />
        <Route path="/tailbound" element={<Tailbound />} />
        <Route path="/zombie-cats" element={<ZombieCats />} />
        <Route path="/glimmerdeep" element={<Glimmerdeep />} />
        <Route path="/deep-trilogy" element={<DeepTrilogy />} />
        <Route path="/geardeep" element={<Geardeep />} />
        <Route path="/frostdeep" element={<Frostdeep />} />
        <Route path="/skydeep" element={<Skydeep />} />
        <Route path="/stardeep" element={<Stardeep />} />
        <Route path="/tidedeep" element={<Tidedeep />} />
        <Route path="/into-the-deep" element={<IntoTheDeep />} />
        <Route path="/glow-bug-galaxy" element={<GlowBugGalaxy />} />
        <Route path="/animation-station" element={<AnimationStation />} />
        <Route path="/pixel-pets" element={<PixelPets />} />
        <Route path="/world-maker" element={<WorldMaker />} />
        <Route path="/world-maker-2" element={<WorldMaker2 />} />
        <Route path="/space-station" element={<SpaceStation />} />
        <Route path="/race-tracks" element={<RaceTracks />} />
        <Route path="/mini-golf" element={<MiniGolf />} />
        <Route path="/level-maker" element={<LevelMaker />} />
        <Route path="/trophy-room" element={<TrophyRoom />} />
        <Route path="/pet-hatchery" element={<PetHatchery />} />
        <Route path="/card-designer" element={<CardDesigner />} />
        <Route path="/monster-builder" element={<MonsterBuilder />} />
        <Route path="/robot-coding" element={<RobotCoding />} />
        <Route path="/music-maker" element={<MusicMaker />} />
        <Route path="/sound-lab" element={<SoundLab />} />
        <Route path="/glimmerdeep-clicker" element={<GlimmerClicker />} />
        <Route path="/rootdeep-clicker" element={<RootdeepClicker />} />
        {CharacterLab && <Route path="/dev/characters" element={<Suspense fallback={null}><CharacterLab /></Suspense>} />}
        <Route path="/school-prep/print" element={<PrintWorksheet />} />
        <Route path="/hudson-school-practice" element={<HudsonSchoolPractice />} />
        <Route path="/guugle" element={<Guugle />} />
        <Route path="/redline" element={<Redline />} />
        <Route path="/snowball-fort" element={<SnowballFort />} />
        <Route path="/shrink-ray-backyard" element={<ShrinkRay />} />
        <Route path="/gravity-goo" element={<GravityGoo />} />
        <Route path="/hide-seek-monsters" element={<HideSeek />} />
        <Route path="/dream-machine" element={<DreamMachine />} />
        <Route path="/volcano-surfer" element={<VolcanoSurfer />} />
        <Route path="/ghost-train" element={<GhostTrain />} />
        <Route path="/my-pocket-planet" element={<PlanetPet />} />
        <Route path="/blacksmiths-apprentice" element={<Blacksmith />} />
        <Route path="/ruin-your-life" element={<RuinYourLife />} />
        <Route path="/gamehub-tycoon" element={<GamehubTycoon />} />
        <Route path="/board-games" element={<BoardGames />} />
        <Route path="/caves-to-cosmos" element={<CavesToCosmos />} />
        <Route path="/zombie-survival" element={<ZombieSurvival />} />
        <Route path="/nitro-ball" element={<NitroBall />} />
        <Route path="/planet-pet" element={<Navigate to="/my-pocket-planet" replace />} />
        <Route path="/bolt-buddies" element={<BoltBuddies />} />
        <Route path="/hollowish-night" element={<HollowishNight />} />
      </Routes>
      {!SHOT && <GameOverlay />}
      {!SHOT && <CursorTrail />}
      {!SHOT && <PixelPetLayer />}
    </HorrorModeProvider>
  )
}
