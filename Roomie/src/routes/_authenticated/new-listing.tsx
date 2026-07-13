import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Upload, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const searchSchema = z.object({
  edit: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/new-listing")({
  component: NewListing,
  validateSearch: (search) => searchSchema.parse(search),
});

const schema = z.object({
  title: z.string().trim().min(4).max(100),
  city: z.string().trim().min(2).max(60),
  area: z.string().trim().max(80).optional(),
  rent: z.number().int().min(0).max(1_000_000),
  description: z.string().trim().max(2000).optional(),
});

function NewListing() {
  const navigate = useNavigate();
  const { edit: editId } = Route.useSearch();
  const [type, setType] = useState<"offering" | "seeking">("offering");
  const [title, setTitle] = useState("");
  const [city, setCity] = useState("");
  const [area, setArea] = useState("");
  const [rent, setRent] = useState<number>(10000);
  const [roomType, setRoomType] = useState("private");
  const [description, setDescription] = useState("");
  const [amenities, setAmenities] = useState("");
  const [hobbies, setHobbies] = useState("");
  const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editId) return;
    (async () => {
      const { data, error } = await (supabase.from("listings").select("*").eq("id", editId).maybeSingle() as any);
      if (error) {
        toast.error("Failed to load listing for editing");
        return;
      }
      if (data) {
        setType(data.listing_type as any);
        setTitle(data.title);
        setCity(data.city);
        setArea(data.area || "");
        setRent(data.rent);
        setRoomType(data.room_type || "private");
        setDescription(data.description || "");
        setAmenities((data.amenities || []).join(", "));
        setHobbies((data.hobbies_and_interests || []).join(", "));
        setExistingPhotos(data.photos || []);
      }
    })();
  }, [editId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      schema.parse({ title, city, area: area || undefined, rent, description: description || undefined });
      const { data: userData } = await supabase.auth.getSession();
      const uid = userData.session?.user?.id;
      if (!uid) throw new Error("Please sign in again");

      // Upload photos
      const uploaded: string[] = [];
      if (type === "offering") {
        for (const file of files.slice(0, 8)) {
          const ext = file.name.split(".").pop() ?? "jpg";
          const path = `${uid}/${crypto.randomUUID()}.${ext}`;
          const { error: upErr } = await supabase.storage.from("roomie-photos").upload(path, file, {
            contentType: file.type, upsert: false,
          });
          if (upErr) throw upErr;
          const { data: pub } = supabase.storage.from("roomie-photos").getPublicUrl(path);
          if (pub?.publicUrl) uploaded.push(pub.publicUrl);
        }
      }

      const amenList = amenities.split(",").map(s => s.trim()).filter(Boolean).slice(0, 20);
      const hobList = hobbies.split(",").map(s => s.trim()).filter(Boolean).slice(0, 20);

      const payload = {
        user_id: uid,
        listing_type: type,
        title, 
        city, 
        area: area || null, 
        rent,
        room_type: roomType, 
        description, 
        amenities: type === "offering" ? amenList : [], 
        hobbies_and_interests: hobList,
        photos: type === "offering" ? [...existingPhotos, ...uploaded] : [],
      };
      
      let dbErr;
      if (editId) {
        const { error } = await supabase.from("listings").update(payload as never).eq("id", editId);
        dbErr = error;
      } else {
        const { error } = await supabase.from("listings").insert(payload as never);
        dbErr = error;
      }
      
      if (dbErr) throw dbErr;
      
      toast.success(editId ? "Listing updated!" : "Listing posted!");
      navigate({ to: "/my-activity" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save listing");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-3xl font-semibold">{editId ? "Edit listing" : "Post a listing"}</h1>
      <p className="mt-1 text-sm text-muted-foreground">Share your room or let people know you're looking.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-6 rounded-3xl border border-border bg-card p-6 shadow-soft">
        <div>
          <Label>What are you posting?</Label>
          <RadioGroup value={type} onValueChange={(v) => setType(v as "offering" | "seeking")} className="mt-2 grid grid-cols-2 gap-3">
            {[
              { v: "offering", t: "I have a room", d: "Looking for a flatmate" },
              { v: "seeking", t: "I need a room", d: "Looking to join a place" },
            ].map(o => (
              <label key={o.v} className={`cursor-pointer rounded-xl border-2 p-4 transition-all ${type === o.v ? "border-primary bg-primary/5" : "border-border"}`}>
                <RadioGroupItem value={o.v} className="sr-only" />
                <div className="font-semibold">{o.t}</div>
                <div className="text-xs text-muted-foreground">{o.d}</div>
              </label>
            ))}
          </RadioGroup>
        </div>

        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={type === "offering" ? "Sunny 2BHK near metro" : "Looking for a quiet place"} required />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div><Label htmlFor="city">City</Label><Input id="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Bengaluru" required /></div>
          <div><Label htmlFor="area">{type === "offering" ? "Area (optional)" : "Preferred Area (optional)"}</Label><Input id="area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Koramangala" /></div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div><Label htmlFor="rent">{type === "offering" ? "Monthly rent (₹)" : "Max budget (₹)"}</Label><Input id="rent" type="number" min={0} value={rent} onChange={(e) => setRent(e.target.value ? Number(e.target.value) : ("" as any))} required /></div>
          <div>
            <Label>{type === "offering" ? "Room type" : "Preferred Room type"}</Label>
            <Select value={roomType} onValueChange={setRoomType}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="private">Private room</SelectItem>
                <SelectItem value="shared">Shared room</SelectItem>
                <SelectItem value="1bhk">Full 1BHK</SelectItem>
                <SelectItem value="2bhk">Full 2BHK</SelectItem>
                <SelectItem value="studio">Studio</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="desc">Description</Label>
          <Textarea id="desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={type === "offering" ? "Tell us about the place, the vibe, house rules..." : "Tell us about yourself, your habits, and what you're looking for..."} />
        </div>

        {type === "offering" && (
          <>
            <div><Label htmlFor="am">Amenities (comma-separated)</Label><Input id="am" value={amenities} onChange={(e) => setAmenities(e.target.value)} placeholder="wifi, gym, pets ok, parking" /></div>
            <div><Label htmlFor="hob">Ideal Flatmate Hobbies & Interests (comma-separated)</Label><Input id="hob" value={hobbies} onChange={(e) => setHobbies(e.target.value)} placeholder="reading, coding, partying, cooking" /></div>

            <div>
              <Label>Photos</Label>
              <label className="mt-2 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 p-6 text-sm text-muted-foreground hover:bg-muted">
                <Upload className="h-5 w-5" /> Click to add photos (up to 8)
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 8))} />
              </label>
              {(existingPhotos.length > 0 || files.length > 0) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {/* Existing Photos */}
                  {existingPhotos.map((p, idx) => (
                    <div key={`existing-${idx}`} className="relative h-20 w-20 overflow-hidden rounded-lg border">
                      <img src={p} alt="" className="h-full w-full object-cover" />
                      <button type="button" onClick={() => setExistingPhotos(existingPhotos.filter((_, j) => j !== idx))} className="absolute right-0.5 top-0.5 rounded-full bg-background/80 p-0.5"><X className="h-3 w-3" /></button>
                    </div>
                  ))}
                  {/* New Selected Files */}
                  {files.map((f, idx) => (
                    <div key={`new-${idx}`} className="relative h-20 w-20 overflow-hidden rounded-lg border border-primary/40">
                      <img src={URL.createObjectURL(f)} alt="" className="h-full w-full object-cover" />
                      <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== idx))} className="absolute right-0.5 top-0.5 rounded-full bg-background/80 p-0.5"><X className="h-3 w-3" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <Button type="submit" size="lg" className="w-full shadow-warm" disabled={busy}>
          {busy ? (editId ? "Saving..." : "Posting...") : (editId ? "Save changes" : "Post listing")}
        </Button>
      </form>
    </main>
  );
}
