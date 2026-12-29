export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-label="NOVA FILE" role="img">
      <defs>
        <linearGradient id="nova-mark-gradient" x1="12" y1="10" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFB15A" />
          <stop offset="1" stopColor="#F38020" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#111F32" />
      <rect x=".75" y=".75" width="62.5" height="62.5" rx="15.25" stroke="#52677F" strokeOpacity=".55" strokeWidth="1.5" />
      <path d="M15 48V16h8l18 20V16h8v32h-8L23 28v20z" fill="url(#nova-mark-gradient)" />
      <circle cx="51" cy="13" r="3" fill="#F7F9FC" />
    </svg>
  )
}

export function Github({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/></svg>
}
