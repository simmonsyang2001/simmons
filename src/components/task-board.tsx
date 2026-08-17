"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAccountFilter } from "@/components/account-filter-provider";
import { useT } from "@/components/i18n-provider";
import type { Account, Content, Task, TaskStatus } from "@/types/database";

const STATUS_KEYS: TaskStatus[] = ["todo", "in_progress", "waiting", "review", "done"];

export function TaskBoard() {
  const { filter } = useAccountFilter();
  const { t } = useT();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [contentId, setContentId] = useState<string>("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [waitingReason, setWaitingReason] = useState("");
  const [adding, setAdding] = useState(false);

  async function load() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.getSession();
    const [{ data: acc }, { data: cts }, { data: tks }] = await Promise.all([
      supabase.from("accounts").select("*"),
      supabase.from("contents").select("*"),
      supabase.from("tasks").select("*").order("created_at", { ascending: false }),
    ]);
    setAccounts(acc ?? []);
    setContents(cts ?? []);
    setTasks(tks ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const targetAccountIds =
    filter === "ALL" ? accounts.map((a) => a.id) : accounts.filter((a) => a.type === filter).map((a) => a.id);

  const visibleTasks = tasks.filter((t) => !t.account_id || targetAccountIds.includes(t.account_id));

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setAdding(true);
    const supabase = createClient();
    const uid = (await supabase.auth.getUser()).data.user?.id;
    const payload: Record<string, unknown> = {
      title: title.trim(),
      status,
      content_id: contentId || null,
      account_id: targetAccountIds[0] ?? null,
      waiting_reason: status === "waiting" ? waitingReason.trim() || null : null,
      user_id: uid ?? null,
    };
    const { error } = await supabase.from("tasks").insert(payload);
    setAdding(false);
    if (!error) {
      setTitle("");
      setContentId("");
      setWaitingReason("");
      setStatus("todo");
      load();
    } else {
      alert("新增失败：" + error.message);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 新增表单 */}
      <form onSubmit={handleAdd} className="rounded-xl border border-gray-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-semibold text-gray-900">{t("tasks.addTitle")}</h3>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("tasks.titlePlaceholder")}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-gray-900 sm:flex-1 sm:min-w-[180px]"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-gray-900 sm:w-auto"
          >
            {STATUS_KEYS.map((k) => (
              <option key={k} value={k}>
                {t(`tasks.groups.${k}.label`)}
              </option>
            ))}
          </select>
          <select
            value={contentId}
            onChange={(e) => setContentId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-gray-900 sm:w-auto"
          >
            <option value="">{t("tasks.linkContent")}</option>
            {contents
              .filter((c) => targetAccountIds.includes(c.account_id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
          </select>
          <button
            type="submit"
            disabled={adding}
            className="w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50 sm:w-auto"
          >
            {adding ? t("common.adding") : t("common.add")}
          </button>
        </div>
        {status === "waiting" && (
          <input
            value={waitingReason}
            onChange={(e) => setWaitingReason(e.target.value)}
            placeholder={t("tasks.waitingReasonPlaceholder")}
            className="mt-2 w-full rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
          />
        )}
      </form>

      {/* 分组看板：桌面 3 列，移动 1 列 */}
      {loading ? (
        <p className="text-sm text-gray-400">{t("common.loading")}</p>
      ) : (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {STATUS_KEYS.map((k) => {
            const group = visibleTasks.filter((t) => t.status === k);
            const label = t(`tasks.groups.${k}.label`);
            const hint = t(`tasks.groups.${k}.hint`);
            return (
              <div key={k} className="rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-100 px-4 py-3">
                  <p className="text-sm font-semibold text-gray-900">{label}</p>
                  <p className="text-xs text-gray-400">{hint}</p>
                </div>
                <ul className="divide-y divide-gray-100">
                  {group.length === 0 ? (
                    <li className="px-4 py-3 text-xs text-gray-300">{t("tasks.empty")}</li>
                  ) : (
                    group.map((task) => {
                      const linked = contents.find((c) => c.id === task.content_id);
                      return (
                        <li key={task.id} className="px-4 py-3">
                          <p className="text-sm text-gray-900">{task.title}</p>
                          {linked && (
                            <p className="text-xs text-gray-400">
                              {t("tasks.related")}：{linked.title}
                            </p>
                          )}
                          {task.status === "waiting" && task.waiting_reason && (
                            <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-xs text-amber-700">
                              {t("tasks.waitingReasonLabel")}：{task.waiting_reason}
                            </p>
                          )}
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
