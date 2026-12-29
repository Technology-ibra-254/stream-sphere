import { useIsFetching } from "@tanstack/react-query";
import { SplashScreen } from "@/components/SplashScreen";
import { useAuth } from "@/contexts/AuthContext";
import { finishSplash, useSplashPending } from "@/lib/splash";

/** Shows the splash from the first frame, while sign-in and data load behind it. */
export default function SplashGate() {
  const pending = useSplashPending();
  const { loading } = useAuth();
  const fetching = useIsFetching();
  if (!pending) return null;
  return <SplashScreen ready={!loading && fetching === 0} onComplete={finishSplash} />;
}
