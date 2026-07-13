import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { User, MessageCircle, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/users/$id")({
  component: UserProfilePage,
});

function UserProfilePage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data as any;
    },
  });

  const { data: myUser } = useQuery({
    queryKey: ["my-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session?.user || null;
    }
  });

  async function handleMessage() {
    if (!myUser || !profile) return;
    const user1 = myUser.id < profile.id ? myUser.id : profile.id;
    const user2 = myUser.id < profile.id ? profile.id : myUser.id;

    // Check if chat exists
    const { data: existing } = await supabase
      .from("chats")
      .select("id")
      .eq("user1_id", user1)
      .eq("user2_id", user2)
      .maybeSingle();

    if (existing) {
      navigate({ to: "/messages/$chatId", params: { chatId: (existing as any).id } });
    } else {
      // Create new chat
      const { data: newChat, error } = await supabase
        .from("chats")
        .insert({ user1_id: user1, user2_id: user2 } as never)
        .select()
        .single();
        
      if (!error && newChat) {
        navigate({ to: "/messages/$chatId", params: { chatId: (newChat as any).id } });
      }
    }
  }

  if (isLoading) {
    return <main className="mx-auto max-w-2xl px-4 py-10"><div className="h-72 animate-pulse rounded-2xl bg-muted" /></main>;
  }

  if (!profile) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10 text-center">
        <h1 className="text-2xl font-semibold">User not found</h1>
        <p className="text-muted-foreground">This profile may have been deleted or doesn't exist.</p>
        <Button asChild className="mt-4"><Link to="/browse">Go back</Link></Button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="rounded-3xl border border-border bg-card p-6 shadow-soft md:p-10">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
              <User className="h-10 w-10" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold">{profile.full_name}</h1>
              <p className="text-muted-foreground">
                {profile.age ? `${profile.age} years old` : ""} 
                {profile.age && profile.gender ? " • " : ""}
                {profile.gender || ""}
              </p>
              {(profile.occupation || profile.city) && (
                <p className="text-sm font-medium mt-1">
                  {profile.occupation} {profile.occupation && profile.city ? " in " : ""} {profile.city}
                </p>
              )}
            </div>
          </div>
          
          {myUser && myUser.id !== profile.id && (
            <Button onClick={handleMessage} className="shadow-warm shrink-0 gap-2">
              <MessageCircle className="h-4 w-4" /> Message {profile.full_name.split(' ')[0]}
            </Button>
          )}
        </div>

        {profile.bio && (
          <div className="mt-8 border-t border-border pt-6">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Info className="h-4 w-4 text-muted-foreground" /> About Me
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{profile.bio}</p>
          </div>
        )}

        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="font-semibold">Lifestyle & Preferences</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li className="flex justify-between"><span>Smoking:</span> <span className="font-medium text-foreground">{profile.smoking || "Not specified"}</span></li>
              <li className="flex justify-between"><span>Drinking:</span> <span className="font-medium text-foreground">{profile.drinking || "Not specified"}</span></li>
              <li className="flex justify-between"><span>Diet:</span> <span className="font-medium text-foreground">{profile.diet || "Not specified"}</span></li>
              <li className="flex justify-between"><span>Sleep schedule:</span> <span className="font-medium text-foreground">{profile.sleep_schedule || "Not specified"}</span></li>
              <li className="flex justify-between"><span>Pets:</span> <span className="font-medium text-foreground">{profile.pets || "Not specified"}</span></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">Interests & Hobbies</h3>
            {profile.interests && profile.interests.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.interests.map((tag: string) => (
                  <Badge key={tag} variant="secondary" className="font-normal">{tag}</Badge>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No interests specified</p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
