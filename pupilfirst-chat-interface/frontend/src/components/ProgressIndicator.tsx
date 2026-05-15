interface ProgressIndicatorProps {
  progress: string;
}

export default function ProgressIndicator({ progress }: ProgressIndicatorProps) {
  return (
    <div className="flex justify-start animate-fade-in">
      <div className="flex gap-3 max-w-[85%]">
        {/* Avatar */}
        <div className="flex-shrink-0 mt-0.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-accent-violet/30 to-accent-indigo/30 flex items-center justify-center animate-glow-pulse">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-violet animate-spin" style={{ animationDuration: '3s' }}>
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">
          <div className="rounded-2xl rounded-tl-md px-4 py-3.5 bg-dark-tertiary border border-accent-indigo/15 text-sm">
            {/* Status text */}
            <div className="flex items-center gap-2 mb-3">
              <div className="flex gap-1">
                <span className="loading-dot w-1.5 h-1.5 bg-accent-indigo rounded-full"></span>
                <span className="loading-dot w-1.5 h-1.5 bg-accent-violet rounded-full"></span>
                <span className="loading-dot w-1.5 h-1.5 bg-accent-cyan rounded-full"></span>
              </div>
              <span className="text-white font-medium text-xs">Creating your course</span>
            </div>

            {/* Progress text */}
            <p className="text-xs text-gray-500 mb-3">{progress}</p>

            {/* Progress bar */}
            <div className="h-1 rounded-full bg-white/5 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent-indigo via-accent-violet to-accent-cyan shimmer"
                style={{ width: '100%' }}
              />
            </div>

            {/* Time estimate */}
            <p className="text-[10px] text-gray-700 mt-2">
              This may take 2-3 minutes due to AI image generation
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
