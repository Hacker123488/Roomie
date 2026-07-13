import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MapPin, IndianRupee, Home as HomeIcon, Star, Calendar, User as UserIcon, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { ListingRow, ProfileRow, ReviewRow } from "@/lib/supabase-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/listings/$id")({
  component: ListingDetail,
});

function ListingDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [me, setMe] = useState<string | null>(null);

  useEffect(() => { supabase.auth.getSession().then(({ data }) => setMe(data.session?.user?.id ?? null)); }, []);

  async function handleMessage() {
    if (!me || !listing?.user_id) return;
    const user1 = me < listing.user_id ? me : listing.user_id;
    const user2 = me < listing.user_id ? listing.user_id : me;

    const { data: existing } = await supabase.from("chats").select("id").eq("user1_id", user1).eq("user2_id", user2).maybeSingle();

    if (existing) {
      navigate({ to: "/messages/$chatId", params: { chatId: (existing as any).id } });
    } else {
      const { data: newChat, error } = await supabase.from("chats").insert({ user1_id: user1, user2_id: user2 } as never).select().single();
      if (!error && newChat) navigate({ to: "/messages/$chatId", params: { chatId: (newChat as any).id } });
    }
  }

  const { data: detailData, isLoading } = useQuery({
    queryKey: ["listing-detail-full", id],
    queryFn: async () => {
      const { data: listing, error: lErr } = await (supabase
        .from("listings")
        .select(`
          *,
          owner:profiles (*)
        `)
        .eq("id", id)
        .maybeSingle() as any);
      if (lErr) throw lErr;
      if (!listing) return null;

      const { data: reviews, error: rErr } = await supabase
        .from("reviews")
        .select(`
          *,
          reviewer:profiles!reviews_reviewer_id_fkey ( full_name )
        `)
        .eq("reviewee_id", listing.user_id)
        .order("created_at", { ascending: false });
      if (rErr) throw rErr;

      return {
        listing: listing as ListingRow,
        owner: (listing as any).owner as ProfileRow | null,
        reviews: reviews as any[]
      };
    }
  });

  const listing = detailData?.listing;
  const owner = detailData?.owner;
  const reviews = detailData?.reviews;

  const avg =
    reviews && reviews.length > 0
      ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length
      : 0;

  if (isLoading)
    return <main className="mx-auto max-w-4xl px-4 py-10"><div className="h-96 animate-pulse rounded-2xl bg-muted" /></main>;
  if (!listing)
    return <main className="mx-auto max-w-4xl px-4 py-10"><p>Listing not found.</p></main>;

  const isOwn = me === listing.user_id;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <Link to="/browse" className="text-sm text-muted-foreground hover:text-foreground">← Back to browse</Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="overflow-hidden rounded-3xl border border-border bg-card">
            {listing.photos && listing.photos.length > 0 ? (
              <div className="grid grid-cols-2 gap-1">
                <img src={listing.photos[0]} alt={listing.title} className="col-span-2 aspect-[16/9] w-full object-cover" />
                {listing.photos.slice(1, 5).map((src, i) => (
                  <img key={i} src={src} alt="" className="aspect-square w-full object-cover" />
                ))}
              </div>
            ) : (
              <div className="grid aspect-[16/9] place-items-center bg-gradient-to-br from-secondary to-primary/30 text-primary-foreground/60">
                <HomeIcon className="h-16 w-16" />
              </div>
            )}
          </div>

          <div className="mt-6">
            <Badge variant={listing.listing_type === "offering" ? "default" : "secondary"}>
              {listing.listing_type === "offering" ? "Room available" : "Looking for a place"}
            </Badge>
            <h1 className="mt-3 font-display text-3xl font-semibold">{listing.title}</h1>
            <p className="mt-1 flex items-center gap-1 text-muted-foreground">
              <MapPin className="h-4 w-4" /> {listing.area ? `${listing.area}, ` : ""}{listing.city}
            </p>
            <div className="mt-4 flex flex-wrap gap-6 text-sm">
              <div className="inline-flex items-center gap-1.5">
                <IndianRupee className="h-4 w-4 text-primary" />
                <strong>{listing.rent.toLocaleString()}</strong> / month
              </div>
              {listing.room_type && (
                <div className="inline-flex items-center gap-1.5"><HomeIcon className="h-4 w-4 text-primary" />{listing.room_type}</div>
              )}
              {listing.available_from && (
                <div className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-primary" />From {listing.available_from}</div>
              )}
            </div>
            {listing.description && (
              <p className="mt-6 whitespace-pre-wrap leading-relaxed text-foreground/90">{listing.description}</p>
            )}
            {listing.amenities?.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {listing.amenities.map((a) => <span key={a} className="rounded-full bg-muted px-3 py-1 text-xs">{a}</span>)}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar — owner + reviews */}
        <aside className="space-y-6">
          {owner && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-full warm-gradient text-primary-foreground">
                  <UserIcon className="h-6 w-6" />
                </div>
                <div>
                  <Link to="/users/$id" params={{ id: owner.id }} className="font-semibold hover:underline">
                    {owner.full_name}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    {[owner.occupation, owner.city].filter(Boolean).join(" · ")}
                  </div>
                </div>
              </div>
              {reviews && reviews.length > 0 && (
                <div className="mt-3 flex items-center gap-1 text-sm">
                  <Star className="h-4 w-4 fill-primary text-primary" />
                  <strong>{avg.toFixed(1)}</strong>
                  <span className="text-muted-foreground">({reviews.length})</span>
                </div>
              )}
              {owner.bio && <p className="mt-3 text-sm text-muted-foreground line-clamp-4">{owner.bio}</p>}
              {owner.interests?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {owner.interests.slice(0, 8).map((t) => (
                    <span key={t} className="rounded-full bg-secondary/50 px-2 py-0.5 text-[11px]">{t}</span>
                  ))}
                </div>
              )}
              <dl className="mt-4 space-y-1 text-xs text-muted-foreground">
                {owner.smoking && <div>Smoking: <span className="text-foreground">{owner.smoking}</span></div>}
                {owner.diet && <div>Diet: <span className="text-foreground">{owner.diet}</span></div>}
                {owner.sleep_schedule && <div>Sleep: <span className="text-foreground">{owner.sleep_schedule.replace("_", " ")}</span></div>}
                {owner.pets && <div>Pets: <span className="text-foreground">{owner.pets}</span></div>}
              </dl>
              
              {!isOwn && me && (
                <Button onClick={handleMessage} className="mt-4 w-full gap-2 shadow-warm">
                  <MessageCircle className="h-4 w-4" /> Message {owner.full_name.split(' ')[0]}
                </Button>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-display text-lg font-semibold">Reviews</h3>
            {!isOwn && me && listing.user_id && (
              <ReviewForm
                revieweeId={listing.user_id}
                onDone={() => qc.invalidateQueries({ queryKey: ["listing-detail-full", id] })}
              />
            )}
            <div className="mt-4 space-y-4">
              {(reviews ?? []).length === 0 && <p className="text-sm text-muted-foreground">No reviews yet.</p>}
              {reviews?.map((r) => (
                <div key={r.id} className="border-t border-border pt-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{r.reviewer?.full_name || "Anonymous"}</span>
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className={`h-3.5 w-3.5 ${n <= r.rating ? "fill-primary text-primary" : "text-muted-foreground/30"}`} />
                      ))}
                    </div>
                  </div>
                  {r.comment && <p className="mt-1 text-sm">{r.comment}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}

function ReviewForm({ revieweeId, onDone }: { revieweeId: string; onDone: () => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    const { data: u } = await supabase.auth.getSession();
    if (!u.session?.user) { setBusy(false); return; }
    const reviewPayload = { reviewer_id: u.session.user.id, reviewee_id: revieweeId, rating, comment };
    const { error } = await supabase.from("reviews").upsert(
      reviewPayload as never,
      { onConflict: "reviewer_id,reviewee_id" }
    );
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Review posted");
    setComment("");
    onDone();
  }

  return (
    <div className="mt-3 rounded-xl bg-muted/50 p-3">
      <div className="mb-2 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setRating(n)}>
            <Star className={`h-5 w-5 ${n <= rating ? "fill-primary text-primary" : "text-muted-foreground/40"}`} />
          </button>
        ))}
      </div>
      <Textarea
        rows={2}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Share your experience..."
        maxLength={500}
      />
      <Button size="sm" className="mt-2" onClick={submit} disabled={busy}>
        {busy ? "Posting..." : "Post review"}
      </Button>
    </div>
  );
}
