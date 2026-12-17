import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Send } from "lucide-react";
import { BrandName } from "@/components/BrandName";
import { useChatMessages } from "@/hooks/useChatMessages";

export default function Support() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const chat = useChatMessages(user?.id ?? null, user?.id);
  const messages = chat.data ?? [];
  const [newMsg, setNewMsg] = useState("");
  const sending = chat.send.isPending;
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsg.trim() || !user) return;
    try {
      await chat.send.mutateAsync(newMsg);
      setNewMsg("");
    } catch { /* Keep the draft; the error is shown below. */ }
  };

  if (!user) {
    return (
      <div className="container py-16 text-center">
        <h2 className="text-2xl font-bold mb-4">{t("support.title")}</h2>
        <p className="text-muted-foreground mb-4">{t("support.login_prompt")}</p>
        <Button onClick={() => navigate("/auth", { state: { from: "/support" } })}>{t("support.login")}</Button>
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-2xl">
      <BrandName className="text-sm text-primary mb-2 block" />
      <h1 className="text-2xl font-bold mb-4">{t("support.title")}</h1>
      <Card className="flex flex-col h-[60vh]">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {chat.isPending && <p role="status">{t("auth.loading")}</p>}
          {chat.error && <p role="alert">{t("chat.load_error")}</p>}
          {!chat.isPending && !chat.error && messages.length === 0 && (
            <p className="text-center text-muted-foreground py-8">{t("support.empty")}</p>
          )}
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender_id === msg.user_id ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[70%] whitespace-pre-wrap break-words rounded-lg px-4 py-2 text-sm ${msg.sender_id === msg.user_id ? "chat-message-user" : "chat-message-admin"}`}>
                {msg.message}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        {chat.send.isError && <p role="alert" className="px-3 text-destructive">{t("chat.send_error")}</p>}
        <form onSubmit={sendMessage} className="border-t p-3 flex gap-2 shrink-0">
          <Input aria-label={t("support.placeholder")} value={newMsg} onChange={(e) => setNewMsg(e.target.value)} placeholder={t("support.placeholder")} disabled={sending} />
          <Button aria-label={t("chat.send")} type="submit" size="icon" disabled={sending || !newMsg.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </Card>
    </div>
  );
}
