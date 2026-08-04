import { convertToModelMessages, streamText, tool } from "ai";
import { MessageRole } from "@prisma/client";
import db from "@/lib/db";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { ca } from "date-fns/locale";
import { CHAT_SYSTEM_PROMPT } from "@/app/lib/prompt";

// initialize openrouter provider

const provider = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

const convertStoreMessageToUi = (msg) => {
  try {
    const parts = JSON.parse(msg.content);
    const validParts = parts.filter((part) => part.type === "text");
    if (validParts.length === 0) return null;
    return {
      id: msg.id,
      role: msg.messageRole.toLowerCase(),
      parts: validParts,
      createdAt: msg.createdAt,
    };
  } catch (err) {
    return {
      id: msg.id,
      role: msg.messageRole.toLowerCase(),
      parts: [{ type: "text", text: msg.content }],
      createdAt: msg.createdAt,
    };
  }
};

const extractPartsAsJSON = (message) => {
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
    } = await req.json();

    const previousMessages = chatId
      ? await db.message.findMany({
          where: { chatId },
          orderBy: { createdAt: "asc" },
        })
      : [];
    const uiMessages = previousMessages
      .map(convertStoreMessageToUi)
      .filter((msg) => msg !== null);

    const normalizedNewMessages = Array.isArray(newMessages)
      ? newMessages
      : [newMessages];

    const allMessages = [...uiMessages, ...normalizedNewMessages];

    let modelMessages;

    try {
      modelMessages = await convertToModelMessages(allMessages);
    } catch (conversionError) {
      console.error("CONVERSION ERROR:", conversionError);
      modelMessages = allMessages
        .map((msg) => ({
          role: msg.role,
          content: msg.parts
            .filter((part) => part.type === "text")
            .map((part) => part.text)
            .join(" \n"),
        }))
        .filter((msg) => msg.content);
    }
    const result = streamText({
      model: provider.chat(model),
      messages: modelMessages,
      system: CHAT_SYSTEM_PROMPT,
      provider,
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
          const messagesToSave = [];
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
    return new Response(
      JSON.stringify({ error: error.message || "Internal Server Error" }),
      {
        status: 500,
        headers: { "content-Type": "application/json" },
      },
    );
  }
}
