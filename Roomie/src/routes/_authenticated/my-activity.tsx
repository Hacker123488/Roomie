import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { MapPin, IndianRupee, Home, Star, Trash2, ShieldAlert, MessageSquare } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/my-activity")({
  component: MyActivityPage,
});

type Listing = {
  id: string; listing_type: string; title: string; description: string;
  city: string; area: string | null; rent: number; room_type: string | null;
  photos: string[]; is_active: boolean; created_at: string;
};

type Review = {
  id: string; rating: number; comment: string; created_at: string;
  reviewer_id: string; reviewee_id: string;
  reviewer?: { full_name: string } | null;
  reviewee?: { full_name: string } | null;
};

function MyActivityPage() {
  const qc = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user?.id ?? null));
  }, []);

  // 1. Fetch user's listings
  const { data: listings, isLoading: listingsLoading } = useQuery({
    queryKey: ["my-listings", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("listings")
        .select("*")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Listing[];
    },
  });

  // 2. Fetch reviews written by the user
  const { data: reviewsWritten, isLoading: writtenLoading } = useQuery({
    queryKey: ["reviews-written", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select(`
          *,
          reviewee:profiles!reviews_reviewee_id_fkey ( full_name )
        `)
        .eq("reviewer_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  // 3. Fetch reviews received by the user
  const { data: reviewsReceived, isLoading: receivedLoading } = useQuery({
    queryKey: ["reviews-received", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select(`
          *,
          reviewer:profiles!reviews_reviewer_id_fkey ( full_name )
        `)
        .eq("reviewee_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  async function handleDeleteListing(id: string) {
    if (!confirm("Are you sure you want to delete this listing?")) return;
    setDeletingId(id);
    try {
      const { error } = await supabase.from("listings").delete().eq("id", id);
      if (error) throw error;
      toast.success("Listing deleted successfully");
      qc.invalidateQueries({ queryKey: ["my-listings"] });
      qc.invalidateQueries({ queryKey: ["listings-with-profiles"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to delete listing");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleToggleStatus(id: string, currentStatus: boolean) {
    try {
      const { error } = await supabase
        .from("listings")
        .update({ is_active: !currentStatus } as never)
        .eq("id", id);
      if (error) throw error;
      toast.success(`Listing marked as ${!currentStatus ? "active" : "inactive"}`);
      qc.invalidateQueries({ queryKey: ["my-listings"] });
      qc.invalidateQueries({ queryKey: ["listings-with-profiles"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to update listing status");
    }
  }

  async function handleDeleteReview(id: string) {
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      const { error } = await supabase.from("reviews").delete().eq("id", id);
      if (error) throw error;
      toast.success("Review deleted");
      qc.invalidateQueries({ queryKey: ["reviews-written"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to delete review");
    }
  }

  const isLoading = listingsLoading || writtenLoading || receivedLoading;

  if (!userId || isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="h-72 animate-pulse rounded-2xl bg-muted" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-3xl font-semibold">My Activity</h1>
      <p className="mt-1 text-sm text-muted-foreground">Manage your listings, reviews, and feedback.</p>

      <Tabs defaultValue="listings" className="mt-8">
        <TabsList className="grid w-full grid-cols-3 max-w-md">
          <TabsTrigger value="listings">My Listings ({listings?.length || 0})</TabsTrigger>
          <TabsTrigger value="written">Reviews Written ({reviewsWritten?.length || 0})</TabsTrigger>
          <TabsTrigger value="received">Reviews Received ({reviewsReceived?.length || 0})</TabsTrigger>
        </TabsList>

        {/* My Listings */}
        <TabsContent value="listings" className="mt-6 space-y-4">
          {listings?.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center">
              <p className="text-muted-foreground">You haven't posted any listings yet.</p>
              <Button asChild className="mt-4 shadow-warm">
                <Link to="/new-listing">Create a Listing</Link>
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {listings?.map((l) => (
                <div key={l.id} className="relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:shadow-soft">
                  <div className="aspect-[16/10] bg-muted overflow-hidden">
                    {l.photos?.[0] ? (
                      <img src={l.photos[0]} alt={l.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground"><Home className="h-10 w-10" /></div>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-center justify-between">
                      <Badge variant={l.listing_type === "offering" ? "default" : "secondary"} className="text-[10px]">
                        {l.listing_type === "offering" ? "Room available" : "Seeking Room"}
                      </Badge>
                      <span className="text-sm font-semibold text-foreground flex items-center">
                        <IndianRupee className="h-3.5 w-3.5" />{l.rent.toLocaleString()}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-semibold leading-tight line-clamp-1">{l.title}</h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {l.area ? `${l.area}, ` : ""}{l.city}
                    </p>

                    <div className="mt-auto pt-4 flex flex-wrap gap-2 border-t border-border/60">
                      <Button asChild variant="outline" size="sm" className="flex-1 min-w-[70px]">
                        <Link to="/listings/$id" params={{ id: l.id }}>View</Link>
                      </Button>
                      <Button asChild variant="outline" size="sm" className="flex-1 min-w-[70px]">
                        <Link to="/new-listing" search={{ edit: l.id }}>Edit</Link>
                      </Button>
                      <Button 
                        variant={l.is_active ? "secondary" : "default"} 
                        size="sm" 
                        className="flex-1 min-w-[80px]" 
                        onClick={() => handleToggleStatus(l.id, l.is_active)}
                      >
                        {l.is_active ? "Pause" : "Activate"}
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        disabled={deletingId === l.id} 
                        onClick={() => handleDeleteListing(l.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Reviews Written */}
        <TabsContent value="written" className="mt-6 space-y-4">
          {reviewsWritten?.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
              You haven't written any reviews yet.
            </div>
          ) : (
            <div className="space-y-4">
              {reviewsWritten?.map((r) => (
                <div key={r.id} className="rounded-xl border border-border bg-card p-4 flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">To: {r.reviewee?.full_name || "Deleted User"}</span>
                      <div className="flex items-center">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} className={`h-3 w-3 ${n <= r.rating ? "fill-primary text-primary" : "text-muted-foreground/20"}`} />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-foreground/90">{r.comment}</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                  <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => handleDeleteReview(r.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Reviews Received */}
        <TabsContent value="received" className="mt-6 space-y-4">
          {reviewsReceived?.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
              You haven't received any reviews yet.
            </div>
          ) : (
            <div className="space-y-4">
              {reviewsReceived?.map((r) => (
                <div key={r.id} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">From: {r.reviewer?.full_name || "Anonymous"}</span>
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className={`h-3 w-3 ${n <= r.rating ? "fill-primary text-primary" : "text-muted-foreground/20"}`} />
                      ))}
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-foreground/90">{r.comment}</p>
                  <p className="text-[10px] text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </main>
  );
}
