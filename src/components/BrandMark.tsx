interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 select-none">
      <div className="w-9 h-9 rounded-md bg-[#16191F] border border-[#2C313C] flex items-center justify-center shrink-0">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-red-500"
        >
          <path
            d="M12 2.5L4 5.8V11.8C4 16.7 7.4 20.9 12 22C16.6 20.9 20 16.7 20 11.8V5.8L12 2.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 12.2L10.9 14.6L15.8 9.6"
            stroke="#F1F3F5"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-base font-bold tracking-wider text-white">HADIR</span>
        {!compact && (
          <>
            <span className="text-[#4B5262]" aria-hidden="true">
              |
            </span>
            <span className="text-base font-bold text-[#E5E7EB]">حاضر</span>
          </>
        )}
      </div>
    </div>
  );
}
