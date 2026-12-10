// Round profile picture, or the first letter of the name if there is no picture.
export default function Avatar({
  name,
  url,
  size = 28,
}: {
  name: string;
  url: string | null;
  size?: number;
}) {
  const style = { width: size, height: size };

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
        className="shrink-0 rounded-full border border-edge object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: size * 0.42 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-blood font-bold text-white"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
