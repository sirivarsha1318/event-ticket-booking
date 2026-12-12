/** Queue lockup from the Figma components frame: 40px mark + 30px wordmark. */
export function Logo({ showWord = true }: { showWord?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <svg width="40" height="40" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="q-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e8642f" />
            <stop offset="100%" stopColor="#5f9e8f" />
          </linearGradient>
        </defs>
        <circle cx="28" cy="28" r="19" fill="none" stroke="url(#q-ring)" strokeWidth="10" />
        <path d="M38 38 L54 54" stroke="#cbf2ec" strokeWidth="10" strokeLinecap="round" />
      </svg>
      {showWord && <span className="text-2xl font-semibold tracking-[5.4px] text-text sm:text-[30px]">QUEUE</span>}
    </span>
  );
}
