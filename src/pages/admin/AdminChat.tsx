import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useChatMessages } from "@/hooks/useChatMessages";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Send } from "lucide-react";

export default function AdminChat() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedUserId = searchParams.get("user");
  const queryClient = useQueryClient();
  const [newMsg, setNewMsg] = useState("");
  const chat = useChatMessages(selectedUserId, user?.id);
  const messages = chat.data ?? [];
  const sending = chat.send.isPending;
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: chatUsers, isPending, error, refetch } = useQuery({
    queryKey: ["admin-chat-users", user?.id],
    enabled: !!user,
    refetchInterval: 15000,
    queryFn: async () => {
      const seen = new Set<string>();
      let offset = 0;
      while (true) {
        const { data, error } = await supabase.from("chat_messages").select("user_id")
          .order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + 499);
        if (error) throw error;
        if (!data?.length) break;
        data.forEach((message) => seen.add(message.user_id));
        offset += data.length;
      }
      const ids = [...seen];
      const profiles = new Map<string, { display_name: string | null; email: string | null }>();
      for (let offset = 0; offset < ids.length; offset += 100) {
        const batch = ids.slice(offset, offset + 100);
        let start = 0;
        while (true) {
          const { data, error } = await supabase.from("profiles").select("id, display_name, email").in("id", batch).order("id").range(start, start + 99);
          if (error) throw error;
          if (!data?.length) break;
          data.forEach((profile) => profiles.set(profile.id, profile));
          start += data.length;
        }
      }
      return ids.map((user_id) => ({ user_id, profile: profiles.get(user_id) }));
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel(`admin-conversations-${user.id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, () => {
        queryClient.invalidateQueries({ queryKey: ["admin-chat-users"] });
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, queryClient]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsg.trim() || !selectedUserId || !user) return;
    try {
      await chat.send.mutateAsync(newMsg);
      setNewMsg("");
    } catch { /* Keep the draft; the error is shown below. */ }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">{t("admin.chat_title")}</h1>
      <div className="grid md:grid-cols-[250px_1fr] gap-4 h-[70vh]">
        <div className="border rounded-lg overflow-y-auto">
          {isPending && <p className="p-4" role="status">{t("auth.loading")}</p>}
          {error && <div className="p-4" role="alert">{t("chat.load_error")} <Button variant="outline" onClick={() => refetch()}>{t("chat.retry")}</Button></div>}
          {chatUsers?.map((cu) => {
            const profile = cu.profile;
            return (
              <button key={cu.user_id} onClick={() => { setSearchParams((previous) => { previous.set("user", cu.user_id); return previous; }); setNewMsg(""); chat.send.reset(); }} className={`w-full text-left p-3 border-b hover:bg-muted transition-colors ${selectedUserId === cu.user_id ? "bg-accent" : ""}`}>
                <p className="font-medium text-sm">{profile?.display_name || t("admin.chat_user")}</p>
                <p className="text-xs text-muted-foreground">{profile?.email}</p>
              </button>
            );
          })}
          {chatUsers?.length === 0 && <p className="text-center text-muted-foreground p-4 text-sm">{t("admin.no_conversations")}</p>}
        </div>

        <Card className="flex flex-col min-h-0 min-w-0">
          {selectedUserId ? (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {chat.isPending && <p role="status">{t("auth.loading")}</p>}
                {chat.error && <p role="alert">{t("chat.load_error")}</p>}
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.sender_id === user?.id ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[70%] whitespace-pre-wrap break-words rounded-lg px-4 py-2 text-sm ${msg.sender_id === user?.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                      {msg.message}
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
              {chat.send.isError && <p role="alert" className="px-3 text-destructive">{t("chat.send_error")}</p>}
              <form onSubmit={sendMessage} className="border-t p-3 flex gap-2 shrink-0">
                <Input aria-label={t("admin.reply_placeholder")} value={newMsg} onChange={(e) => setNewMsg(e.target.value)} placeholder={t("admin.reply_placeholder")} disabled={sending} />
                <Button type="submit" disabled={sending || !newMsg.trim()}><Send className="h-4 w-4 mr-2" />{t("chat.send")}</Button>
              </form>
            </>
          ) : (
            <CardContent className="flex items-center justify-center h-full text-muted-foreground">
              {t("admin.select_user")}
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
