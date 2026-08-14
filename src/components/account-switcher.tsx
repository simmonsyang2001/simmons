"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Account, AccountType } from "@/types/database";
import { useAccountFilter, type AccountFilter } from "@/components/account-filter-provider";

const FILTERS: { key: AccountFilter; label: string }[] = [
  { key: "ALL", label: "All Accounts" },
  { key: "WORK", label: "Work" },
  { key: "PERSONAL", label: "Personal" },
];

export function AccountSwitcher({ email }: { email: string }) {
  const { filter, setFilter } = useAccountFilter();
  const [accounts, setAccounts] = useState<Account[]>([]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(() => {
      supabase.from("accounts").select("*").then(({ data }) => setAccounts(data ?? []));
    });
  }, []);

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <a href="/" className="text-sm font-semibold text-gray-900">
            Social Media HQ
          </a>
          <nav className="flex gap-1 rounded-lg bg-gray-100 p-1">
            <a
              href="/"
              className="rounded-md px-3 py-1 text-xs font-medium text-gray-500 hover:text-gray-800"
            >
              Dashboard
            </a>
            <a
              href="/content"
              className="rounded-md px-3 py-1 text-xs font-medium text-gray-500 hover:text-gray-800"
            >
              Content
            </a>
            <a
              href="/tasks"
              className="rounded-md px-3 py-1 text-xs font-medium text-gray-500 hover:text-gray-800"
            >
              Tasks
            </a>
            <a
              href="/materials"
              className="rounded-md px-3 py-1 text-xs font-medium text-gray-500 hover:text-gray-800"
            >
              Materials
            </a>
            <a
              href="/calendar"
              className="rounded-md px-3 py-1 text-xs font-medium text-gray-500 hover:text-gray-800"
            >
              Calendar
            </a>
            <a
              href="/bank"
              className="rounded-md px-3 py-1 text-xs font-medium text-gray-500 hover:text-gray-800"
            >
              Bank
            </a>
            <a
              href="/trends"
              className="rounded-md px-3 py-1 text-xs font-medium text-gray-500 hover:text-gray-800"
            >
              Trends
            </a>
          </nav>
          <nav className="flex gap-1 rounded-lg bg-gray-100 p-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  filter === f.key
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {f.label}
              </button>
            ))}
          </nav>
        </div>
        <span className="text-xs text-gray-400">{email}</span>
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-2 text-xs text-gray-400">
        已加载账号：
        {accounts.map((a) => `${a.name}（${a.type}）`).join(" · ") || "加载中…"}
      </div>
    </header>
  );
}
