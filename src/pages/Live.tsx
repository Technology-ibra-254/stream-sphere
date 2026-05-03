import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import { Radio } from "lucide-react";

const Live = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-24 pb-24 px-4 sm:px-6 max-w-7xl mx-auto text-center">
        <Radio className="mx-auto h-12 w-12 text-primary mb-4" />
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground mb-2">Live Matches</h1>
        <p className="text-muted-foreground font-semibold max-w-xl mx-auto">
          Live matches and channels are coming soon. Stay tuned — fixtures and streams will appear here.
        </p>
      </div>
      <BottomNav />
    </div>
  );
};

export default Live;
