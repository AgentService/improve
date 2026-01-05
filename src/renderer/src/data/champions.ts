// Champion ID (numeric key) to name mapping for Data Dragon image URLs
// Source: https://ddragon.leagueoflegends.com/cdn/{version}/data/en_US/champion.json

export const CHAMPION_MAP: Record<number, string> = {
  1: 'Annie',
  2: 'Olaf',
  3: 'Galio',
  4: 'TwistedFate',
  5: 'XinZhao',
  6: 'Urgot',
  7: 'Leblanc',
  8: 'Vladimir',
  9: 'Fiddlesticks',
  10: 'Kayle',
  11: 'MasterYi',
  12: 'Alistar',
  13: 'Ryze',
  14: 'Sion',
  15: 'Sivir',
  16: 'Soraka',
  17: 'Teemo',
  18: 'Tristana',
  19: 'Warwick',
  20: 'Nunu',
  21: 'MissFortune',
  22: 'Ashe',
  23: 'Tryndamere',
  24: 'Jax',
  25: 'Morgana',
  26: 'Zilean',
  27: 'Singed',
  28: 'Evelynn',
  29: 'Twitch',
  30: 'Karthus',
  31: 'Chogath',
  32: 'Amumu',
  33: 'Rammus',
  34: 'Anivia',
  35: 'Shaco',
  36: 'DrMundo',
  37: 'Sona',
  38: 'Kassadin',
  39: 'Irelia',
  40: 'Janna',
  41: 'Gangplank',
  42: 'Corki',
  43: 'Karma',
  44: 'Taric',
  45: 'Veigar',
  48: 'Trundle',
  50: 'Swain',
  51: 'Caitlyn',
  53: 'Blitzcrank',
  54: 'Malphite',
  55: 'Katarina',
  56: 'Nocturne',
  57: 'Maokai',
  58: 'Renekton',
  59: 'JarvanIV',
  60: 'Elise',
  61: 'Orianna',
  62: 'MonkeyKing',
  63: 'Brand',
  64: 'LeeSin',
  67: 'Vayne',
  68: 'Rumble',
  69: 'Cassiopeia',
  72: 'Skarner',
  74: 'Heimerdinger',
  75: 'Nasus',
  76: 'Nidalee',
  77: 'Udyr',
  78: 'Poppy',
  79: 'Gragas',
  80: 'Pantheon',
  81: 'Ezreal',
  82: 'Mordekaiser',
  83: 'Yorick',
  84: 'Akali',
  85: 'Kennen',
  86: 'Garen',
  89: 'Leona',
  90: 'Malzahar',
  91: 'Talon',
  92: 'Riven',
  96: 'KogMaw',
  98: 'Shen',
  99: 'Lux',
  101: 'Xerath',
  102: 'Shyvana',
  103: 'Ahri',
  104: 'Graves',
  105: 'Fizz',
  106: 'Volibear',
  107: 'Rengar',
  110: 'Varus',
  111: 'Nautilus',
  112: 'Viktor',
  113: 'Sejuani',
  114: 'Fiora',
  115: 'Ziggs',
  117: 'Lulu',
  119: 'Draven',
  120: 'Hecarim',
  121: 'Khazix',
  122: 'Darius',
  126: 'Jayce',
  127: 'Lissandra',
  131: 'Diana',
  133: 'Quinn',
  134: 'Syndra',
  136: 'AurelionSol',
  141: 'Kayn',
  142: 'Zoe',
  143: 'Zyra',
  145: 'Kaisa',
  147: 'Seraphine',
  150: 'Gnar',
  154: 'Zac',
  157: 'Yasuo',
  161: 'Velkoz',
  163: 'Taliyah',
  164: 'Camille',
  166: 'Akshan',
  200: 'Belveth',
  201: 'Braum',
  202: 'Jhin',
  203: 'Kindred',
  221: 'Zeri',
  222: 'Jinx',
  223: 'TahmKench',
  233: 'Briar',
  234: 'Viego',
  235: 'Senna',
  236: 'Lucian',
  238: 'Zed',
  240: 'Kled',
  245: 'Ekko',
  246: 'Qiyana',
  254: 'Vi',
  266: 'Aatrox',
  267: 'Nami',
  268: 'Azir',
  350: 'Yuumi',
  360: 'Samira',
  412: 'Thresh',
  420: 'Illaoi',
  421: 'RekSai',
  427: 'Ivern',
  429: 'Kalista',
  432: 'Bard',
  497: 'Rakan',
  498: 'Xayah',
  516: 'Ornn',
  517: 'Sylas',
  518: 'Neeko',
  523: 'Aphelios',
  526: 'Rell',
  555: 'Pyke',
  711: 'Vex',
  777: 'Yone',
  876: 'Lillia',
  875: 'Sett',
  887: 'Gwen',
  888: 'Renata',
  895: 'Nilah',
  897: 'KSante',
  901: 'Smolder',
  902: 'Milio',
  910: 'Hwei',
  950: 'Naafiri',
  // New champions - add as they release
  893: 'Aurora',
  799: 'Ambessa',
  942: 'Mel',
}

// Data Dragon version - cached after first fetch
let cachedVersion: string | null = null

// Fetch latest DDragon version
async function getLatestVersion(): Promise<string> {
  if (cachedVersion) return cachedVersion

  try {
    const response = await fetch('https://ddragon.leagueoflegends.com/api/versions.json')
    const versions = await response.json()
    cachedVersion = versions[0] // Latest version is first
    return cachedVersion
  } catch {
    return '14.24.1' // Fallback to recent version
  }
}

// Initialize version on load
getLatestVersion()

// Get champion image URL from numeric ID
export function getChampionImageUrl(championId: number): string {
  const championName = CHAMPION_MAP[championId]
  const version = cachedVersion || '14.24.1'
  if (!championName) {
    return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/Unknown.png`
  }
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${championName}.png`
}

// Get profile icon URL
export function getProfileIconUrl(iconId: number): string {
  const version = cachedVersion || '14.24.1'
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/profileicon/${iconId}.png`
}

// Get item image URL
export function getItemImageUrl(itemId: number): string {
  if (!itemId || itemId === 0) return ''
  const version = cachedVersion || '14.24.1'
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${itemId}.png`
}

// Summoner spell ID to name mapping
const SPELL_MAP: Record<number, string> = {
  1: 'SummonerBoost',      // Cleanse
  3: 'SummonerExhaust',    // Exhaust
  4: 'SummonerFlash',      // Flash
  6: 'SummonerHaste',      // Ghost
  7: 'SummonerHeal',       // Heal
  11: 'SummonerSmite',     // Smite
  12: 'SummonerTeleport',  // Teleport
  13: 'SummonerMana',      // Clarity
  14: 'SummonerDot',       // Ignite
  21: 'SummonerBarrier',   // Barrier
  32: 'SummonerSnowball',  // Mark (ARAM)
  39: 'SummonerSnowURFSnowball_Mark', // URF Mark
  54: 'Summoner_UltBookPlaceholder', // Placeholder
  55: 'Summoner_UltBookSmitePlaceholder', // Placeholder
}

// Get summoner spell image URL
export function getSpellImageUrl(spellId: number): string {
  const spellName = SPELL_MAP[spellId]
  if (!spellName) return ''
  const version = cachedVersion || '14.24.1'
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/${spellName}.png`
}

// Rune keystone ID to DDragon path
const KEYSTONE_MAP: Record<number, string> = {
  // Precision (8000)
  8005: 'Precision/PressTheAttack/PressTheAttack',
  8008: 'Precision/LethalTempo/LethalTempoTemp',
  8010: 'Precision/Conqueror/Conqueror',
  8021: 'Precision/FleetFootwork/FleetFootwork',
  // Domination (8100)
  8112: 'Domination/Electrocute/Electrocute',
  8124: 'Domination/Predator/Predator',
  8128: 'Domination/DarkHarvest/DarkHarvest',
  9923: 'Domination/HailOfBlades/HailOfBlades',
  // Sorcery (8200)
  8214: 'Sorcery/SummonAery/SummonAery',
  8229: 'Sorcery/ArcaneComet/ArcaneComet',
  8230: 'Sorcery/PhaseRush/PhaseRush',
  // Resolve (8400)
  8437: 'Resolve/GraspOfTheUndying/GraspOfTheUndying',
  8439: 'Resolve/VeteranAftershock/VeteranAftershock',
  8465: 'Resolve/Guardian/Guardian',
  // Inspiration (8300)
  8351: 'Inspiration/GlacialAugment/GlacialAugment',
  8360: 'Inspiration/UnsealedSpellbook/UnsealedSpellbook',
  8369: 'Inspiration/FirstStrike/FirstStrike',
}

// Rune tree ID to DDragon icon name
const RUNE_TREE_MAP: Record<number, string> = {
  8000: '7201_Precision',
  8100: '7200_Domination',
  8200: '7202_Sorcery',
  8300: '7203_Whimsy',
  8400: '7204_Resolve',
}

// Get keystone rune image URL (DDragon)
export function getKeystoneImageUrl(perkId: number): string {
  const path = KEYSTONE_MAP[perkId]
  if (!path) return ''
  return `https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/${path}.png`
}

// Get rune tree (secondary) image URL (DDragon)
export function getRuneTreeImageUrl(styleId: number): string {
  const tree = RUNE_TREE_MAP[styleId]
  if (!tree) return ''
  return `https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/${tree}.png`
}
