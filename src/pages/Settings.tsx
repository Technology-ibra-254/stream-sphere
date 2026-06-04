import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft, Download, Shield, FileText, Info, Mail,
  MessageCircle, Globe, ChevronRight, Bell, Eye, Moon
} from "lucide-react";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { useInstalledApp } from "@/hooks/use-installed-app";
import { openUrl } from "@/lib/open-url";

const DARK_MODE_KEY = "iblix_dark_mode";

const SETTINGS_SECTIONS = [
  {
    title: "General",
    items: [
      { icon: Bell, label: "Notifications", description: "Manage push notifications", action: "toggle" },
      { icon: Eye, label: "Autoplay", description: "Auto-play next episode", action: "toggle" },
      { icon: Moon, label: "Dark Mode", description: "Toggle dark/light theme", action: "toggle" },
    ],
  },
  {
    title: "Legal",
    items: [
      { icon: Shield, label: "Privacy Policy", description: "How we handle your data", to: "/privacy" },
      { icon: FileText, label: "Terms of Service", description: "Usage terms and conditions", to: "/terms" },
    ],
  },
  {
    title: "Legal",
    items: [
      { icon: Shield, label: "Privacy Policy", description: "How we handle your data", to: "/privacy" },
      { icon: FileText, label: "Terms of Service", description: "Usage terms and conditions", to: "/terms" },
    ],
  },
  {
    title: "Support",
    items: [
      { icon: Mail, label: "Email Support", description: "ibkdigitaltech@gmail.com", href: "mailto:ibkdigitaltech@gmail.com" },
      { icon: MessageCircle, label: "WhatsApp Support", description: "+254757033657", href: "https://wa.me/254757033657" },
      { icon: Globe, label: "Website", description: "www.ibkdigitaltech.com", href: "https://www.ibkdigitaltech.com" },
    ],
  },
  {
    title: "About",
    items: [
      { icon: Info, label: "Developer Credits", description: "About the developer", to: "/about" },
    ],
  },
];

const Settings = () => {
  const navigate = useNavigate();
  const isInstalledApp = useInstalledApp();

  const [toggles, setToggles] = useState<Record<string, boolean>>(() => {
    const isDark = localStorage.getItem(DARK_MODE_KEY) !== "light";
    return {
      Notifications: true,
      Autoplay: true,
      "Dark Mode": isDark,
    };
  });

  useEffect(() => {
    if (toggles["Dark Mode"]) {
      document.documentElement.classList.remove("light");
      document.documentElement.classList.add("dark");
      localStorage.setItem(DARK_MODE_KEY, "dark");
    } else {
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
      localStorage.setItem(DARK_MODE_KEY, "light");
    }
  }, [toggles["Dark Mode"]]);

  const visibleSections = isInstalledApp
    ? SETTINGS_SECTIONS.filter((section) => section.title !== "Downloads")
    : SETTINGS_SECTIONS;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20 pb-24 px-4 sm:px-6 max-w-2xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <h1 className="text-2xl font-bold text-foreground mb-6">Settings</h1>

        <div className="space-y-6">
          {visibleSections.map((section, si) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: si * 0.05 }}
            >
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                {section.title}
              </h2>
              <div className="rounded-xl border border-border bg-card overflow-hidden divide-y divide-border">
                {section.items.map((item: any) => {
                  const Icon = item.icon;
                  const content = (
                    <div className="flex items-center gap-3 px-4 py-3 hover:bg-accent transition-colors cursor-pointer">
                      <Icon className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{item.label}</p>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                      </div>
                      {item.action === "toggle" ? (
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            setToggles((prev) => ({ ...prev, [item.label]: !prev[item.label] }));
                          }}
                          className={`w-10 h-6 rounded-full transition-colors relative ${
                            toggles[item.label] ? "bg-primary" : "bg-secondary"
                          }`}
                        >
                          <div
                            className={`absolute top-0.5 w-5 h-5 rounded-full bg-foreground transition-transform ${
                              toggles[item.label] ? "translate-x-4" : "translate-x-0.5"
                            }`}
                          />
                        </button>
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      )}
                    </div>
                  );

                  if (item.to) {
                    return <Link key={item.label} to={item.to}>{content}</Link>;
                  }
                  if (item.href) {
                    if (item.download) {
                      return (
                        <a key={item.label} href={item.href} download={item.download || undefined}>
                          {content}
                        </a>
                      );
                    }
                    return (
                      <div key={item.label} onClick={() => openUrl(item.href!)} className="cursor-pointer">
                        {content}
                      </div>
                    );
                  }
                  return <div key={item.label}>{content}</div>;
                })}
              </div>
            </motion.div>
          ))}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-8">iBlix v1.0.0 - Built with love by K.Ibrahim</p>
      </div>
      <BottomNav />
    </div>
  );
};

export default Settings;
