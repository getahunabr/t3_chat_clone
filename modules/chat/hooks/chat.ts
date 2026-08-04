import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createChatWithMessage, deleteChat, getChatById } from "../actions";
import { toast } from "sonner";
import type { ChatWithMessages } from "../store/chat-store";

interface ChatActionResult {
  success: boolean;
  message: string;
  data?: ChatWithMessages | null;
}

interface CreateChatValues {
  content: string;
  model: string;
}

export const useCreateChat = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (values: CreateChatValues): Promise<ChatActionResult> =>
      createChatWithMessage(values),

    onSuccess: (res) => {
      if (res.success && res.data) {
        //add optimistic ui
        const chat = res.data;

        queryClient.invalidateQueries({ queryKey: ["chats"] });
        router.push(`/chat/${chat.id}?autoTrigger=true`);
      }
    },
    onError: (error) => {
      console.error("Create chat error", error);
      toast.error("Failed to create chat");
    },
  });
};

export const useDeleteChat = (chatId: string) => {
  const queryClient = useQueryClient();

  const router = useRouter();

  return useMutation({
    mutationFn: () => deleteChat(chatId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    },
    onError: () => {
      toast.error("Failed to delete chat");
    },
  });
};

export const useGetChatById = (chatId: string) => {
  return useQuery({
    queryKey: ["chats", chatId],
    queryFn: (): Promise<ChatActionResult> => getChatById(chatId),
  });
};
