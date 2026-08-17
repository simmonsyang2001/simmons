"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Account } from "@/types/database";
import { useAccountFilter, type AccountFilter } from "@/components/account-filter-provider";
import { useT, LanguageSwitcher } from "@/components/i18n-provider";

const FILTERS: { key: AccountFilter }[] = [
  { key: "ALL" },
  { key: "WORK" },
  { key: "PERSONAL" },
];

const PAGES = [
  { href: "/" },
  { href: "/content" },
  { href: "/tasks" },
  { href: "/materials" },
  { href: "/calendar" },
  { href: "/bank" },
  { href: "/trends" },
] as const;

export function AccountSwitcher({ email }: { email: string }) {
  const { filter, setFilter } = useAccountFilter();
  const { t } = useT();
  const [accounts, setAccounts] = useState<Account[]>([]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(() => {
      supabase.from("accounts").select("*").then(({ data }) => setAccounts(data ?? []));
    });
  }, []);

  const accountSummary = accounts.map((a) => `${a.name}（${a.type}）`).join(" · ") || "…";

  return (
    <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
      <div className="mx-auto max-w-5xl px-3 py-3 sm:px-4">
        {/* 第一行：品牌 + 邮箱 + 语言切换 */}
        <div className="flex items-center justify-between gap-2">
          <a href="/" className="text-base font-semibold text-gray-900">
            {t("common.appName")}
          </a>
          <div className="flex items-center gap-2">
            <span className="hidden truncate text-xs text-gray-400 sm:inline max-w-[200px]">{email}</span>
            <LanguageSwitcher />
          </div>
        </div>

        {/* 第二行：页面导航 */}
        <nav className="-mx-3 mt-2 flex gap-1 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-4 sm:px-4">
          {PAGES.map((p) => {
            const key = p.href === "/" ? "nav.dashboard" : `nav.${p.href.slice(1)}`;
            return (
              <a
                key={p.href}
                href={p.href}
                className="shrink-0 rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-200"
              >
                {t(key)}
              </a>
            );
          })}
        </nav>

        {/* 第三行：账号切换 */}
        <nav className="-mx-3 mt-2 flex gap-1 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-4 sm:px-4">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                filter === f.key
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {t(`filter.${f.key.toLowerCase()}`)}
            </button>
          ))}
        </nav>

        {/* 第四行：账号摘要（桌面端显示）*/}
        <div className="mt-2 hidden text-xs text-gray-400 sm:block">{accountSummary}</div>
      </div>
    </header>
  );
}