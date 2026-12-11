"use client";
// Invisible helper on the notifications page: once the page has been shown,
// mark everything as read. (Done after showing, not while rendering, so the
// page can still highlight which ones are new.)
import { useEffect, useRef } from "react";
import { markAllRead } from "@/app/notifications/actions";

export default function MarkRead({ hasUnread }: { hasUnread: boolean }) {
  const done = useRef(false);
  useEffect(() => {
    if (!hasUnread || done.current) return;
    done.current = true; // only once, even if React runs effects twice in development
    markAllRead();
  }, [hasUnread]);
  return null;
}
