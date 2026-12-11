// Notifications: /notifications. Only for signed-in users.
// Lists your latest 50; new (unread) ones are highlighted, then everything
// is marked as read.
import type { Metadata } from "next";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import { requireUser } from "@/lib/auth";
import { getNotifications, type Notification } from "@/lib/queries";
import { formatDate } from "@/lib/stories";
import MarkRead from "./MarkRead";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false },
};

export default async function NotificationsPage() {
  await requireUser("/notifications");
  const notifications = await getNotifications(50);
  const hasUnread = notifications.some((n) => n.read_at === null);

  return (
    <div className="mx-auto max-w-2xl">
      <MarkRead hasUnread={hasUnread} />

      <header className="mb-10 animate-rise">
        <p className="font-type text-xs uppercase tracking-[0.3em] text-toxic">● Incoming transmissions</p>
        <h1 className="mt-2 font-type text-3xl text-paper sm:text-4xl">Notifications</h1>
      </header>

      {notifications.length === 0 ? (
        <div className="paper mx-auto max-w-md rotate-1 px-6 py-10 text-center">
          <p className="font-type text-lg text-ink">Radio silence.</p>
          <p className="mt-2 font-hand text-2xl text-ink-muted">
            when someone likes, comments or follows, you&apos;ll hear it here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-dashed divide-edge rounded-sm border border-edge">
          {notifications.map((n) => (
            <NotificationRow key={n.id} n={n} />
          ))}
        </ul>
      )}
    </div>
  );
}

function NotificationRow({ n }: { n: Notification }) {
  const name = n.actor?.display_name ?? "Someone";
  const unread = n.read_at === null;
  // A story can be gone or hidden; then we just say "a story".
  const storyLink = n.story ? (
    <Link href={`/stories/${n.story.id}`} className="text-foreground underline-offset-4 hover:text-toxic hover:underline">
      {n.story.title}
    </Link>
  ) : (
    <span>a story</span>
  );

  let text: React.ReactNode;
  if (n.type === "like") text = <>liked your story {storyLink}</>;
  else if (n.type === "comment") text = <>commented on {storyLink}</>;
  else if (n.type === "follow") text = <>started following you</>;
  else text = <>published a new story: {storyLink}</>;

  return (
    <li className={`flex gap-3 px-4 py-4 ${unread ? "bg-blood/10" : ""}`}>
      <Link href={n.actor ? `/authors/${n.actor.id}` : "#"} className="shrink-0" aria-label={name}>
        <Avatar name={name} url={n.actor?.avatar_url ?? null} size={40} />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-relaxed text-foreground/85">
          {n.actor ? (
            <Link href={`/authors/${n.actor.id}`} className="font-medium text-foreground hover:text-toxic">
              {name}
            </Link>
          ) : (
            name
          )}{" "}
          {text}
        </p>
        {n.type === "comment" && n.comment && (
          <p className="mt-1 line-clamp-2 border-l-2 border-edge pl-3 font-serif text-sm italic text-muted">
            {n.comment.body}
          </p>
        )}
        <p className="mt-1 flex items-center gap-2 font-type text-[0.7rem] uppercase tracking-wider text-muted">
          {formatDate(n.created_at)}
          {unread && <span className="rounded-sm bg-blood px-1.5 text-paper">new</span>}
        </p>
      </div>
    </li>
  );
}
