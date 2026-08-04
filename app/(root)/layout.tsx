import React from "react";
import { auth } from "@/app/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import ChatSideBar from "@/modules/chat/components/chat-sidebar";
import { currentUser } from "@/modules/authentication/actions";
import Header from "@/modules/chat/components/header";
import { getAllChats } from "@/modules/chat/actions";

const layout = async ({ children }: { children: React.ReactNode }) => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const user = await currentUser();
  const { data: chats } = await getAllChats();

  if (!session) {
    return redirect("/sign-in");
  }
  return (
    <div className="flex h-screen overflow-hidden">
      <ChatSideBar user={user} chats={chats} />
      <main className="flex-1 overflow-hidden">
        <Header />
        {children}
      </main>
    </div>
  );
};

export default layout;
