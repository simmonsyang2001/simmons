"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type AccountFilter = "ALL" | "WORK" | "PERSONAL";

interface AccountFilterContextValue {
  filter: AccountFilter;
  setFilter: (f: AccountFilter) => void;
}

const AccountFilterContext = createContext<AccountFilterContextValue | null>(null);

const STORAGE_KEY = "account_filter";

export function AccountFilterProvider({ children }: { children: ReactNode }) {
  const [filter, setFilterState] = useState<AccountFilter>("ALL");

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as AccountFilter | null;
    if (stored) setFilterState(stored);
  }, []);

  function setFilter(f: AccountFilter) {
    setFilterState(f);
    localStorage.setItem(STORAGE_KEY, f);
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
