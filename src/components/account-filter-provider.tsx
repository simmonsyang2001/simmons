"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type AccountFilter = "ALL" | "WORK" | "PERSONAL";

interface AccountFilterContextValue {
  filter: AccountFilter;
  setFilter: (f: AccountFilter) => void;
}

const AccountFilterContext = createContext<AccountFilterContextValue | null>(null);

const STORAGE_KEY = "account_filter";

// 同步读取（SSR 安全）
function readStored(): AccountFilter {
  if (typeof window === "undefined") return "ALL";
  const v = localStorage.getItem(STORAGE_KEY);
  return v === "WORK" || v === "PERSONAL" ? v : "ALL";
}

export function AccountFilterProvider({ children }: { children: ReactNode }) {
  // 第一次渲染就用 localStorage 的值，避免"先 ALL 后切"的闪烁
  const [filter, setFilterState] = useState<AccountFilter>("ALL");

  // mount 后同步一次（覆盖 SSR 的"ALL"默认）
  useEffect(() => {
    setFilterState(readStored());

    // 跨 tab / 跨页面同步：监听 storage 事件
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setFilterState(readStored());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function setFilter(f: AccountFilter) {
    setFilterState(f);
    localStorage.setItem(STORAGE_KEY, f);
    // 触发同 tab 内其他组件实例的同步（手动派发 storage 事件）
    window.dispatchEvent(
      new StorageEvent("storage", { key: STORAGE_KEY, newValue: f }),
    );
  }

  return (
    <AccountFilterContext.Provider value={{ filter, setFilter }}>
      {children}
    </AccountFilterContext.Provider>
  );
}

export function useAccountFilter() {
  const ctx = useContext(AccountFilterContext);
  if (!ctx) throw new Error("useAccountFilter 必须在 AccountFilterProvider 内使用");
  return ctx;
}