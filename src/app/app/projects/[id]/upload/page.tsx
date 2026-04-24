import { getProject } from '@/app/api/actions/projects';
import { RfpDocumentForm } from "@/components/forms/rfp-document-form";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from 'next/navigation';

interface UploadRfpPageProps {
  params: {
    id: string;
  };
}

export default async function UploadRfpPage({ params }: UploadRfpPageProps) {
  const project = await getProject(params.id);

  if (!project) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href={`/app/projects/${project.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Upload RFP Document</h1>
      </div>

      <div className="border rounded-lg p-6 bg-background">
        <div className="mb-4">
          <h2 className="font-semibold">Project: {project.name}</h2>
          <p className="text-sm text-muted-foreground">{project.client_name}</p>
        </div>

        <RfpDocumentForm project={project} />
      </div>
    </div>
  );
}
