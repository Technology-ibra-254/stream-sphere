import iconUrl from "@/assets/menu-icon.png";

interface MenuIconProps {
  size?: number;
  className?: string;
}

const GRADIENT = "linear-gradient(135deg, hsl(0 85% 55%) 0%, hsl(20 95% 55%) 45%, hsl(45 100% 55%) 100%)";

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
      backgroundImage: GRADIENT,
    }}
    aria-hidden="true"
  />
);

export default MenuIcon;
