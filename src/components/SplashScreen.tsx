import iblixLogo from "@/assets/iblix-logo.png";

export const SplashScreen = () => {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[hsl(220,15%,12%)] via-[hsl(220,15%,18%)] to-[hsl(220,15%,12%)]">
      {/* Logo */}
      <div className="mb-4 animate-pulse">
        <img 
          src={iblixLogo} 
          alt="iBlix" 
          className="h-24 w-auto md:h-32"
        />
      </div>
      
      {/* Powered by iBK */}
      <p className="text-sm font-medium tracking-wider text-[hsl(220,15%,55%)]">
        powered by <span className="text-primary">iBK</span>
      </p>
      
      {/* Loading spinner */}
      <div className="mt-8 h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
};
