import { useState, useEffect } from 'react'
import type { SummonerInfo, RankedInfo, AccountInfo } from '../../../../preload/index.d'
import { logger } from '../../lib/logger'
import { getProfileIconUrl } from '../../data/champions'

interface SidebarProps {
  summoner: SummonerInfo | null
  ranked: RankedInfo[]
  connectedPuuid: string | null
  viewingPuuid: string | null
  onSwitchAccount: (puuid: string) => void
}

export function Sidebar({ summoner, ranked, connectedPuuid, viewingPuuid, onSwitchAccount }: SidebarProps) {
  const [accounts, setAccounts] = useState<AccountInfo[]>([])
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [isConnected, setIsConnected] = useState(true) // Assume connected initially

  const soloQ = ranked.find((r) => r.queueType === 'RANKED_SOLO_5x5')
  const winRate = soloQ ? Math.round((soloQ.wins / (soloQ.wins + soloQ.losses)) * 100) : 0

  // Listen for connection status changes (no logging - too spammy due to WebSocket reconnects)
  useEffect(() => {
    window.lcu.onConnectionStatus((status) => {
      setIsConnected(status.connected)
    })

    return () => {
      // Cleanup handled by removeAllListeners in Home.tsx
    }
  }, [])

  // Load accounts and add current summoner
  useEffect(() => {
    const loadAccounts = async () => {
      const savedAccounts = await window.store.getAccounts()
      setAccounts(savedAccounts)

      // Add current summoner to accounts if connected
      if (summoner?.puuid) {
        await window.store.addAccount({
          puuid: summoner.puuid,
          gameName: summoner.gameName || summoner.displayName,
          tagLine: summoner.tagLine || '',
          profileIconId: summoner.profileIconId
        })
        // Refresh accounts list
        const updated = await window.store.getAccounts()
        setAccounts(updated)
      }
    }
    loadAccounts()
  }, [summoner?.puuid])

  const handleRemoveAccount = async (puuid: string, e: React.MouseEvent) => {
    e.stopPropagation()
    await window.store.removeAccount(puuid)
    const updated = await window.store.getAccounts()
    setAccounts(updated)
    logger.action(`Removed account from list`)
  }

  return (
    <div className="flex flex-col h-full p-4">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Mission Control
        </h2>
      </div>

      {/* Profile Card with Account Dropdown */}
      <div className="relative mb-4">
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="w-full bg-card rounded-lg p-4 hover:bg-card/80 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-2 h-2 bg-green-400 rounded-full absolute -top-0.5 -right-0.5 z-10" />
              {summoner ? (
                <img
                  src={getProfileIconUrl(summoner.profileIconId)}
                  alt="Profile"
                  className="w-12 h-12 rounded-full border-2 border-primary"
                />
              ) : (
                <div className="w-12 h-12 rounded-full border-2 border-primary bg-secondary" />
              )}
              {/* Level badge */}
              {summoner && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-card border border-border px-1.5 py-0.5 rounded text-xs font-medium">
                  {summoner.summonerLevel}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="font-semibold truncate">
                  {summoner?.gameName || summoner?.displayName || 'Summoner'}
                </span>
                {summoner?.tagLine && (
                  <span className="text-sm text-muted-foreground">#{summoner.tagLine}</span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">Online</p>
            </div>
            {/* Dropdown arrow */}
            <svg
              className={`w-4 h-4 text-muted-foreground transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>

        {/* Account Dropdown */}
        {dropdownOpen && accounts.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-lg z-50 overflow-hidden">
            {accounts
              .sort((a, b) => b.lastUsed - a.lastUsed)
              .map((account) => {
                const isViewing = account.puuid === viewingPuuid
                const isLive = account.puuid === connectedPuuid

                return (
                  <div
                    key={account.puuid}
                    onClick={() => {
                      onSwitchAccount(account.puuid)
                      setDropdownOpen(false)
                    }}
                    className={`w-full flex items-center gap-3 p-3 hover:bg-secondary/50 transition-colors cursor-pointer ${
                      isViewing ? 'bg-secondary/30' : ''
                    }`}
                  >
                    {/* Status indicators */}
                    <div className="w-5 flex-shrink-0 flex items-center justify-center">
                      {isLive ? (
                        // Green dot for live/connected account
                        <div className="w-2 h-2 bg-green-400 rounded-full" title="Connected" />
                      ) : isViewing ? (
                        // Eye icon for viewing but not connected
                        <svg className="w-4 h-4 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" title="Viewing">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      ) : null}
                    </div>

                    <img
                      src={getProfileIconUrl(account.profileIconId)}
                      alt=""
                      className="w-8 h-8 rounded-full"
                    />

                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium truncate block">{account.gameName}</span>
                      {account.tagLine && (
                        <span className="text-xs text-muted-foreground">#{account.tagLine}</span>
                      )}
                    </div>

                    {/* Delete button */}
                    <button
                      onClick={(e) => handleRemoveAccount(account.puuid, e)}
                      className="p-1 hover:bg-red-500/20 rounded transition-colors text-muted-foreground hover:text-red-400"
                      title="Remove account"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                )
              })}
          </div>
        )}
      </div>

      {/* Ranked Solo Card - styled like the image */}
      <div className="bg-card rounded-lg p-4 mb-4">
        <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
          Ranked Solo
        </h3>

        {soloQ && soloQ.tier ? (
          <>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                {/* Rank icon placeholder - you could add actual rank icons */}
                <div className="w-8 h-8 rounded bg-secondary flex items-center justify-center">
                  <span className="text-xs text-primary font-bold">
                    {soloQ.tier.charAt(0)}
                  </span>
                </div>
                <span className="font-medium">
                  {soloQ.tier.charAt(0) + soloQ.tier.slice(1).toLowerCase()} {soloQ.rank}
                </span>
              </div>
              <span className="text-muted-foreground text-sm">{soloQ.leaguePoints} LP</span>
            </div>

            {/* Win rate progress bar */}
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-green-500 transition-all"
                style={{ width: `${winRate}%` }}
              />
            </div>

            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{winRate}% WR</span>
              <span>
                {soloQ.wins}W - {soloQ.losses}L
              </span>
            </div>
          </>
        ) : (
          <div className="text-center py-4">
            <span className="text-muted-foreground text-sm">Unranked</span>
          </div>
        )}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Connection status */}
      <div className="bg-card rounded-lg p-3">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'
            }`}
          />
          <span className="text-xs text-muted-foreground">
            {isConnected ? 'Connected to Client' : 'Disconnected'}
          </span>
        </div>
      </div>
    </div>
  )
}
