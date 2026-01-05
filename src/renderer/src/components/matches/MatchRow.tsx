import type { MatchWithMeta } from './MatchCard'

interface MatchRowProps {
  match: MatchWithMeta
  isSelected: boolean
  onClick: () => void
}

export function MatchRow({ match, isSelected, onClick }: MatchRowProps) {
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatTimeAgo = (timestamp: number) => {
    const diff = Date.now() - timestamp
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

  const kda = match.deaths === 0
    ? 'Perfect'
    : ((match.kills + match.assists) / match.deaths).toFixed(1)

  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-all ${
        isSelected
          ? 'bg-secondary border-l-2 border-l-primary'
          : 'hover:bg-secondary/50 border-l-2 border-l-transparent'
      }`}
    >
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

      {/* Win/Loss bar */}
      <div
        className={`w-1 h-8 rounded-full flex-shrink-0 ${
          match.win ? 'bg-green-500' : 'bg-red-500'
        }`}
      />

      {/* Champion placeholder + Queue */}
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">
          Champion {match.championId}
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span>{match.queueId === 420 ? 'Ranked' : match.queueId === 440 ? 'Flex' : 'Normal'}</span>
          {match.tags.length > 0 && (
            <div className="w-1.5 h-1.5 rounded-full bg-primary" title={`${match.tags.length} tags`} />
          )}
          {match.notes && match.notes.trim() && (
            <svg className="w-3 h-3 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" title="Has notes">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          )}
        </div>
      </div>

      {/* KDA compact */}
      <div className="text-right flex-shrink-0">
        <div className="text-sm font-mono">
          <span className="text-green-400">{match.kills}</span>
          <span className="text-muted-foreground">/</span>
          <span className="text-red-400">{match.deaths}</span>
          <span className="text-muted-foreground">/</span>
          <span className="text-primary">{match.assists}</span>
        </div>
        <div className="text-xs text-muted-foreground">{kda}</div>
      </div>

      {/* Duration + Time */}
      <div className="text-right flex-shrink-0 w-20">
        <div className="text-xs text-muted-foreground">{formatDuration(match.gameDuration)}</div>
        <div className="text-xs text-muted-foreground">{formatTimeAgo(match.gameCreation)}</div>
      </div>

    </div>
  )
}
