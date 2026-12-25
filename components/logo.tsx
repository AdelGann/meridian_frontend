export default function Logo({
  size = 26,
  withText = true,
}: {
  size?: number;
  withText?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path
          d="M7 25 L25 7"
          stroke="#fff"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="25" cy="7" r="2.75" fill="#fff" />
      </svg>
      {withText && (
        <span className="font-semibold tracking-tight text-fg">Meridian</span>
      )}
    </div>
  );
}
