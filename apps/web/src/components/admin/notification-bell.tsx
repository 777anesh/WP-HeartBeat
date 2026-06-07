import Link from "next/link";
import { Bell } from "lucide-react";

import { createClient } from "@/lib/supabase/server";

export async function NotificationBell({ profileId }: { profileId: string }) {
  const supabase = createClient();
  const { count } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("profile_id", profileId)
    .is("read_at", null);

  const unread = count ?? 0;

  return (
    <Link
      href="/admin/notifications"
      className="relative inline-flex items-center text-muted-foreground hover:text-foreground"
      aria-label={`${unread} unread notifications`}
    >
      <Bell className="h-5 w-5" />
      {unread > 0 ? (
        <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-medium text-destructive-foreground">
          {unread > 9 ? "9+" : unread}
        </span>
      ) : null}
    </Link>
  );
}
