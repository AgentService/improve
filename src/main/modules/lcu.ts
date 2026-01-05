import { authenticate, createHttp1Request, createWebSocketConnection, Credentials } from 'league-connect'
import type { LeagueWebSocket } from 'league-connect'

// Disable TLS certificate validation for League Client's expired/self-signed certs
// This is safe because we only connect to localhost (127.0.0.1)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

let credentials: Credentials | null = null
let ws: LeagueWebSocket | null = null
let currentPuuid: string | null = null
let isClientConnected = false
let reconnectTimeout: NodeJS.Timeout | null = null
let isReconnecting = false // Flag to suppress disconnect/reconnect spam

// Callbacks for events
let summonerChangeCallback: ((summoner: SummonerInfo) => void) | null = null
let connectionStatusCallback: ((connected: boolean) => void) | null = null
let gameflowCallback: ((phase: string) => void) | null = null

// Register callback for summoner changes
export function onSummonerChange(callback: (summoner: SummonerInfo) => void): void {
  summonerChangeCallback = callback
}

// Register callback for connection status changes
export function onConnectionStatusChange(callback: (connected: boolean) => void): void {
  connectionStatusCallback = callback
}

// Register callback for gameflow events (Lobby, GameStart, EndOfGame)
export function onGameflowEvent(callback: (phase: string) => void): void {
  gameflowCallback = callback
}

// Get current connection status
export function getConnectionStatus(): boolean {
  return isClientConnected
}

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
  // Additional stats
  totalMinionsKilled: number
  neutralMinionsKilled: number
  spell1Id: number
  spell2Id: number
  perk0: number // Primary keystone
  perkSubStyle: number // Secondary tree
  items: number[] // item0-item6
  lane: string // Current player's lane: TOP, JUNGLE, MIDDLE, BOTTOM, UTILITY
  participants: Participant[]
}

export interface Participant {
  championId: number
  summonerName: string
  teamId: number
  lane: string // TOP, JUNGLE, MIDDLE, BOTTOM, UTILITY
}

// Setup WebSocket with event subscriptions
async function setupWebSocket(): Promise<void> {
  if (ws) {
    ws.close()
    ws = null
  }

  ws = await createWebSocketConnection({
    authenticationOptions: { awaitConnection: true }
  })

  // Listen for WebSocket errors
  ws.on('error', (err) => {
    console.log('[WS] WebSocket error:', err)
  })

  // Listen for WebSocket close to handle reconnection
  ws.on('close', (code, reason) => {
    console.log(`[WS] WebSocket closed: code=${code}, reason=${reason}`)
    ws = null

    // Only notify disconnect if we're not already reconnecting
    if (!isReconnecting) {
      isClientConnected = false
      connectionStatusCallback?.(false)
    }

    // Try to reconnect after 5 seconds
    if (reconnectTimeout) clearTimeout(reconnectTimeout)
    isReconnecting = true
    reconnectTimeout = setTimeout(async () => {
      try {
        credentials = await authenticate({ awaitConnection: true, pollInterval: 2500 })
        await setupWebSocket()
        isClientConnected = true
        isReconnecting = false

        // Check if account changed
        const newSummoner = await getCurrentSummoner()
        if (newSummoner && newSummoner.puuid !== currentPuuid) {
          currentPuuid = newSummoner.puuid
          summonerChangeCallback?.(newSummoner)
        }
      } catch {
        isReconnecting = false
        // Reconnection failed, will retry on next close event
      }
    }, 5000)
  })

  // Subscribe to summoner changes
  ws.subscribe('/lol-summoner/v1/current-summoner', (data: SummonerInfo | null) => {
    if (data?.puuid && data.puuid !== currentPuuid) {
      currentPuuid = data.puuid
      summonerChangeCallback?.(data)
    }
  })

  // Subscribe to gameflow events
  ws.subscribe('/lol-gameflow/v1/gameflow-phase', (phase: string | null) => {
    if (phase && ['Lobby', 'GameStart', 'EndOfGame'].includes(phase)) {
      gameflowCallback?.(phase)
    }
  })
}

export async function connectToClient(): Promise<boolean> {
  try {
    credentials = await authenticate({
      awaitConnection: true,
      pollInterval: 2500
    })

    // Get initial summoner to track PUUID
    const initialSummoner = await getCurrentSummoner()
    if (initialSummoner) {
      currentPuuid = initialSummoner.puuid
    }

    // Setup WebSocket for real-time events
    await setupWebSocket()

    isClientConnected = true
    connectionStatusCallback?.(true)

    return true
  } catch {
    credentials = null
    return false
  }
}

export function isConnected(): boolean {
  return credentials !== null
}

async function lcuRequest<T>(method: string, endpoint: string): Promise<T | null> {
  if (!credentials) {
    throw new Error('Not connected to League Client')
  }

  try {
    const response = await createHttp1Request(
      { method: method as 'GET' | 'POST' | 'PUT' | 'DELETE', url: endpoint },
      credentials
    )
    return response.json() as T
  } catch (error) {
    console.error(`LCU request failed: ${endpoint}`, error)
    return null
  }
}

export async function getCurrentSummoner(): Promise<SummonerInfo | null> {
  return lcuRequest<SummonerInfo>('GET', '/lol-summoner/v1/current-summoner')
}

export async function getRankedStats(): Promise<RankedInfo[]> {
  const data = await lcuRequest<{ queues: RankedInfo[] }>(
    'GET',
    '/lol-ranked/v1/current-ranked-stats'
  )
  return data?.queues ?? []
}

// Position by participant index (LCU returns participants in role order)
const POSITION_BY_INDEX = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY']

// Get position from participant index (most reliable method)
// LCU returns participants sorted by role: Top(0), Jungle(1), Mid(2), Bot(3), Support(4)
function getPositionFromIndex(index: number): string {
  return POSITION_BY_INDEX[index] || ''
}

// Fetch detailed match info with all 10 participants
async function getMatchDetails(gameId: number): Promise<{
  participantIdentities: Array<{ participantId: number; player: { summonerName: string; gameName?: string } }>
  participants: Array<{
    participantId: number
    championId: number
    teamId: number
    spell1Id: number
    spell2Id: number
    stats: { win: boolean }
    timeline: { lane: string; role: string }
  }>
} | null> {
  return lcuRequest('GET', `/lol-match-history/v1/games/${gameId}`)
}

export async function getMatchHistory(count: number = 30): Promise<MatchHistoryGame[]> {
  const summoner = await getCurrentSummoner()
  if (!summoner) return []

  // Get match list (only has current player data)
  const data = await lcuRequest<{ games: { games: Array<{
    gameId: number
    gameCreation: number
    gameDuration: number
    queueId: number
    participants: Array<{
      participantId: number
      championId: number
      teamId: number
      spell1Id: number
      spell2Id: number
      stats: {
        win: boolean
        kills: number
        deaths: number
        assists: number
        totalMinionsKilled: number
        neutralMinionsKilled: number
        perk0: number
        perkSubStyle: number
        item0: number
        item1: number
        item2: number
        item3: number
        item4: number
        item5: number
        item6: number
      }
    }>
  }> } }>(
    'GET',
    `/lol-match-history/v1/products/lol/${summoner.puuid}/matches?begIndex=0&endIndex=${count}`
  )

  if (!data?.games?.games) return []

  // Fetch detailed match data for each game (to get all 10 participants)
  const matchesWithDetails = await Promise.all(
    data.games.games.map(async (game) => {
      const currentPlayer = game.participants?.[0]

      // Try to get detailed match info for all 10 participants
      let participants: Participant[] = []
      let currentPlayerLane = ''

      try {
        const details = await getMatchDetails(game.gameId)
        if (details && details.participants && details.participants.length > 1) {
          const identityMap = new Map(
            details.participantIdentities?.map(pi => [pi.participantId, pi.player]) || []
          )

          participants = details.participants.map((p, index) => {
            const player = identityMap.get(p.participantId)
            // Use index within team to determine position (0-4 for each team)
            // LCU returns participants in role order: Top, Jungle, Mid, Bot, Support
            const teamIndex = index % 5
            const position = getPositionFromIndex(teamIndex)

            // Find current player's lane by matching championId
            if (p.championId === currentPlayer?.championId) {
              currentPlayerLane = position
            }

            return {
              championId: p.championId,
              summonerName: player?.gameName || player?.summonerName || `Player ${p.participantId}`,
              teamId: p.teamId,
              lane: position
            }
          })
        }
      } catch {
        // Fallback to empty participants on error
      }

      const stats = currentPlayer?.stats
      return {
        gameId: game.gameId,
        gameCreation: game.gameCreation,
        gameDuration: game.gameDuration,
        queueId: game.queueId,
        championId: currentPlayer?.championId ?? 0,
        win: stats?.win ?? false,
        kills: stats?.kills ?? 0,
        deaths: stats?.deaths ?? 0,
        assists: stats?.assists ?? 0,
        totalMinionsKilled: stats?.totalMinionsKilled ?? 0,
        neutralMinionsKilled: stats?.neutralMinionsKilled ?? 0,
        spell1Id: currentPlayer?.spell1Id ?? 0,
        spell2Id: currentPlayer?.spell2Id ?? 0,
        perk0: stats?.perk0 ?? 0,
        perkSubStyle: stats?.perkSubStyle ?? 0,
        items: [
          stats?.item0 ?? 0,
          stats?.item1 ?? 0,
          stats?.item2 ?? 0,
          stats?.item3 ?? 0,
          stats?.item4 ?? 0,
          stats?.item5 ?? 0,
          stats?.item6 ?? 0
        ],
        lane: currentPlayerLane,
        participants
      }
    })
  )

  return matchesWithDetails
}

export function disconnect(): void {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout)
    reconnectTimeout = null
  }
  if (ws) {
    ws.close()
    ws = null
  }
  credentials = null
  currentPuuid = null
  isClientConnected = false
}
