import iconUrl from "@/assets/series-icon.png";

interface Props {
  className?: string;
  size?: number;
}

export const SeriesStackIcon = ({ className, size = 24 }: Props) => (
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

export default SeriesStackIcon;
