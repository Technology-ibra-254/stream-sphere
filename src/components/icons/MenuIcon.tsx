import { Menu } from "lucide-react";

interface MenuIconProps {
  size?: number;
  className?: string;
}

const MenuIcon = ({ size = 24, className = "" }: MenuIconProps) => (
  <Menu size={size} className={className} aria-hidden="true" />
);

export default MenuIcon;
