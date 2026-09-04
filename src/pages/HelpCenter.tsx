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
    <div className="page-surface min-h-screen bg-black text-white">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-black/85 backdrop-blur border-b border-white/10">
        <div className="max-w-5xl mx-auto flex items-center gap-3 px-4 sm:px-6 h-16">
          <button
            onClick={() => navigate(-1)}
            className="text-white/80 hover:text-white -ml-1 p-1"
            aria-label="Back"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2.4} />
          </button>
          <Link to="/" className="flex items-center">
            <img src={iblixLogo} alt="iBlix" className="h-7 w-auto" />
          </Link>
          <span className="text-white/40 text-lg font-light">|</span>
          <span className="text-[17px] font-semibold tracking-tight">Help Center</span>
          <div className="ml-auto">
            <Link
              to="/premium"
              className="bg-primary hover:bg-primary/90 text-white text-sm font-semibold px-4 py-1.5 rounded transition-colors"
            >
              Go Premium
            </Link>
          </div>
        </div>
      </header>

      {/* Hero / search */}
      <section className="bg-neutral-900 border-b border-white/10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            How can we help?
          </h1>
          <div className="mt-6 flex items-stretch max-w-xl mx-auto rounded overflow-hidden border border-white/20 focus-within:border-white/50 transition-colors">
            <div className="flex items-center pl-4 bg-neutral-800">
              <Search className="h-5 w-5 text-white/50" />
            </div>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search help articles"
              className="flex-1 min-w-0 bg-neutral-800 px-3 py-3.5 text-[15px] placeholder:text-white/40 focus:outline-none"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="bg-neutral-800 px-4 text-white/60 hover:text-white text-sm font-medium"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Quick topics */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-6">Browse topics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TOPICS.map((topic) => (
            <Link
              key={topic.title}
              to={topic.to}
              className="group flex items-center gap-4 bg-neutral-900 hover:bg-neutral-800 border border-white/10 rounded p-5 transition-colors"
            >
              <topic.icon className="h-7 w-7 text-white flex-shrink-0" strokeWidth={1.8} />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold">{topic.title}</p>
                <p className="text-[13px] text-white/50 truncate">{topic.desc}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-white/30 group-hover:text-white/70 flex-shrink-0 transition-colors" />
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-14">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-6">
          {query ? `Results for “${query}”` : "Frequently asked questions"}
        </h2>
        {filteredFaqs.length === 0 ? (
          <p className="text-white/50 text-[15px]">
            No articles match your search. Try different words or contact us below.
          </p>
        ) : (
          <div className="divide-y divide-white/10 border-y border-white/10">
            {filteredFaqs.map((faq, i) => {
              const open = openFaq === i;
              return (
                <div key={faq.q}>
                  <button
                    onClick={() => setOpenFaq(open ? null : i)}
                    className="w-full flex items-center justify-between gap-4 py-4 text-left group"
                  >
                    <span className="text-[15px] sm:text-base font-medium group-hover:text-white text-white/90 transition-colors">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 text-white/40 flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                    />
                  </button>
                  {open && (
                    <p className="pb-5 pr-8 text-[14px] leading-relaxed text-white/60">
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
      <section className="bg-neutral-900 border-y border-white/10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Still need help?
          </h2>
          <p className="mt-3 text-white/60 text-[15px]">
            Our support team usually replies within 24 hours.
          </p>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="mt-6 inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white font-semibold px-6 py-3 rounded transition-colors"
          >
            <Mail className="h-5 w-5" />
            {SUPPORT_EMAIL}
          </a>
        </div>
      </section>

      {/* Footer links */}
      <footer className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-28 text-white/50 text-sm">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Link to="/about" className="hover:underline">About iBlix</Link>
          <Link to="/premium" className="hover:underline">Premium Plans</Link>
          <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
          <Link to="/terms" className="hover:underline">Terms of Use</Link>
          <Link to="/get-app" className="hover:underline">Get the App</Link>
          <Link to="/settings" className="hover:underline">Settings</Link>
        </div>
        <p className="mt-8 text-white/30">© {new Date().getFullYear()} iBlix. All rights reserved.</p>
      </footer>

      <BottomNav />
    </div>
  );
};

export default HelpCenter;
