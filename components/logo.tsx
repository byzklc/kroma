import Link from "next/link";

const WHEEL_STYLE: React.CSSProperties = {
  background:
    "conic-gradient(from 0deg, #a7f3a0, #93c5fd, #c4b5fd, #f472b6, #fdba74, #a7f3a0)",
  WebkitMaskImage: "radial-gradient(farthest-side, transparent 53%, #000 55%)",
  maskImage: "radial-gradient(farthest-side, transparent 53%, #000 55%)",
};

export function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="kroma."
      className={`group inline-flex items-baseline font-bold tracking-tight lowercase ${className}`}
    >
      <span className="text-foreground">kr</span>
      <span className="sr-only">o</span>
      <span
        aria-hidden="true"
        style={WHEEL_STYLE}
        className="mx-[0.025em] inline-block size-[0.6em] shrink-0 translate-y-[0.03em] rounded-full transition-transform duration-500 ease-out group-hover:rotate-180"
      />
      <span className="text-foreground">ma</span>
      <span className="text-primary">.</span>
    </Link>
  );
}
