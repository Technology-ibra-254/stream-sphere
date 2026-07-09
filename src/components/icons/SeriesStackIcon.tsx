import type { ComponentProps } from "react";
import { Library } from "lucide-react";

type Props = ComponentProps<typeof Library>;

export const SeriesStackIcon = (props: Props) => <Library {...props} aria-hidden="true" />;

export default SeriesStackIcon;
