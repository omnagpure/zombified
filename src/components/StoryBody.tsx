// Turns a story's Markdown text into formatted paragraphs, headings, etc.
//
// SAFETY: react-markdown never renders raw HTML from the text (it shows it as
// plain text instead), and it strips dangerous links like "javascript:".
// We also block images, so stories can't load pictures from other websites.
// So a story can't inject scripts or styles into the page.
import Markdown from "react-markdown";

export default function StoryBody({
  markdown,
  dropCap = false,
}: {
  markdown: string;
  dropCap?: boolean; // big red first letter (used on the reading page)
}) {
  return (
    <div className={`story-body ${dropCap ? "drop-cap" : ""}`}>
      <Markdown
        // Only these elements may appear in a story. Anything else (images,
        // tables, raw HTML...) is dropped, but its text is kept.
        allowedElements={[
          "p", "br", "strong", "em", "del", "blockquote", "hr",
          "h1", "h2", "h3", "h4", "ul", "ol", "li", "a", "code", "pre",
        ]}
        unwrapDisallowed
        components={{
          // Links in stories open in a new tab. "nofollow ugc" tells search
          // engines these are user links (discourages spam), "noopener"
          // stops the other site from controlling our tab.
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="nofollow ugc noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
