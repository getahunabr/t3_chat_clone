"use client";

import React, { useState } from "react";
import ChatWelcomeTab from "./chat-welcome-tab";
import MessageChatForm from "./message-chat-form";

const ChatMessageView = ({ user }) => {
  const [selectedMessage, setSelectedMessage] = useState("");

  const handleMessageClick = (message) => {
    setSelectedMessage(message);
  };

  const handleMessageChange = () => {
    setSelectedMessage("");
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen ">
      <ChatWelcomeTab
        userName={user?.name}
        onMessageClick={handleMessageClick}
        onMessageChange={handleMessageChange}
      />
      <MessageChatForm
        initialMessage={selectedMessage}
        onMessageChange={handleMessageChange}
      />
    </div>
  );
};

export default ChatMessageView;
