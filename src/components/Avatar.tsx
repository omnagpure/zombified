// Profile picture (round, or square for polaroid frames), or the first
// letter of the name if there is no picture.
export default function Avatar({
  name,
  url,
  size = 28,
  square = false,
}: {
  name: string;
  url: string | null;
  size?: number;
  square?: boolean; // square photo (for polaroids) instead of a circle
}) {
  // Square mode fills its frame; round mode is exactly `size` pixels.
  const shape = square ? "aspect-square w-full" : "rounded-full";
  const style = square ? undefined : { width: size, height: size };

  if (url) {
    return (
      // A plain <img> is fine here: image optimization is switched off
      // (it's a paid feature on Cloudflare).
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        style={style}
        referrerPolicy="no-referrer" // Google avatars can fail to load without this
        className={`shrink-0 border border-edge object-cover ${shape}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: size * 0.42 }}
      className={`flex shrink-0 items-center justify-center bg-blood font-type text-white ${shape}`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
