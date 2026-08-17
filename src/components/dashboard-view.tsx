"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAccountFilter } from "@/components/account-filter-provider";
import type { Account, Content, Task } from "@/types/database";
import { useT } from "@/components/i18n-provider";

interface Stat {
  label: string;
  value: number;
  hint: string;
}

export function DashboardView() {
  const { filter } = useAccountFilter();
  const { t } = useT();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      await supabase.auth.getSession();
      const [{ data: acc }, { data: cts }, { data: tks }] = await Promise.all([
        supabase.from("accounts").select("*"),
        supabase.from("contents").select("*"),
        supabase.from("tasks").select("*"),
      ]);
      setAccounts(acc ?? []);
      setContents(cts ?? []);
      setTasks(tks ?? []);
      setLoading(false);
    })();
  }, []);

  const accIds = useMemo(
    () =>
      filter === "ALL"
        ? new Set(accounts.map((a) => a.id))
        : new Set(accounts.filter((a) => a.type === filter).map((a) => a.id)),
    [accounts, filter],
  );

  const visibleContents = contents.filter((c) => accIds.has(c.account_id));
  const visibleTasks = tasks.filter((t) => !t.account_id || accIds.has(t.account_id));

  const stats: Stat[] = [
    {
      label: t("dashboard.statInProgress"),
      value: visibleContents.filter((c) =>
        ["editing", "copywriting", "preparation", "shooting", "research"].includes(c.status),
      ).length,
      hint: t("dashboard.statInProgressHint"),
    },
    {
      label: t("dashboard.statWaiting"),
      value: visibleTasks.filter((t) => t.status === "waiting").length,
      hint: t("dashboard.statWaitingHint"),
    },
    {
      label: t("dashboard.statScheduled"),
      value: visibleContents.filter((c) => c.status === "scheduled").length,
      hint: t("dashboard.statScheduledHint"),
    },
    {
      label: t("dashboard.statPosted"),
      value: visibleContents.filter((c) => c.status === "posted").length,
      hint: t("dashboard.statPostedHint"),
    },
  ];

  // 7 天内即将发布
  const upcoming = useMemo(() => {
    const now = Date.now();
    const weekLater = now + 7 * 24 * 60 * 60 * 1000;
    return visibleContents
      .filter((c) => c.scheduled_for)
      .filter((c) => {
        const t = new Date(c.scheduled_for!).getTime();
        return t >= now - 24 * 60 * 60 * 1000 && t <= weekLater;
      })
      .sort(
        (a, b) =>
          new Date(a.scheduled_for!).getTime() - new Date(b.scheduled_for!).getTime(),
      );
  }, [visibleContents]);

  const waitingTasks = visibleTasks.filter((t) => t.status === "waiting");

  if (loading) {
    return <p className="text-sm text-gray-400">加载中…</p>;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 统计卡片 */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-xs text-gray-400">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900 sm:text-3xl">{s.value}</p>
            <p className="mt-1 text-xs text-gray-400">{s.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-1 lg:grid-cols-2">
        {/* 即将发布 */}
        <div className="rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900">
            {t("dashboard.upcomingTitle")} · {upcoming.length}
          </div>
          {upcoming.length === 0 ? (
            <p className="px-4 py-6 text-sm text-gray-400">
              {t("dashboard.upcomingEmpty")}
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {upcoming.map((c) => {
                const acc = accounts.find((a) => a.id === c.account_id);
                return (
                  <li key={c.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{c.title}</p>
                      <p className="text-xs text-gray-400">
                        {acc?.name} · {c.platform ?? "未定"}
                      </p>
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(c.scheduled_for!).toLocaleDateString()}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Waiting 任务（你最在意的） */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/30">
          <div className="border-b border-amber-200 px-4 py-3 text-sm font-semibold text-gray-900">
            {t("dashboard.waitingTitle")} · {waitingTasks.length}
            <span className="ml-2 text-xs font-normal text-gray-500">
              {t("dashboard.waitingHint")}
            </span>
          </div>
          {waitingTasks.length === 0 ? (
            <p className="px-4 py-6 text-sm text-gray-400">{t("dashboard.waitingEmpty")}</p>
          ) : (
            <ul className="divide-y divide-amber-100">
              {waitingTasks.map((task) => (
                <li key={task.id} className="px-4 py-3">
                  <p className="text-sm font-medium text-gray-900">{task.title}</p>
                  {task.waiting_reason && (
                    <p className="mt-1 rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">
                      {t("dashboard.waitingReason")}：{task.waiting_reason}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}