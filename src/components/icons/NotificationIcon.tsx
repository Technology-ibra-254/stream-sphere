import { Bell } from "lucide-react";

type Props = React.ComponentProps<typeof Bell>;

export const NotificationIcon = (props: Props) => <Bell {...props} aria-hidden="true" />;

export default NotificationIcon;
