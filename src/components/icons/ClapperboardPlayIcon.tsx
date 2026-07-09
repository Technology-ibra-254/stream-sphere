import { Clapperboard } from "lucide-react";

type ClapperboardPlayIconProps = React.ComponentProps<typeof Clapperboard>;

export const ClapperboardPlayIcon = (props: ClapperboardPlayIconProps) => (
  <Clapperboard {...props} aria-hidden="true" />
);

export default ClapperboardPlayIcon;
