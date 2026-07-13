import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { MessageCircle, User } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/messages/")({
  component: MessagesPage,
});

function MessagesPage() {
  const { data: myUser } = useQuery({
    queryKey: ["my-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session?.user || null;
    }
  });

  const { data: chats, isLoading } = useQuery({
    queryKey: ["chats", myUser?.id],
    enabled: !!myUser?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chats")
        .select(`
          id, updated_at, user1_id, user2_id,
          messages ( content, created_at, sender_id, is_read )
        `)
        .order("updated_at", { ascending: false });
        
      if (error) throw error;
      
      const chatList = (data as any[])
        .filter(c => c.messages && c.messages.length > 0)
        .map(c => {
          const otherUserId = c.user1_id === myUser!.id ? c.user2_id : c.user1_id;
          const sortedMsgs = (c.messages as any[]).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
          return {
            id: c.id,
            otherUserId,
            latestMessage: sortedMsgs[0] || null,
            updatedAt: c.updated_at
          };
        });
      
      const profileIds = chatList.map(c => c.otherUserId);
      if (profileIds.length === 0) return [];
      
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, avatar_url").in("id", profileIds);
      
      return chatList.map(c => ({
        ...c,
        otherProfile: (profiles as any[])?.find(p => p.id === c.otherUserId) || { full_name: "Unknown User", avatar_url: null }
      }));
    }
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex items-center gap-2 mb-6">
        <MessageCircle className="h-6 w-6 text-primary" />
        <h1 className="font-display text-3xl font-semibold">Messages</h1>
      </div>

      <div className="rounded-3xl border border-border bg-card shadow-soft overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-border">
            {[1, 2, 3].map(i => <div key={i} className="h-24 bg-muted animate-pulse" />)}
          </div>
        ) : chats && chats.length > 0 ? (
          <div className="divide-y divide-border">
            {chats.map(chat => (
              <Link 
                key={chat.id} 
                to="/messages/$chatId" 
                params={{ chatId: chat.id }}
                className="flex items-center gap-4 p-5 hover:bg-muted/50 transition-colors"
              >
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full warm-gradient text-primary-foreground">
                  <User className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-1">
                    <h3 className="font-semibold text-lg truncate">{chat.otherProfile.full_name}</h3>
                    {chat.latestMessage && (
                      <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                        {new Date(chat.latestMessage.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </span>
                    )}
                  </div>
                  {chat.latestMessage ? (
                    <p className={`text-sm truncate ${chat.latestMessage.sender_id !== myUser?.id && !chat.latestMessage.is_read ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                      {chat.latestMessage.sender_id === myUser?.id ? 'You: ' : ''}
                      {chat.latestMessage.content}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No messages yet</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="p-10 text-center">
            <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h2 className="text-xl font-semibold">No messages yet</h2>
            <p className="text-muted-foreground mt-2">When you contact a listing owner, your conversations will appear here.</p>
            <Button asChild className="mt-6 shadow-warm">
              <Link to="/browse">Browse listings</Link>
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
