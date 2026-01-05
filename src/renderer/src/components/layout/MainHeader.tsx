import { Button } from '@/components/ui/button'

interface Tab {
  id: string
  label: string
}

interface MainHeaderProps {
  title: string
  tabs: Tab[]
  activeTab: string
  onTabChange: (tabId: string) => void
}

export function MainHeader({ title, tabs, activeTab, onTabChange }: MainHeaderProps) {
  return (
    <div className="border-b border-border">
      {/* Top bar with title and actions */}
      <div className="flex items-center justify-between px-6 py-4">
        <h1 className="text-2xl font-bold">{title}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            Refresh
          </Button>
          <Button variant="outline" size="sm">
            Settings
          </Button>
        </div>
      </div>

      {/* Tab navigation */}
      <div className="flex items-center gap-1 px-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
              activeTab === tab.id
                ? 'bg-card text-foreground border-t border-l border-r border-border'
                : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  )
}
