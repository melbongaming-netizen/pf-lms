'use client';

interface HeaderProps {
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
}

export default function Header({ onToggleSidebar, sidebarOpen }: HeaderProps) {
  return (
    <header className="flex-shrink-0 h-14 glass border-b border-subtle flex items-center justify-between px-4 z-30">
      {/* Left: Sidebar toggle + branding */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/5 transition-colors"
          aria-label="Toggle sidebar"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
            {sidebarOpen ? (
              <>
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="9" y1="3" x2="9" y2="21" />
              </>
            ) : (
              <>
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </>
            )}
          </svg>
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-indigo to-accent-violet flex items-center justify-center shadow-lg shadow-accent-indigo/20">
            <span className="text-white text-sm font-bold">P</span>
          </div>
          <div className="hidden sm:block">
            <h1 className="text-sm font-semibold text-white leading-tight">
              Pupilfirst AI
            </h1>
            <p className="text-[10px] text-gray-500 leading-tight">
              Course Creator
            </p>
          </div>
        </div>
      </div>

      {/* Right: Open Pupilfirst */}
      <div className="flex items-center gap-2">
        <a
          href="http://localhost:3002"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all
            bg-gradient-to-r from-accent-indigo/10 to-accent-violet/10 
            border border-accent-indigo/20 text-accent-indigo
            hover:from-accent-indigo/20 hover:to-accent-violet/20 hover:border-accent-indigo/40
            hover:shadow-lg hover:shadow-accent-indigo/10"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
          Open Pupilfirst
        </a>
      </div>
    </header>
  );
}
