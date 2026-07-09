import type { ComponentProps } from "react";
import { Download } from "lucide-react";

type Props = ComponentProps<typeof Download>;

export const DownloadCloudIcon = (props: Props) => <Download {...props} aria-hidden="true" />;

export default DownloadCloudIcon;
