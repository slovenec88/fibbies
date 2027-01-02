// Procedural Fibbies. Every species is a seed: the same seed always grows the same critter
// (body, face, ears, pattern, colours, name), so there is an endless supply to discover.
// Two identical Fibbies (same species, same stage) merge into the next evolution, up to stage 4.
import { STRETCHES } from './data.js';
import { t } from './i18n.js';

export const MAX_STAGE = 4;

// ---------- Seeded randomness ----------
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const hashStr = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// ---------- The original Fibbies (hand-designed genomes) ----------
const CLASSIC = { shape: 'bean', eyes: 'round', mouth: 'w', cheeks: true, pattern: 'none', head: 'none', arms: 'up' };
export const FIBBIES = [
  { id: 'quaddy', habitat: 'glade', name: 'Quaddy', rarity: 0, hue: 150, acc: 'headband', blurb: 'Never skips quad day.' },
  { id: 'hammy', habitat: 'glade', name: 'Hammy', rarity: 0, hue: 25, acc: 'ears', blurb: 'A hamstring with hamster energy.' },
  { id: 'calfy', habitat: 'alps', name: 'Calfy', rarity: 0, hue: 60, acc: 'wristbands', blurb: 'Bouncy, springy, a little dramatic.' },
  { id: 'glutey', habitat: 'savanna', name: 'Glutey', rarity: 0, hue: 0, acc: 'bow', blurb: 'Powers every step, asks for nothing.' },
  { id: 'achi', habitat: 'alps', name: 'Achi', rarity: 0, hue: 230, acc: 'wings', blurb: 'Tiny wings, mighty tendon.' },
  { id: 'hippy', habitat: 'glade', name: 'Hippy', rarity: 1, hue: 300, acc: 'flowers', blurb: 'Hip flexor, flower child.' },
  { id: 'sprinty', habitat: 'savanna', name: 'Sprinty', rarity: 1, hue: 20, acc: 'bolt', blurb: 'Fast-twitch and proud of it.' },
  { id: 'zenny', habitat: 'jungle', name: 'Zenny', rarity: 1, hue: 185, acc: 'leaf', blurb: 'Breathes in for four, out for eight.', eyes: 'sleepy' },
  { id: 'snoozy', habitat: 'moon', name: 'Snoozy', rarity: 1, hue: 265, acc: 'nightcap', blurb: 'Best friends with Legs Up the Wall.', eyes: 'sleepy' },
  { id: 'bendy', habitat: 'jungle', name: 'Bendy', rarity: 2, hue: 95, acc: 'tall', blurb: 'Stretched so much it got taller.', shape: 'tall' },
  { id: 'medalia', habitat: 'alps', name: 'Medalia', rarity: 2, hue: 340, acc: 'medal', blurb: 'Won a medal once. Mentions it often.' },
  { id: 'goldie', habitat: 'savanna', name: 'Golden Fibbie', rarity: 3, hue: 85, acc: 'crown', blurb: 'The legend. Stretches in pure gold.' },
  // Christmas
  { id: 'jingly', habitat: 'snow', name: 'Jingly', rarity: 0, hue: 150, acc: 'elfhat', head: 'pointy', blurb: 'Jingles a little with every stretch.' },
  { id: 'flurry', habitat: 'snow', name: 'Flurry', rarity: 1, hue: 230, acc: 'snowman', body: '#f4f8ff', dark: '#b8c6dc', blurb: 'Stays cool through every cooldown.' },
  { id: 'prancy', habitat: 'snow', name: 'Prancy', rarity: 2, hue: 55, acc: 'rosynose', head: 'antlers', body: 'oklch(0.76 0.08 60)', dark: 'oklch(0.58 0.09 55)', blurb: 'Prances through every warm-up.' },
  { id: 'santy', habitat: 'snow', name: 'Santy', rarity: 3, hue: 20, acc: 'santa', blurb: 'Checks the stretch list twice.' },
  // Coral reef
  { id: 'shelly', habitat: 'reef', name: 'Shelly', rarity: 0, hue: 165, head: 'shell', shape: 'round', arms: 'out', pattern: 'belly', mouth: 'smile', blurb: 'Shelly grows a garden on her shell.' },
  { id: 'finlo', habitat: 'reef', name: 'Finlo', rarity: 0, hue: 232, head: 'fin', shape: 'wide', eyes: 'wink', mouth: 'fang', pattern: 'stripes', blurb: 'Races the waves to shore.' },
  { id: 'octi', habitat: 'reef', name: 'Octi', rarity: 1, hue: 310, head: 'octopus', eyes: 'big', arms: 'wave', pattern: 'spots', mouth: 'open', blurb: 'Stretches two arms at a time. Six to go.' },
  { id: 'coralie', habitat: 'reef', name: 'Coralie', rarity: 2, hue: 20, head: 'coral', arms: 'out', shape: 'pear', eyes: 'sparkle', pattern: 'freckles', blurb: 'Hums the little corals to sleep.' },
  { id: 'lumi', habitat: 'reef', name: 'Lumi', rarity: 3, hue: 260, head: 'lantern', shape: 'round', eyes: 'big', mouth: 'smile', pattern: 'heart', blurb: 'Keeps a little light on in the deep.' },
  // Jungle
  { id: 'moki', habitat: 'jungle', name: 'Moki', rarity: 0, hue: 57, head: 'monkey', arms: 'wave', eyes: 'wink', mouth: 'tongue', pattern: 'belly', blurb: 'Every vine is a pull-up bar.' },
  { id: 'kivi', habitat: 'jungle', name: 'Kivi', rarity: 0, hue: 124, head: 'frog', shape: 'wide', mouth: 'smile', pattern: 'spots', arms: 'out', blurb: 'Hops from leaf to leaf.' },
  { id: 'tigris', habitat: 'jungle', name: 'Tigris', rarity: 1, hue: 65, head: 'tiger', shape: 'round', mouth: 'cat', pattern: 'stripes', blurb: 'Hears a rustle. Time to pounce!' },
  { id: 'piko', habitat: 'jungle', name: 'Piko', rarity: 2, hue: 28, head: 'plumes', eyes: 'sparkle', pattern: 'belly', acc: 'wings', mouth: 'open', blurb: 'Two whistles mean it’s time to warm up.' },
  { id: 'chroma', habitat: 'jungle', name: 'Chroma', rarity: 3, hue: 177, head: 'chameleon', eyes: 'big', arms: 'wave', pattern: 'patch', blurb: 'Borrows colors from orchids.' },
  // Amethyst cave. Crystals grow in place of the usual accessories and wings.
  { id: 'methi', habitat: 'cave', name: 'Meti', feminine: true, rarity: 0, hue: 305, crystal: 'violet', body: '#deb2ff', dark: '#9766d0', shape: 'round', eyes: 'big', arms: 'wave',
    blurb: 'Every sneeze lights up the amethyst on her head. Achoo!' },
  { id: 'rozi', habitat: 'cave', name: 'Rozi', feminine: true, rarity: 1, hue: 20, crystal: 'rose', body: '#ffb6af', dark: '#dd697c', eyes: 'wink', mouth: 'cat', arms: 'out',
    blurb: 'With rose quartz on her ears, she can hear a drop think about falling.' },
  { id: 'bistri', habitat: 'cave', name: 'Bistri', rarity: 1, hue: 185, crystal: 'blue', body: '#71e6d9', dark: '#259bb8', shape: 'drop', mouth: 'open', arms: 'out',
    blurb: 'All he did was dip his nose in. Now he’s got fins on his cheeks.' },
  { id: 'citra', habitat: 'cave', name: 'Citra', feminine: true, rarity: 2, hue: 75, crystal: 'honey', body: '#ffcd70', dark: '#e08440', shape: 'wide', eyes: 'sleepy', mouth: 'smile', arms: 'out',
    blurb: 'Every morning she stretches, and the sun comes up on her back.' },
  { id: 'iskra', habitat: 'cave', name: 'Iskra', feminine: true, rarity: 3, hue: 255, crystal: 'clear', body: '#b1ceff', dark: '#7876cc', shape: 'pear', eyes: 'sparkle', mouth: 'tongue', arms: 'wave',
    blurb: 'She’s gone diving for that quartz crystal three times. It’s on her forehead.' },
  { id: 'zelod', habitat: 'glade', name: 'Oakie', rarity: 2, hue: 137, body: '#b3e583', dark: '#58a764', shape: 'round', eyes: 'wink', arms: 'out', mouth: 'smile', pattern: 'freckles', ornament: true,
    blurb: 'He went out for an acorn. Came back wearing the hat.' },
  { id: 'rosa', habitat: 'glade', name: 'Dew', feminine: true, rarity: 3, hue: 191, body: '#93ebe5', dark: '#2aaba7', shape: 'drop', eyes: 'big', arms: 'wave', mouth: 'w', pattern: 'none', ornament: true,
    blurb: 'She keeps that drop balanced on her head. Even in the shower.' },
  { id: 'zvonko', habitat: 'alps', name: 'Clang', rarity: 1, hue: 37, body: '#eeb887', dark: '#bc7e54', shape: 'bean', eyes: 'round', arms: 'out', mouth: 'open', pattern: 'none', ornament: true,
    blurb: 'He took the shortcut to the summit. The sandwiches took the scenic route.' },
  { id: 'planika', habitat: 'alps', name: 'Edel', feminine: true, rarity: 3, hue: 245, body: '#a6cafe', dark: '#5984cc', shape: 'pear', eyes: 'sleepy', arms: 'out', mouth: 'smile', pattern: 'freckles', ornament: true,
    blurb: 'High above the clouds, she found a fuzzy bud. Perfect pillow.' },
  { id: 'pika', habitat: 'savanna', name: 'Dot', feminine: true, rarity: 1, hue: 69, body: '#ffdb7c', dark: '#dc8836', shape: 'tall', eyes: 'wink', arms: 'wave', mouth: 'w', pattern: 'none', ornament: true,
    blurb: 'She counts her spots every morning. The one on her back gets away with it.' },
  { id: 'riko', habitat: 'savanna', name: 'Rory', rarity: 2, hue: 72, body: '#ffe48a', dark: '#e39632', shape: 'round', eyes: 'big', arms: 'out', mouth: 'fang', pattern: 'none', ornament: true,
    blurb: 'He tried his very first roar. A grasshopper said “Bless you.”' },
  { id: 'jurcek', habitat: 'moon', name: 'Button', rarity: 0, hue: 40, body: '#ffdfa5', dark: '#d88d58', shape: 'wide', eyes: 'round', arms: 'out', mouth: 'w', pattern: 'freckles', ornament: true,
    blurb: 'Room for one thought under that cap. At the moment, it’s pancakes.' },
  { id: 'luna', habitat: 'moon', name: 'Luna', feminine: true, rarity: 1, hue: 330, body: '#ffc1de', dark: '#cf6cab', shape: 'bean', eyes: 'sleepy', arms: 'wave', mouth: 'smile', pattern: 'heart', ornament: true,
    blurb: 'One last lap around the porch light. Okay, one last last lap.' },
  { id: 'brli', habitat: 'moon', name: 'Flick', rarity: 2, hue: 181, body: '#7ae7cd', dark: '#239991', shape: 'pear', eyes: 'sparkle', arms: 'out', mouth: 'open', pattern: 'none', ornament: true,
    blurb: 'His tummy lights up. He swears he swallowed a star.' },
  { id: 'svilka', habitat: 'moon', name: 'Hoot', feminine: true, rarity: 3, hue: 298, body: '#cca9fa', dark: '#9261d0', shape: 'round', eyes: 'big', arms: 'out', mouth: 'w', pattern: 'none', ornament: true,
    blurb: 'Someone yawned in the dark. She knows exactly who.' },
  { id: 'puhek', habitat: 'snow', name: 'Puff', rarity: 2, hue: 235, body: '#edfaff', dark: '#87b7e9', shape: 'bean', eyes: 'wink', arms: 'out', mouth: 'cat', pattern: 'none', ornament: true,
    blurb: 'He dove headfirst into a snowdrift. You can still see both ears.' },
  // Forest Clearing
  { id: 'postko', habitat: 'glade', name: 'Zip', rarity: 1, hue: 172, body: '#8de8c3', dark: '#27a888', shape: 'bean', eyes: 'big', arms: 'wave', mouth: 'smile', ornament: true,
    poses: { 2: { eyes: 'wink' }, 3: { arms: 'out', mouth: 'w' }, 4: { arms: 'out', mouth: 'open' } },
    blurb: 'He’s halfway to the mailbox. You can still see his tail in the doorway.' },
  { id: 'bodica', habitat: 'glade', name: 'Pip', feminine: true, rarity: 2, hue: 45, body: '#ffcb99', dark: '#c87a50', shape: 'round', arms: 'out', mouth: 'cat', pattern: 'freckles', ornament: true,
    poses: { 2: { eyes: 'big' }, 4: { eyes: 'wink', arms: 'up' } },
    blurb: 'She rolled through the leaves. One rolled home with her.' },
  // Alps
  { id: 'zvizg', habitat: 'alps', name: 'Yodel', rarity: 1, hue: 51, body: '#efac77', dark: '#a65b42', shape: 'pear', eyes: 'round', arms: 'out', mouth: 'open', ornament: true,
    poses: { 3: { eyes: 'big' }, 4: { eyes: 'sleepy', arms: 'up' } },
    blurb: 'The gap between his teeth whistles when he says “soup.”' },
  { id: 'sapica', habitat: 'alps', name: 'Bree', feminine: true, rarity: 2, hue: 12, body: '#ff9e92', dark: '#d55060', shape: 'bean', eyes: 'wink', arms: 'wave', mouth: 'smile', ornament: true,
    poses: { 2: { eyes: 'sparkle' }, 3: { arms: 'out', eyes: 'round' }, 4: { arms: 'out', eyes: 'big', mouth: 'open' } },
    blurb: 'She folded the trail map into a hat. The summit’s just above her left ear.' },
  // Savanna
  { id: 'pljusk', habitat: 'savanna', name: 'Spritz', rarity: 0, hue: 285, body: '#b8b2ff', dark: '#7772ce', shape: 'round', eyes: 'big', arms: 'low', mouth: 'trunk', ornament: true,
    poses: { 2: { eyes: 'sleepy' }, 4: { eyes: 'wink' } },
    blurb: 'He can play one note on his trunk. It’s the one that scares the zebras.' },
  { id: 'senca', habitat: 'savanna', name: 'Dapple', feminine: true, rarity: 2, hue: 98, body: '#f3e890', dark: '#d39e3b', shape: 'bean', eyes: 'sleepy', arms: 'out', mouth: 'smile', pattern: 'freckles', ornament: true,
    poses: { 2: { arms: 'up' }, 3: { eyes: 'wink' }, 4: { eyes: 'big', mouth: 'w' } },
    blurb: 'She planted a little shade. For now it covers one eyebrow.' },
  // Moonlit Forest
  { id: 'klobka', habitat: 'moon', name: 'Purl', feminine: true, rarity: 2, hue: 265, body: '#939df4', dark: '#5156aa', shape: 'bean', eyes: 'sparkle', arms: 'wave', mouth: 'cat', ornament: true,
    poses: { 2: { eyes: 'big', arms: 'out' }, 4: { eyes: 'wink', mouth: 'tongue' } },
    blurb: 'She batted at a star and it came loose. Quick, look innocent.' },
  { id: 'mrak', habitat: 'moon', name: 'Topsy', rarity: 0, hue: 307, body: '#daafff', dark: '#9759c5', shape: 'bean', eyes: 'big', arms: 'out', mouth: 'fang', ornament: true,
    poses: { 2: { eyes: 'sleepy' }, 4: { eyes: 'wink' } },
    blurb: 'He hung upside down for six whole seconds. Then his ears got cold.' },
  // Snow Valley
  { id: 'drsalka', habitat: 'snow', name: 'Twizzle', feminine: true, rarity: 1, hue: 219, body: '#d6f8ff', dark: '#5092bb', shape: 'round', arms: 'out', mouth: 'open', ornament: true,
    poses: { 2: { arms: 'up' }, 3: { eyes: 'sleepy' }, 4: { arms: 'up', eyes: 'sparkle' } },
    blurb: 'She took a running start. Her feet stayed where they were.' },
  { id: 'kakav', habitat: 'snow', name: 'Cocoa', rarity: 0, hue: 38, body: '#f4b888', dark: '#b46b52', shape: 'wide', eyes: 'sleepy', arms: 'wave', mouth: 'w', ornament: true,
    poses: { 2: { eyes: 'round', arms: 'out' }, 3: { eyes: 'wink' }, 4: { eyes: 'big', arms: 'up', mouth: 'open' } },
    blurb: 'He does his squats very slowly. That’s a full cup.' },
  // Coral Reef
  { id: 'skarja', habitat: 'reef', name: 'Snips', feminine: true, rarity: 1, hue: 20, body: '#ff9281', dark: '#d94059', shape: 'wide', eyes: 'wink', arms: 'up', mouth: 'w', ornament: true,
    poses: { 2: { eyes: 'big' }, 4: { eyes: 'sparkle', mouth: 'smile' } },
    blurb: 'She tried to cut her own bangs. Sideways, of course.' },
  { id: 'val', habitat: 'reef', name: 'Skipper', rarity: 2, hue: 238, body: '#84d4ff', dark: '#367ccb', shape: 'round', eyes: 'big', arms: 'wave', mouth: 'open', ornament: true,
    poses: { 2: { eyes: 'sleepy' }, 3: { mouth: 'w', arms: 'out' }, 4: { eyes: 'wink', arms: 'out' } },
    blurb: 'He waves with his tail. The beach waves back.' },
  // Amethyst Cave
  { id: 'zmajcek', habitat: 'cave', name: 'Cinder', rarity: 2, hue: 155, crystal: 'emerald', body: '#8de8a1', dark: '#29a369', shape: 'bean', eyes: 'round', arms: 'wave', mouth: 'fang',
    poses: { 2: { eyes: 'big' }, 3: { eyes: 'wink', arms: 'out' }, 4: { eyes: 'sparkle', arms: 'out', mouth: 'puff' } },
    blurb: 'His first attempt at breathing fire fogged up a pebble.' },
  { id: 'ritma', habitat: 'cave', name: 'Riff', feminine: true, rarity: 0, hue: 353, crystal: 'ruby', body: '#ff9fb6', dark: '#cd4671', shape: 'round', eyes: 'wink', arms: 'out', mouth: 'open',
    poses: { 2: { eyes: 'round' }, 3: { eyes: 'sleepy' }, 4: { eyes: 'big', mouth: 'smile' } },
    blurb: 'She taps a ruby. Somewhere in the dark, somebody taps back.' },
];
const classics = new Map(FIBBIES.map(f => [f.id, f]));
export const isClassic = id => classics.has(id);
export const species = id => typeof id === 'string' && (isClassic(id) || /^(?:g_?|w_)[0-9a-z]{1,7}$/.test(id));
const classicById = (id) => classics.get(id);

// ---------- Genome ----------
const SHAPES = ['bean', 'bean', 'round', 'pear', 'tall', 'wide', 'drop'];
const EYES = ['round', 'round', 'big', 'big', 'sparkle', 'sleepy', 'wink', 'cyclops', 'three'];
const MOUTHS = ['w', 'w', 'smile', 'open', 'tongue', 'fang', 'cat'];
const PATTERNS = ['none', 'none', 'spots', 'stripes', 'belly', 'freckles', 'heart', 'patch'];
const HEADS = ['none', 'ears', 'pointy', 'bunny', 'antenna', 'antenna2', 'horns', 'sprout', 'tuft'];
const ARMS = ['up', 'up', 'wave', 'out'];
const ACCS = ['none', 'none', 'none', 'headband', 'bow', 'wristbands', 'scarf', 'glasses', 'bolt', 'medal'];
const WINGS = ['wings', 'fairy', 'bat'];
const SYL_A = ['Quad', 'Ham', 'Calf', 'Glu', 'Achi', 'Hip', 'Flex', 'Lun', 'Twis', 'Bend', 'Zen', 'Snoo', 'Sprin', 'Pivo',
  'Tendo', 'Fib', 'Sole', 'Pira', 'Psoa', 'Limb', 'Stre', 'Wig', 'Bou', 'Hop', 'Jog', 'Strid', 'Pac', 'Loo', 'Swi', 'Mo', 'Wob', 'Nim'];
const SYL_B = ['y', 'ie', 'o', 'ix', 'kin', 'bo', 'zee', 'oo', 'ette', 'ster', 'ly', 'bug', 'pop', 'mo', 'wee', 'ling', 'bit', 'pip'];
// Frozen list: a Fibbie's favourite stretch is picked from these by index, so adding stretches
// must never change it. New stretches don't go here.
const STRETCH_IDS = ['quad', 'calf', 'fold', 'lunge', 'pigeon', 'seatedFold', 'butterfly', 'itband', 'child', 'catcow',
  'downdog', 'twist', 'lyingHam', 'swingFront', 'swingSide', 'hipCircles', 'buttKicks', 'highKnees', 'calfRaises',
  'armCircles', 'worlds', 'lungeReach', 'squat', 'cobra', 'sideBend', 'happyBaby', 'legsUpWall', 'bridge', 'inchworm',
  'soleus', 'kneeToChest', 'figureFour'];

/** Rarity is part of the seed, so a species is always the same rarity. 55/28/13/4 %. */
export function rarityOf(seed) {
  const x = rng(seed ^ 0x9e3779b9)();
  return x < 0.55 ? 0 : x < 0.83 ? 1 : x < 0.96 ? 2 : 3;
}

// Keep the original g_ sequence intact, including favourite moves and appearance.
// Wild habitat mixes use their own key space and a fixed trait order.
const WILD_TRAITS = ['shell', 'fin', 'octopus', 'coral', 'lantern', 'monkey', 'frog', 'tiger', 'plumes', 'chameleon'];
const wildSeed = sp => parseInt(sp.replace(/^(?:g_?|w_)/, ''), 36) >>> 0;

// Keep the original three rolls and the rest of the genome stable. Pick a
// matching pair of illustrations independently, once per species, not per pose.
const WILD_WINGS = {
  wings: ['achi', 'quaddy', 'piko', 'calfy', 'medalia', 'glutey', 'goldie'],
  fairy: ['hippy', 'zenny', 'bendy', 'lumi', 'flurry', 'coralie', 'kivi'],
  bat: ['sprinty', 'jingly', 'snoozy', 'prancy', 'tigris', 'hammy', 'santy'],
};
// These appendages occupy one or both wing positions.
const FITTED_WINGS = { shell: 'shelly', fin: 'finlo', octopus: 'octi', monkey: 'moki', chameleon: 'chroma' };
export function wildWingStyle({ sp, genome }) {
  return FITTED_WINGS[genome.head] || pick(rng(wildSeed(sp) ^ 0x54ea3c7b), WILD_WINGS[genome.wings]);
}

function wildHabitat(g) {
  if (g.head === 'bunny') return 'glade';
  if (g.acc === 'scarf') return 'snow';
  if (g.head === 'horns' || g.acc === 'bolt') return 'alps';
  if (g.head === 'sprout' || g.head === 'tuft') return 'jungle';
  if (g.eyes === 'sleepy' || g.head.startsWith('antenna')) return 'moon';
  if (g.shape === 'drop' || (g.hue >= 185 && g.hue < 230)) return 'reef';
  if (g.pattern === 'stripes' || g.pattern === 'spots') return 'savanna';
  return 'glade';
}

function genomeFromSeed(seed) {
  const r = rng(seed);
  const hue = Math.floor(r() * 360);
  return {
    hue,
    hue2: (hue + pick(r, [40, 60, 150, 180, 200, 300])) % 360,
    shape: pick(r, SHAPES),
    eyes: pick(r, EYES),
    mouth: pick(r, MOUTHS),
    cheeks: r() < 0.8,
    pattern: pick(r, PATTERNS),
    head: pick(r, HEADS),
    arms: pick(r, ARMS),
    acc: pick(r, ACCS),
    wings: pick(r, WINGS),
    name: pick(r, SYL_A) + pick(r, SYL_B),
    stretch: pick(r, STRETCH_IDS),
    quirk: Math.floor(r() * 12),
  };
}

/** Species info. sp is a classic id ('quaddy') or a base-36 seed (g_, legacy g, w_). */
export function speciesOf(sp) {
  const c = classicById(sp);
  if (c) {
    const r = rng(hashStr(sp));
    return {
      sp, classic: true, rarity: c.rarity, habitat: c.habitat,
      genome: {
        ...CLASSIC, hue: c.hue, hue2: (c.hue + 180) % 360, acc: c.acc || 'none',
        arms: c.arms || CLASSIC.arms, mouth: c.mouth || CLASSIC.mouth, pattern: c.pattern || CLASSIC.pattern,
        eyes: c.eyes || 'round', shape: c.shape || 'bean', wings: pick(r, WINGS), name: c.name,
        ...(c.ornament && { ornament: sp }),
        ...(c.crystal && { crystal: c.crystal }),
        ...(c.head && { head: c.head }), ...(c.body && { body: c.body, dark: c.dark }),
      },
    };
  }
  const mixed = sp.startsWith('w_');
  const seed = wildSeed(sp);
  const genome = genomeFromSeed(seed);
  let habitat = wildHabitat(genome);
  if (mixed) {
    const trait = seed % WILD_TRAITS.length;
    genome.head = WILD_TRAITS[trait];
    habitat = trait < 5 ? 'reef' : 'jungle';
    if (['headband', 'bow'].includes(genome.acc) || (genome.head === 'frog' && genome.acc === 'glasses')) genome.acc = 'none';
  }
  return { sp, classic: false, rarity: rarityOf(seed), genome, habitat };
}
export const seedToSp = (seed) => `g_${(seed >>> 0).toString(36)}`;
export const keyOf = (sp, stage) => `${sp}@${stage}`;
export function parseKey(key) {
  const i = key.lastIndexOf('@');
  if (i < 0) return { sp: key, stage: 1 };
  return { sp: key.slice(0, i), stage: Math.min(MAX_STAGE, Math.max(1, Math.round(Number(key.slice(i + 1))) || 1)) };
}

/** A displayable Fibbie: species + evolution stage, with the genome evolved for that stage. */
export function fibbie(sp, stage = 1) {
  const s = speciesOf(sp);
  const c = classicById(sp);
  const g = { ...s.genome, ...c?.poses?.[stage] };
  if (stage >= 2 && !g.crystal && !g.ornament) {
    g.hue = (g.hue + 14 * (stage - 1)) % 360;
    if (g.pattern === 'none') g.pattern = 'spots';
    if (g.head === 'none' && !['headband', 'flowers', 'nightcap', 'crown', 'tall', 'leaf', 'bow', 'ears', 'santa', 'elfhat', 'snowman'].includes(g.acc)) g.head = 'tuft';
    if (stage >= 3) g.wing = g.acc === 'wings' ? 'fairy' : g.wings;
    if (stage >= 4) g.aura = true;
  }
  const base = c ? c.name : g.name;
  const name = `${t(c?.feminine ? 'stagePrefixFemale' : 'stagePrefix')[stage - 1] || ''}${base}`;
  const evolved = stage > 1 ? t('evoBlurbs')[c ? sp : g.quirk][stage - 2] : null;
  const blurb = c ? (evolved ?? c.blurb) : t('fibBlurb', {
    stretch: STRETCHES[g.stretch].name,
    quirk: evolved ?? t('quirks')[g.quirk],
  });
  return {
    key: keyOf(sp, stage), sp, stage, name, blurb, genome: g, classic: s.classic, habitat: s.habitat,
    feminine: !!c?.feminine,
    rarityLabel: t(c?.feminine ? 'rarityFemale' : 'rarity')[s.rarity],
    rarity: s.rarity, // species rarity (for drops and the rarity chip)
    glow: Math.min(3, s.rarity + stage - 1), // visual sparkle level
  };
}

// ---------- Collection ----------
// profile.fibs: [{ u: uid, k: 'sp@stage', at, sleeping? }]. profile.dex: { 'sp@stage': firstSeenMs }.
// Inventory changes on a merge. Keep the four latest successful catches separately.
export const CATCH_LIMIT = 4;
export function recentCatches(p) {
  if (Array.isArray(p.catches)) return p.catches.slice(0, CATCH_LIMIT);
  // Old saves only have timestamps for surviving copies. Prefer later entries on a tie.
  return p.fibs.filter(f => parseKey(f.k).stage === 1).reverse()
    .sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, CATCH_LIMIT)
    .map(({ k, at }) => ({ k, at: at || 0 }));
}

export function migrateProfile(p) {
  // Old saves (and any old cached app version that ran once) keep { id: { count } } in p.fibbies.
  if (!Array.isArray(p.fibs)) p.fibs = [];
  if (!p.dex || typeof p.dex !== 'object') p.dex = {};
  if (p.fibbies && typeof p.fibbies === 'object') {
    const migrated = new Map();
    for (const f of p.fibs) if (f.at === 0) migrated.set(f.k, (migrated.get(f.k) || 0) + 1);
    for (const [id, e] of Object.entries(p.fibbies)) {
      if (!species(id)) continue;
      const k = keyOf(id, 1);
      const have = migrated.get(k) || 0;
      for (let i = have; i < Math.max(1, (e && e.count) || 1); i++) p.fibs.push({ u: uid(), k, at: 0 });
      p.dex[k] = p.dex[k] || 1;
    }
  }
  delete p.fibbies;
  if (p.buddy && !p.buddy.includes('@')) p.buddy = keyOf(p.buddy, 1);
  if (p.buddy && !p.fibs.some((f) => f.k === p.buddy)) p.buddy = p.fibs.length ? p.fibs[p.fibs.length - 1].k : null;
  return p;
}
let uidN = 0;
const uid = () => `${Date.now().toString(36)}${(uidN++).toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

/** Owned Fibbies grouped by species+stage, sorted: merge-ready first, then evolved, then rare. */
export function groups(p) {
  const m = new Map();
  for (const f of p.fibs) {
    const g = m.get(f.k) || { key: f.k, count: 0, awake: 0, last: 0 };
    g.count++;
    if (!f.sleeping) g.awake++;
    g.last = Math.max(g.last, f.at || 0);
    m.set(f.k, g);
  }
  return [...m.values()].map((g) => {
    const { sp, stage } = parseKey(g.key);
    return { ...g, fib: fibbie(sp, stage), canMerge: g.awake >= 2 && stage < MAX_STAGE };
  }).sort((a, b) => (b.canMerge - a.canMerge) || (b.fib.stage - a.fib.stage) || (b.fib.glow - a.fib.glow) || (b.last - a.last));
}
export const countOf = (p, key) => p.fibs.filter((f) => f.k === key).length;
export const awakeCount = (p, key) => p.fibs.filter((f) => f.k === key && !f.sleeping).length;
export const discovered = (p) => Object.keys(p.dex || {}).length;

function better(p, key) {
  if (!p.buddy) return true;
  const a = parseKey(key);
  const b = parseKey(p.buddy);
  const fa = fibbie(a.sp, a.stage);
  const fb = fibbie(b.sp, b.stage);
  return fa.glow > fb.glow || (fa.glow === fb.glow && a.stage >= b.stage);
}

export function addFibbie(p, key, { sleeping = false } = {}) {
  // A reset clock can be before the epoch. Zero is reserved for migrated copies.
  const at = Math.max(1, Date.now());
  const copy = { u: uid(), k: key, at };
  if (parseKey(key).stage === 1) p.catches = [{ k: key, at }, ...recentCatches(p)].slice(0, CATCH_LIMIT);
  else if (sleeping) copy.sleeping = true;
  p.fibs.push(copy);
  const isNew = !p.dex[key];
  if (isNew) p.dex[key] = at;
  if (better(p, key)) p.buddy = key;
  return isNew;
}

/** Only the new copy sleeps. Other awake pairs of the same form can still merge. */
export function mergeFibbies(p, key) {
  const { sp, stage } = parseKey(key);
  if (stage >= MAX_STAGE || awakeCount(p, key) < 2) return null;
  if (!Array.isArray(p.catches)) p.catches = recentCatches(p);
  let removed = 0;
  p.fibs = p.fibs.filter(f => {
    if (removed === 2 || f.k !== key || f.sleeping) return true;
    removed++;
    return false;
  });
  const next = keyOf(sp, stage + 1);
  const isNew = addFibbie(p, next, { sleeping: true });
  if (p.buddy === key && !countOf(p, key)) p.buddy = next;
  return { key: next, isNew };
}

// ---------- Drops ----------
// Permanent discoveries survive merges, even when no base copies remain.
function completed(p, sp) {
  for (let stage = 1; stage <= MAX_STAGE; stage++) {
    if (!(keyOf(sp, stage) in p.dex)) return false;
  }
  return true;
}

// Both spellings occur in older albums. Preserve the stored key for merges.
function wildAlias(sp) {
  if (!sp.startsWith('g') || isClassic(sp)) return null;
  const alias = sp.startsWith('g_') ? 'g' + sp.slice(2) : 'g_' + sp.slice(1);
  return isClassic(alias) ? null : alias;
}

function premiumDrop(tier, p, counts, rand, habitat) {
  const legendary = tier === 3;
  const waiting = p.escaped;
  const pairs = sp => counts.get(sp) % 2 === 1;
  const unseen = sp => !(keyOf(sp, 1) in p.dex);
  const locals = FIBBIES.filter(f => (!habitat || f.habitat === habitat) && !completed(p, f.id)).map(f => f.id);
  if (locals.length) {
    // An escaped Original can still cross habitats, subject to the same priorities.
    if (isClassic(waiting) && !completed(p, waiting) && !locals.includes(waiting)) locals.push(waiting);
    const newFriends = locals.filter(unseen);
    const matches = locals.filter(pairs);
    const pool = legendary
      ? (newFriends.length ? newFriends : matches.length ? matches : locals)
      : [...locals, ...matches];
    return pool.includes(waiting) ? waiting : pick(rand, pool);
  }

  const eligible = sp => {
    if (isClassic(sp) || completed(p, sp)) return false;
    const alias = wildAlias(sp);
    if (alias && completed(p, alias)) return false;
    return !legendary || speciesOf(sp).rarity >= 2;
  };
  if (waiting && eligible(waiting)) return waiting;
  const wild = [...counts.keys()].filter(eligible);
  const matches = wild.filter(pairs);
  if (matches.length && !legendary && rand() < 0.75) return pick(rand, matches);
  if (wild.length && rand() < 0.5) return pick(rand, wild);

  // Advance the seed on collisions, even with a constant random source.
  const want = rollRarity(tier, rand);
  const mixed = rand() < 0.35;
  let seed = Math.floor(rand() * 4294967296) >>> 0;
  for (;; seed = (seed + 1) >>> 0) {
    if (rarityOf(seed) !== want) continue;
    const sp = mixed ? 'w_' + seed.toString(36) : seedToSp(seed);
    const alias = wildAlias(sp);
    if (alias && (!unseen(alias) || counts.has(alias))) continue;
    if (unseen(sp) && !counts.has(sp)) return sp;
  }
}

// Chance of each rarity for a brand-new species, by chest tier (wooden, rare, epic, legendary).
const NEW_RARITY = [[0.78, 0.22, 0, 0], [0.45, 0.45, 0.1, 0], [0.15, 0.45, 0.35, 0.05], [0, 0, 2 / 3, 1 / 3]];

function rollRarity(tier, rand) {
  const odds = NEW_RARITY[tier];
  let x = rand();
  let want = 0;
  while (want < 3 && x >= odds[want]) { x -= odds[want]; want++; }
  return want;
}

/** Pick the chest's Fibbie: sometimes a copy of one you own (to merge), otherwise a new species. */
export function dropFibbie(tier, p, rand = Math.random, habitat) {
  if (tier < 2 && p.escaped) return p.escaped;
  const counts = new Map();
  for (const f of p.fibs) {
    const { sp, stage } = parseKey(f.k);
    // Evolved species still need fresh base copies. Only base copies affect pair weighting.
    counts.set(sp, (counts.get(sp) || 0) + (stage === 1 ? 1 : 0));
  }
  if (tier >= 2) return premiumDrop(tier, p, counts, rand, habitat);
  // Choose the group before picking a copy. Hundreds of wild discoveries
  // should never drown out a handful of local families waiting for a pair.
  const locals = [], visitors = [];
  for (const [sp, n] of counts) {
    const original = classicById(sp);
    if (original && habitat && original.habitat !== habitat) continue;
    const f = original || speciesOf(sp);
    // Rare chests can still complete pairs for high-rarity wilds from older saves.
    if (f.rarity > Math.max(1, tier) && (original || tier !== 1)) continue;
    const pool = habitat && original ? locals : visitors;
    const weight = (n % 2 ? 3 : 1) * (!original && f.habitat === habitat ? 3 : 1);
    pool.push({ sp, ceiling: (pool[pool.length - 1]?.ceiling || 0) + weight });
  }
  if (p.chests > 0 && (locals.length || visitors.length) && rand() < 0.5) {
    const pool = locals.length && (!visitors.length || rand() < 0.6) ? locals : visitors;
    const draw = rand() * pool[pool.length - 1].ceiling;
    return pool.find(f => f.ceiling >= draw).sp;
  }
  // New species of a rolled rarity.
  const want = rollRarity(tier, rand);
  // Keep the rolled rarity even when its last local original is discovered.
  const originals = FIBBIES.filter(f => (!habitat || f.habitat === habitat) && f.rarity === want);
  const unseen = originals.filter(f => !p.dex[keyOf(f.id, 1)]);
  if (unseen.length && rand() < (habitat ? 0.6 : 0.35)) return pick(rand, unseen).id;
  const mixed = rand() < 0.35;
  const wildKey = seed => mixed ? 'w_' + seed.toString(36) : seedToSp(seed);
  for (let i = 0; i < 2000; i++) {
    const seed = Math.floor(rand() * 4294967296) >>> 0;
    if (rarityOf(seed) !== want || p.dex[keyOf(wildKey(seed), 1)]) continue;
    return wildKey(seed);
  }
  return wildKey(Math.floor(rand() * 4294967296));
}
