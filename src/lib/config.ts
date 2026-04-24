// Configuration for the application
// In a production environment, these would come from environment variables

export const config = {
  // Clerk configuration
  clerk: {
    publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  },

  // Supabase configuration
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  },

  // Application configuration
  app: {
    name: "RFP Copilot",
    description: "AI-Powered RFP Response Platform",
  }
}
