import type { ComponentProps } from "react";
import { Home } from "lucide-react";

type Props = ComponentProps<typeof Home>;

export const HomeIcon = (props: Props) => <Home {...props} aria-hidden="true" />;

export default HomeIcon;
