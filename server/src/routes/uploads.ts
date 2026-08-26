import { validationError } from "../lib/errors";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46];
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04];

function startsWith(bytes: Uint8Array, magic: number[]): boolean {
  return magic.every((byte, index) => bytes[index] === byte);
}

export function assertValidResume(bytes: Uint8Array, filename: string): string {
  if (bytes.byteLength === 0) {
    throw validationError("That file is empty");
  }

  if (startsWith(bytes, PDF_MAGIC)) {
    return "application/pdf";
  }

  if (startsWith(bytes, ZIP_MAGIC)) {
    if (!filename.toLowerCase().endsWith(".docx")) {
      throw validationError("Upload a PDF or DOCX résumé");
    }
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }

  throw validationError("Upload a PDF or DOCX résumé");
}
