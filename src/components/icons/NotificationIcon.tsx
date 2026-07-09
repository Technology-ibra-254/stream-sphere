import type { ComponentProps } from "react";
import { Bell } from "lucide-react";

type Props = ComponentProps<typeof Bell>;

export const NotificationIcon = (props: Props) => <Bell {...props} aria-hidden="true" />;

export default NotificationIcon;
