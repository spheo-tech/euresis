export interface Resume {
  id: string;
  userId: string;
  r2Key: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string | null;
  pageCursor: number;
  parseStatus: string;
  parseError: string | null;
  attempts: number;
  isActive: boolean;
  uploadedAt: string;
}

export type CreateResumeInput = Pick<
  Resume,
  "userId" | "r2Key" | "filename" | "mimeType" | "sizeBytes"
>;

export type SourceKindName = "greenhouse" | "lever";

export interface JobSource {
  id: string;
  kind: SourceKindName;
  boardToken: string;
  companyId: string | null;
  label: string;
  isEnabled: boolean;
  intervalMinutes: number;
  cursor: string | null;
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastError: string | null;
  consecutiveFailures: number;
}
