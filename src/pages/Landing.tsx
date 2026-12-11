import { useNavigate } from "react-router-dom";
import {
  ChevronRight, ChevronDown, Mail, Tv, ArrowDownCircle,
  MonitorSmartphone, Sparkles,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { usePlexTrending } from "@/hooks/use-plexhd";
import { useTmdbPoster } from "@/hooks/use-tmdb-poster";
import iblixLogo from "@/assets/iblix-logo-new.png";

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
    a: "Browsing and trailer previews are free. Premium unlocks full playback, downloads and offline viewing, with flexible plans starting from one week.",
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
    <div className="relative w-[132px] shrink-0 sm:w-[146px]">
      <span
        aria-hidden="true"
        className="absolute bottom-1 left-0 z-0 text-[64px] font-black leading-none text-black sm:text-[70px]"
        style={{ WebkitTextStroke: "2px rgba(255,255,255,0.9)" }}
      >
        {rank}
      </span>
      <div className="relative z-10 ml-6 aspect-[2/3] w-[calc(100%-1.5rem)] overflow-hidden rounded-md bg-neutral-900">
        {poster && <img src={poster} alt={title} loading="lazy" className="h-full w-full object-cover" />}
      </div>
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
    <div className="page-surface min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* HERO */}
      <section className="relative min-h-[auto] sm:min-h-[80vh] flex flex-col">
        <div className="absolute inset-0 overflow-hidden">
          <HeroCollage items={collage} />
          <div className="absolute inset-0 bg-[radial-gradient(110%_80%_at_50%_45%,rgba(0,0,0,0.86)_0%,rgba(0,0,0,0.6)_55%,rgba(0,0,0,0.35)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.75),rgba(0,0,0,0.35)_40%,rgba(0,0,0,0.85)_85%,#000_100%)]" />
        </div>

        <header className="relative flex items-center justify-between px-5 sm:px-10 py-5">
          <img src={iblixLogo} alt="iBlix" className="h-8 sm:h-9 w-auto" />
          <Button
            onClick={start}
            className="h-9 px-4 rounded-[3px] bg-primary hover:bg-primary/90 text-white font-semibold"
          >
            Sign In
          </Button>
        </header>

        <div className="relative flex-1 sm:flex-1 flex flex-col justify-start sm:justify-center px-6 pt-4 pb-6 sm:pt-10 sm:pb-20 text-center max-w-2xl mx-auto">
          <h1 className="text-4xl sm:text-6xl font-black leading-[1.05] tracking-tight text-white keep-white">
            Unlimited movies, TV shows, and more
          </h1>
          <p className="mt-5 text-lg sm:text-2xl font-medium text-white/90 keep-white">
            Starts at Ksh 60. Cancel anytime.
          </p>
          <p className="mt-5 text-sm sm:text-lg text-white/80 keep-white">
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
        <section className="px-5 sm:px-10 py-10 bg-card border-y border-border">
          <h2 className="text-xl sm:text-2xl font-black mb-4 text-foreground">Trending Now</h2>
          <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-hide sm:gap-5">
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
      <section className="px-5 sm:px-10 py-12">
        <h2 className="text-xl sm:text-3xl font-black mb-6 text-foreground">More Reasons to Join</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {REASONS.map((r) => (
            <div
              key={r.title}
              className="relative rounded-2xl p-6 pb-24 bg-card border border-border shadow-sm"
            >
              <h3 className="text-xl sm:text-2xl font-bold leading-snug text-foreground">{r.title}</h3>
              <p className="mt-3 text-base text-muted-foreground leading-relaxed">{r.body}</p>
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
        <h2 className="text-xl sm:text-3xl font-black mb-5 text-foreground">Frequently Asked Questions</h2>
        <div className="space-y-2">
          {FAQS.map((item, i) => (
            <div key={item.q} className="rounded-lg bg-card border border-border overflow-hidden">
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center justify-between gap-4 px-5 py-5 text-left text-lg sm:text-xl font-medium text-foreground hover:bg-secondary transition-colors"
                aria-expanded={open === i}
              >
                {item.q}
                <ChevronDown
                  className={`h-6 w-6 shrink-0 text-muted-foreground transition-transform ${open === i ? "rotate-180" : ""}`}
                />
              </button>
              {open === i && (
                <div className="px-5 pb-5 pt-3 text-base text-muted-foreground leading-relaxed border-t border-border">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <p className="text-muted-foreground">Ready to watch? Create your account to get started.</p>
          <Button
            onClick={start}
            className="mt-4 h-14 px-8 rounded-[3px] bg-primary hover:bg-primary/90 text-white text-lg font-extrabold inline-flex items-center gap-1"
          >
            Get Started <ChevronRight className="h-6 w-6" />
          </Button>
        </div>
      </section>

      {/* FOOTER / CONTACT */}
      <footer className="px-6 sm:px-10 py-12 max-w-4xl mx-auto text-muted-foreground border-t border-border">
        <p className="mb-6">Questions? Email the iBlix team.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <button onClick={start} className="text-left hover:underline hover:text-foreground">Sign In</button>
          <a href="/help" className="hover:underline hover:text-foreground">Help Center</a>
          <a href="/privacy" className="hover:underline hover:text-foreground">Privacy Policy</a>
          <a href="/terms" className="hover:underline hover:text-foreground">Terms of Use</a>
          <a href="/about" className="hover:underline hover:text-foreground">About / Credits</a>
          <a href="/get-app" className="hover:underline hover:text-foreground">Get the App</a>
          <a href="/premium" className="hover:underline hover:text-foreground">Premium Plans</a>
          <a href="/settings" className="hover:underline hover:text-foreground">Settings</a>
        </div>

        <div className="mt-8 space-y-2 text-sm">
          <a href="mailto:iblix.app@gmail.com" className="flex items-center gap-2 hover:underline hover:text-foreground">
            <Mail className="h-4 w-4" /> iblix.app@gmail.com
          </a>
        </div>

        <p className="mt-8 text-xs text-muted-foreground/60">© {new Date().getFullYear()} iBlix Team.</p>
      </footer>
    </div>
  );
};

export default Landing;
