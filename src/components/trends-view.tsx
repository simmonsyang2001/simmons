"use client";

import { useEffect, useState } from "react";
import { useAccountFilter } from "@/components/account-filter-provider";

type Inspiration = {
  id: string;
  title: string;
  url: string;
  note: string;
  accountType: "ALL" | "WORK" | "PERSONAL";
  createdAt: number;
};

const STORAGE_KEY = "trend_inspirations";

function loadAll(): Inspiration[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveAll(items: Inspiration[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function TrendsView() {
  const { filter } = useAccountFilter();
  const [items, setItems] = useState<Inspiration[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    setItems(loadAll());
  }, []);

  const visible = items.filter((i) => i.accountType === "ALL" || i.accountType === filter);

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const next: Inspiration = {
      id: crypto.randomUUID(),
      title: title.trim(),
      url: url.trim(),
      note: note.trim(),
      accountType: filter,
      createdAt: Date.now(),
    };
    const updated = [next, ...items];
    setItems(updated);
    saveAll(updated);
    setTitle("");
    setUrl("");
    setNote("");
  }

  function remove(id: string) {
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    saveAll(updated);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={add} className="rounded-xl border border-gray-200 bg-white p-4">
        <h3 className="mb-3 text-sm font-semibold text-gray-900">
          收藏灵感（{filter}）
        </h3>
        <div className="space-y-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="灵感标题（如：小红书爆款封面套路）"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
          />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="链接（可选）"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
          />
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="备注 / 想法 / 适用场景"
            rows={2}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
          />
          <button
            type="submit"
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            添加到灵感库
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900">
          灵感库 · {visible.length} 条
        </div>
        {visible.length === 0 ? (
          <p className="px-4 py-6 text-sm text-gray-400">还没有收藏，上面添加一条</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {visible.map((i) => (
              <li key={i.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{i.title}</p>
                    {i.url && (
                      <a
                        href={i.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-blue-600 hover:underline"
                      >
                        {i.url}
                      </a>
                    )}
                    {i.note && (
                      <p className="mt-1 text-sm text-gray-700">{i.note}</p>
                    )}
                    <p className="mt-1 text-xs text-gray-400">
                      {new Date(i.createdAt).toLocaleString()} · {i.accountType}
                    </p>
                  </div>
                  <button
                    onClick={() => remove(i.id)}
                    className="text-xs text-gray-400 hover:text-red-600"
                  >
                    删除
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}