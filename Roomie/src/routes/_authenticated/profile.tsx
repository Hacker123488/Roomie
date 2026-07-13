import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Upload, User } from "lucide-react";

export const Route = createFileRoute("/_authenticated/profile")({
  component: ProfilePage,
});

const schema = z.object({
  full_name: z.string().trim().min(2).max(80),
  age: z.number().int().min(16).max(99).optional(),
  city: z.string().trim().max(60).optional(),
  bio: z.string().trim().max(1000).optional(),
});

type Profile = {
  id: string; full_name: string; age: number | null; gender: string | null; occupation: string | null;
  city: string | null; bio: string | null; smoking: string | null; drinking: string | null;
  diet: string | null; sleep_schedule: string | null; pets: string | null; interests: string[];
  avatar_url: string | null;
};

function ProfilePage() {
  const [p, setP] = useState<Profile | null>(null);
  const [interests, setInterests] = useState("");
  const [busy, setBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    setUpdatingPassword(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const email = session?.user?.email;
      if (!email) throw new Error("Could not retrieve user email. Please re-login.");

      // 1. Verify current password by signing in
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });
      if (signInError) {
        throw new Error("Current password is incorrect.");
      }

      // 2. Update to new password
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;

      toast.success("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast.error(err.message || "Failed to update password.");
    } finally {
      setUpdatingPassword(false);
    }
  }

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getSession();
      if (!u.session?.user) return;
      const { data } = await supabase.from("profiles").select("*").eq("id", u.session.user.id).maybeSingle();
      if (data) {
        setP(data as Profile);
        const d = data as Profile;
        setInterests((d.interests ?? []).join(", "));
      } else {
        // Initialize empty profile if none exists
        setP({
          id: u.session.user.id,
          full_name: u.session.user.user_metadata?.full_name || "",
          age: u.session.user.user_metadata?.age || null,
          gender: u.session.user.user_metadata?.gender || null,
          occupation: null, city: null, bio: null,
          smoking: null, drinking: null, diet: null, sleep_schedule: null,
          pets: null, interests: [], avatar_url: null
        } as Profile);
      }
    })();
  }, []);

  if (!p) return <main className="mx-auto max-w-2xl px-4 py-10"><div className="h-72 animate-pulse rounded-2xl bg-muted" /></main>;

  function set<K extends keyof Profile>(k: K, v: Profile[K]) { setP(prev => prev ? { ...prev, [k]: v } : prev); }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!p) return;
    setBusy(true);
    try {
      schema.parse({ full_name: p.full_name, age: p.age ?? undefined, city: p.city ?? undefined, bio: p.bio ?? undefined });
      const tags = interests.split(",").map(s => s.trim()).filter(Boolean).slice(0, 30);
      const updatePayload = {
        full_name: p.full_name, age: p.age, gender: p.gender, occupation: p.occupation,
        city: p.city, bio: p.bio, smoking: p.smoking, drinking: p.drinking, diet: p.diet,
        sleep_schedule: p.sleep_schedule, pets: p.pets, interests: tags, avatar_url: p.avatar_url,
      };
      
      const { error } = await supabase.from("profiles").upsert({ ...updatePayload, id: p.id } as never);
      if (error) {
        console.error(error);
        throw new Error(error.message || "Failed to update profile");
      }
      toast.success("Profile saved");
    } catch (err: any) {
      toast.error(err.message || "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-3xl font-semibold">Your profile</h1>
      <p className="mt-1 text-sm text-muted-foreground">Better profile = better matches.</p>

      <form onSubmit={save} className="mt-8 space-y-6 rounded-3xl border border-border bg-card p-6 shadow-soft">
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold">Basics</h2>
          
          <div className="flex items-center gap-4 pb-2">
            <div className="relative h-20 w-20 overflow-hidden rounded-full bg-muted border border-border">
              {p.avatar_url ? (
                <img src={p.avatar_url} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground"><User className="h-8 w-8" /></div>
              )}
            </div>
            <div>
              <Label className="cursor-pointer inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium hover:bg-muted">
                <Upload className="h-4 w-4" />
                Upload Photo
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  toast.loading("Uploading...", { id: "upload" });
                  const ext = file.name.split(".").pop() || "jpg";
                  const path = `${p.id}/${crypto.randomUUID()}.${ext}`;
                  const { error: upErr } = await supabase.storage.from("roomie-photos").upload(path, file);
                  if (upErr) {
                    toast.error(upErr.message, { id: "upload" });
                    return;
                  }
                  const { data: pub } = supabase.storage.from("roomie-photos").getPublicUrl(path);
                  if (pub?.publicUrl) {
                    set("avatar_url", pub.publicUrl);
                    toast.success("Photo uploaded! Click save to apply.", { id: "upload" });
                  }
                }} />
              </Label>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Full name</Label><Input value={p.full_name} onChange={e => set("full_name", e.target.value)} required /></div>
            <div><Label>Age</Label><Input type="number" min={16} max={99} value={p.age ?? ""} onChange={e => set("age", e.target.value ? Number(e.target.value) : null)} /></div>
            <div>
              <Label>Gender</Label>
              <Select value={p.gender ?? ""} onValueChange={(v) => set("gender", v)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="non-binary">Non-binary</SelectItem>
                  <SelectItem value="prefer-not">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Occupation</Label><Input value={p.occupation ?? ""} onChange={e => set("occupation", e.target.value)} placeholder="Designer, student..." /></div>
            <div className="col-span-2"><Label>City</Label><Input value={p.city ?? ""} onChange={e => set("city", e.target.value)} placeholder="Bengaluru" /></div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold">Lifestyle</h2>
          <div className="grid grid-cols-2 gap-4">
            {([
              ["smoking", "Smoking", ["never","sometimes","often"]],
              ["drinking", "Drinking", ["never","sometimes","often"]],
              ["diet", "Diet", ["veg","non-veg","vegan","any"]],
              ["sleep_schedule", "Sleep schedule", ["early_bird","night_owl","flexible"]],
              ["pets", "Pets", ["have","ok","no"]],
            ] as const).map(([key, label, opts]) => (
              <div key={key}>
                <Label>{label}</Label>
                <Select value={(p[key] as string) ?? ""} onValueChange={(v) => set(key, v as never)}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{opts.map(o => <SelectItem key={o} value={o}>{o.replace("_"," ")}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold">About you</h2>
          <div><Label>Interests (comma-separated)</Label><Input value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="music, gym, coffee, board games" /></div>
          <div><Label>Bio</Label><Textarea rows={4} value={p.bio ?? ""} onChange={e => set("bio", e.target.value)} placeholder="A few lines about you..." /></div>
        </section>

        <Button type="submit" size="lg" className="w-full shadow-warm" disabled={busy}>{busy ? "Saving..." : "Save profile"}</Button>
      </form>

      {/* Change Password Form */}
      <div className="mt-8 rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h2 className="font-display text-lg font-semibold">Security</h2>
        <p className="text-xs text-muted-foreground mb-4">To update your password, please confirm your current password.</p>
        
        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-sm">
          <div>
            <Label htmlFor="current-password">Current Password</Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <div>
            <Label htmlFor="new-password">New Password</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <div>
            <Label htmlFor="confirm-password">Confirm New Password</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <Button type="submit" variant="secondary" disabled={updatingPassword}>
            {updatingPassword ? "Updating..." : "Update Password"}
          </Button>
        </form>
      </div>
    </main>
  );
}
