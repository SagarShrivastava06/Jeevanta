export default function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          fill={light ? "#FFFFFF" : "#0F4C81"}
        />
        <path
          d="M16 8.5V23.5M8.5 16H23.5"
          stroke={light ? "#0F4C81" : "#FFFFFF"}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="24.5" cy="7.5" r="2.2" fill="#DC2626" />
      </svg>
      <span
        className={`text-lg font-bold tracking-tight ${
          light ? "text-white" : "text-slate-900"
        }`}
      >
        Jeevanta
      </span>
    </span>
  );
}
