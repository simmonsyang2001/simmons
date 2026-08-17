"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAccountFilter } from "@/components/account-filter-provider";
import { useT } from "@/components/i18n-provider";
import type { Account, Content, Material } from "@/types/database";

export function MaterialsBoard() {
  const { filter } = useAccountFilter();
  const { t } = useT();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [newLabel, setNewLabel] = useState("");
  const [loading, setLoading] = useState(true);

  const targetAccountIds =
    filter === "ALL"
      ? []
      : accounts.filter((a) => a.type === filter).map((a) => a.id);

  async function load() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.getSession();
    const [{ data: acc }, { data: cts }, { data: mts }] = await Promise.all([
      supabase.from("accounts").select("*"),
      supabase.from("contents").select("*").order("created_at", { ascending: false }),
      supabase.from("materials").select("*"),
    ]);
    setAccounts(acc ?? []);
    setContents(cts ?? []);
    setMaterials(mts ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 过滤后的内容列表
  const visibleContents =
    filter === "ALL"
      ? contents
      : contents.filter((c) => targetAccountIds.includes(c.account_id));

  const active = visibleContents.find((c) => c.id === activeId) ?? visibleContents[0];
  const items = materials.filter((m) => m.content_id === active?.id);

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim() || !active) return;
    const supabase = createClient();
    const uid = (await supabase.auth.getUser()).data.user?.id;
    await supabase.from("materials").insert({
      content_id: active.id,
      label: newLabel.trim(),
      checked: false,
      user_id: uid ?? null,
    });
    setNewLabel("");
    load();
  }

  async function toggle(id: string, checked: boolean) {
    const supabase = createClient();
    await supabase.from("materials").update({ checked: !checked }).eq("id", id);
    load();
  }

  async function remove(id: string) {
    const supabase = createClient();
    await supabase.from("materials").delete().eq("id", id);
    load();
  }

  if (loading) return <p className="text-sm text-gray-400">{t("common.loading")}</p>;

  return (
    <div className="grid gap-3 sm:gap-4 grid-cols-1 lg:grid-cols-3">
      {/* 左侧：内容列表 */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900">
          {t("materials.contentList")}（{filter}）· {visibleContents.length}
        </div>
        <ul className="max-h-[60vh] divide-y divide-gray-100 overflow-y-auto">
          {visibleContents.length === 0 ? (
            <li className="px-4 py-3 text-xs text-gray-400">{t("materials.noContent")}</li>
          ) : (
            visibleContents.map((c) => {
              const itemsHere = materials.filter((m) => m.content_id === c.id);
              const done = itemsHere.filter((m) => m.checked).length;
              const acc = accounts.find((a) => a.id === c.account_id);
              return (
                <li key={c.id}>
                  <button
                    onClick={() => setActiveId(c.id)}
                    className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm hover:bg-gray-50 ${
                      active?.id === c.id ? "bg-gray-50" : ""
                    }`}
                  >
                    <span className="flex-1 truncate">
                      <span className="font-medium text-gray-900">{c.title}</span>
                      <span className="ml-2 text-xs text-gray-400">{acc?.type}</span>
                    </span>
                    <span className="text-xs text-gray-500">
                      {done}/{itemsHere.length}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>

      {/* 右侧：素材清单 */}
      <div className="rounded-xl border border-gray-200 bg-white lg:col-span-2">
        <div className="border-b border-gray-100 px-4 py-3">
          <p className="text-sm font-semibold text-gray-900">
            {active ? `${t("materials.title")}：${active.title}` : t("materials.selectToStart")}
          </p>
        </div>

        {active && (
          <form onSubmit={addItem} className="flex flex-col gap-2 border-b border-gray-100 px-4 py-3 sm:flex-row">
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder={t("materials.addPlaceholder")}
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-gray-900"
            />
            <button
              type="submit"
              className="rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 sm:w-auto"
            >
              {t("common.add")}
            </button>
          </form>
        )}

        <ul className="divide-y divide-gray-100">
          {!active ? (
            <li className="px-4 py-3 text-sm text-gray-400">{t("materials.selectToStart")}</li>
          ) : items.length === 0 ? (
            <li className="px-4 py-3 text-sm text-gray-400">{t("materials.noMaterials")}</li>
          ) : (
            items.map((m) => (
              <li key={m.id} className="flex items-center justify-between px-4 py-2.5">
                <label className="flex flex-1 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={m.checked}
                    onChange={() => toggle(m.id, m.checked)}
                    className="h-4 w-4"
                  />
                  <span className={m.checked ? "text-gray-400 line-through" : "text-gray-900"}>
                    {m.label}
                  </span>
                </label>
                <button
                  onClick={() => remove(m.id)}
                  className="text-xs text-gray-400 hover:text-red-600"
                >
                  {t("common.delete")}
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
