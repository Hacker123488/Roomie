import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { ArrowLeft, Send, User, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/messages/$chatId")({
  component: ChatInterface,
});

function ChatInterface() {
  const { chatId } = Route.useParams();
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();

  const { data: myUser } = useQuery({
    queryKey: ["my-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session?.user || null;
    }
  });

  const { data: chatDetails, isLoading } = useQuery({
    queryKey: ["chat", chatId],
    enabled: !!myUser?.id,
    queryFn: async () => {
      const { data: chat, error } = await supabase
        .from("chats")
        .select("*")
        .eq("id", chatId)
        .single();
      if (error) throw error;
      
      const otherId = (chat as any).user1_id === myUser!.id ? (chat as any).user2_id : (chat as any).user1_id;
      const { data: profile } = await supabase.from("profiles").select("id, full_name, avatar_url").eq("id", otherId).single();
      
      return { chat: chat as any, otherProfile: profile as any };
    }
  });

  const { data: messages } = useQuery({
    queryKey: ["messages", chatId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("chat_id", chatId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as any[];
    },
    refetchInterval: 3000, // Poll for new messages every 3 seconds
  });

  useEffect(() => {
    // Scroll to bottom when new messages arrive
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    
    // Mark messages as read
    if (messages && myUser && messages.some(m => !m.is_read && m.sender_id !== myUser.id)) {
      supabase
        .from("messages")
        .update({ is_read: true } as never)
        .eq("chat_id", chatId)
        .neq("sender_id", myUser.id)
        .eq("is_read", false)
        .then(() => qc.invalidateQueries({ queryKey: ["chats"] }));
    }
  }, [messages, chatId, myUser, qc]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() || !myUser) return;
    
    setBusy(true);
    const msg = content.trim();
    setContent(""); // optimistic clear
    
    const { error } = await supabase.from("messages").insert({
      chat_id: chatId,
      sender_id: myUser.id,
      content: msg
    } as never);
    
    if (error) {
      console.error(error);
      setContent(msg); // restore on error
    } else {
      // Update chat updated_at
      await supabase.from("chats").update({ updated_at: new Date().toISOString() } as never).eq("id", chatId);
      qc.invalidateQueries({ queryKey: ["messages", chatId] });
      qc.invalidateQueries({ queryKey: ["chats"] });
    }
    
    setBusy(false);
  }

  if (isLoading || !myUser) {
    return <main className="mx-auto max-w-3xl px-4 py-8"><div className="h-[80vh] animate-pulse rounded-2xl bg-muted" /></main>;
  }

  if (!chatDetails) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 text-center">
        <h1 className="text-2xl font-semibold">Chat not found</h1>
        <Button asChild className="mt-4"><Link to="/messages">Go back</Link></Button>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl h-[calc(100vh-4rem)] p-4 flex flex-col">
      <div className="rounded-3xl border border-border bg-card shadow-soft flex flex-col h-full overflow-hidden">
        
        {/* Chat Header */}
        <header className="border-b border-border p-4 flex items-center gap-4 bg-muted/20">
          <Button variant="ghost" size="icon" asChild className="shrink-0">
            <Link to="/messages"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full warm-gradient text-primary-foreground">
              <User className="h-5 w-5" />
            </div>
            <Link to="/users/$id" params={{ id: chatDetails.otherProfile?.id || "" }} className="font-semibold text-lg hover:underline">
              {chatDetails.otherProfile?.full_name || "Unknown User"}
            </Link>
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {(messages || []).length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-70">
              <MessageCircle className="h-10 w-10 mb-2" />
              <p>No messages yet.</p>
              <p className="text-sm">Send a message to start the conversation!</p>
            </div>
          ) : (
            messages!.map(msg => {
              const isMine = msg.sender_id === myUser.id;
              return (
                <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                  <div 
                    className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                      isMine 
                        ? 'bg-primary text-primary-foreground rounded-br-sm' 
                        : 'bg-muted text-foreground rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1 mx-1">
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-muted/20 border-t border-border">
          <form onSubmit={sendMessage} className="flex gap-2">
            <Input 
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 rounded-full bg-background border-border"
              autoFocus
            />
            <Button type="submit" size="icon" className="rounded-full shrink-0 shadow-warm" disabled={busy || !content.trim()}>
              <Send className="h-4 w-4" />
              <span className="sr-only">Send</span>
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
