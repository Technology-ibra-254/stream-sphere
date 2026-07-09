import type { ComponentProps } from "react";
import { Clapperboard } from "lucide-react";

type ClapperboardPlayIconProps = ComponentProps<typeof Clapperboard>;

export const ClapperboardPlayIcon = (props: ClapperboardPlayIconProps) => (
  <Clapperboard {...props} aria-hidden="true" />
);

export default ClapperboardPlayIcon;
