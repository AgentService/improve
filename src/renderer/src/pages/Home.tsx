import { useState, useEffect, useCallback, useMemo } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { Sidebar } from '../components/layout/Sidebar'
import { TerminalPanel } from '../components/layout/TerminalPanel'
import { MatchWithMeta, MatchTag } from '../components/matches/MatchCard'
import { MatchRow } from '../components/matches/MatchRow'
import { MatchDetail } from '../components/matches/MatchDetail'
import { MatchAccordionItem } from '../components/matches/MatchAccordionItem'
import { MatchFilters, FilterState } from '../components/matches/MatchFilters'
import { Pagination } from '../components/ui/Pagination'
import { logger, logChanges } from '../lib/logger'
import type { SummonerInfo, RankedInfo, MatchHistoryGame } from '../../../preload/index.d'

// Toggle between 'accordion' and 'split' layout
const LAYOUT_MODE: 'accordion' | 'split' = 'accordion'
const PAGE_SIZE = 20
const RANKED_SOLO_QUEUE_ID = 420

export default function Home() {
  const [summoner, setSummoner] = useState<SummonerInfo | null>(null)
  const [ranked, setRanked] = useState<RankedInfo[]>([])
  const [matches, setMatches] = useState<MatchWithMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMatch, setSelectedMatch] = useState<MatchWithMeta | null>(null)

  // Track which account is connected vs which we're viewing
  const [connectedPuuid, setConnectedPuuid] = useState<string | null>(null)
  const [viewingPuuid, setViewingPuuid] = useState<string | null>(null)

  // Filter and pagination state
  const [filters, setFilters] = useState<FilterState>({
    championId: null,
    lane: null,
    opponentChampionId: null,
    showReviewedOnly: false
  })
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchLiveData()

    // Listen for account switches in real-time
    window.lcu.onSummonerChange((newSummoner) => {
      logger.info(`Account switched to ${newSummoner.gameName || newSummoner.displayName}`)
      fetchLiveData()
    })

    // Listen for gameflow events to refresh data
    window.lcu.onGameflowEvent(({ phase }) => {
      logger.info(`Game event: ${phase}`)
      fetchLiveData()
    })

    return () => {
      window.lcu.removeAllListeners()
    }
  }, [])

  // Compute filtered matches (Ranked Solo only + user filters)
  const filteredMatches = useMemo(() => {
    const result = matches.filter(m => {
      // Only Ranked Solo games
      if (m.queueId !== RANKED_SOLO_QUEUE_ID) return false

      // Reviewed with notes filter
      if (filters.showReviewedOnly) {
        if (!m.reviewed || !m.notes?.trim()) return false
      }

      // Champion filter
      if (filters.championId && m.championId !== filters.championId) return false

      // Lane filter
      if (filters.lane && m.lane !== filters.lane) return false

      // Opponent filter (find enemy in same lane)
      if (filters.opponentChampionId) {
        const currentPlayerTeam = m.participants.find(p => p.championId === m.championId)?.teamId
        if (!currentPlayerTeam) return false

        const laneOpponent = m.participants.find(p =>
          p.teamId !== currentPlayerTeam && p.lane === m.lane
        )
        if (!laneOpponent || laneOpponent.championId !== filters.opponentChampionId) return false
      }

      return true
    })

    return result
  }, [matches, filters])

  // Compute paginated matches
  const paginatedMatches = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filteredMatches.slice(start, start + PAGE_SIZE)
  }, [filteredMatches, page])

  const totalPages = Math.ceil(filteredMatches.length / PAGE_SIZE)

  // Reset page when filters change
  useEffect(() => {
    setPage(1)
  }, [filters])

  // Auto-select first match when paginated matches load and none selected
  useEffect(() => {
    if (paginatedMatches.length > 0 && !selectedMatch) {
      setSelectedMatch(paginatedMatches[0])
    }
  }, [paginatedMatches])

  // Load cached data when LCU is unavailable
  const loadCachedData = async () => {
    // Try to load the most recently used account from cache
    const accounts = await window.store.getAccounts()
    if (accounts.length === 0) {
      logger.info('No cached accounts available')
      setLoading(false)
      return
    }

    // Sort by lastUsed, get most recent
    const sortedAccounts = accounts.sort((a, b) => b.lastUsed - a.lastUsed)
    const lastAccount = sortedAccounts[0]

    const cached = await window.store.getCachedAccountData(lastAccount.puuid)
    // Check if cached data exists and has required fields (items, perks, lane)
    const hasRequiredFields = cached?.matches?.[0]?.items !== undefined &&
      cached?.matches?.[0]?.perk0 !== undefined &&
      cached?.matches?.[0]?.lane !== undefined
    if (!cached || !hasRequiredFields) {
      logger.info('No cached data or outdated cache format (missing lane data)')
      setLoading(false)
      return
    }

    // Load cached data
    setViewingPuuid(lastAccount.puuid)
    setSummoner(cached.summoner)
    setRanked(cached.ranked)

    const savedMeta = await window.store.getAllMatchMeta(lastAccount.puuid)
    const matchesWithMeta: MatchWithMeta[] = cached.matches.map((m) => {
      const saved = savedMeta[m.gameId]
      return {
        ...m,
        reviewed: saved?.reviewed ?? false,
        tags: (saved?.tags ?? []) as MatchTag[],
        notes: saved?.notes ?? ''
      }
    })
    setMatches(matchesWithMeta)

    const lastUpdatedStr = new Date(cached.lastUpdated).toLocaleTimeString()
    logger.info(`Loaded cached data for ${cached.summoner.gameName} (from ${lastUpdatedStr})`)
    setLoading(false)
  }

  // Fetch live data from LCU and cache it
  const fetchLiveData = async () => {
    logger.info('Connecting to League Client...')
    try {
      // Try to connect first
      const connected = await window.lcu.connect()
      if (!connected) {
        logger.info('League Client not available')
        await loadCachedData()
        return
      }

      logger.info('Fetching summoner data...')
      const [summonerData, rankedData, freshMatches] = await Promise.all([
        window.lcu.getSummoner(),
        window.lcu.getRankedStats(),
        window.lcu.getMatchHistory(30)
      ])

      // Check if we got valid data
      const hasValidData = summonerData &&
        typeof summonerData.puuid === 'string' &&
        summonerData.puuid.length > 0

      if (!hasValidData) {
        logger.warning('No valid summoner data from LCU')
        await loadCachedData()
        return
      }

      // Update connected and viewing puuid
      setConnectedPuuid(summonerData.puuid)
      setViewingPuuid(summonerData.puuid)

      setSummoner(summonerData)
      setRanked(rankedData)

      // Load saved metadata and existing cache for this summoner
      const [savedMeta, existingCache] = await Promise.all([
        window.store.getAllMatchMeta(summonerData.puuid),
        window.store.getCachedAccountData(summonerData.puuid)
      ])

      // Merge ALL matches (fresh + cached, dedupe by gameId - fresh takes priority)
      // Only include cached matches that have lane data (filter out old format)
      const cachedMatches = (existingCache?.matches || []).filter(
        (m: MatchHistoryGame) => m.lane !== undefined && m.lane !== ''
      )
      const freshIds = new Set((freshMatches || []).map((m: MatchHistoryGame) => m.gameId))
      const oldMatches = cachedMatches.filter((m: MatchHistoryGame) => !freshIds.has(m.gameId))
      const mergedMatches = [...(freshMatches || []), ...oldMatches]

      // Sort by gameCreation (newest first)
      mergedMatches.sort((a: MatchHistoryGame, b: MatchHistoryGame) => b.gameCreation - a.gameCreation)

      // Merge match data with saved metadata
      const matchesWithMeta: MatchWithMeta[] = mergedMatches.map((m: MatchHistoryGame) => {
        const saved = savedMeta[m.gameId]
        return {
          ...m,
          reviewed: saved?.reviewed ?? false,
          tags: (saved?.tags ?? []) as MatchTag[],
          notes: saved?.notes ?? ''
        }
      })
      setMatches(matchesWithMeta)

      // Cache the merged data for offline viewing
      await window.store.setCachedAccountData(summonerData.puuid, {
        summoner: summonerData,
        ranked: rankedData,
        matches: mergedMatches,
        lastUpdated: Date.now()
      })

      const reviewedCount = Object.values(savedMeta).filter(m => m.reviewed).length
      const notesCount = Object.values(savedMeta).filter(m => m.notes?.trim()).length
      const parts: string[] = []
      if (reviewedCount > 0) parts.push(`${reviewedCount} reviewed`)
      if (notesCount > 0) parts.push(`${notesCount} with notes`)
      logger.success(
        `Loaded ${summonerData.gameName || summonerData.displayName} with ${matchesWithMeta.length} matches` +
          (parts.length > 0 ? ` (${parts.join(', ')})` : '')
      )
    } catch (err) {
      logger.warning('LCU unavailable')
      await loadCachedData()
    } finally {
      setLoading(false)
    }
  }

  // Force refetch: clear cache and fetch fresh data
  const forceRefetch = async () => {
    logger.info('Clearing cache and refetching...')
    await window.store.clearAllCachedData()
    setMatches([])
    setSelectedMatch(null)
    await fetchLiveData()
  }

  // Switch to viewing a different account's cached data
  const switchToAccount = useCallback(async (puuid: string) => {
    if (puuid === viewingPuuid) return

    const cached = await window.store.getCachedAccountData(puuid)
    if (!cached) {
      logger.warning('No cached data for this account')
      return
    }

    setSummoner(cached.summoner)
    setRanked(cached.ranked)
    setViewingPuuid(puuid)

    // Load saved metadata for this account
    const savedMeta = await window.store.getAllMatchMeta(puuid)

    // Merge cached matches with saved metadata
    const matchesWithMeta: MatchWithMeta[] = cached.matches.map((m) => {
      const saved = savedMeta[m.gameId]
      return {
        ...m,
        reviewed: saved?.reviewed ?? false,
        tags: (saved?.tags ?? []) as MatchTag[],
        notes: saved?.notes ?? ''
      }
    })
    setMatches(matchesWithMeta)

    const lastUpdatedStr = new Date(cached.lastUpdated).toLocaleTimeString()
    logger.info(`Viewing cached data for ${cached.summoner.gameName} (last updated: ${lastUpdatedStr})`)
  }, [viewingPuuid])

  const handleMatchUpdate = async (updatedMatch: MatchWithMeta) => {
    const oldMatch = matches.find((m) => m.gameId === updatedMatch.gameId)

    setMatches((prev) =>
      prev.map((m) => (m.gameId === updatedMatch.gameId ? updatedMatch : m))
    )

    // Persist to store using the account we're viewing (not necessarily connected)
    if (viewingPuuid) {
      await window.store.setMatchMeta(viewingPuuid, updatedMatch.gameId, {
        reviewed: updatedMatch.reviewed,
        tags: updatedMatch.tags,
        notes: updatedMatch.notes || ''
      })
    }

    if (oldMatch) {
      logChanges(oldMatch as unknown as Record<string, unknown>, updatedMatch as unknown as Record<string, unknown>)
    }
  }

  // Get ranked matches for filter dropdown options (show all ranked, not just filtered)
  const rankedMatches = useMemo(() =>
    matches.filter(m => m.queueId === RANKED_SOLO_QUEUE_ID),
    [matches]
  )

  return (
    <AppLayout
      sidebar={
        <Sidebar
          summoner={summoner}
          ranked={ranked}
          connectedPuuid={connectedPuuid}
          viewingPuuid={viewingPuuid}
          onSwitchAccount={switchToAccount}
        />
      }
      terminal={<TerminalPanel />}
    >
      {loading ? (
        <div className="flex items-center justify-center h-full">
          <p className="text-muted-foreground">Loading data...</p>
        </div>
      ) : LAYOUT_MODE === 'accordion' ? (
        /* Accordion Layout */
        <div className="flex flex-col h-full">
          {/* Filter Bar */}
          <MatchFilters
            filters={filters}
            onFilterChange={setFilters}
            matches={rankedMatches}
            onRefetch={forceRefetch}
          />

          <div className="flex-1 overflow-auto">
            {paginatedMatches.length > 0 ? (
              paginatedMatches.map((match) => (
                <MatchAccordionItem
                  key={match.gameId}
                  match={match}
                  defaultExpanded={match.reviewed}
                  onUpdate={handleMatchUpdate}
                />
              ))
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                {filteredMatches.length === 0 && matches.length > 0
                  ? 'No matches match your filters'
                  : 'No matches found'}
              </div>
            )}
          </div>

          {/* Pagination */}
          {filteredMatches.length > PAGE_SIZE && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={filteredMatches.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          )}
        </div>
      ) : (
        /* Split Layout */
        <div className="flex h-full">
          {/* Left: Match List */}
          <div className="w-[420px] border-r border-border flex flex-col flex-shrink-0">
            {/* Filter Bar */}
            <MatchFilters
              filters={filters}
              onFilterChange={setFilters}
              matches={rankedMatches}
              onRefetch={forceRefetch}
            />

            <div className="flex-1 overflow-auto">
              {paginatedMatches.length > 0 ? (
                <div className="divide-y divide-border">
                  {paginatedMatches.map((match) => (
                    <MatchRow
                      key={match.gameId}
                      match={match}
                      isSelected={selectedMatch?.gameId === match.gameId}
                      onClick={() => setSelectedMatch(match)}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  {filteredMatches.length === 0 && matches.length > 0
                    ? 'No matches match your filters'
                    : 'No matches found'}
                </div>
              )}
            </div>

            {/* Pagination */}
            {filteredMatches.length > PAGE_SIZE && (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={filteredMatches.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            )}
          </div>

          {/* Right: Detail Panel */}
          <div className="flex-1 overflow-auto">
            {selectedMatch ? (
              <MatchDetail
                match={selectedMatch}
                onUpdate={handleMatchUpdate}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <div className="text-center">
                  <svg className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <p>Select a match to view details</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AppLayout>
  )
}
