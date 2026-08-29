import { useNavigate } from "react-router";
import { useConfirmProfile, useUpdateProfile } from "~/api/profile";
import { useToast } from "~/components/ui/toast";
import { ROUTES } from "~/data/constants";
import { draftToUpdate } from "~/hooks/use-profile-form";
import type { ProfileDraft } from "~/schemas/profile";

export function useConfirmProfileFlow() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const updateProfile = useUpdateProfile();
  const confirmProfile = useConfirmProfile();

  const submit = async (values: ProfileDraft) => {
    try {
      await updateProfile.mutateAsync(draftToUpdate(values));
      await confirmProfile.mutateAsync();
      notify("Profile saved");
      navigate(ROUTES.jobs, { replace: true });
    } catch {
      notify("Could not save your profile. Try again.", "error");
    }
  };

  return { submit, pending: updateProfile.isPending || confirmProfile.isPending };
}
