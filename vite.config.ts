import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";

// External Supabase project overrides. Values in `.env.local` take precedence
// over the platform-injected process env (which would otherwise win in Vite).
function loadLocalEnv(): Record<string, string> {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, ".env.local"), "utf8");
    return Object.fromEntries(
      raw
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith("#") && l.includes("="))
        .map((l) => {
          const i = l.indexOf("=");
          return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
        }),
    );
  } catch {
    return {};
  }
}

const localEnv = loadLocalEnv();
const envOverrides: Record<string, string> = {};
for (const key of ["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY", "VITE_SUPABASE_PROJECT_ID"]) {
  if (localEnv[key]) envOverrides[`import.meta.env.${key}`] = JSON.stringify(localEnv[key]);
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  define: envOverrides,
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
