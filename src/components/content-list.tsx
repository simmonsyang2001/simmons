"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAccountFilter } from "@/components/account-filter-provider";
import type { Account, Content, ContentStatus, PlatformType } from "@/types/database";
import { useT } from "@/components/i18n-provider";

function useStatusLabels(): Record<ContentStatus, string> {
  const { t } = useT();
  return {
    idea: t("content.status.idea"),
    planned: t("content.status.planned"),
    research: t("content.status.research"),
    preparation: t("content.status.preparation"),
    shooting: t("content.status.shooting"),
    editing: t("content.status.editing"),
    copywriting: t("content.status.copywriting"),
    review: t("content.status.review"),
    scheduled: t("content.status.scheduled"),
    posted: t("content.status.posted"),
  };
}

const STATUS_FLOW: ContentStatus[] = [
  "idea", "planned", "research", "preparation", "shooting",
  "editing", "copywriting", "review", "scheduled", "posted",
];

const PLATFORMS: PlatformType[] = ["xiaohongshu", "instagram", "tiktok"];

export function ContentList() {
  const { filter } = useAccountFilter();
  const { t } = useT();
  const STATUS_LABELS = useStatusLabels();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<PlatformType>("xiaohongshu");
  const [accountId, setAccountId] = useState<string>("");
  const [adding, setAdding] = useState(false);

  // 行内编辑状态
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPlatform, setEditPlatform] = useState<PlatformType>("xiaohongshu");
  const [editStatus, setEditStatus] = useState<ContentStatus>("idea");
  const [saving, setSaving] = useState(false);

  const targetAccountIds =
    filter === "ALL" ? accounts.map((a) => a.id) : accounts.filter((a) => a.type === filter).map((a) => a.id);

  async function load() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.getSession();
    const [{ data: acc }, { data: cts }] = await Promise.all([
      supabase.from("accounts").select("*"),
      supabase.from("contents").select("*").order("created_at", { ascending: false }),
    ]);
    setAccounts(acc ?? []);
    setContents(cts ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      setAccountId("");
      load();
    } else {
      alert("新增失败：" + error.message);
    }
  }

  async function advance(id: string, current: ContentStatus) {
    const idx = STATUS_FLOW.indexOf(current);
    if (idx < 0 || idx >= STATUS_FLOW.length - 1) return;
    const next = STATUS_FLOW[idx + 1];
    const supabase = createClient();
    await supabase.from("contents").update({ status: next }).eq("id", id);
    load();
  }

  function startEdit(c: Content) {
    setEditingId(c.id);
    setEditTitle(c.title);
    setEditPlatform((c.platform ?? "xiaohongshu") as PlatformType);
    setEditStatus(c.status);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function saveEdit(id: string) {
    if (!editTitle.trim()) return;
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("contents")
      .update({
        title: editTitle.trim(),
        platform: editPlatform,
        status: editStatus,
      })
      .eq("id", id);
    setSaving(false);
    if (!error) {
      setEditingId(null);
      load();
    } else {
      alert(error.message);
    }
  }

  async function remove(id: string) {
    if (!confirm(t("content.deleteConfirm"))) return;
    const supabase = createClient();
    const { error } = await supabase.from("contents").delete().eq("id", id);
    if (!error) load();
    else alert(error.message);
  }

  const visible = contents.filter((c) => targetAccountIds.includes(c.account_id));

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 新增表单 */}
      <form onSubmit={handleAdd} className="rounded-xl border border-gray-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-semibold text-gray-900">{t("content.addTitle")}</h3>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("content.titlePlaceholder")}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-gray-900 sm:flex-1 sm:min-w-[200px]"
          />
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-gray-900 sm:w-auto"
          >
            <option value="">{t("content.selectAccount")}</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}（{a.type}）
              </option>
            ))}
          </select>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as PlatformType)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-gray-900 sm:w-auto"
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
            className="w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50 sm:w-auto"
          >
            {adding ? t("common.adding") : t("common.add")}
          </button>
        </div>
      </form>

      {/* 列表 */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900">
          {t("content.countLabel")}（{filter === "ALL" ? t("filter.all") : t(`filter.${filter.toLowerCase()}`)}）· {visible.length}
        </div>
        {loading ? (
          <p className="px-4 py-6 text-sm text-gray-400">{t("common.loading")}</p>
        ) : visible.length === 0 ? (
          <p className="px-4 py-6 text-sm text-gray-400">{t("content.empty")}</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {visible.map((c) => {
              const acc = accounts.find((a) => a.id === c.account_id);
              const nextIdx = STATUS_FLOW.indexOf(c.status);
              const canAdvance = nextIdx >= 0 && nextIdx < STATUS_FLOW.length - 1;
              const nextLabel = canAdvance ? STATUS_LABELS[STATUS_FLOW[nextIdx + 1]] : "";
              const isEditing = editingId === c.id;

              if (isEditing) {
                return (
                  <li key={c.id} className="space-y-2 px-4 py-3">
                    <input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
                      placeholder={t("content.editTitlePlaceholder")}
                    />
                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                      <select
                        value={editPlatform}
                        onChange={(e) => setEditPlatform(e.target.value as PlatformType)}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      >
                        {PLATFORMS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as ContentStatus)}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      >
                        {STATUS_FLOW.map((s) => (
                          <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => saveEdit(c.id)}
                        disabled={saving}
                        className="rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                      >
                        {saving ? t("common.saving") : t("common.save")}
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        {t("common.cancel")}
                      </button>
                    </div>
                  </li>
                );
              }

              return (
                <li key={c.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900">{c.title}</p>
                    <p className="text-xs text-gray-400">
                      {acc?.name} · {c.platform ?? "—"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                      {STATUS_LABELS[c.status]}
                    </span>
                    {canAdvance && (
                      <button
                        onClick={() => advance(c.id, c.status)}
                        title={`${t("content.advanceTo")} ${nextLabel}`}
                        className="shrink-0 rounded-full bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800"
                      >
                        → {nextLabel}
                      </button>
                    )}
                    <button
                      onClick={() => startEdit(c)}
                      className="shrink-0 rounded-full border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      {t("common.edit")}
                    </button>
                    <button
                      onClick={() => remove(c.id)}
                      className="shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      {t("common.delete")}
                    </button>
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