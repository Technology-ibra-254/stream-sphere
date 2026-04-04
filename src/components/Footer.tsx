import { Link } from "react-router-dom";
import { Download, ExternalLink } from "lucide-react";
import logo from "@/assets/logo.png";
import { useInstalledApp } from "@/hooks/use-installed-app";
import ExternalAnchor from "@/components/ExternalAnchor";

const SOCIALS = [
  {
    label: "Facebook",
    url: "https://www.facebook.com/ibrahim.khazri.12",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
    ),
  },
  {
    label: "Instagram",
    url: "https://www.instagram.com/officialahim11.ke?igsh=MXdhNjZ2aWNtdW5jYQ==",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" /></svg>
    ),
  },
  {
    label: "X",
    url: "https://x.com/ibrahim11_tech",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
    ),
  },
  {
    label: "LinkedIn",
    url: "https://ke.linkedin.com/in/ibrah-k-tech-aa6866258",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
    ),
  },
];

const Footer = () => {
  const isInstalledApp = useInstalledApp();

  return (
    <footer className="bg-card border-t border-border pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <img src={logo} alt="iBlix" className="h-8 w-auto mb-3" />
            <p className="text-sm text-muted-foreground leading-relaxed">
              Stream your favorite movies and TV series instantly. Powered by iBK Digital Tech.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">Quick Links</h3>
            <div className="space-y-2">
              <Link to="/" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">Home</Link>
              <Link to="/browse?type=movie" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">Movies</Link>
              <Link to="/browse?type=tv" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">TV Series</Link>
              <Link to="/search" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">Search</Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3">Legal</h3>
            <div className="space-y-2">
              <Link to="/privacy" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">Terms of Service</Link>
              <Link to="/settings" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">Settings</Link>
              <Link to="/about" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">About / Credits</Link>
            </div>
          </div>

          <div>
            {!isInstalledApp && (
              <>
                <h3 className="text-sm font-semibold text-foreground mb-3">Get the App</h3>
                <a
                  href="/downloads/iblix-app.apk"
                  download
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors mb-4"
                >
                  <Download className="h-4 w-4" /> Download APK
                </a>
              </>
            )}

            <h3 className={`text-sm font-semibold text-foreground mb-3 ${isInstalledApp ? "" : "mt-4"}`}>Follow Us</h3>
            <div className="flex gap-3">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                  aria-label={s.label}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} iBlix. All rights reserved.
          </p>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            Developed by <a href="https://www.ibkdigitaltech.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">K.Ibrahim <ExternalLink className="h-3 w-3" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
