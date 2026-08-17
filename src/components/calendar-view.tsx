"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAccountFilter } from "@/components/account-filter-provider";
import { useT } from "@/components/i18n-provider";
import type { Account, Content } from "@/types/database";

const WEEKDAYS_ZH = ["一", "二", "三", "四", "五", "六", "日"];
const WEEKDAYS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function CalendarView() {
  const { filter } = useAccountFilter();
  const { t, locale } = useT();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-11

  async function load() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.getSession();
    const [{ data: acc }, { data: cts }] = await Promise.all([
      supabase.from("accounts").select("*"),
      supabase.from("contents").select("*"),
    ]);
    setAccounts(acc ?? []);
    setContents(cts ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const accIds = useMemo(() => {
    if (filter === "ALL") return new Set(accounts.map((a) => a.id));
    return new Set(accounts.filter((a) => a.type === filter).map((a) => a.id));
  }, [accounts, filter]);

  const visible = contents.filter((c) => accIds.has(c.account_id));

  // 按日期聚合（按 scheduled_for 的本地日期）
  const byDate = useMemo(() => {
    const map = new Map<string, Content[]>();
    for (const c of visible) {
      if (!c.scheduled_for) continue;
      const d = new Date(c.scheduled_for);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const arr = map.get(key) ?? [];
      arr.push(c);
      map.set(key, arr);
    }
    return map;
  }, [visible]);

  // 月历网格
  const grid = useMemo(() => {
    const first = new Date(year, month, 1);
    const firstWeekday = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { date: number | null; key: string | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ date: null, key: null });
    for (let d = 1; d <= daysInMonth; d++) cells.push({ date: d, key: `${year}-${month}-${d}` });
    while (cells.length % 7 !== 0) cells.push({ date: null, key: null });
    return cells;
  }, [year, month]);

  function shift(delta: number) {
    let m = month + delta;
    let y = year;
    if (m < 0) { m = 11; y -= 1; }
    if (m > 11) { m = 0; y += 1; }
    setMonth(m);
    setYear(y);
  }

  async function scheduleToday(c: Content) {
    if (c.scheduled_for) return;
    const supabase = createClient();
    const now = new Date();
    await supabase.from("contents").update({ scheduled_for: now.toISOString() }).eq("id", c.id);
    load();
  }

  const weekdays = locale === "en" ? WEEKDAYS_EN : WEEKDAYS_ZH;
  const monthLabel = locale === "en"
    ? `${MONTHS_EN[month]} ${year}`
    : `${year} 年 ${month + 1} 月`;
  const unscheduled = visible.filter((c) => !c.scheduled_for);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 日历 */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <button onClick={() => shift(-1)} className="rounded p-1 text-sm hover:bg-gray-100">
            ←
          </button>
          <p className="text-sm font-semibold text-gray-900">{monthLabel}</p>
          <button onClick={() => shift(1)} className="rounded p-1 text-sm hover:bg-gray-100">
            →
          </button>
        </div>
        <div className="grid grid-cols-7 border-b border-gray-100 text-center text-xs font-medium text-gray-400">
          {weekdays.map((w) => (
            <div key={w} className="py-2">{w}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {loading
            ? Array.from({ length: 35 }).map((_, i) => (
                <div key={i} className="h-20 border-b border-r border-gray-50" />
              ))
            : grid.map((cell, i) => {
                const items = cell.key ? byDate.get(cell.key) ?? [] : [];
                return (
                  <div
                    key={i}
                    className={`min-h-16 sm:min-h-20 border-b border-r border-gray-50 p-1 text-xs ${
                      cell.date ? "" : "bg-gray-50"
                    }`}
                  >
                    {cell.date && (
                      <>
                        <div className="text-gray-400">{cell.date}</div>
                        <ul className="mt-0.5 space-y-0.5">
                          {items.slice(0, 1).map((c) => (
                            <li key={c.id} className="hidden truncate rounded bg-gray-100 px-1 sm:block">
                              {c.title}
                            </li>
                          ))}
                          {items.length > 1 && (
                            <li className="text-gray-400">+{items.length - 1}</li>
                          )}
                        </ul>
                      </>
                    )}
                  </div>
                );
              })}
        </div>
      </div>

      {/* 未排期内容 */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900">
          {t("calendar.unscheduled")}（{unscheduled.length}）
        </div>
        {unscheduled.length === 0 ? (
          <p className="px-4 py-3 text-sm text-gray-400">{t("calendar.allScheduled")}</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {unscheduled.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between px-4 py-2.5 text-sm"
              >
                <span className="text-gray-900">{c.title}</span>
                <button
                  onClick={() => scheduleToday(c)}
                  className="rounded bg-gray-900 px-2 py-1 text-xs font-medium text-white hover:bg-gray-800"
                >
                  {t("calendar.scheduleToday")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
