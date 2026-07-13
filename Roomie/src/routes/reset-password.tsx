import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KeyRound, ShieldAlert, Loader2 } from "lucide-react";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    // 1. Check if session already exists
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setHasSession(true);
        setChecking(false);
      }
    });

    // 2. Listen to auth changes (Supabase parses the URL hash and logs the user in asynchronously)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        setHasSession(true);
      }
      if (event === "PASSWORD_RECOVERY" || session) {
        setChecking(false);
      }
    });

    // 3. Fail-safe timeout if no session is detected within 2.5 seconds
    const timer = setTimeout(() => {
      setChecking(false);
    }, 2500);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      toast.success("Password reset successful!");
      // Sign out to force them to log in with their new password
      await supabase.auth.signOut();
      navigate({ to: "/auth", replace: true });
    } catch (err: any) {
      toast.error(err.message || "Failed to update password.");
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return (
      <main className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <h2 className="text-xl font-semibold">Verifying your recovery link...</h2>
          <p className="text-sm text-muted-foreground">Please wait a moment while we establish your secure session.</p>
        </div>
      </main>
    );
  }

  if (!hasSession) {
    return (
      <main className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-10">
        <div className="w-full max-w-md text-center">
          <div className="mb-4 mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-semibold">Link Invalid or Expired</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The password recovery link you clicked is invalid, has expired, or has already been used.
          </p>
          <Button asChild className="mt-6 shadow-warm">
            <Link to="/auth">Back to login</Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="grid h-12 w-12 place-items-center rounded-2xl warm-gradient text-primary-foreground shadow-warm">
            <KeyRound className="h-6 w-6" strokeWidth={2.5} />
          </div>
          <h1 className="font-display text-3xl font-semibold">Reset Password</h1>
          <p className="text-sm text-muted-foreground">Enter a secure new password for your account.</p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft">
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <Label htmlFor="password">New Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <div>
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <Button type="submit" className="w-full shadow-warm" disabled={busy}>
              {busy ? "Saving..." : "Update Password"}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
