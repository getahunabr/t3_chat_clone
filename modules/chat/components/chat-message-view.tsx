"use client";

import React, { useState } from "react";
import ChatWelcomeTab from "./chat-welcome-tab";
import MessageChatForm from "./message-chat-form";

interface ChatMessageViewProps {
  user: { name: string };
}

const ChatMessageView = ({ user }: ChatMessageViewProps) => {
  const [message, setMessage] = useState("");

  const handleMessageClick = (selected: string) => {
    setMessage(selected);
  };

  const handleMessageChange = () => {
    setMessage("");
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen ">
      <ChatWelcomeTab
        userName={user?.name}
        onMessageClick={handleMessageClick}
        onMessageChange={handleMessageChange}
      />
      <MessageChatForm message={message} onMessageChange={setMessage} />
    </div>
  );
};

export default ChatMessageView;
