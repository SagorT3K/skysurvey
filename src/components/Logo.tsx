import Link from "next/link";

export default function Logo({
  href = "/",
  tone = "light",
  size = "md",
}: {
  href?: string;
  tone?: "light" | "dark";
  size?: "sm" | "md";
}) {
  const iconSize = size === "sm" ? 28 : 32;
  const textSize = size === "sm" ? "text-lg" : "text-xl";
  const textColor = tone === "dark" ? "text-white" : "text-slate-900";
  const accentColor = tone === "dark" ? "text-sky-300" : "text-brand-600";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="9" fill="#0B1220" />
        <path
          d="M7 19.5C9.5 14.5 14 11.5 20.5 11.5C22.4 11.5 24 11.9 25 12.4"
          stroke="#38BDF8"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M10.5 17.5L14.5 21.5L23.5 12"
          stroke="#10B981"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`${textSize} font-extrabold tracking-tight ${textColor}`}>
        Sky<span className={accentColor}>Survey</span>
      </span>
    </Link>
  );
}
