import { Settings } from "lucide-react";

type Props = React.ComponentProps<typeof Settings>;

export const SettingsGearIcon = (props: Props) => <Settings {...props} aria-hidden="true" />;

export default SettingsGearIcon;
