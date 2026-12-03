export function YayasanLogo({ className = 'h-14 w-auto sm:h-16' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 select-none pointer-events-none ${className}`}>
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 sm:h-14 sm:w-14 drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] shrink-0"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Logo Yayasan Pendidikan Nusantara"
      >
        <path
          d="M32 4L56 14V31C56 46.5 45.2 56.8 32 60C18.8 56.8 8 46.5 8 31V14L32 4Z"
          fill="#0F172A"
          fillOpacity="0.45"
          stroke="#FBBF24"
          strokeWidth="3"
        />
        <path d="M18 39C23 36 28 36 32 39C36 36 41 36 46 39V22C41 19.5 36 19.5 32 22C28 19.5 23 19.5 18 22V39Z" stroke="#F8FAFC" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M32 22V39" stroke="#FBBF24" strokeWidth="2.4" />
        <circle cx="32" cy="14" r="3" fill="#FBBF24" />
      </svg>
      <div className="hidden sm:block leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
        <div className="text-[11px] font-semibold tracking-wider text-amber-300">YAYASAN PENDIDIKAN</div>
        <div className="font-display text-sm font-bold text-white">NUSANTARA MANDIRI</div>
      </div>
    </div>
  );
}

export function SekolahLogo({ className = 'h-14 w-auto sm:h-16' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 select-none pointer-events-none ${className}`}>
      <div className="hidden sm:block text-right leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
        <div className="text-[11px] font-semibold tracking-wider text-sky-300">SD/MI NEGERI 1</div>
        <div className="font-display text-sm font-bold text-white">TUNAS BANGSA</div>
      </div>
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 sm:h-14 sm:w-14 drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] shrink-0"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Logo Sekolah SD/MI Negeri 1 Tunas Bangsa"
      >
        <circle
          cx="32"
          cy="32"
          r="27"
          fill="#0F172A"
          fillOpacity="0.45"
          stroke="#38BDF8"
          strokeWidth="3"
        />
        <polygon
          points="32,10 37,24 52,24 40,33 44,47 32,38 20,47 24,33 12,24 27,24"
          stroke="#FBBF24"
          strokeWidth="2.4"
          fill="#F59E0B"
          fillOpacity="0.25"
          strokeLinejoin="round"
        />
        <path d="M22 50H42" stroke="#F8FAFC" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </div>
  );
}
