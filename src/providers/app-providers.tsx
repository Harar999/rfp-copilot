"use client";

import { ReactNode } from "react";
import { SupabaseProvider } from "./supabase-provider";

// In a real implementation, this would also include ClerkProvider
// and any other providers needed for the app

export default function AppProviders({
  children,
  userId,
}: {
  children: ReactNode;
  userId?: string | null;
}) {
  return (
    // In a real implementation with Clerk, we would get the userId from Clerk's useAuth hook
    <SupabaseProvider userId={userId}>
      {children}
    </SupabaseProvider>
  );
}
