import type { Resume } from "@/types/resume";

export interface ResumeRow {
  id: string;
  user_id: string;
  r2_key: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  extracted_text: string | null;
  page_cursor: number;
  parse_status: string;
  parse_error: string | null;
  attempts: number;
  is_active: number;
  uploaded_at: string;
}

export function toResume(row: ResumeRow): Resume {
  return {
    id: row.id,
    userId: row.user_id,
    r2Key: row.r2_key,
    filename: row.filename,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    extractedText: row.extracted_text,
    pageCursor: row.page_cursor,
    parseStatus: row.parse_status,
    parseError: row.parse_error,
    attempts: row.attempts,
    isActive: row.is_active === 1,
    uploadedAt: row.uploaded_at,
  };
}
