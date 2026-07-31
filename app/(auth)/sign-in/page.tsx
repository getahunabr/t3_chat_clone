"use client";

import { signIn } from "@/app/lib/auth-client";
import { Button } from "@/components/ui/button";
import Image from "next/image";

const Page = () => {
  return (
    <section className="flex flex-col items-center justify-center min-h-screen bg-background px-4 py-16 md:py-32 ">
      <div className="flex flex-row justify-center items-center gap-x-2">
        <h1 className="text-3xl font-extrabold text-foreground">Welcome to</h1>
        <Image src={"/logo.svg"} alt="Logo" width={142} height={142} />
      </div>
      <p className="mt-2 text-lg text-muted-foreground font-semibold">
        Sign in below {"We'll increase your message limit if you do 😎"}
      </p>
      <Button
        variant={"default"}
        className={
          "max-w-sm mt-5 w-full px-7 py-7 flex flex-row justify-center items-center cursor-pointer"
        }
        onClick={() =>
          signIn.social({
            provider: "github",
            callbackUrl: "/",
          })
        }
      >
        <Image
          src={"/github.svg"}
          alt="Github Logo"
          width={24}
          height={24}
          className="mr-2"
        />
        <span className="font-bold ml-2">Sign in with Github</span>
      </Button>
    </section>
  );
};

export default Page;
