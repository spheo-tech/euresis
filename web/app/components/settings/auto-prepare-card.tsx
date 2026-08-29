import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/layout";

interface AutoPrepareCardProps {
  enabled: boolean;
  pending: boolean;
  onToggle: () => void;
}

export function AutoPrepareCard({ enabled, pending, onToggle }: AutoPrepareCardProps) {
  return (
    <Card className="mb-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-heading">
            Prepare applications ahead of time
          </h2>
          <p className="mt-1 text-xs text-secondary">
            We draft answers for strong matches before you open them. You still send each one
            yourself.
          </p>
        </div>
        <Button variant={enabled ? "primary" : "secondary"} onClick={onToggle} loading={pending}>
          {enabled ? "On" : "Off"}
        </Button>
      </div>
    </Card>
  );
}
