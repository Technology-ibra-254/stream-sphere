import { ClipboardList } from "lucide-react";

type Props = React.ComponentProps<typeof ClipboardList>;

export const TermsClipboardIcon = (props: Props) => <ClipboardList {...props} aria-hidden="true" />;

export default TermsClipboardIcon;
