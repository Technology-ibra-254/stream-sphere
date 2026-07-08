import asset from "@/assets/download-icon.png.asset.json";

interface Props {
  className?: string;
  size?: number;
  strokeWidth?: number;
  absoluteStrokeWidth?: boolean;
  fill?: string;
}

export const DownloadCloudIcon = ({ className, size = 24 }: Props) => (
  <img
    src={asset.url}
    alt=""
    aria-hidden="true"
    width={size}
    height={size}
    className={className}
    style={{ width: size, height: size, objectFit: "contain" }}
    draggable={false}
  />
);

export default DownloadCloudIcon;
