import UpdateDialog from "./UpdateDialog";
import { canCheckForNativeUpdates } from "@/services/app-updater";

/**
 * Silent auto-check that mounts once at app root. On native Android it fetches
 * the update manifest and, if a newer version exists (and hasn't been skipped),
 * opens the UpdateDialog. On web it renders nothing.
 */
const UpdateChecker = () => {
  if (!canCheckForNativeUpdates()) return null;
  return <UpdateDialog />;
};

export default UpdateChecker;
