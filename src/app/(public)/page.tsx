import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="font-bold text-xl">RFP Copilot</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/sign-in">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <section className="py-20 px-4">
          <div className="container mx-auto max-w-5xl text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Respond to RFPs faster with AI assistance
            </h1>
            <p className="text-xl text-muted-foreground mb-10 max-w-3xl mx-auto">
              RFP Copilot helps you create winning proposals with AI-powered
              response generation, compliance tracking, and collaborative review.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/sign-up">
                <Button size="lg" className="px-8">
                  Start Free Trial
                </Button>
              </Link>
              <Button size="lg" variant="outline">
                Watch Demo
              </Button>
            </div>
          </div>
        </section>

        <section className="py-20 bg-gray-50">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12">
              Why Teams Choose RFP Copilot
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  title: "AI-Powered Responses",
                  description:
                    "Generate high-quality RFP responses in seconds, not days",
                },
                {
                  title: "Compliance Matrix",
                  description:
                    "Automatically track and satisfy all requirements",
                },
                {
                  title: "Collaborative Review",
                  description:
                    "Streamline feedback and approvals in one platform",
                },
              ].map((feature) => (
                <div
                  key={feature.title}
                  className="p-6 rounded-lg border bg-background"
                >
                  <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                  <p className="text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>© 2026 RFP Copilot. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
