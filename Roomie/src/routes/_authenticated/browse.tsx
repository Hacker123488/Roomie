import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { MapPin, IndianRupee, Home as HomeIcon, Search, SlidersHorizontal } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/browse")({
  component: BrowsePage,
});

type Listing = {
  id: string; user_id: string; listing_type: string; title: string; description: string;
  city: string; area: string | null; rent: number; room_type: string | null;
  photos: string[]; amenities: string[]; hobbies_and_interests: string[]; created_at: string; is_active: boolean;
  profiles?: { smoking: string | null, drinking: string | null, interests: string[] } | null;
};

function BrowsePage() {
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [interest, setInterest] = useState("");

  const [activeQ, setActiveQ] = useState("");
  const [activeCity, setActiveCity] = useState("");
  const [activeInterest, setActiveInterest] = useState("");

  const [type, setType] = useState<string>("all");
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>("all");
  const [maxRent, setMaxRent] = useState<number>(50000);
  const [smoking, setSmoking] = useState<string>("all");
  const [drinking, setDrinking] = useState<string>("all");

  const handleSearch = () => {
    setActiveQ(q);
    setActiveCity(city);
    setActiveInterest(interest);
  };

  const { data, isLoading } = useQuery({
    queryKey: ["listings-with-profiles"],
    queryFn: async () => {
      // Join listings with profiles to get lifestyle prefs
      const { data, error } = await supabase
        .from("listings")
        .select(`
          id,user_id,listing_type,title,description,city,area,rent,room_type,photos,amenities,hobbies_and_interests,created_at,is_active,
          profiles ( smoking, drinking, interests )
        `)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Listing[];
    },
  });

  const cities = useMemo(() => Array.from(new Set((data ?? []).map(l => l.city))).sort(), [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const query = activeQ.trim().toLowerCase();
    const actCity = activeCity.trim().toLowerCase();
    const int = activeInterest.trim().toLowerCase();
    
    return data.filter(l => {
      // is_active check (allow null or true)
      if (l.is_active === false) return false;

      // Listing type (offering/seeking)
      if (type !== "all" && l.listing_type !== type) return false;
      
      // City (fuzzy search or exact)
      if (actCity && !l.city.toLowerCase().includes(actCity)) return false;
      
      // Max Rent
      if (l.rent > maxRent) return false;
      
      // Room Type
      if (roomTypeFilter !== "all" && l.room_type !== roomTypeFilter) return false;
      
      // Smoking
      if (smoking !== "all" && l.profiles?.smoking !== smoking) return false;
      
      // Drinking
      if (drinking !== "all" && l.profiles?.drinking !== drinking) return false;
      
      // Free text search
      if (query && ![l.title, l.description, l.area ?? "", l.city].join(" ").toLowerCase().includes(query)) return false;
      
      // Interests/Hobbies
      if (int) {
        const listerInterests = (l.profiles?.interests || []).join(" ").toLowerCase();
        const listedHobbies = (l.hobbies_and_interests || []).join(" ").toLowerCase();
        const amenities = (l.amenities || []).join(" ").toLowerCase();
        
        if (!listerInterests.includes(int) && !listedHobbies.includes(int) && !amenities.includes(int)) {
          return false;
        }
      }
      
      return true;
    });
  }, [data, activeQ, activeCity, type, roomTypeFilter, maxRent, smoking, drinking, activeInterest]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Browse rooms & partners</h1>
          <p className="text-sm text-muted-foreground">{filtered.length} matches</p>
        </div>
        <Button asChild className="shadow-warm"><Link to="/new-listing">Post a listing</Link></Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Filters */}
        <aside className="h-fit rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </div>
          <div className="space-y-4">
            <div>
              <Label>Search</Label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSearch()} placeholder="Keyword" className="pl-9" />
              </div>
            </div>
            
            <div>
              <Label>Listing type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="offering">Offering a room</SelectItem>
                  <SelectItem value="seeking">Looking for a place</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Room kind</Label>
              <Select value={roomTypeFilter} onValueChange={setRoomTypeFilter}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any</SelectItem>
                  <SelectItem value="private">Private room</SelectItem>
                  <SelectItem value="shared">Shared room</SelectItem>
                  <SelectItem value="1bhk">1BHK</SelectItem>
                  <SelectItem value="2bhk">2BHK</SelectItem>
                  <SelectItem value="studio">Studio</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>City</Label>
              <Input className="mt-1" value={city} onChange={(e) => setCity(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSearch()} placeholder="e.g. Bengaluru" />
            </div>
            
            <div>
              <div className="flex justify-between"><Label>Max rent</Label><span className="text-xs text-muted-foreground">₹{maxRent.toLocaleString()}</span></div>
              <Slider className="mt-3" min={2000} max={100000} step={1000} value={[maxRent]} onValueChange={(v) => setMaxRent(v[0])} />
            </div>
            
            <div>
              <Label>Smoking</Label>
              <Select value={smoking} onValueChange={setSmoking}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">No preference</SelectItem>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Outside only">Outside only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Drinking</Label>
              <Select value={drinking} onValueChange={setDrinking}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">No preference</SelectItem>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Occasionally">Occasionally</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Interest / Amenity</Label>
              <Input className="mt-1" value={interest} onChange={(e) => setInterest(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSearch()} placeholder="e.g. gym, pets, coding" />
            </div>

            <Button onClick={handleSearch} className="w-full mt-4 shadow-warm flex items-center gap-2">
              <Search className="h-4 w-4" />
              Search
            </Button>
          </div>
        </aside>

        {/* Grid */}
        <section>
          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[...Array(4)].map((_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-16 text-center">
              <p className="text-muted-foreground">No listings match your filters yet.</p>
              <Button asChild className="mt-4"><Link to="/new-listing">Be the first to post</Link></Button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {filtered.map(l => <ListingCard key={l.id} l={l} />)}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function ListingCard({ l }: { l: Listing }) {
  const cover = l.photos?.[0];
  return (
    <Link to="/listings/$id" params={{ id: l.id }} className="group overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:shadow-soft flex flex-col">
      <div className="aspect-[4/3] bg-gradient-to-br from-secondary to-primary/30 overflow-hidden shrink-0">
        {cover ? <img src={cover} alt={l.title} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" /> : (
          <div className="grid h-full place-items-center text-primary-foreground/60"><HomeIcon className="h-12 w-12" /></div>
        )}
      </div>
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2">
          <Badge variant={l.listing_type === "offering" ? "default" : "secondary"} className="text-[10px]">
            {l.listing_type === "offering" ? "Room available" : "Looking for a place"}
          </Badge>
          <span className="inline-flex items-center text-sm font-semibold text-foreground">
            <IndianRupee className="h-3.5 w-3.5" />{l.rent.toLocaleString()}
          </span>
        </div>
        <h3 className="mt-2 font-display text-lg font-semibold leading-tight line-clamp-1">{l.title}</h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" /> {l.area ? `${l.area}, ` : ""}{l.city}
        </p>
        
        <div className="mt-auto pt-3 flex flex-wrap gap-1">
          {l.room_type && (
            <span className="rounded-full bg-secondary/50 px-2 py-0.5 text-[11px] text-foreground font-medium">
              {l.room_type}
            </span>
          )}
          {l.amenities?.slice(0, 2).map(a => <span key={a} className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{a}</span>)}
        </div>
      </div>
    </Link>
  );
}
