import { ElectronAPI } from '@electron-toolkit/preload'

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
  perk0: number
  perkSubStyle: number
  items: number[]
  lane: string // Current player's lane: TOP, JUNGLE, MIDDLE, BOTTOM, UTILITY
  participants: Participant[]
}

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

export interface CachedAccountData {
  summoner: SummonerInfo
  ranked: RankedInfo[]
  matches: MatchHistoryGame[]
  lastUpdated: number
}

export interface LcuAPI {
  connect: () => Promise<boolean>
  isConnected: () => Promise<boolean>
  getSummoner: () => Promise<SummonerInfo | null>
  getRankedStats: () => Promise<RankedInfo[]>
  getMatchHistory: (count?: number) => Promise<MatchHistoryGame[]>
  disconnect: () => Promise<boolean>

  // Event listeners for real-time updates
  onSummonerChange: (callback: (summoner: SummonerInfo) => void) => void
  onConnectionStatus: (callback: (status: { connected: boolean }) => void) => void
  onGameflowEvent: (callback: (event: { phase: string }) => void) => void
  removeAllListeners: () => void
}

export interface StoreAPI {
  getAccounts: () => Promise<AccountInfo[]>
  addAccount: (account: Omit<AccountInfo, 'lastUsed'>) => Promise<void>
  removeAccount: (puuid: string) => Promise<void>
  getMatchMeta: (puuid: string, gameId: number) => Promise<MatchMeta | null>
  setMatchMeta: (puuid: string, gameId: number, meta: MatchMeta) => Promise<void>
  getAllMatchMeta: (puuid: string) => Promise<Record<number, MatchMeta>>
  getCachedAccountData: (puuid: string) => Promise<CachedAccountData | null>
  setCachedAccountData: (puuid: string, data: CachedAccountData) => Promise<void>
  clearAllCachedData: () => Promise<void>
}

declare global {
  interface Window {
    electron: ElectronAPI
    lcu: LcuAPI
    store: StoreAPI
  }
}
