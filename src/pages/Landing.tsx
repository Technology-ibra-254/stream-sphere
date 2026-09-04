import { useNavigate } from "react-router-dom";
import {
  ChevronRight, ChevronDown, Mail, Phone, Tv, ArrowDownCircle,
  MonitorSmartphone, Sparkles, MessageCircle,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import ExternalAnchor from "@/components/ExternalAnchor";
import { usePlexTrending } from "@/hooks/use-plexhd";
import { useTmdbPoster } from "@/hooks/use-tmdb-poster";
import iblixLogoAsset from "@/assets/iblix-logo-new.png.asset.json";

const iblixLogo = iblixLogoAsset.url;

const PHONE = "+254757033657";
const PHONE_TEL = "+254757033657";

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
  {
    label: "WhatsApp",
    url: "https://wa.me/254757033657",
    icon: <MessageCircle className="h-5 w-5" />,
  },
];

const REASONS = [
  {
    title: "Enjoy on your TV",
    body: "Watch on Android TV, Google TV, smart TVs, tablets, laptops and phones — one account, every screen.",
    icon: <Tv className="h-9 w-9" />,
  },
  {
    title: "Download your shows to watch offline",
    body: "Save your favourites in the iBlix app and always have something to watch, even without a connection.",
    icon: <ArrowDownCircle className="h-9 w-9" />,
  },
  {
    title: "Watch everywhere",
    body: "Stream unlimited movies and series on your phone, tablet, laptop and TV — and pick up right where you left off.",
    icon: <MonitorSmartphone className="h-9 w-9" />,
  },
  {
    title: "Find it with iBlix Beta AI",
    body: "Describe a mood, an actor or a half-remembered plot and let iBlix Beta find the perfect title for tonight.",
    icon: <Sparkles className="h-9 w-9" />,
  },
];

const FAQS = [
  {
    q: "What is iBlix?",
    a: "iBlix is a streaming platform with thousands of movies and TV series you can watch on your phone, tablet, laptop and TV — all in one place.",
  },
  {
    q: "How much does iBlix cost?",
    a: "Browsing and streaming is free. Premium unlocks downloads, unlimited iBlix Beta AI search and an ad-light experience from KES 60 for two weeks.",
  },
  {
    q: "Where can I watch?",
    a: "Watch on the web at iblix.app, in the Android app, or on Android TV and Google TV. Your watch history and My List sync across every device.",
  },
  {
    q: "How do I cancel?",
    a: "There are no contracts. A Premium plan simply expires at the end of its period unless you renew it — nothing is charged automatically.",
  },
  {
    q: "Can I download titles?",
    a: "Yes. Premium members can download individual episodes, whole seasons and movies in the iBlix Android app to watch offline.",
  },
  {
    q: "Is iBlix good for kids?",
    a: "You can browse by genre and rating, and every title shows its certification and description so you always know what you're playing.",
  },
];

const TrendingPoster = ({
  title,
  isTV,
  fallback,
  rank,
}: { title: string; isTV: boolean; fallback?: string; rank: number }) => {
  const poster = useTmdbPoster(title, isTV, undefined, fallback);
  return (
    <div className="relative shrink-0 w-[150px]">
      <div className="relative aspect-[2/3] rounded-md overflow-hidden bg-neutral-900">
        {poster && <img src={poster} alt={title} loading="lazy" className="h-full w-full object-cover" />}
      </div>
      <span
        className="absolute -bottom-1 left-1 text-[64px] leading-none font-black text-black"
        style={{ WebkitTextStroke: "2px rgba(255,255,255,0.9)" }}
      >
        {rank}
      </span>
    </div>
  );
};

/** A single tilted poster tile inside the hero background collage. */
const CollageTile = ({ title, isTV, fallback }: { title: string; isTV: boolean; fallback?: string }) => {
  const poster = useTmdbPoster(title, isTV, undefined, fallback);
  return (
    <div className="aspect-[2/3] rounded-md overflow-hidden bg-neutral-900/60">
      {poster && <img src={poster} alt="" aria-hidden loading="lazy" className="h-full w-full object-cover" />}
    </div>
  );
};

/** Netflix-style tilted wall of posters behind the hero copy. */
const HeroCollage = ({ items }: { items: any[] }) => {
  if (items.length === 0) return null;
  // repeat the pool so the wall always fills, regardless of catalog size
  const tiles = Array.from({ length: 60 }, (_, i) => items[i % items.length]);
  return (
    <div
      aria-hidden
      className="absolute inset-0 overflow-hidden"
      style={{
        maskImage: "radial-gradient(120% 100% at 50% 35%, #000 40%, transparent 88%)",
        WebkitMaskImage: "radial-gradient(120% 100% at 50% 35%, #000 40%, transparent 88%)",
      }}
    >
      <div className="absolute -inset-[35%] grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-10 gap-1.5 sm:gap-2 rotate-[-10deg] scale-110">
        {tiles.map((item: any, i: number) => (
          <CollageTile
            key={`${item.subjectId ?? item.title}-collage-${i}`}
            title={item.title}
            isTV={item.type === 2}
            fallback={item.imageUrl}
          />
        ))}
      </div>
    </div>
  );
};


const Landing = ({ onEnter }: { onEnter: () => void }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState<number | null>(null);
  const { data: trending } = usePlexTrending();

  const start = () => {
    onEnter();
    navigate("/profile?view=signup");
  };

  const all = trending ?? [];
  const top = all.slice(0, 10);
  const collage = all.slice(0, 40);


  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">
      {/* HERO */}
      <section className="relative min-h-[auto] sm:min-h-[80vh] flex flex-col">
        <div className="absolute inset-0 overflow-hidden">
          <HeroCollage items={collage} />
          <div className="absolute inset-0 bg-[radial-gradient(110%_80%_at_50%_45%,rgba(0,0,0,0.86)_0%,rgba(0,0,0,0.6)_55%,rgba(0,0,0,0.35)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.75),rgba(0,0,0,0.35)_40%,rgba(0,0,0,0.85)_85%,#000_100%)]" />
        </div>


        <header className="relative flex items-center justify-between px-5 sm:px-10 py-5">
          <img src={iblixLogo} alt="iBlix" className="h-10 sm:h-12 w-auto" />
          <Button
            onClick={start}
            className="h-9 px-4 rounded-[3px] bg-primary hover:bg-primary/90 text-white font-semibold"
          >
            Sign In
          </Button>
        </header>

        <div className="relative flex-1 sm:flex-1 flex flex-col justify-start sm:justify-center px-6 pt-4 pb-6 sm:pt-10 sm:pb-20 text-center max-w-2xl mx-auto">
          <h1 className="text-4xl sm:text-6xl font-black leading-[1.05] tracking-tight">
            Unlimited movies, TV shows, and more
          </h1>
          <p className="mt-5 text-lg sm:text-2xl font-medium text-white/90">
            Starts at Ksh 60. Cancel anytime.
          </p>
          <p className="mt-5 text-sm sm:text-lg text-white/80">
            Ready to watch? Create your free iBlix account to start streaming.
          </p>
          <Button
            onClick={start}
            className="mt-6 h-14 px-8 rounded-[3px] bg-primary hover:bg-primary/90 text-white text-lg font-extrabold inline-flex items-center gap-1"
          >
            Get Started <ChevronRight className="h-6 w-6" />
          </Button>
        </div>

        <div className="relative h-[2px] bg-[linear-gradient(to_right,transparent,hsl(357_74%_45%),transparent)]" />
      </section>

      {/* TRENDING NOW */}
      {top.length > 0 && (
        <section className="px-5 sm:px-10 py-10 bg-[linear-gradient(to_bottom,#0b0b17,#000)]">
          <h2 className="text-xl sm:text-2xl font-black mb-4">Trending Now</h2>
          <div className="flex gap-6 overflow-x-auto pb-6 scrollbar-hide">
            {top.map((item: any, i: number) => (
              <TrendingPoster
                key={`${item.subjectId ?? item.title}-${i}`}
                title={item.title}
                isTV={item.type === 2}
                fallback={item.imageUrl}
                rank={i + 1}
              />
            ))}
          </div>
        </section>
      )}

      {/* MORE REASONS TO JOIN */}
      <section className="px-5 sm:px-10 pb-12">
        <h2 className="text-xl sm:text-3xl font-black mb-4">More Reasons to Join</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {REASONS.map((r) => (
            <div
              key={r.title}
              className="relative rounded-2xl p-6 pb-24 bg-[linear-gradient(150deg,#192145_0%,#14162e_55%,#0d0f1f_100%)] border border-white/5"
            >
              <h3 className="text-xl sm:text-2xl font-bold leading-snug">{r.title}</h3>
              <p className="mt-3 text-base text-white/70 leading-relaxed">{r.body}</p>
              <span className="absolute bottom-5 right-5 text-primary drop-shadow-[0_0_18px_hsl(357_74%_45%/0.8)]">
                {r.icon}
              </span>
            </div>
          ))}
        </div>

        <Button
          onClick={start}
          className="mt-6 w-full h-14 rounded-[4px] bg-primary hover:bg-primary/90 text-white text-lg font-extrabold"
        >
          Get Started
        </Button>
      </section>

      {/* FAQ */}
      <section className="px-5 sm:px-10 pb-14 max-w-3xl mx-auto w-full">
        <h2 className="text-xl sm:text-3xl font-black mb-5">Frequently Asked Questions</h2>
        <div className="space-y-2">
          {FAQS.map((item, i) => (
            <div key={item.q} className="bg-neutral-900">
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center justify-between gap-4 px-5 py-5 text-left text-lg sm:text-xl font-medium hover:bg-neutral-800 transition-colors"
                aria-expanded={open === i}
              >
                {item.q}
                <ChevronDown
                  className={`h-6 w-6 shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`}
                />
              </button>
              {open === i && (
                <div className="px-5 pb-5 pt-1 text-base text-white/75 leading-relaxed border-t border-black">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <p className="text-white/80">Ready to watch? Create your account to get started.</p>
          <Button
            onClick={start}
            className="mt-4 h-14 px-8 rounded-[3px] bg-primary hover:bg-primary/90 text-white text-lg font-extrabold inline-flex items-center gap-1"
          >
            Get Started <ChevronRight className="h-6 w-6" />
          </Button>
        </div>
      </section>

      {/* FOOTER / CONTACT */}
      <footer className="px-6 sm:px-10 py-12 max-w-4xl mx-auto text-white/60 border-t border-white/10">
        <p className="mb-6">Questions? Contact us.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <button onClick={start} className="text-left hover:underline">Sign In</button>
          <a href="/privacy" className="hover:underline">Privacy Policy</a>
          <a href="/terms" className="hover:underline">Terms of Use</a>
          <a href="/about" className="hover:underline">About / Credits</a>
          <a href="/get-app" className="hover:underline">Get the App</a>
          <a href="/premium" className="hover:underline">Premium Plans</a>
          <ExternalAnchor href="https://www.ibkdigitaltech.com" className="hover:underline">
            iBK Digital Tech
          </ExternalAnchor>
          <a href="/settings" className="hover:underline">Settings</a>
        </div>

        <div className="mt-8 space-y-2 text-sm">
          <a href="mailto:ibkdigitaltech@gmail.com" className="flex items-center gap-2 hover:underline">
            <Mail className="h-4 w-4" /> ibkdigitaltech@gmail.com
          </a>
          <a href={`tel:${PHONE_TEL}`} className="flex items-center gap-2 hover:underline">
            <Phone className="h-4 w-4" /> {PHONE}
          </a>
          <ExternalAnchor href="https://wa.me/254757033657" className="flex items-center gap-2 hover:underline">
            <MessageCircle className="h-4 w-4" /> WhatsApp {PHONE}
          </ExternalAnchor>
        </div>

        <div className="mt-8 flex gap-3">
          {SOCIALS.map((s) => (
            <ExternalAnchor
              key={s.label}
              href={s.url}
              aria-label={s.label}
              className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/70 hover:text-primary hover:border-primary/40 transition-colors"
            >
              {s.icon}
            </ExternalAnchor>
          ))}
        </div>

        <p className="mt-8 text-xs">© {new Date().getFullYear()} iBlix. Powered by iBK Digital Tech.</p>
      </footer>
    </div>
  );
};

export default Landing;
