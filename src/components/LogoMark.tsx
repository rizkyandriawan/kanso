export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      className="logo-mark"
      width={size}
      height={size}
      viewBox="0 0 36 36"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="11" fill="#211e1a" />
      <rect x="8" y="8" width="5.2" height="20" rx="2.6" fill="#f6f0e4" />
      <rect x="15.4" y="8" width="5.2" height="13" rx="2.6" fill="#ff6b45" />
      <rect x="22.8" y="8" width="5.2" height="7.5" rx="2.6" fill="#7fa1ff" />
      <circle cx="25.4" cy="21.4" r="2.6" fill="#f6c453" />
    </svg>
  )
}
