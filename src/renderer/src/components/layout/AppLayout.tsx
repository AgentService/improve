import { ReactNode } from 'react'

interface AppLayoutProps {
  sidebar: ReactNode
  children: ReactNode
  terminal?: ReactNode
}

export function AppLayout({ sidebar, children, terminal }: AppLayoutProps) {
  return (
    <div className="h-screen flex overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 bg-sidebar border-r border-border flex flex-col">
        {sidebar}
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Main content */}
        <main className="flex-1 overflow-auto">{children}</main>

        {/* Terminal panel */}
        {terminal && (
          <div className="h-48 border-t border-border bg-sidebar flex-shrink-0">
            {terminal}
          </div>
        )}
      </div>
    </div>
  )
}
