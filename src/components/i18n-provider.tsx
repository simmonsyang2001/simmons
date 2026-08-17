"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import zh from "@/messages/zh.json";
import en from "@/messages/en.json";

export type Locale = "zh" | "en";

const STORAGE_KEY = "app_locale";

const MESSAGES: Record<Locale, any> = { zh, en };

type TFn = (key: string, params?: Record<string, string | number>) => string;

interface I18nContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: TFn;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function readStored(): Locale {
  if (typeof window === "undefined") return "zh";
  const v = localStorage.getItem(STORAGE_KEY);
  return v === "en" || v === "zh" ? v : "zh";
}

function lookup(messages: any, key: string): string {
  const parts = key.split(".");
  let cur: any = messages;
  for (const p of parts) {
    if (cur == null) return key;
    cur = cur[p];
  }
  return typeof cur === "string" ? cur : key;
}

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, name) => {
    const v = params[name];
    return v === undefined || v === null ? `{${name}}` : String(v);
  });
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("zh");

  useEffect(() => {
    setLocaleState(readStored());
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setLocaleState(readStored());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function setLocale(l: Locale) {
    setLocaleState(l);
    localStorage.setItem(STORAGE_KEY, l);
    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY, newValue: l }));
  }

  const t: TFn = (key, params) => interpolate(lookup(MESSAGES[locale], key), params);

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useT(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (ctx) return ctx;
  // Fallback for prerender or unguarded usage: default to zh
  const fallback: TFn = (key, params) => {
    const raw = lookup(zh, key);
    return interpolate(raw, params);
  };
  return { locale: "zh", setLocale: () => {}, t: fallback };
}

export function LanguageSwitcher() {
  const { locale, setLocale } = useT();
  return (
    <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
      <button
        onClick={() => setLocale("zh")}
        className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition ${
          locale === "zh" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
        }`}
        title="中文"
      >
        中文
      </button>
      <button
        onClick={() => setLocale("en")}
        className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition ${
          locale === "en" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
        }`}
        title="English"
      >
        EN
      </button>
    </div>
  );
}
