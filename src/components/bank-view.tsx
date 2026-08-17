"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAccountFilter } from "@/components/account-filter-provider";
import { useT } from "@/components/i18n-provider";
import type { Account, Content } from "@/types/database";

export function BankView() {
  const { filter } = useAccountFilter();
  const { t } = useT();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      await supabase.auth.getSession();
      const [{ data: acc }, { data: cts }] = await Promise.all([
        supabase.from("accounts").select("*"),
        supabase.from("contents").select("*").order("updated_at", { ascending: false }),
      ]);
      setAccounts(acc ?? []);
      setContents(cts ?? []);
      setLoading(false);
    })();
  }, []);

  const accIds =
    filter === "ALL"
      ? new Set(accounts.map((a) => a.id))
      : new Set(accounts.filter((a) => a.type === filter).map((a) => a.id));

  // 内容银行：status=posted 或 status=scheduled 的内容作为"沉淀"
  const bank = contents.filter(
    (c) => accIds.has(c.account_id) && (c.status === "posted" || c.status === "scheduled"),
  );

  return (
    <div className="rounded-xl border border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900">
        {t("bank.headerLabel", { count: bank.length })}
      </div>
      {loading ? (
        <p className="px-4 py-6 text-sm text-gray-400">{t("common.loading")}</p>
      ) : bank.length === 0 ? (
        <p className="px-4 py-6 text-sm text-gray-400">{t("bank.empty")}</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {bank.map((c) => {
            const acc = accounts.find((a) => a.id === c.account_id);
            return (
              <li key={c.id} className="px-4 py-3">
                <p className="text-sm font-medium text-gray-900">{c.title}</p>
                <p className="text-xs text-gray-400">
                  {acc?.name} · {c.platform ?? "—"} · {c.status}
                  {c.scheduled_for && ` · ${new Date(c.scheduled_for).toLocaleDateString()}`}
                </p>
                {c.body && (
                  <p className="mt-1 text-sm text-gray-700 line-clamp-2">{c.body}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
