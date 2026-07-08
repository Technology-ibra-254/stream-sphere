import asset from "@/assets/notification-icon.png.asset.json";

interface Props {
  className?: string;
  size?: number;
  strokeWidth?: number;
  absoluteStrokeWidth?: boolean;
  fill?: string;
}

export const NotificationIcon = ({ className, size = 24 }: Props) => (
  <img
    src={asset.url}
    alt=""
    className={`object-contain ${className ?? ""}`}
    width={size}
    height={size}
    style={{ display: "block" }}
    aria-hidden="true"
  />
);

export default NotificationIcon;
