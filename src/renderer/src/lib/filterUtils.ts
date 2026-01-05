import type { MatchHistoryGame } from '../../../preload/index.d'

export interface ChampionFrequency {
  championId: number
  count: number
}

export interface OpponentFrequency {
  championId: number
  count: number
}

// Get champions sorted by play frequency (most played first)
export function getChampionsByFrequency(matches: MatchHistoryGame[]): ChampionFrequency[] {
  const counts = new Map<number, number>()

  matches.forEach(m => {
    counts.set(m.championId, (counts.get(m.championId) || 0) + 1)
  })

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([championId, count]) => ({ championId, count }))
}

// Get lane opponents sorted by matchup frequency (most faced first)
// Only counts the enemy champion in the same lane as the player
// Optionally filter by lane to only consider matches in that lane
export function getOpponentsByFrequency(
  matches: MatchHistoryGame[],
  filterLane?: string | null
): OpponentFrequency[] {
  const counts = new Map<number, number>()

  matches.forEach(m => {
    // Skip if no lane data for this match
    if (!m.lane) return

    // If lane filter is set, only consider matches in that lane
    if (filterLane && m.lane !== filterLane) return

    // Find the current player's team
    const currentPlayerTeam = m.participants.find(p => p.championId === m.championId)?.teamId
    if (!currentPlayerTeam) return

    // Get opponents (different team)
    const opponents = m.participants.filter(p => p.teamId !== currentPlayerTeam)

    // Find the lane opponent (enemy in the same lane as the player)
    const laneOpponent = opponents.find(p => p.lane === m.lane)
    if (laneOpponent) {
      counts.set(laneOpponent.championId, (counts.get(laneOpponent.championId) || 0) + 1)
    }
  })

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([championId, count]) => ({ championId, count }))
}

// Lane constants in fixed order
export const LANES = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as const
export type Lane = typeof LANES[number]

// Lane display names
export const LANE_DISPLAY: Record<string, string> = {
  TOP: 'Top',
  JUNGLE: 'Jg',
  MIDDLE: 'Mid',
  BOTTOM: 'Bot',
  UTILITY: 'Sup'
}
