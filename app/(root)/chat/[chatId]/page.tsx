import React from "react";
import ActiveChatLoader from "@/modules/messages/components/active_chat_loader";
import MessageWithForm from "@/modules/messages/components/message-with-form";

const page = async ({ params }) => {
  const { chatId } = await params;
  return (
    <>
      <ActiveChatLoader chatId={chatId} />
      <MessageWithForm chatId={chatId} />
    </>
  );
};

export default page;
