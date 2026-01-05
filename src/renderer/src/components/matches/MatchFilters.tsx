import { useState, useRef, useEffect, useMemo } from 'react'
import { getChampionImageUrl, CHAMPION_MAP } from '../../data/champions'
import { getChampionsByFrequency, getOpponentsByFrequency, LANES, LANE_DISPLAY } from '../../lib/filterUtils'
import type { MatchHistoryGame } from '../../../../preload/index.d'

export interface FilterState {
  championId: number | null
  lane: string | null
  opponentChampionId: number | null
  showReviewedOnly: boolean
}

interface MatchFiltersProps {
  filters: FilterState
  onFilterChange: (filters: FilterState) => void
  matches: MatchHistoryGame[]
  onRefetch?: () => void
}

export function MatchFilters({ filters, onFilterChange, matches, onRefetch }: MatchFiltersProps) {
  const [championDropdownOpen, setChampionDropdownOpen] = useState(false)
  const [opponentDropdownOpen, setOpponentDropdownOpen] = useState(false)
  const [championSearch, setChampionSearch] = useState('')
  const [opponentSearch, setOpponentSearch] = useState('')

  const championDropdownRef = useRef<HTMLDivElement>(null)
  const opponentDropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (championDropdownRef.current && !championDropdownRef.current.contains(event.target as Node)) {
        setChampionDropdownOpen(false)
        setChampionSearch('')
      }
      if (opponentDropdownRef.current && !opponentDropdownRef.current.contains(event.target as Node)) {
        setOpponentDropdownOpen(false)
        setOpponentSearch('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Filter matches based on current filters for interdependent dropdowns
  const matchesForChampionDropdown = useMemo(() => {
    return matches.filter(m => {
      // Apply lane filter
      if (filters.lane && m.lane !== filters.lane) return false
      // Apply opponent filter
      if (filters.opponentChampionId) {
        const currentPlayerTeam = m.participants.find(p => p.championId === m.championId)?.teamId
        if (!currentPlayerTeam) return false
        const laneOpponent = m.participants.find(p => p.teamId !== currentPlayerTeam && p.lane === m.lane)
        if (!laneOpponent || laneOpponent.championId !== filters.opponentChampionId) return false
      }
      return true
    })
  }, [matches, filters.lane, filters.opponentChampionId])

  const matchesForOpponentDropdown = useMemo(() => {
    return matches.filter(m => {
      // Apply lane filter
      if (filters.lane && m.lane !== filters.lane) return false
      // Apply champion filter
      if (filters.championId && m.championId !== filters.championId) return false
      return true
    })
  }, [matches, filters.lane, filters.championId])

  // Get champions sorted by frequency (filtered by lane + opponent)
  const championOptions = useMemo(() => {
    const byFreq = getChampionsByFrequency(matchesForChampionDropdown)
    return byFreq.map(({ championId, count }) => ({
      championId,
      name: CHAMPION_MAP[championId] || `Champion ${championId}`,
      count
    }))
  }, [matchesForChampionDropdown])

  // Get opponents sorted by frequency (filtered by lane + champion)
  const opponentOptions = useMemo(() => {
    const byFreq = getOpponentsByFrequency(matchesForOpponentDropdown, filters.lane)
    return byFreq.map(({ championId, count }) => ({
      championId,
      name: CHAMPION_MAP[championId] || `Champion ${championId}`,
      count
    }))
  }, [matchesForOpponentDropdown, filters.lane])

  // Filter champion options by search
  const filteredChampions = championOptions.filter(c =>
    c.name.toLowerCase().includes(championSearch.toLowerCase())
  )

  // Filter opponent options by search
  const filteredOpponents = opponentOptions.filter(c =>
    c.name.toLowerCase().includes(opponentSearch.toLowerCase())
  )

  const selectedChampion = filters.championId ? CHAMPION_MAP[filters.championId] : null
  const selectedOpponent = filters.opponentChampionId ? CHAMPION_MAP[filters.opponentChampionId] : null

  const hasActiveFilters = filters.championId || filters.lane || filters.opponentChampionId || filters.showReviewedOnly

  const clearFilters = () => {
    onFilterChange({ championId: null, lane: null, opponentChampionId: null, showReviewedOnly: false })
  }

  return (
    <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-card/50">
      {/* Champion Filter */}
      <div className="relative" ref={championDropdownRef}>
        <button
          onClick={() => setChampionDropdownOpen(!championDropdownOpen)}
          className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded border transition-colors ${
            filters.championId
              ? 'border-primary/50 bg-primary/10 text-primary'
              : 'border-border bg-card hover:bg-secondary'
          }`}
        >
          {filters.championId ? (
            <>
              <img
                src={getChampionImageUrl(filters.championId)}
                alt=""
                className="w-5 h-5 rounded"
              />
              <span>{selectedChampion}</span>
            </>
          ) : (
            <span className="text-muted-foreground">Champion</span>
          )}
          <svg className="w-3 h-3 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {championDropdownOpen && (
          <div className="absolute top-full left-0 mt-1 w-56 bg-card border border-border rounded shadow-lg z-50">
            <div className="p-2 border-b border-border">
              <input
                type="text"
                value={championSearch}
                onChange={(e) => setChampionSearch(e.target.value)}
                placeholder="Search champion..."
                className="w-full px-2 py-1 text-sm bg-secondary/50 border border-border rounded focus:outline-none focus:ring-1 focus:ring-primary"
                autoFocus
              />
            </div>
            <div className="max-h-60 overflow-auto">
              {filters.championId && (
                <button
                  onClick={() => {
                    onFilterChange({ ...filters, championId: null })
                    setChampionDropdownOpen(false)
                  }}
                  className="w-full px-3 py-2 text-sm text-left hover:bg-secondary flex items-center gap-2 text-muted-foreground"
                >
                  Clear selection
                </button>
              )}
              {filteredChampions.map(({ championId, name, count }) => (
                <button
                  key={championId}
                  onClick={() => {
                    onFilterChange({ ...filters, championId })
                    setChampionDropdownOpen(false)
                    setChampionSearch('')
                  }}
                  className={`w-full px-3 py-2 text-sm text-left hover:bg-secondary flex items-center gap-2 ${
                    filters.championId === championId ? 'bg-primary/10' : ''
                  }`}
                >
                  <img
                    src={getChampionImageUrl(championId)}
                    alt=""
                    className="w-6 h-6 rounded"
                  />
                  <span className="flex-1">{name}</span>
                  <span className="text-xs text-muted-foreground">({count})</span>
                </button>
              ))}
              {filteredChampions.length === 0 && (
                <div className="px-3 py-2 text-sm text-muted-foreground">No champions found</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Lane Filter Buttons */}
      <div className="flex items-center gap-1">
        {LANES.map((lane) => (
          <button
            key={lane}
            onClick={() => onFilterChange({
              ...filters,
              lane: filters.lane === lane ? null : lane
            })}
            className={`px-2 py-1.5 text-xs font-medium rounded border transition-colors ${
              filters.lane === lane
                ? 'border-primary/50 bg-primary/10 text-primary'
                : 'border-border bg-card hover:bg-secondary text-muted-foreground'
            }`}
          >
            {LANE_DISPLAY[lane]}
          </button>
        ))}
      </div>

      {/* Opponent Filter */}
      <div className="relative" ref={opponentDropdownRef}>
        <button
          onClick={() => setOpponentDropdownOpen(!opponentDropdownOpen)}
          className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded border transition-colors ${
            filters.opponentChampionId
              ? 'border-primary/50 bg-primary/10 text-primary'
              : 'border-border bg-card hover:bg-secondary'
          }`}
        >
          {filters.opponentChampionId ? (
            <>
              <span className="text-muted-foreground">vs</span>
              <img
                src={getChampionImageUrl(filters.opponentChampionId)}
                alt=""
                className="w-5 h-5 rounded"
              />
              <span>{selectedOpponent}</span>
            </>
          ) : (
            <span className="text-muted-foreground">vs Opponent</span>
          )}
          <svg className="w-3 h-3 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {opponentDropdownOpen && (
          <div className="absolute top-full left-0 mt-1 w-56 bg-card border border-border rounded shadow-lg z-50">
            <div className="p-2 border-b border-border">
              <input
                type="text"
                value={opponentSearch}
                onChange={(e) => setOpponentSearch(e.target.value)}
                placeholder="Search opponent..."
                className="w-full px-2 py-1 text-sm bg-secondary/50 border border-border rounded focus:outline-none focus:ring-1 focus:ring-primary"
                autoFocus
              />
            </div>
            <div className="max-h-60 overflow-auto">
              {filters.opponentChampionId && (
                <button
                  onClick={() => {
                    onFilterChange({ ...filters, opponentChampionId: null })
                    setOpponentDropdownOpen(false)
                  }}
                  className="w-full px-3 py-2 text-sm text-left hover:bg-secondary flex items-center gap-2 text-muted-foreground"
                >
                  Clear selection
                </button>
              )}
              {filteredOpponents.map(({ championId, name, count }) => (
                <button
                  key={championId}
                  onClick={() => {
                    onFilterChange({ ...filters, opponentChampionId: championId })
                    setOpponentDropdownOpen(false)
                    setOpponentSearch('')
                  }}
                  className={`w-full px-3 py-2 text-sm text-left hover:bg-secondary flex items-center gap-2 ${
                    filters.opponentChampionId === championId ? 'bg-primary/10' : ''
                  }`}
                >
                  <img
                    src={getChampionImageUrl(championId)}
                    alt=""
                    className="w-6 h-6 rounded"
                  />
                  <span className="flex-1">{name}</span>
                  <span className="text-xs text-muted-foreground">({count})</span>
                </button>
              ))}
              {filteredOpponents.length === 0 && (
                <div className="px-3 py-2 text-sm text-muted-foreground">No opponents found</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Reviewed Toggle */}
      <button
        onClick={() => onFilterChange({ ...filters, showReviewedOnly: !filters.showReviewedOnly })}
        className={`px-3 py-1.5 text-sm rounded border transition-colors ${
          filters.showReviewedOnly
            ? 'border-green-500/50 bg-green-500/10 text-green-400'
            : 'border-border bg-card hover:bg-secondary text-muted-foreground'
        }`}
      >
        Reviewed
      </button>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <button
          onClick={clearFilters}
          className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Clear
        </button>
      )}

      {/* Refetch Button */}
      {onRefetch && (
        <button
          onClick={onRefetch}
          className="ml-auto px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          title="Clear cache and refetch matches"
        >
          Refetch
        </button>
      )}
    </div>
  )
}
