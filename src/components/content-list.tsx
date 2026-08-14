"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAccountFilter } from "@/components/account-filter-provider";
import type { Account, Content, ContentStatus, PlatformType } from "@/types/database";

const STATUS_LABELS: Record<ContentStatus, string> = {
  idea: "Idea",
  planned: "Planned",
  research: "Research",
  preparation: "Preparation",
  shooting: "Shooting",
  editing: "Editing",
  copywriting: "Copywriting",
  review: "Review",
  scheduled: "Scheduled",
  posted: "Posted",
};

const STATUS_FLOW: ContentStatus[] = [
  "idea", "planned", "research", "preparation", "shooting",
  "editing", "copywriting", "review", "scheduled", "posted",
];

const PLATFORMS: PlatformType[] = ["xiaohongshu", "instagram", "tiktok"];

export function ContentList() {
  const { filter } = useAccountFilter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);

  // 新增表单状态
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<PlatformType>("xiaohongshu");
  const [accountId, setAccountId] = useState<string>("");
  const [adding, setAdding] = useState(false);

  // 当前筛选对应的账号 id 列表
  const targetAccountIds =
    filter === "ALL" ? accounts.map((a) => a.id) : accounts.filter((a) => a.type === filter).map((a) => a.id);

  async function load() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.getSession();

    const { data: acc } = await supabase.from("accounts").select("*");
    setAccounts(acc ?? []);

    const { data: cts } = await supabase
      .from("contents")
      .select("*")
      .order("created_at", { ascending: false });
    setContents(cts ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 新增一条 content
  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !accountId) return;
    setAdding(true);
    const supabase = createClient();
    const uid = (await supabase.auth.getUser()).data.user?.id;
    const { error } = await supabase.from("contents").insert({
      title: title.trim(),
      account_id: accountId,
      platform,
      status: "idea",
      user_id: uid ?? null,
    });
    setAdding(false);
    if (!error) {
      setTitle("");
      load();
    } else {
      alert("新增失败：" + error.message);
    }
  }

  // 按当前筛选过滤
  const visible = contents.filter((c) => targetAccountIds.includes(c.account_id));

  async function advance(id: string, current: ContentStatus) {
    const idx = STATUS_FLOW.indexOf(current);
    if (idx < 0 || idx >= STATUS_FLOW.length - 1) return;
    const next = STATUS_FLOW[idx + 1];
    const supabase = createClient();
    await supabase.from("contents").update({ status: next }).eq("id", id);
    load();
  }

  return (
    <div className="space-y-6">
      {/* 新增表单 */}
      <form onSubmit={handleAdd} className="rounded-xl border border-gray-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-semibold text-gray-900">新增内容</h3>
        <div className="flex flex-wrap gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="内容标题 / 主题"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
          />
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
          >
            <option value="">选择账号…</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}（{a.type}）
              </option>
            ))}
          </select>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as PlatformType)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
          >
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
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
      </form>

      {/* 列表 */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900">
          内容列表（{filter === "ALL" ? "All Accounts" : filter}）· 共 {visible.length} 条
        </div>
        {loading ? (
          <p className="px-4 py-6 text-sm text-gray-400">加载中…</p>
        ) : visible.length === 0 ? (
          <p className="px-4 py-6 text-sm text-gray-400">还没有内容，上面添加一条吧。</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {visible.map((c) => {
              const acc = accounts.find((a) => a.id === c.account_id);
              return (
                <li key={c.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{c.title}</p>
                    <p className="text-xs text-gray-400">
                      {acc?.name} · {c.platform ?? "未定平台"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                      {STATUS_LABELS[c.status]}
                    </span>
                    {c.status !== "posted" && (
                      <button
                        onClick={() => advance(c.id, c.status)}
                        title={`推进到 ${STATUS_LABELS[STATUS_FLOW[STATUS_FLOW.indexOf(c.status) + 1]]}`}
                        className="rounded-full bg-gray-900 px-3 py-1 text-xs font-medium text-white hover:bg-gray-800"
                      >
                        →
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
