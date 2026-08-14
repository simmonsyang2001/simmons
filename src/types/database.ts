// 数据库类型定义（与 supabase/schema SQL 对齐）
// 写代码时提供自动提示，防止字段名写错。
//
// 说明（非技术）：每个 interface 对应数据库里的一张表，
// 字段名、类型都和 SQL 里建表时一致。

export type AccountType = "WORK" | "PERSONAL";
export type PlatformType = "xiaohongshu" | "instagram" | "tiktok";

export type ContentStatus =
  | "idea"
  | "planned"
  | "research"
  | "preparation"
  | "shooting"
  | "editing"
  | "copywriting"
  | "review"
  | "scheduled"
  | "posted";

export type TaskStatus = "todo" | "in_progress" | "waiting" | "review" | "done";

export interface Account {
  id: string;
  type: AccountType;
  name: string;
  note: string | null;
  created_at: string;
  user_id: string | null;
}

export interface Platform {
  id: string;
  account_id: string;
  type: PlatformType;
  handle: string | null;
  created_at: string;
  user_id: string | null;
}

export interface Content {
  id: string;
  account_id: string;
  title: string;
  body: string | null;
  platform: PlatformType | null;
  status: ContentStatus;
  scheduled_for: string | null;
  created_at: string;
  updated_at: string;
  user_id: string | null;
}

export interface Task {
  id: string;
  content_id: string | null;
  account_id: string | null;
  title: string;
  status: TaskStatus;
  waiting_reason: string | null; // 仅当 status='waiting' 时填写：为何在等待
  due_date: string | null;
  created_at: string;
  updated_at: string;
  user_id: string | null;
}

export interface Material {
  id: string;
  content_id: string;
  label: string;
  checked: boolean;
  created_at: string;
  user_id: string | null;
}

export interface CalendarEvent {
  id: string;
  content_id: string | null;
  account_id: string;
  title: string;
  event_date: string;
  created_at: string;
  user_id: string | null;
}

// Supabase 客户端泛型（可选：以后接类型更安全）
export interface Database {
  public: {
    Tables: {
      accounts: { Row: Account; Insert: Omit<Account, "id" | "created_at"> };
      platforms: { Row: Platform; Insert: Omit<Platform, "id" | "created_at"> };
      contents: { Row: Content; Insert: Omit<Content, "id" | "created_at" | "updated_at"> };
      tasks: { Row: Task; Insert: Omit<Task, "id" | "created_at" | "updated_at"> };
      materials: { Row: Material; Insert: Omit<Material, "id" | "created_at"> };
      calendar_events: { Row: CalendarEvent; Insert: Omit<CalendarEvent, "id" | "created_at"> };
    };
    Views: Record<string, unknown>;
    Functions: Record<string, unknown>;
    Enums: Record<string, unknown>;
  };
}
