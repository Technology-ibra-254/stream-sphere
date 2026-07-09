import type { ComponentProps } from "react";
import { Settings } from "lucide-react";

type Props = ComponentProps<typeof Settings>;

export const SettingsGearIcon = (props: Props) => <Settings {...props} aria-hidden="true" />;

export default SettingsGearIcon;
