// The main links shown in the top bar (and in the phone menu).
// `note` is the little handwritten word shown next to it in the phone menu.
export const NAV_LINKS = [
  { href: "/", label: "Popular", note: "spreading fast" },
  { href: "/?feed=new", label: "New", note: "fresh bites" },
  { href: "/?feed=top", label: "Top", note: "never forgotten" },
  { href: "/tags", label: "Tags", note: "pick your nightmare" },
] as const;
