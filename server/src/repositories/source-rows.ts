import type { JobSource, SourceKindName } from "@/types/resume";

export interface SourceRow {
  id: string;
  kind: "greenhouse" | "lever";
  board_token: string;
  company_id: string | null;
  label: string;
  is_enabled: number;
  interval_minutes: number;
  cursor: string | null;
  last_run_at: string | null;
  next_run_at: string | null;
  last_error: string | null;
  consecutive_failures: number;
}

export function toJobSource(row: SourceRow): JobSource {
  return {
    id: row.id,
    kind: row.kind as SourceKindName,
    boardToken: row.board_token,
    companyId: row.company_id,
    label: row.label,
    isEnabled: row.is_enabled === 1,
    intervalMinutes: row.interval_minutes,
    cursor: row.cursor,
    lastRunAt: row.last_run_at,
    nextRunAt: row.next_run_at,
    lastError: row.last_error,
    consecutiveFailures: row.consecutive_failures,
  };
}
