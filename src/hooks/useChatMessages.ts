import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export function useChatMessages(userId: string | null, senderId?: string) {
  const queryClient = useQueryClient();
  const queryKey = ["chat-messages", userId, senderId];
  const query = useQuery({
    queryKey,
    enabled: !!userId && !!senderId,
    refetchInterval: 15000,
    queryFn: async () => {
      const messages: Tables<"chat_messages">[] = [];
      while (true) {
        const { data, error } = await supabase.from("chat_messages").select("*")
          .eq("user_id", userId!).order("created_at").order("id")
          .range(messages.length, messages.length + 499);
        if (error) throw error;
        if (!data?.length) break;
        messages.push(...data);
      }
      return messages;
    },
  });

  useEffect(() => {
    if (!userId || !senderId) return;
    const channel = supabase.channel(`chat-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `user_id=eq.${userId}` }, () => {
        queryClient.invalidateQueries({ queryKey: ["chat-messages", userId] });
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId, senderId, queryClient]);

  const send = useMutation({
    mutationFn: async (text: string) => {
      if (!userId || !senderId || !text.trim()) throw new Error("Invalid message");
      const { data, error } = await supabase.from("chat_messages")
        .insert({ user_id: userId, sender_id: senderId, message: text.trim() }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (message) => {
      queryClient.setQueryData<Tables<"chat_messages">[]>(queryKey, (previous = []) =>
        previous.some((item) => item.id === message.id) ? previous : [...previous, message]);
      queryClient.invalidateQueries({ queryKey: ["chat-messages", userId] });
      queryClient.invalidateQueries({ queryKey: ["admin-chat-users"] });
    },
  });
  return { ...query, send };
}