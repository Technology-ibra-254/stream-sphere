import type { ComponentProps } from "react";
import { ClipboardList } from "lucide-react";

type Props = ComponentProps<typeof ClipboardList>;

export const TermsClipboardIcon = (props: Props) => <ClipboardList {...props} aria-hidden="true" />;

export default TermsClipboardIcon;
