import { TextAreaField } from "~/components/ui/field";
import { InputField } from "~/components/ui/field";
import type { ApplicationAnswer } from "~/types/applications";

const SOURCE_LABELS: Record<ApplicationAnswer["source"], string | null> = {
  profile: null,
  ai: "Drafted for you",
  user: "Edited",
};

function SourceTag({ source }: { source: ApplicationAnswer["source"] }) {
  const label = SOURCE_LABELS[source];
  if (!label) return null;

  return (
    <span className="rounded-full bg-surface-raised px-2 py-0.5 text-[10px] font-medium text-secondary">
      {label}
    </span>
  );
}

interface AnswerEditorProps {
  answer: ApplicationAnswer;
  onChange: (value: string) => void;
}

export function AnswerEditor({ answer, onChange }: AnswerEditorProps) {
  const isLong = answer.answer.length > 90 || answer.source === "ai";

  const shared = {
    label: answer.question,
    value: answer.answer,
    badge: <SourceTag source={answer.source} />,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };

  return isLong ? <TextAreaField {...shared} rows={5} /> : <InputField {...shared} />;
}
