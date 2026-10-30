import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import logo from "@/assets/logo.png";

const Footer = () => {
  return (
    <footer className="bg-card border-t border-border pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <img src={logo} alt="iBlix" className="h-8 w-auto mb-3" />
            <p className="text-sm text-muted-foreground leading-relaxed">
              Stream your favorite movies and TV series with the iBlix team.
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
            <h3 className="text-sm font-semibold text-foreground mb-3">iBlix Support</h3>
            <div className="space-y-2">
              <Link to="/help" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">Help Center</Link>
              <a href="mailto:iblix.app@gmail.com" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                <Mail className="h-4 w-4" /> iblix.app@gmail.com
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} iBlix. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
