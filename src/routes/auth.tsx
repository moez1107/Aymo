import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/legacy-client";
import { lovable } from "@/integrations/lovable";
import { Loader2, LogIn, UserPlus, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — AYMO DIGITAL Admin" },
      { name: "description", content: "Sign in to the AYMO DIGITAL Admin panel." },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/admin" });
    });
  }, [navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/admin` },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate({ to: "/admin" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      if (/unregistered api key|invalid api key/i.test(msg)) {
        setError(
          `${msg} — The built app is using a stale, rotated, or mismatched VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. Update those variables to your active Supabase project and trigger a fresh rebuild/redeploy.`,
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  }

  async function onGoogleSignIn() {
    setError(null);
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: "/admin" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in with Google");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-[80vh] place-items-center bg-sand/40 px-5 py-16">
      <div className="w-full max-w-md rounded-3xl border border-espresso/10 bg-white p-8 shadow-[0_20px_60px_-25px_rgba(6,54,58,0.25)]">
        <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground/60 hover:text-espresso">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to site
        </Link>
        <h1 className="font-display text-3xl font-black text-espresso">
          {mode === "signin" ? "Admin sign in" : "Create account"}
        </h1>
        <p className="mt-2 text-sm text-foreground/60">
          {mode === "signin" ? "Sign in to manage services, portfolio, team & messages." : "New accounts do not receive admin or portal access automatically."}
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-widest text-espresso/70">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-espresso/12 bg-sand/40 px-4 py-3 text-sm outline-none transition focus:border-cocoa focus:bg-white"
              placeholder="you@company.com"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-widest text-espresso/70">Password</span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-espresso/12 bg-sand/40 px-4 py-3 text-sm outline-none transition focus:border-cocoa focus:bg-white"
              placeholder="Minimum 8 characters"
            />
          </label>

          {error ? (
            <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3.5 text-sm font-bold text-white transition hover:bg-cocoa disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "signin" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-foreground/40">
          <span className="h-px flex-1 bg-espresso/10" />
          <span>or continue with</span>
          <span className="h-px flex-1 bg-espresso/10" />
        </div>

        <button
          type="button"
          onClick={onGoogleSignIn}
          disabled={busy}
          aria-busy={busy}
          className="inline-flex min-h-12 w-full items-center justify-center gap-[10px] rounded-full border px-3 text-sm font-semibold transition hover:bg-[#f8f9fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4285f4] disabled:cursor-not-allowed disabled:opacity-60"
          style={{ backgroundColor: "#FFFFFF", borderColor: "#747775", color: "#1F1F1F", fontFamily: "Manrope, sans-serif", fontSize: 14, lineHeight: "20px" }}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
          </svg>
          Continue with Google
        </button>

        <button
          onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}
          className="mt-4 w-full text-center text-xs font-semibold text-cocoa hover:text-espresso"
        >
          {mode === "signin" ? "Need an account? Sign up" : "Already have an account? Sign in"}
        </button>
      </div>
    </div>
  );
}