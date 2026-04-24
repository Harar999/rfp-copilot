import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // In a real implementation, we would check authentication with Clerk
  // For demonstration, we're allowing access to auth routes

  return (
    <div className="grid grid-cols-[280px_1fr] min-h-screen">
      <Sidebar />
      <div className="flex flex-col">
        <Header />
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
