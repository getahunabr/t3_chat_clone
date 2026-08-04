import { createAuthClient } from "better-auth/react";

// No baseURL: the auth API is served by this same Next.js app (/api/auth/*),
// so the client defaults to window.location.origin — correct in dev and prod.
export const { signIn, signUp, signOut, useSession } = createAuthClient();
