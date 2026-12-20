export function Avatar({
  name,
  avatarUrl,
  className = "size-10",
}: {
  name: string;
  avatarUrl: string | null;
  className?: string;
}) {
  if (avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={avatarUrl} alt="" className={`${className} shrink-0 rounded-full border border-border object-cover`} />;
  }
  return (
    <span className={`${className} flex shrink-0 items-center justify-center rounded-full bg-lilac/20 font-semibold text-lilac`}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
