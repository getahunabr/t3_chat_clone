"use client";

import { Fragment, useState, useEffect, useMemo, useRef } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useGetChatById } from "@/modules/chat/hooks/chat";

import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputBody,
  PromptInputButton,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputTools,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { MessageResponse } from "@/components/ai-elements/message";
import { Spinner } from "@/components/ui/spinner";
import { ModelSelector } from "../../chat/components/model-selector";
import { useAIModels } from "@/modules/ai-agent/hook/ai-agent";
import { useChatStore } from "../../chat/store/chat-store";
import { useSearchParams, useRouter } from "next/navigation";
import {
  GlobeIcon,
  RotateCcwIcon,
  StopCircleIcon,
  ExternalLinkIcon,
  SearchIcon,
} from "lucide-react";

type ChatUIMessage = UIMessage & { createdAt?: Date };

const MessageWithForm = ({ chatId }: { chatId: string }) => {
  const { data: models, isPending: isModelLoading } = useAIModels();
  const { data, isPending } = useGetChatById(chatId);

  const { hasChatBeenTriggered, markChatAsTriggered } = useChatStore();
  const [selectedModel, setSelectedModel] = useState<string | undefined>(
    undefined,
  );
  const [input, setInput] = useState("");

  // The model the chat runs with: the user's explicit pick, falling back to
  // the model the chat was created with (derived from the query, not synced
  // into state).
  const activeModel = selectedModel ?? data?.data?.model;

  const hasAutoTrigged = useRef(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const shouldAutoTriggered = searchParams.get("autoTrigger") === "true";

  const initialMessages = useMemo<ChatUIMessage[]>(() => {
    if (!data?.data?.messages) return [];

    return data.data.messages
      .filter((msg) => msg.content && msg.content.trim() !== "" && msg.id)
      .map((msg) => {
        const role =
          msg.messageRole === "USER" ? ("user" as const) : ("assistant" as const);

        try {
          const parts: unknown = JSON.parse(msg.content);

          return {
            id: msg.id,
            role,
            parts: Array.isArray(parts)
              ? (parts as UIMessage["parts"])
              : [{ type: "text" as const, text: msg.content }],
            createdAt: msg.createdAt,
          };
        } catch (error) {
          return {
            id: msg.id,
            role,
            parts: [{ type: "text" as const, text: msg.content }],
            createdAt: msg.createdAt,
          };
        }
      });
  }, [data]);

  const { stop, messages, status, sendMessage, regenerate } = useChat({
    id: chatId,
    messages: [],
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  useEffect(() => {
    if (hasAutoTrigged.current) return;
    if (!shouldAutoTriggered) return;
    if (hasChatBeenTriggered(chatId)) return;
    if (!activeModel) return;
    if (initialMessages.length === 0) return;

    const lastMessages = initialMessages[initialMessages.length - 1];
    if (lastMessages.role !== "user") return;
    hasAutoTrigged.current = true;
    markChatAsTriggered(chatId);

    sendMessage(
      { text: "" },
      {
        body: {
          model: activeModel,
          chatId,
          skipUserMessage: true,
        },
      },
    );
    router.replace(`/chat/${chatId}`, { scroll: false });
  }, [
    shouldAutoTriggered,
    chatId,
    activeModel,
    initialMessages,
    markChatAsTriggered,
    hasChatBeenTriggered,
    sendMessage,
    router,
  ]);

  if (isPending) {
    return (
      <div className="flex items-center justify-center h-full">
        <Spinner />
      </div>
    );
  }

  const handleSubmit = (message: PromptInputMessage) => {
    console.log("handleSubmit called with:", message);
    const text = message?.text;
    if (!text?.trim()) return;

    sendMessage(
      { text },
      {
        body: {
          model: activeModel,
          chatId,
        },
      },
    );
    setInput("");
  };

  const handleRetry = () => {
    regenerate();
  };

  const handleStop = () => {
    stop();
  };

  const messageToRender = [...initialMessages, ...messages];

  console.log(messageToRender);
  return (
    <div className="max-w-4xl mx-auto p-6 relative size-full h-[calc(100vh-4rem)]">
      <div className="flex flex-col h-full">
        <Conversation className={"h-full"}>
          <ConversationContent>
            {messageToRender.length === 0 ? (
              <>
                <div className="flex items-center justify-center h-full text-gray-500">
                  Start a conversation...
                </div>
              </>
            ) : (
              messageToRender.map((message) => (
                <Fragment key={message.id}>
                  {message.parts.map((part, i) => {
                    switch (part.type) {
                      case "text":
                        return (
                          <Message
                            from={message.role}
                            key={`${message.id}-${i}`}
                          >
                            <MessageContent>
                              <MessageResponse>{part.text}</MessageResponse>
                            </MessageContent>
                          </Message>
                        );

                      case "reasoning":
                        return (
                          <Reasoning
                            className="max-w-2xl px-4 py-4 border border-muted rounded-md bg-muted/50"
                            key={`${message.id}-${i}`}
                          >
                            <ReasoningTrigger />
                            <ReasoningContent className="mt-2 italic font-light text-muted-foreground">
                              {part.text}
                            </ReasoningContent>
                          </Reasoning>
                        );
                    }
                  })}
                </Fragment>
              ))
            )}

            {status === "streaming" && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Spinner />
                <span className="text-sm">AI is Thinking...</span>
              </div>
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        <PromptInput onSubmit={handleSubmit} className={"mt-4"}>
          <PromptInputBody>
            <PromptInputTextarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your Message...."
            />
          </PromptInputBody>
          <PromptInputFooter>
            <PromptInputTools className="flex items-center gap-2">
              {isModelLoading ? (
                <Spinner />
              ) : (
                <ModelSelector
                  models={models?.models}
                  selectedModelId={activeModel}
                  onModelSelect={setSelectedModel}
                />
              )}
              {status === "streaming" ? (
                <PromptInputButton onClick={handleStop}>
                  <StopCircleIcon size={16} />
                  <span>Stop</span>
                </PromptInputButton>
              ) : (
                messageToRender.length > 0 && (
                  <PromptInputButton onClick={handleRetry}>
                    <RotateCcwIcon size={16} />
                    <span>Retry</span>
                  </PromptInputButton>
                )
              )}
            </PromptInputTools>
            <PromptInputSubmit />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
};

export default MessageWithForm;
