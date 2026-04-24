import { ProjectForm } from "@/components/forms/project-form";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NewProjectPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href="/app/dashboard">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Create New Project</h1>
      </div>

      <div className="border rounded-lg p-6 bg-background">
        <ProjectForm />
      </div>
    </div>
  );
}
