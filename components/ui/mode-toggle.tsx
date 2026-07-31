"use client";

import * as React from "react";
import { Sunrise, Sunset } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";

export function ModeToggle() {
  const { setTheme, theme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(theme === "light" ? "dark" : "light")}
    >
      {theme === "light" ? (
        <Sunrise className="h-4 w-4 size-5" />
      ) : (
        <Sunset className="h-4 w-4" />
      )}
    </Button>
  );
}
