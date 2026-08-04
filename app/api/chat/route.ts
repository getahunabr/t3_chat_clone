import {
  convertToModelMessages,
  streamText,
  type ModelMessage,
  type UIMessage,
} from "ai";
import { MessageRole, Prisma, type Message } from "@prisma/client";
import db from "@/lib/db";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { CHAT_SYSTEM_PROMPT } from "@/app/lib/prompt";

// initialize openrouter provider

const provider = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

type TextPart = { type: "text"; text: string };

const isTextPart = (part: unknown): part is TextPart => {
  if (typeof part !== "object" || part === null) return false;
  const candidate = part as Record<string, unknown>;
  return candidate.type === "text" && typeof candidate.text === "string";
};

type StoredUIMessage = UIMessage & { createdAt: Date };

const convertStoreMessageToUi = (msg: Message): StoredUIMessage | null => {
  const role = msg.messageRole === MessageRole.USER ? "user" : "assistant";
  try {
    const parsed: unknown = JSON.parse(msg.content);
    const validParts = Array.isArray(parsed) ? parsed.filter(isTextPart) : [];
    if (validParts.length === 0) return null;
    return {
      id: msg.id,
      role,
      parts: validParts,
      createdAt: msg.createdAt,
    };
  } catch {
    return {
      id: msg.id,
      role,
      parts: [{ type: "text", text: msg.content }],
      createdAt: msg.createdAt,
    };
  }
};

const extractPartsAsJSON = (message: {
  parts?: unknown[];
  content?: string;
}) => {
  if (message.parts && Array.isArray(message.parts)) {
    return JSON.stringify(message.parts);
  }
  const content = message.content || "";
  return JSON.stringify([{ type: "text", text: content }]);
};

export async function POST(req: Request) {
  try {
    const {
      chatId,
      messages: newMessages,
      model,
      skipUserMessage,
    } = (await req.json()) as {
      chatId?: string;
      messages?: UIMessage | UIMessage[];
      model: string;
      skipUserMessage?: boolean;
    };

    const previousMessages = chatId
      ? await db.message.findMany({
          where: { chatId },
          orderBy: { createdAt: "asc" },
        })
      : [];
    const uiMessages = previousMessages
      .map(convertStoreMessageToUi)
      .filter((msg) => msg !== null);

    const normalizedNewMessages =
      newMessages == null
        ? []
        : Array.isArray(newMessages)
          ? newMessages
          : [newMessages];

    const allMessages: UIMessage[] = [...uiMessages, ...normalizedNewMessages];

    let modelMessages: ModelMessage[];

    try {
      modelMessages = await convertToModelMessages(allMessages);
    } catch (conversionError) {
      console.error("CONVERSION ERROR:", conversionError);
      modelMessages = allMessages
        .map((msg) => ({
          role: msg.role,
          content: msg.parts
            .flatMap((part) => (part.type === "text" ? [part.text] : []))
            .join(" \n"),
        }))
        .filter((msg) => msg.content);
    }
    const result = streamText({
      model: provider.chat(model),
      messages: modelMessages,
      system: CHAT_SYSTEM_PROMPT,
    });
    return result.toUIMessageStreamResponse({
      sendReasoning: true,
      originalMessages: allMessages,

      onError: (error) => {
        console.error("STREAM ERROR:", error);
        return "An error occurred.";
      },
      onFinish: async ({ responseMessage }) => {
        try {
          if (!chatId) return;
          const messagesToSave: Prisma.MessageCreateManyInput[] = [];
          if (!skipUserMessage) {
            const latestUserMessage =
              normalizedNewMessages[normalizedNewMessages.length - 1];

            if (latestUserMessage?.role === "user") {
              const userPartsJSON = extractPartsAsJSON(latestUserMessage);
              messagesToSave.push({
                chatId,
                content: userPartsJSON,
                messageRole: MessageRole.USER,
                model,
                messageType: "NORMAL",
              });
            }
          }
          if (responseMessage?.parts && responseMessage?.parts.length > 0) {
            const assistantPartsJson = extractPartsAsJSON(responseMessage);
            messagesToSave.push({
              chatId,
              content: assistantPartsJson,
              messageRole: MessageRole.ASSISTANT,
              model,
              messageType: "NORMAL",
            });
          }
          if (messagesToSave.length > 0) {
            await db.message.createMany({
              data: messagesToSave,
            });
          }
        } catch (error) {
          console.error("Error saving Messages", error);
        }
      },
    });
  } catch (error) {
    console.error("API ROUTE ERROR", error);
    const message =
      error instanceof Error ? error.message : "Internal Server Error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "content-Type": "application/json" },
    });
  }
}
