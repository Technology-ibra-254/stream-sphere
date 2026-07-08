import menuAsset from "@/assets/menu-icon.png.asset.json";

interface MenuIconProps {
  size?: number;
  className?: string;
}

const MenuIcon = ({ size = 24, className = "" }: MenuIconProps) => (
  <img
    src={menuAsset.url}
    alt=""
    aria-hidden="true"
    loading="lazy"
    width={size}
    height={size}
    style={{ width: size, height: size }}
    className={`object-contain ${className}`}
  />
);

export default MenuIcon;
