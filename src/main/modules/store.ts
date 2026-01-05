import Store from 'electron-store'

// Handle ESM/CJS interop
const ElectronStore = (Store as unknown as { default: typeof Store }).default || Store

export interface AccountInfo {
  puuid: string
  gameName: string
  tagLine: string
  profileIconId: number
  lastUsed: number
}

export interface MatchMeta {
  reviewed: boolean
  tags: string[]
  notes: string
}

// Cached LCU data for offline viewing
export interface SummonerInfo {
  displayName: string
  gameName: string
  tagLine: string
  summonerId: number
  accountId: number
  puuid: string
  summonerLevel: number
  profileIconId: number
}

export interface RankedInfo {
  queueType: string
  tier: string
  rank: string
  leaguePoints: number
  wins: number
  losses: number
}

export interface Participant {
  championId: number
  summonerName: string
  teamId: number
  lane: string // TOP, JUNGLE, MIDDLE, BOTTOM, UTILITY
}

export interface MatchHistoryGame {
  gameId: number
  gameCreation: number
  gameDuration: number
  queueId: number
  championId: number
  win: boolean
  kills: number
  deaths: number
  assists: number
  totalMinionsKilled: number
  neutralMinionsKilled: number
  spell1Id: number
  spell2Id: number
  items: number[]
  lane: string // Current player's lane: TOP, JUNGLE, MIDDLE, BOTTOM, UTILITY
  participants: Participant[]
}

export interface CachedAccountData {
  summoner: SummonerInfo
  ranked: RankedInfo[]
  matches: MatchHistoryGame[]
  lastUpdated: number
}

interface StoreSchema {
  accounts: AccountInfo[]
  matchMeta: Record<string, Record<number, MatchMeta>>
  accountData: Record<string, CachedAccountData>
}

let store: InstanceType<typeof ElectronStore<StoreSchema>>

try {
  store = new ElectronStore<StoreSchema>({
    defaults: {
      accounts: [],
      matchMeta: {},
      accountData: {}
    }
  })
} catch (error) {
  console.error('Store initialization failed, clearing corrupted data:', error)
  // Clear the corrupted store and create a new one
  const tempStore = new ElectronStore<StoreSchema>()
  tempStore.clear()
  store = new ElectronStore<StoreSchema>({
    defaults: {
      accounts: [],
      matchMeta: {},
      accountData: {}
    }
  })
}

export const appStore = {
  // Accounts
  getAccounts: (): AccountInfo[] => {
    return store.get('accounts')
  },

  addAccount: (account: Omit<AccountInfo, 'lastUsed'>): void => {
    const accounts = store.get('accounts')
    const existing = accounts.find((a) => a.puuid === account.puuid)

    if (existing) {
      // Update existing account
      const updated = accounts.map((a) =>
        a.puuid === account.puuid ? { ...account, lastUsed: Date.now() } : a
      )
      store.set('accounts', updated)
    } else {
      // Add new account
      store.set('accounts', [...accounts, { ...account, lastUsed: Date.now() }])
    }
  },

  removeAccount: (puuid: string): void => {
    // Remove from accounts list
    const accounts = store.get('accounts')
    store.set(
      'accounts',
      accounts.filter((a) => a.puuid !== puuid)
    )

    // Remove match metadata for this account
    const matchMeta = store.get('matchMeta')
    delete matchMeta[puuid]
    store.set('matchMeta', matchMeta)

    // Remove cached account data
    const accountData = store.get('accountData')
    delete accountData[puuid]
    store.set('accountData', accountData)
  },

  // Match metadata
  getMatchMeta: (puuid: string, gameId: number): MatchMeta | null => {
    const matchMeta = store.get('matchMeta')
    return matchMeta[puuid]?.[gameId] || null
  },

  setMatchMeta: (puuid: string, gameId: number, meta: MatchMeta): void => {
    const matchMeta = store.get('matchMeta')

    if (!matchMeta[puuid]) {
      matchMeta[puuid] = {}
    }

    matchMeta[puuid][gameId] = meta
    store.set('matchMeta', matchMeta)
  },

  getAllMatchMeta: (puuid: string): Record<number, MatchMeta> => {
    const matchMeta = store.get('matchMeta')
    return matchMeta[puuid] || {}
  },

  // Cached account data (for offline viewing)
  getCachedAccountData: (puuid: string): CachedAccountData | null => {
    const accountData = store.get('accountData')
    return accountData[puuid] || null
  },

  setCachedAccountData: (puuid: string, data: CachedAccountData): void => {
    const accountData = store.get('accountData')
    accountData[puuid] = data
    store.set('accountData', accountData)
  },

  // Clear all cached match data (forces re-fetch)
  clearAllCachedData: (): void => {
    store.set('accountData', {})
  }
}
