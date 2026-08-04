"use client";

import { useState, useEffect } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAIModels } from "@/modules/ai-agent/hook/ai-agent";
import { Spinner } from "@/components/ui/spinner";
import { ModelSelector } from "./model-selector";
import { useCreateChat } from "../hooks/chat";
import { toast } from "sonner";

const MessageChatForm = ({ initialMessage, onMessageChange }) => {
  const { data: models, isPending } = useAIModels();
  console.log("models", models);

  const [selectedModal, setSelectedModal] = useState(null);
  const [message, setMessage] = useState("");
  const { mutateAsync, isPending: isChatPending } = useCreateChat();

  useEffect(() => {
    if (initialMessage) {
      setMessage(initialMessage);
      onMessageChange?.("");
    }
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMessage]);

  const handleSubmit = async (e) => {
    try {
      e.preventDefault();

      await mutateAsync({ content: message, model: selectedModal });
      toast.success("Message sent successfully");
    } catch (error) {
      console.error("Error submitting message:", error);
      toast.error("Failed to send message.");
    } finally {
      setMessage("");
    }
  };
  return (
    <div className="w-full max-w-3xl mx-auto px-4 pb-16">
      <form onSubmit={handleSubmit}>
        <div className="relative rounded-2xl border-border shadow-sm transition-all">
          <Textarea
            placeholder="Type your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="min-h-15  max-h-50 resize-none border-0 bg-transparent px-4 py-3 text-base focus:visible:ring-0 focus:visible:ring-offset-0"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                // Handle form submission
                handleSubmit(e);
              }
            }}
          />

          <div className="flex items-center justify-between gap-2 px-3 py-2 border-t">
            {/* {model selector} */}
            <div className="flex items-center gap-1"></div>
            {isPending ? (
              <>
                <Spinner />
              </>
            ) : (
              <ModelSelector
                models={models?.model || []}
                selectedModelId={selectedModal}
                onModelSelect={setSelectedModal}
                className="ml-1"
              />
            )}
            <Button
              type="submit"
              variant={message.trim() ? "default" : "ghost"}
              className="h-8 w-8 p-0 rounded-full"
              disabled={!message.trim() || isChatPending}
            >
              {isChatPending ? (
                <>
                  <Spinner />
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span className="sr-only">Send message</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default MessageChatForm;
