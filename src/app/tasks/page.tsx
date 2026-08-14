import { redirect } from "next/navigation";
import { createServerClientForMiddleware } from "@/lib/supabase/middleware";
import { AccountSwitcher } from "@/components/account-switcher";
import { TaskBoard } from "@/components/task-board";
import { AccountFilterProvider } from "@/components/account-filter-provider";
import { LogoutButton } from "@/components/logout-button";

export default async function TasksPage() {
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
            <h2 className="text-xl font-semibold text-gray-900">Tasks</h2>
            <LogoutButton />
          </div>
          <TaskBoard />
        </main>
      </div>
    </AccountFilterProvider>
  );
}
