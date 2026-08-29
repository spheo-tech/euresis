import { ResumeDropzone } from "~/components/onboarding/resume-dropzone";
import { Button } from "~/components/ui/button";
import { Section } from "~/components/ui/section";

interface ResumeSectionProps {
  filename: string | undefined;
  file: File | null;
  pending: boolean;
  onSelect: (file: File | null) => void;
  onUpload: () => void;
}

export function ResumeSection({
  filename,
  file,
  pending,
  onSelect,
  onUpload,
}: ResumeSectionProps) {
  return (
    <Section title="Résumé">
      {filename && <p className="mb-3 text-sm text-secondary">Current: {filename}</p>}
      <ResumeDropzone file={file} onSelect={onSelect} />
      {file && (
        <Button className="mt-3" fullWidth loading={pending} onClick={onUpload}>
          Replace and re-read
        </Button>
      )}
    </Section>
  );
}
