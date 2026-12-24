import { AlertCircle, Loader2, Moon, ShieldCheck, Sun } from 'lucide-react';

interface AuthGateScreenProps {
  isDarkMode: boolean;
  onToggleTheme: () => void;
  authBusy: boolean;
  authError: string;
  onSignIn: () => void;
}

export function AuthGateScreen({
  isDarkMode,
  onToggleTheme,
  authBusy,
  authError,
  onSignIn,
}: AuthGateScreenProps) {
  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header className="h-[60px] px-6 flex items-center justify-between border-b border-line bg-surface/80 backdrop-blur-md">
        <span className="font-display text-xl font-extrabold tracking-wide text-ink">LAUDE</span>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-ink-subtle hover:text-ink hover:bg-surface-elevated transition-colors"
        >
          {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-surface border border-line-strong p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/12 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
              Sync your Hunter profile
            </h1>
            <p className="text-sm text-ink-subtle leading-relaxed">
              Sign in with Google to save your quests, stats, rewards, and coaching history across devices.
            </p>
          </div>

          {authError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 flex items-start gap-2.5 text-sm text-rose-600 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="break-words">{authError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={authBusy}
            onClick={onSignIn}
            className="w-full py-3 px-4 min-h-[48px] rounded-xl bg-cyan-600 dark:bg-cyan-400 text-white dark:text-slate-950 text-sm font-semibold flex items-center justify-center gap-2.5 hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {authBusy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in…</span>
              </>
            ) : (
              <span>Continue with Google</span>
            )}
          </button>

          <p className="text-xs text-center text-ink-subtle leading-relaxed">
            Your quests, focus hearts, and rewards are stored privately under your signed-in account.
          </p>
        </div>
      </main>
    </div>
  );
}
