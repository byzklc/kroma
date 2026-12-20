import Link from "next/link";

export function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <Link href="/" className={`font-bold tracking-tight lowercase ${className}`}>
      <span className="text-foreground">kroma</span>
      <span className="text-primary">.</span>
    </Link>
  );
}
