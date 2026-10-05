import { motion } from "framer-motion";
import { ArrowLeft, Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import logo from "@/assets/logo.png";

const About = () => {
  const navigate = useNavigate();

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

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <img src={logo} alt="iBlix" className="h-12 w-auto mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">iBlix</h1>
          <p className="text-sm text-muted-foreground">Stream movies & TV series instantly</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-[3px] border border-border bg-card p-6 mb-4"
        >
          <h2 className="text-lg font-bold text-foreground mb-3">The iBlix team</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            iBlix brings movies and series together in one place, with an experience built for the screens you use every day. Our team works to make discovering and watching your next title simple.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-[3px] border border-border bg-card p-6"
        >
          <h2 className="text-lg font-bold text-foreground mb-2">Contact iBlix Support</h2>
          <p className="mb-4 text-sm text-muted-foreground">For help with your account or iBlix experience, email our team.</p>
          <a href="mailto:iblix.app@gmail.com" className="flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
            <Mail className="h-4 w-4" /> iblix.app@gmail.com
          </a>
        </motion.div>

        <p className="text-center text-xs text-muted-foreground mt-8">
          iBlix v1.0.0 • © {new Date().getFullYear()} iBlix Team
        </p>
      </div>
      <BottomNav />
    </div>
  );
};

export default About;
