import asset from "@/assets/clapperboard-icon.png.asset.json";

interface ClapperboardPlayIconProps {
  className?: string;
  size?: number;
  strokeWidth?: number;
  absoluteStrokeWidth?: boolean;
  fill?: string;
}

export const ClapperboardPlayIcon = ({
  className,
  size = 24,
}: ClapperboardPlayIconProps) => {
  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        maskImage: `url(${asset.url})`,
        WebkitMaskImage: `url(${asset.url})`,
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
};

export default ClapperboardPlayIcon;
