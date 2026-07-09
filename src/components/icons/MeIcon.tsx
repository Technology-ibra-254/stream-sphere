import { UserRound } from "lucide-react";

type Props = React.ComponentProps<typeof UserRound>;

export const MeIcon = (props: Props) => <UserRound {...props} aria-hidden="true" />;

export default MeIcon;
