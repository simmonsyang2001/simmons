import { redirect } from "next/navigation";
import { createServerClientForMiddleware } from "@/lib/supabase/middleware";
import { AccountSwitcher } from "@/components/account-switcher";
import { BankView } from "@/components/bank-view";
import { AccountFilterProvider } from "@/components/account-filter-provider";
import { LogoutButton } from "@/components/logout-button";
import { I18nProvider, useT } from "@/components/i18n-provider";

function BankTitle() {
  const { t } = useT();
  return <h2 className="text-xl font-semibold text-gray-900">{t("bank.title")}</h2>;
}

export default async function BankPage() {
  const supabase = await createServerClientForMiddleware();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <I18nProvider>
      <AccountFilterProvider>
        <div className="min-h-screen bg-gray-50">
          <AccountSwitcher email={user.email ?? ""} />
          <main className="mx-auto max-w-5xl px-3 py-4 sm:px-4 sm:py-8">
            <div className="mb-6 flex items-center justify-between">
              <BankTitle />
              <LogoutButton />
            </div>
            <BankView />
          </main>
        </div>
      </AccountFilterProvider>
    </I18nProvider>
  );
}