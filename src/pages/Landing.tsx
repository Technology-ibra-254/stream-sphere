import { useNavigate } from "react-router-dom";
import { ChevronRight, ChevronDown, Mail, Phone } from "lucide-react";
import { useState } from "react";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import ExternalAnchor from "@/components/ExternalAnchor";

const FEATURES = [
  {
    title: "Enjoy on your TV",
    body: "Watch on Android TV, Google TV, smart TVs, tablets and phones — one account, every screen.",
  },
  {
    title: "Download to watch offline",
    body: "Save your favourites in the iBlix app and watch anywhere, even without a connection.",
  },
  {
    title: "Watch everywhere",
    body: "Stream unlimited movies and series on the web or in the app. Pick up right where you left off.",
  },
  {
    title: "iBlix Beta AI search",
    body: "Describe a mood or a plot and let iBlix Beta find the perfect title for tonight.",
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

const Divider = () => <div className="h-2 bg-neutral-900" />;

const Landing = ({ onEnter }: { onEnter: () => void }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState<number | null>(null);

  const start = () => {
    onEnter();
    navigate("/profile?view=signup");
  };

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">
      {/* HERO */}
      <section className="relative">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,hsl(357_74%_30%/0.55)_0%,rgba(0,0,0,0.9)_55%,#000_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.5),rgba(0,0,0,0.85))]" />
        </div>

        <header className="relative flex items-center justify-between px-5 sm:px-10 py-5">
          <img src={logo} alt="iBlix" className="h-8 w-auto" />
          <Button
            onClick={start}
            className="h-9 px-4 rounded-[3px] bg-primary hover:bg-primary/90 text-white font-semibold"
          >
            Sign In
          </Button>
        </header>

        <div className="relative px-6 pt-16 pb-24 text-center max-w-2xl mx-auto">
          <h1 className="text-4xl sm:text-6xl font-black leading-[1.05] tracking-tight">
            Unlimited movies, series and more
          </h1>
          <p className="mt-5 text-lg sm:text-2xl font-medium text-white/90">
            Stream anywhere. Cancel anytime.
          </p>
          <p className="mt-6 text-sm sm:text-base text-white/70">
            Ready to watch? Create your account to get started.
          </p>
          <Button
            onClick={start}
            className="mt-6 h-14 px-8 rounded-[3px] bg-primary hover:bg-primary/90 text-white text-lg font-extrabold inline-flex items-center gap-1"
          >
            Get Started <ChevronRight className="h-6 w-6" />
          </Button>
        </div>
      </section>

      <Divider />

      {/* FEATURES */}
      {FEATURES.map((f, i) => (
        <div key={f.title}>
          <section className="px-6 sm:px-10 py-14 max-w-4xl mx-auto">
            <div
              className={`flex flex-col ${i % 2 ? "sm:flex-row-reverse" : "sm:flex-row"} items-center gap-8`}
            >
              <div className="flex-1 text-center sm:text-left">
                <h2 className="text-2xl sm:text-4xl font-black leading-tight">{f.title}</h2>
                <p className="mt-3 text-base sm:text-lg text-white/70 leading-relaxed">{f.body}</p>
              </div>
              <div className="flex-1 w-full">
                <div className="aspect-video rounded-xl bg-gradient-to-br from-primary/40 via-neutral-900 to-black border border-white/10 flex items-center justify-center">
                  <img src={logo} alt="" className="h-10 w-auto opacity-80" />
                </div>
              </div>
            </div>
          </section>
          <Divider />
        </div>
      ))}

      {/* FAQ */}
      <section className="px-5 sm:px-10 py-14 max-w-3xl mx-auto">
        <h2 className="text-2xl sm:text-4xl font-black text-center mb-8">
          Frequently Asked Questions
        </h2>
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

        <div className="mt-10 text-center">
          <p className="text-white/80">Ready to watch? Create your account to get started.</p>
          <Button
            onClick={start}
            className="mt-4 h-14 px-8 rounded-[3px] bg-primary hover:bg-primary/90 text-white text-lg font-extrabold inline-flex items-center gap-1"
          >
            Get Started <ChevronRight className="h-6 w-6" />
          </Button>
        </div>
      </section>

      <Divider />

      {/* FOOTER / CONTACT */}
      <footer className="px-6 sm:px-10 py-12 max-w-4xl mx-auto text-white/60">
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
          <a href="mailto:support@iblix.app" className="flex items-center gap-2 hover:underline">
            <Mail className="h-4 w-4" /> support@iblix.app
          </a>
          <a href="tel:+254700000000" className="flex items-center gap-2 hover:underline">
            <Phone className="h-4 w-4" /> +254 700 000 000
          </a>
        </div>

        <p className="mt-8 text-xs">© {new Date().getFullYear()} iBlix. Powered by iBK Digital Tech.</p>
      </footer>
    </div>
  );
};

export default Landing;
