"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAccountFilter } from "@/components/account-filter-provider";
import type { Account, Content, Task, TaskStatus } from "@/types/database";

const STATUS_GROUPS: { key: TaskStatus; label: string; hint: string }[] = [
  { key: "todo", label: "To Do", hint: "我还没做" },
  { key: "in_progress", label: "In Progress", hint: "正在进行" },
  { key: "waiting", label: "Waiting", hint: "在等外部信息（商家/主管/素材）" },
  { key: "review", label: "Review", hint: "待审核" },
  { key: "done", label: "Done", hint: "已完成" },
];

export function TaskBoard() {
  const { filter } = useAccountFilter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // 新增表单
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
    <div className="space-y-6">
      {/* 新增表单 */}
      <form onSubmit={handleAdd} className="rounded-xl border border-gray-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-semibold text-gray-900">新增任务</h3>
        <div className="flex flex-wrap gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="任务标题"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
          >
            {STATUS_GROUPS.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label}
              </option>
            ))}
          </select>
          <select
            value={contentId}
            onChange={(e) => setContentId(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
          >
            <option value="">关联内容（可选）</option>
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
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {adding ? "添加中…" : "添加"}
          </button>
        </div>
        {status === "waiting" && (
          <input
            value={waitingReason}
            onChange={(e) => setWaitingReason(e.target.value)}
            placeholder="等待原因：在等商家 / 主管 / 素材 / 其他外部信息？"
            className="mt-3 w-full rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm outline-none focus:border-amber-500"
          />
        )}
      </form>

      {/* 分组看板 */}
      {loading ? (
        <p className="text-sm text-gray-400">加载中…</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STATUS_GROUPS.map((g) => {
            const group = visibleTasks.filter((t) => t.status === g.key);
            return (
              <div key={g.key} className="rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-100 px-4 py-3">
                  <p className="text-sm font-semibold text-gray-900">{g.label}</p>
                  <p className="text-xs text-gray-400">{g.hint}</p>
                </div>
                <ul className="divide-y divide-gray-100">
                  {group.length === 0 ? (
                    <li className="px-4 py-3 text-xs text-gray-300">空</li>
                  ) : (
                    group.map((t) => {
                      const linked = contents.find((c) => c.id === t.content_id);
                      return (
                        <li key={t.id} className="px-4 py-3">
                          <p className="text-sm text-gray-900">{t.title}</p>
                          {linked && (
                            <p className="text-xs text-gray-400">↳ 关联：{linked.title}</p>
                          )}
                          {t.status === "waiting" && t.waiting_reason && (
                            <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-xs text-amber-700">
                              等待原因：{t.waiting_reason}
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
