import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Search, Users, Star, Shield, Camera, Filter, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const [session, setSession] = useState(false);
  const [recentListings, setRecentListings] = useState<any[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(!!data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => setSession(!!s));

    // Fetch latest 3 listings
    supabase
      .from("listings")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(6)
      .then(({ data }) => {
        if (data) {
          // Filter in-memory to prevent hiding listings with null/true is_active
          setRecentListings((data as any[]).filter(l => l.is_active !== false).slice(0, 3));
        }
      });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <main className="min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 warm-gradient opacity-30" />
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-2 md:py-28 md:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Rent smarter, live better
            </span>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.05] md:text-6xl">
              Find the <span className="text-primary italic">roommate</span> who fits your life.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">
              Split the rent. Share the space. Roomie matches you with flat partners who match your budget, neighborhood, and vibe.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="shadow-warm">
                <Link to="/auth">Start matching</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/browse">Browse rooms</Link>
              </Button>
            </div>
            <div className="mt-8 flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2"><Shield className="h-4 w-4 text-primary" /> Verified reviews</div>
              <div className="flex items-center gap-2"><Star className="h-4 w-4 text-primary" /> Rated by real roomies</div>
            </div>
          </div>

          {/* Illustration card stack */}
          <div className="relative hidden md:block">
            <div className="absolute -top-6 right-8 h-64 w-56 rotate-6 rounded-3xl bg-secondary shadow-soft" />
            <div className="absolute top-10 left-4 h-64 w-56 -rotate-6 rounded-3xl bg-primary/90 shadow-warm" />
            <div className="relative mx-auto h-72 w-64 rounded-3xl border border-border bg-card p-5 shadow-soft">
              <div className="h-32 w-full rounded-2xl bg-gradient-to-br from-secondary to-primary/40" />
              <div className="mt-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full warm-gradient" />
                <div>
                  <div className="font-display text-lg font-semibold">Sunny 2BHK</div>
                  <div className="text-xs text-muted-foreground">Koramangala · ₹18,000</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {["Non-smoker", "Vegetarian", "Early bird"].map((t) => (
                  <span key={t} className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{t}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="font-display text-3xl font-semibold md:text-4xl">Everything you need to find your person.</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Camera, title: "Photos of every room", body: "See exactly what you're moving into. No surprises." },
            { icon: Users, title: "Match on interests", body: "From music taste to sleep schedule — find your fit." },
            { icon: Filter, title: "Filter that works", body: "Sort by city, area, rent, room type, and lifestyle." },
            { icon: Star, title: "Ratings & feedback", body: "Every roomie has a track record. No fooling around." },
            { icon: Shield, title: "Verified accounts", body: "Real profiles, real reviews, real people." },
            { icon: Search, title: "Two ways to post", body: "Have a room? Post it. Need one? Post that too." },
          ].map((f) => (
            <div key={f.title} className="group rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-0.5 hover:shadow-soft">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Listings */}
      {recentListings.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-20 border-t border-border/60">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl font-semibold md:text-4xl">Recently posted</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/browse">View all →</Link>
            </Button>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentListings.map(l => (
              <Link key={l.id} to="/listings/$id" params={{ id: l.id }} className="group overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:shadow-soft flex flex-col">
                <div className="aspect-[4/3] bg-gradient-to-br from-secondary to-primary/30 overflow-hidden shrink-0">
                  {l.photos?.[0] ? <img src={l.photos[0]} alt={l.title} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" /> : (
                    <div className="grid h-full place-items-center text-primary-foreground/60"><Search className="h-10 w-10" /></div>
                  )}
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${l.listing_type === "offering" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                      {l.listing_type === "offering" ? "Room available" : "Looking for a place"}
                    </span>
                    <span className="inline-flex items-center text-sm font-semibold text-foreground">
                      ₹{l.rent.toLocaleString()}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold leading-tight line-clamp-1">{l.title}</h3>
                  <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" /> {l.area ? `${l.area}, ` : ""}{l.city}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!session && (
        <section className="border-t border-border">
          <div className="mx-auto max-w-4xl px-4 py-16 text-center">
            <h2 className="font-display text-3xl font-semibold md:text-4xl">Ready to split that rent?</h2>
            <p className="mt-3 text-muted-foreground">Join Roomie in under a minute.</p>
            <Button asChild size="lg" className="mt-6 shadow-warm">
              <Link to="/auth">Create your profile</Link>
            </Button>
          </div>
        </section>
      )}

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Roomie. Made for people who share.
      </footer>
    </main>
  );
}
