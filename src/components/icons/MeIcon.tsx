import type { ComponentProps } from "react";
import { UserRound } from "lucide-react";

type Props = ComponentProps<typeof UserRound>;

export const MeIcon = (props: Props) => <UserRound {...props} aria-hidden="true" />;

export default MeIcon;
