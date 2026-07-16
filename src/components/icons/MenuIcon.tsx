import iconUrl from "@/assets/menu-icon.png";

interface MenuIconProps {
  size?: number;
  className?: string;
}

const MenuIcon = ({ size = 24, className = "" }: MenuIconProps) => (
  <div
    className={className}
    style={{
      width: size,
      height: size,
      maskImage: `url(${iconUrl})`,
      WebkitMaskImage: `url(${iconUrl})`,
      maskSize: "contain",
      WebkitMaskSize: "contain",
      maskRepeat: "no-repeat",
      WebkitMaskRepeat: "no-repeat",
      maskPosition: "center",
      WebkitMaskPosition: "center",
      backgroundColor: "currentColor",
    }}
    aria-hidden="true"
  />
);

export default MenuIcon;
