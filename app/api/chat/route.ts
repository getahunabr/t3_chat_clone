import { convertToModelMessages, streamText, tool } from "ai";
import { MessageRole } from "@prisma/client";
import db from "@/lib/db";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { ca } from "date-fns/locale";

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

export async function POST(req: Request) {
  try {
    const { chatId, messages: newMessages, model } = await req.json();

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
      modelMessages = convertToModelMessages(allMessages);
    } catch (conversionError) {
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
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      status: 500,
    });
  }
}
