import { redirect } from "next/navigation";
import { createServerClientForMiddleware } from "@/lib/supabase/middleware";
import { AccountSwitcher } from "@/components/account-switcher";
import { CalendarView } from "@/components/calendar-view";
import { AccountFilterProvider } from "@/components/account-filter-provider";
import { LogoutButton } from "@/components/logout-button";

export default async function CalendarPage() {
  const supabase = await createServerClientForMiddleware();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <AccountFilterProvider>
      <div className="min-h-screen bg-gray-50">
        <AccountSwitcher email={user.email ?? ""} />
        <main className="mx-auto max-w-5xl px-4 py-8">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Calendar</h2>
            <LogoutButton />
          </div>
          <CalendarView />
        </main>
      </div>
    </AccountFilterProvider>
  );
}