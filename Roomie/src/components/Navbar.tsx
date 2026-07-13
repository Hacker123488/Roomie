import { Link, useNavigate } from "@tanstack/react-router";
import { Home, Plus, LogOut, User as UserIcon, Search, MessageCircle, Activity } from "lucide-react";
import { useAuth } from "@/lib/supabase-hooks";
import { supabase } from "@/lib/supabase";

import { Button } from "@/components/ui/button";

export function Navbar() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl warm-gradient text-primary-foreground shadow-warm">
            <Home className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <span className="font-display text-2xl font-semibold tracking-tight">roomie</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {user && (
            <>
              <Link to="/browse" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" activeProps={{ className: "!text-foreground bg-muted" }}>
                <span className="inline-flex items-center gap-2"><Search className="h-4 w-4" /> Browse</span>
              </Link>
              <Link to="/new-listing" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" activeProps={{ className: "!text-foreground bg-muted" }}>
                <span className="inline-flex items-center gap-2"><Plus className="h-4 w-4" /> Post</span>
              </Link>
              <Link to="/messages" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" activeProps={{ className: "!text-foreground bg-muted" }}>
                <span className="inline-flex items-center gap-2"><MessageCircle className="h-4 w-4" /> Messages</span>
              </Link>
              <Link to="/my-activity" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" activeProps={{ className: "!text-foreground bg-muted" }}>
                <span className="inline-flex items-center gap-2"><Activity className="h-4 w-4" /> Activity</span>
              </Link>
              <Link to="/profile" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" activeProps={{ className: "!text-foreground bg-muted" }}>
                <span className="inline-flex items-center gap-2"><UserIcon className="h-4 w-4" /> Profile</span>
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {loading ? null : user ? (
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="gap-2">
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm"><Link to="/auth">Sign in</Link></Button>
              <Button asChild size="sm" className="shadow-warm"><Link to="/auth">Get started</Link></Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
