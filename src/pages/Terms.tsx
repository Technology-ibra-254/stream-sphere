import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";

const Terms = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-20 pb-24 px-4 sm:px-6 max-w-3xl mx-auto">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold text-foreground mb-6">Terms of Service</h1>
          <div className="prose prose-invert prose-sm max-w-none space-y-4 text-muted-foreground">
            <p><strong className="text-foreground">Last updated:</strong> March 2026</p>

            <h2 className="text-lg font-semibold text-foreground">1. Acceptance of Terms</h2>
            <p>By using iBlix, you agree to these Terms of Service. If you do not agree, please do not use the service.</p>

            <h2 className="text-lg font-semibold text-foreground">2. Service Description</h2>
            <p>iBlix provides a platform for discovering and streaming movies and TV series. Content is sourced from third-party providers and we act as an aggregator.</p>

            <h2 className="text-lg font-semibold text-foreground">3. User Accounts</h2>
            <p>You are responsible for maintaining the confidentiality of your account. You must provide accurate information when creating an account and must not share your credentials.</p>

            <h2 className="text-lg font-semibold text-foreground">4. Acceptable Use</h2>
            <p>You agree not to misuse the service, attempt to gain unauthorized access, or use the platform for any illegal activities. You must comply with all applicable laws.</p>

            <h2 className="text-lg font-semibold text-foreground">5. Content</h2>
            <p>All content metadata is provided by TMDB. Streaming content is provided by third-party services. We do not host any media content directly.</p>

            <h2 className="text-lg font-semibold text-foreground">6. Intellectual Property</h2>
            <p>The iBlix brand, logo, and original code are the property of iBK Digital Tech. Third-party content remains the property of their respective owners.</p>

            <h2 className="text-lg font-semibold text-foreground">7. Limitation of Liability</h2>
            <p>iBlix is provided "as is" without warranties. We are not liable for any damages arising from your use of the service, including but not limited to content availability.</p>

            <h2 className="text-lg font-semibold text-foreground">8. Changes to Terms</h2>
            <p>We reserve the right to update these terms. Continued use of the service constitutes acceptance of any changes.</p>

            <h2 className="text-lg font-semibold text-foreground">9. Contact</h2>
            <p>For questions about these terms, contact us at <a href="mailto:ibkdigitaltech@gmail.com" className="text-primary hover:underline">ibkdigitaltech@gmail.com</a>.</p>
          </div>
        </motion.div>
      </div>
      <BottomNav />
    </div>
  );
};

export default Terms;
