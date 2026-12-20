export function KaroBlokLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        viewBox="0 0 40 40"
        className={compact ? 'w-7 h-7 shrink-0' : 'w-10 h-10 shrink-0'}
        aria-hidden="true"
      >
        <rect x="2" y="2" width="36" height="36" rx="9" fill="#171C28" stroke="#2D354B" strokeWidth="1.5" />
        <rect x="7" y="7" width="8" height="8" rx="2.2" fill="#E6923D" />
        <rect x="16" y="7" width="8" height="8" rx="2.2" fill="#F0B44C" />
        <rect x="25" y="7" width="8" height="8" rx="2.2" fill="#4B84D8" />
        <rect x="7" y="16" width="8" height="8" rx="2.2" fill="#E6923D" />
        <rect x="16" y="16" width="8" height="8" rx="2.2" fill="#2A9D8F" />
        <rect x="25" y="16" width="8" height="8" rx="2.2" fill="#4B84D8" />
        <rect x="7" y="25" width="8" height="8" rx="2.2" fill="#D96B5E" />
        <rect x="16" y="25" width="8" height="8" rx="2.2" fill="#2A9D8F" />
        <rect x="25" y="25" width="8" height="8" rx="2.2" fill="#2A9D8F" />
      </svg>
      <span
        className={`font-display font-bold tracking-tight text-[#F2F4F8] whitespace-nowrap shrink-0 ${
          compact ? 'text-lg' : 'text-3xl sm:text-4xl'
        }`}
      >
        Blok<span className="text-[#F0B44C]">Blow</span>
      </span>
    </div>
  );
}
