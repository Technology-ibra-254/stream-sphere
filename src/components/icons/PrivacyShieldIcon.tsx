import type { ComponentProps } from "react";
import { ShieldCheck } from "lucide-react";

type Props = ComponentProps<typeof ShieldCheck>;

export const PrivacyShieldIcon = (props: Props) => <ShieldCheck {...props} aria-hidden="true" />;

export default PrivacyShieldIcon;
