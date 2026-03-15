import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";

const Privacy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20 pb-24 px-4 sm:px-6 max-w-3xl mx-auto">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold text-foreground mb-6">Privacy Policy</h1>
          <div className="prose prose-invert prose-sm max-w-none space-y-4 text-muted-foreground">
            <p><strong className="text-foreground">Last updated:</strong> March 2026</p>

            <h2 className="text-lg font-semibold text-foreground">1. Information We Collect</h2>
            <p>We collect minimal information to provide our services. When you create an account, we collect your email address and any profile information you choose to provide. We also collect usage data such as viewing history and watchlist preferences.</p>

            <h2 className="text-lg font-semibold text-foreground">2. How We Use Your Information</h2>
            <p>Your information is used to personalize your experience, maintain your watchlist and viewing history, improve our services, and communicate with you about updates or support.</p>

            <h2 className="text-lg font-semibold text-foreground">3. Data Storage</h2>
            <p>Your data is securely stored using industry-standard encryption. We use secure cloud infrastructure to protect your personal information.</p>

            <h2 className="text-lg font-semibold text-foreground">4. Third-Party Services</h2>
            <p>We use The Movie Database (TMDB) API for content metadata. We use secure authentication providers for sign-in services. We do not sell your personal data to third parties.</p>

            <h2 className="text-lg font-semibold text-foreground">5. Cookies & Local Storage</h2>
            <p>We use local storage to save your preferences, watchlist, and continue watching progress for a seamless experience.</p>

            <h2 className="text-lg font-semibold text-foreground">6. Your Rights</h2>
            <p>You have the right to access, modify, or delete your personal data at any time. You can do this through your profile settings or by contacting us.</p>

            <h2 className="text-lg font-semibold text-foreground">7. Contact</h2>
            <p>For privacy-related inquiries, contact us at <a href="mailto:ibkdigitaltech@gmail.com" className="text-primary hover:underline">ibkdigitaltech@gmail.com</a> or via WhatsApp at <a href="https://wa.me/254757033657" className="text-primary hover:underline">+254 757 033 657</a>.</p>
          </div>
        </motion.div>
      </div>
      <BottomNav />
    </div>
  );
};

export default Privacy;
