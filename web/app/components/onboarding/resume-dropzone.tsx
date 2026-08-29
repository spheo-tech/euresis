import { useRef, useState } from "react";
import { Icon } from "~/components/ui/Icon";
import { cn } from "~/lib/cn";
import { MAX_RESUME_BYTES, RESUME_ACCEPT } from "~/data/constants";

interface ResumeDropzoneProps {
  file: File | null;
  onSelect: (file: File | null) => void;
  error?: string | undefined;
}

function validate(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!name.endsWith(".pdf") && !name.endsWith(".docx")) {
    return "Upload a PDF or DOCX file";
  }
  if (file.size > MAX_RESUME_BYTES) {
    return "That file is larger than 5 MB";
  }
  return null;
}

export function ResumeDropzone({ file, onSelect, error }: ResumeDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = (candidate: File | undefined) => {
    if (!candidate) return;
    const message = validate(candidate);
    setLocalError(message);
    onSelect(message ? null : candidate);
  };

  const shown = error ?? localError;

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFile(event.dataTransfer.files[0]);
        }}
        className={cn(
          "flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors",
          dragging ? "border-primary bg-primary-muted" : "border-border bg-surface/60 hover:border-primary/40",
          shown && "border-danger",
        )}
      >
        <span className="ring-primary-soft mb-1 flex size-12 items-center justify-center rounded-xl bg-primary-muted text-primary">
          <Icon name={file ? "file" : "upload"} size={22} />
        </span>
        <span className="text-sm font-medium text-heading">
          {file ? file.name : "Upload your résumé"}
        </span>
        <span className="text-xs text-secondary">
          {file ? "Tap to choose a different file" : "PDF or DOCX, up to 5 MB"}
        </span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={RESUME_ACCEPT}
        className="sr-only"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />

      {shown && <p className="mt-1.5 text-xs text-danger">{shown}</p>}
    </div>
  );
}
