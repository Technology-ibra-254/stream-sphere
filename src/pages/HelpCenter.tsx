import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft, ChevronRight, Search, Mail, PlayCircle, Crown,
  DownloadCloud, User, Tv, CreditCard, ChevronDown,
} from "lucide-react";
import BottomNav from "@/components/BottomNav";
import iblixLogo from "@/assets/iblix-logo-new.png";

const SUPPORT_EMAIL = "iblix.app@gmail.com";

const TOPICS = [
  { icon: PlayCircle, title: "Watching iBlix", desc: "Playback, quality & subtitles", to: "/browse" },
  { icon: Crown, title: "Plans & Premium", desc: "Pricing, upgrades & billing", to: "/premium" },
  { icon: DownloadCloud, title: "Downloads", desc: "Watch offline on any device", to: "/downloads" },
  { icon: User, title: "Your Account", desc: "Sign in, profiles & settings", to: "/me" },
  { icon: Tv, title: "TV & Devices", desc: "Android TV, Google TV & linking", to: "/get-app" },
  { icon: CreditCard, title: "Payments", desc: "Payment methods & receipts", to: "/premium" },
];

const FAQS = [
  {
    q: "How do I watch movies and series on iBlix?",
    a: "Open iBlix, pick any poster on the home screen or use search, then tap Play. Movies start instantly; series let you pick a season and episode below the player.",
  },
  {
    q: "Is iBlix free?",
    a: "Yes — you can watch a large part of the catalog for free. iBlix Premium unlocks the full experience with unlimited streaming, priority sources and exclusive features.",
  },
  {
    q: "How do I upgrade to Premium?",
    a: "Go to the Premium page from the menu, choose a plan and pay securely with card, mobile money or other local methods. Premium activates automatically right after payment.",
  },
  {
    q: "Can I download titles to watch offline?",
    a: "Yes. On any movie or episode, open the Download tab or the download button below the player, pick a quality and save it. Your downloads appear on the Downloads page.",
  },
  {
    q: "How do I watch on my TV?",
    a: "Install iBlix on Android TV or Google TV from the Get App page, then link it to your account with the pairing code shown on your TV. Your list and progress sync automatically.",
  },
  {
    q: "A video won't play. What should I do?",
    a: "Check your internet connection, then try switching the source in the player — iBlix offers multiple sources per title. If it still fails, try again in a few minutes or contact us.",
  },
  {
    q: "How do I change the app language?",
    a: "Open Settings and tap App Language. iBlix is available in English, Swahili, French, Spanish, Portuguese, German, Hindi and Arabic.",
  },
  {
    q: "How do I cancel or change my plan?",
    a: "Your plan stays active until its expiry date — there is no auto-renewal, so nothing to cancel. To change plans, simply purchase a new plan from the Premium page.",
  },
];

const HelpCenter = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const filteredFaqs = query.trim()
    ? FAQS.filter(
        (f) =>
          f.q.toLowerCase().includes(query.toLowerCase()) ||
          f.a.toLowerCase().includes(query.toLowerCase())
      )
    : FAQS;

  return (
    <div className="page-surface min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background border-b border-border">
        <div className="max-w-5xl mx-auto flex items-center gap-3 px-4 sm:px-6 h-16">
          <button
            onClick={() => navigate(-1)}
            className="text-foreground/80 hover:text-foreground -ml-1 p-1"
            aria-label="Back"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2.4} />
          </button>
          <Link to="/" className="flex items-center">
            <img src={iblixLogo} alt="iBlix" className="h-7 w-auto" />
          </Link>
          <span className="text-muted-foreground/40 text-lg font-light">|</span>
          <span className="text-[17px] font-semibold tracking-tight">iBlix Support</span>
          <div className="ml-auto">
            <Link
              to="/premium"
              className="bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold px-4 py-1.5 rounded transition-colors"
            >
              Go Premium
            </Link>
          </div>
        </div>
      </header>

      {/* Hero / search */}
      <section className="relative overflow-hidden border-b border-border bg-secondary/50">
        <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:44px_44px]" />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">iBlix Help Center</p>
          <h1 className="mt-3 max-w-2xl text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground">
            Support from the iBlix team.
          </h1>
          <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-muted-foreground">
            Find answers about watching, your account, Premium, payments, and iBlix on your TV.
          </p>
          <div className="mt-7 flex items-stretch max-w-2xl rounded overflow-hidden border border-border focus-within:border-primary transition-colors">
            <div className="flex items-center pl-4 bg-secondary">
              <Search className="h-5 w-5 text-muted-foreground" />
            </div>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search iBlix help topics"
              aria-label="Search iBlix help topics"
              className="flex-1 min-w-0 bg-secondary px-3 py-3.5 text-foreground text-[15px] placeholder:text-muted-foreground focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="bg-secondary px-4 text-muted-foreground hover:text-foreground text-sm font-medium"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Quick topics */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Find your answer</p>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-foreground">Browse iBlix topics</h2>
          </div>
          <span className="hidden sm:block text-xs text-muted-foreground">Support by the iBlix team</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TOPICS.map((topic) => (
            <Link
              key={topic.title}
              to={topic.to}
              className="group flex items-center gap-4 bg-card hover:bg-secondary border border-border rounded-[3px] p-5 transition-colors"
            >
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[3px] bg-primary/10 text-primary">
                <topic.icon className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold text-foreground">{topic.title}</p>
                <p className="text-[13px] text-muted-foreground truncate">{topic.desc}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground flex-shrink-0 transition-colors" />
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-14">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-6 text-foreground">
          {query ? `Results for “${query}”` : "Frequently asked questions"}
        </h2>
        {filteredFaqs.length === 0 ? (
          <p className="text-muted-foreground text-[15px]">
            No articles match your search. Try different words or contact us below.
          </p>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {filteredFaqs.map((faq, i) => {
              const open = openFaq === i;
              return (
                <div key={faq.q}>
                  <button
                    onClick={() => setOpenFaq(open ? null : i)}
                    className="w-full flex items-center justify-between gap-4 py-4 text-left group"
                  >
                    <span className="text-[15px] sm:text-base font-medium group-hover:text-primary text-foreground transition-colors">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 text-muted-foreground flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                    />
                  </button>
                  {open && (
                    <p className="pb-5 pr-8 text-[14px] leading-relaxed text-muted-foreground">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Contact */}
      <section className="bg-card border-y border-border">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">iBlix customer care</p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            The iBlix team is here to help.
          </h2>
          <p className="mt-3 text-muted-foreground text-[15px]">
            Email us about your account, viewing experience, or anything else on iBlix. We usually reply within 24 hours.
          </p>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="mt-6 inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 py-3 rounded transition-colors"
          >
            <Mail className="h-5 w-5" />
            {SUPPORT_EMAIL}
          </a>
        </div>
      </section>

      {/* Footer links */}
      <footer className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-28 text-muted-foreground text-sm">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Link to="/about" className="hover:underline hover:text-foreground">About iBlix</Link>
          <Link to="/premium" className="hover:underline hover:text-foreground">Premium Plans</Link>
          <Link to="/privacy" className="hover:underline hover:text-foreground">Privacy Policy</Link>
          <Link to="/terms" className="hover:underline hover:text-foreground">Terms of Use</Link>
          <Link to="/get-app" className="hover:underline hover:text-foreground">Get the App</Link>
          <Link to="/settings" className="hover:underline hover:text-foreground">Settings</Link>
        </div>
        <p className="mt-8 text-muted-foreground/60">© {new Date().getFullYear()} iBlix. Support from the iBlix team.</p>
      </footer>

      <BottomNav />
    </div>
  );
};

export default HelpCenter;
