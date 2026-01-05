import { useState, useEffect, useRef } from 'react'
import type { MatchWithMeta, MatchTag } from './MatchCard'
import { getChampionImageUrl, getItemImageUrl, getSpellImageUrl, getKeystoneImageUrl, getRuneTreeImageUrl } from '../../data/champions'

interface MatchAccordionItemProps {
  match: MatchWithMeta
  defaultExpanded: boolean
  onUpdate: (match: MatchWithMeta) => void
}

const ALL_TAGS: { id: MatchTag; label: string; className: string }[] = [
  { id: 'fed', label: 'Fed', className: 'bg-green-500/20 text-green-400 border-green-500/30' },
  { id: 'carried', label: 'Carried', className: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  { id: 'bad-draft', label: 'Bad Draft', className: 'bg-orange-500/20 text-orange-400 border-orange-500/30' },
  { id: 'tilted', label: 'Tilted', className: 'bg-red-500/20 text-red-400 border-red-500/30' },
  { id: 'good-macro', label: 'Good Macro', className: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
  { id: 'bad-cs', label: 'Bad CS', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  { id: 'team-diff', label: 'Team Diff', className: 'bg-gray-500/20 text-gray-400 border-gray-500/30' },
  { id: 'outplayed', label: 'Outplayed', className: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' }
]

export function MatchAccordionItem({ match, defaultExpanded, onUpdate }: MatchAccordionItemProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [notes, setNotes] = useState(match.notes || '')
  const [tags, setTags] = useState<MatchTag[]>(match.tags)
  const [saving, setSaving] = useState(false)
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
    setNotes(match.notes || '')
    setTags(match.tags)
    isFirstRender.current = true
  }, [match.gameId])

  // Auto-save with debounce - auto-mark as reviewed when notes or tags change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    setSaving(true)
    saveTimeoutRef.current = setTimeout(() => {
      // Auto-mark as reviewed when any change is made
      const hasChanges = notes.trim() !== '' || tags.length > 0
      onUpdate({ ...match, notes, tags, reviewed: hasChanges || match.reviewed })
      setSaving(false)
    }, 500)

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [notes, tags])

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatTimeAgo = (timestamp: number) => {
    // Handle if timestamp is in seconds instead of milliseconds
    const ts = timestamp < 10000000000 ? timestamp * 1000 : timestamp
    const diff = Date.now() - ts
    const mins = Math.floor(diff / (1000 * 60))
    const hours = Math.floor(mins / 60)
    const days = Math.floor(hours / 24)
    const weeks = Math.floor(days / 7)
    const years = Math.floor(days / 365)

    if (mins < 5) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    if (hours === 1) return '1 hour ago'
    if (hours < 24) return `${hours} hours ago`
    if (days === 1) return 'Yesterday'
    if (days < 7) return `${days} days ago`
    if (weeks === 1) return 'Last week'
    if (days < 30) return `${weeks} weeks ago`
    if (years >= 2) return `${years} years ago`
    if (years === 1) return 'Last year'
    return `${Math.floor(days / 30)} months ago`
  }

  const toggleTag = (tagId: MatchTag) => {
    setTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    )
  }

  const kda = match.deaths === 0
    ? ((match.kills + match.assists) * 1.0).toFixed(1)
    : ((match.kills + match.assists) / match.deaths).toFixed(1)

  // Calculate CS/min
  const totalCs = (match.totalMinionsKilled || 0) + (match.neutralMinionsKilled || 0)
  const minutes = match.gameDuration / 60
  const csPerMin = minutes > 0 ? (totalCs / minutes).toFixed(1) : '0.0'

  // Get participants by team
  const team100 = match.participants?.filter(p => p.teamId === 100) || []
  const team200 = match.participants?.filter(p => p.teamId === 200) || []

  // Filter out empty item slots
  const items = match.items?.filter(id => id && id > 0) || []

  return (
    <div
      className={`border-b border-border transition-all ${
        match.win ? 'bg-green-500/5' : 'bg-red-500/5'
      } ${expanded ? 'py-2' : ''}`}
    >
      <div className="flex items-stretch gap-0">
        {/* Left section - clickable */}
        <div
          onClick={() => setExpanded(!expanded)}
          className={`flex items-center gap-3 px-4 py-2 cursor-pointer hover:bg-white/5 transition-all flex-shrink-0 ${
            expanded ? 'border-r border-border/50' : ''
          }`}
        >
          {/* Win/Loss bar */}
          <div className={`w-1 self-stretch rounded-full ${match.win ? 'bg-green-500' : 'bg-red-500'}`} />

          {/* Review status */}
          <div className="w-4 flex-shrink-0">
            {match.reviewed ? (
              <div className="w-4 h-4 rounded-full bg-green-500/20 flex items-center justify-center">
                <svg className="w-2.5 h-2.5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            ) : (
              <div className="w-4 h-4 rounded-full border border-muted-foreground/30" />
            )}
          </div>

          {/* Champion icon */}
          <img
            src={getChampionImageUrl(match.championId)}
            alt=""
            className="w-12 h-12 rounded flex-shrink-0"
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />

          {/* Stats block - 2 rows */}
          <div className="flex-shrink-0">
            {/* Row 1: Result • Queue • Duration • Time */}
            <div className="flex items-center gap-1.5 text-xs mb-1">
              <span className={`font-semibold text-sm ${match.win ? 'text-green-400' : 'text-red-400'}`}>
                {match.win ? 'Victory' : 'Defeat'}
              </span>
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">{match.queueId === 420 ? 'Ranked Solo' : match.queueId === 440 ? 'Flex' : 'Normal'}</span>
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">{formatDuration(match.gameDuration)}</span>
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">{formatTimeAgo(match.gameCreation)}</span>
            </div>
            {/* Row 2: KDA group | CS group | Spells | Items */}
            <div className="flex items-center gap-4">
              {/* KDA group - stacked */}
              <div className="w-[60px]">
                <div className="text-sm font-bold">{kda} <span className="text-xs font-normal text-muted-foreground">KDA</span></div>
                <div className="text-xs text-muted-foreground font-mono">{match.kills}/{match.deaths}/{match.assists}</div>
              </div>

              {/* CS group - stacked */}
              <div className="w-[75px]">
                <div className="text-sm font-bold">{csPerMin} <span className="text-xs font-normal text-muted-foreground">CS/m</span></div>
                <div className="text-xs text-muted-foreground">{totalCs} CS</div>
              </div>

              {/* Summoner Spells + Keystones */}
              <div className="flex gap-0.5">
                {/* Spells column */}
                <div className="flex flex-col gap-0.5">
                  {getSpellImageUrl(match.spell1Id) ? (
                    <img src={getSpellImageUrl(match.spell1Id)} alt="" className="w-5 h-5 rounded" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  ) : <div className="w-5 h-5 rounded bg-black/30" />}
                  {getSpellImageUrl(match.spell2Id) ? (
                    <img src={getSpellImageUrl(match.spell2Id)} alt="" className="w-5 h-5 rounded" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  ) : <div className="w-5 h-5 rounded bg-black/30" />}
                </div>
                {/* Runes column */}
                <div className="flex flex-col gap-0.5">
                  {getKeystoneImageUrl(match.perk0) ? (
                    <img src={getKeystoneImageUrl(match.perk0)} alt="" className="w-5 h-5 rounded scale-125" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  ) : <div className="w-5 h-5 rounded bg-black/30" />}
                  {getRuneTreeImageUrl(match.perkSubStyle) ? (
                    <img src={getRuneTreeImageUrl(match.perkSubStyle)} alt="" className="w-5 h-5 rounded" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  ) : <div className="w-5 h-5 rounded bg-black/30" />}
                </div>
              </div>

              {/* Items - 2 rows */}
              <div className="flex flex-col gap-0.5">
                <div className="flex gap-0.5">
                  {[0, 1, 2, 6].map((idx) => {
                    const itemId = match.items?.[idx]
                    return itemId && itemId > 0 ? (
                      <img key={idx} src={getItemImageUrl(itemId)} alt="" className="w-5 h-5 rounded" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                    ) : (
                      <div key={idx} className="w-5 h-5 rounded bg-black/20" />
                    )
                  })}
                </div>
                <div className="flex gap-0.5">
                  {[3, 4, 5].map((idx) => {
                    const itemId = match.items?.[idx]
                    return itemId && itemId > 0 ? (
                      <img key={idx} src={getItemImageUrl(itemId)} alt="" className="w-5 h-5 rounded" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                    ) : (
                      <div key={idx} className="w-5 h-5 rounded bg-black/20" />
                    )
                  })}
                  <div className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>

          {/* Teams */}
          {(team100.length > 0 || team200.length > 0) && (
            <div className="flex gap-3 pl-4 flex-shrink-0">
              {/* Team 1 (Blue) */}
              <div className="flex flex-col justify-center gap-0.5">
                {team100.map((p, i) => {
                  const isCurrentPlayer = p.championId === match.championId
                  return (
                    <div key={i} className="flex items-center gap-1">
                      <img
                        src={getChampionImageUrl(p.championId)}
                        alt=""
                        className="w-4 h-4 rounded"
                        onError={(e) => { e.currentTarget.style.display = 'none' }}
                      />
                      <span className={`text-[11px] truncate w-16 ${isCurrentPlayer ? 'text-primary font-medium' : 'text-muted-foreground'}`}>{p.summonerName}</span>
                    </div>
                  )
                })}
              </div>
              {/* Team 2 (Red) */}
              <div className="flex flex-col justify-center gap-0.5">
                {team200.map((p, i) => {
                  const isCurrentPlayer = p.championId === match.championId
                  return (
                    <div key={i} className="flex items-center gap-1">
                      <img
                        src={getChampionImageUrl(p.championId)}
                        alt=""
                        className="w-4 h-4 rounded"
                        onError={(e) => { e.currentTarget.style.display = 'none' }}
                      />
                      <span className={`text-[11px] truncate w-16 ${isCurrentPlayer ? 'text-primary font-medium' : 'text-muted-foreground'}`}>{p.summonerName}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Expand indicator */}
          <svg
            className={`w-4 h-4 text-muted-foreground transition-transform flex-shrink-0 ml-2 ${expanded ? 'rotate-90' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>

        {/* Right expanded section - tags and notes */}
        {expanded && (
          <div className="flex-1 px-4 flex flex-col gap-2 py-2">
            {/* Tags */}
            <div className="flex items-center gap-2 flex-wrap">
              {ALL_TAGS.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => toggleTag(tag.id)}
                  className={`px-2.5 py-1 rounded text-xs border transition-all ${
                    tags.includes(tag.id)
                      ? tag.className
                      : 'bg-secondary/50 border-border/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tag.label}
                </button>
              ))}
              {saving && <span className="text-xs text-muted-foreground">Saving...</span>}
            </div>

            {/* Notes */}
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes..."
              className="w-full flex-1 min-h-[60px] p-2 bg-card/50 border border-border rounded resize-none focus:outline-none focus:ring-1 focus:ring-primary text-sm placeholder:text-muted-foreground"
            />
          </div>
        )}
      </div>
    </div>
  )
}
