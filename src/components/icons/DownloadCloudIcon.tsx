import asset from "@/assets/download-icon.png.asset.json";

interface Props {
  className?: string;
  size?: number;
  strokeWidth?: number;
  absoluteStrokeWidth?: boolean;
  fill?: string;
}

export const DownloadCloudIcon = ({ className, size = 24 }: Props) => (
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

export default DownloadCloudIcon;
