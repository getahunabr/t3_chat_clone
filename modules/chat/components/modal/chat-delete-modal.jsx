"use client";

import Modal from "../../../../components/ui/modal";
import { useDeleteChat } from "../../hooks/chat";
import React from "react";
import { toast } from "sonner";

const DeleteChatModal = ({ isModalOpen, setIsModalOpen, chatId }) => {
  const { mutateAsync, isPending } = useDeleteChat(chatId);

  const handleDelete = async () => {
    try {
      await mutateAsync();
      toast.success("Chat deleted successfully");
      setIsModalOpen(false);
    } catch (error) {
      toast.error("Failed to delete chat");
      console.error("Failed to delete", error);
    }
  };
  return (
    <Modal
      title={"Delete chat"}
      description="Are you sure you want to delete this chat? This action can not be undone."
      isOpen={isModalOpen}
      onClose={() => setIsModalOpen(false)}
      onSubmit={handleDelete}
      submitText={isPending ? "Deleting..." : "Delete"}
      submitVariant="destructive"
    >
      <p>
        Once Deleted, all request and data in this chat will be permanently
        removed.
      </p>
    </Modal>
  );
};

export default DeleteChatModal;
