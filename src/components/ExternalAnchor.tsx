import React from "react";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { openUrl } from "@/lib/open-url";

interface ExternalAnchorProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "onClick"> {
  href: string;
  children: React.ReactNode;
}

/**
 * Drop-in replacement for <a target="_blank">.
 * In installed apps, intercepts the click and opens in the in-app browser.
 * On the website, behaves like a normal link.
 */
const ExternalAnchor = ({ href, children, download, ...props }: ExternalAnchorProps) => {
  const isInstalled = useInstalledApp();

  if (isInstalled && !download) {
    return (
      <button
        type="button"
        {...(props as any)}
        onClick={() => openUrl(href)}
      >
        {children}
      </button>
    );
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" download={download} {...props}>
      {children}
    </a>
  );
};

export default ExternalAnchor;
