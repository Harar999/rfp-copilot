import { getProject } from '@/app/api/actions/projects';
import { getRfpDocuments } from '@/app/api/actions/rfp-documents';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { notFound } from 'next/navigation';
import { ClientDocumentUploader } from '@/components/rfps/client-document-uploader';

interface DocumentsPageProps {
  params: {
    id: string;
  };
}

export default async function DocumentsPage({ params }: DocumentsPageProps) {
  const project = await getProject(params.id);

  if (!project) {
    notFound();
  }

  // Fetch existing documents
  const documents = await getRfpDocuments(project.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href={`/app/projects/${project.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Manage RFP Documents</h1>
          <p className="text-muted-foreground">
            Upload and manage documents for {project.name}
          </p>
        </div>
      </div>

      <ClientDocumentUploader
        projectId={project.id}
        initialDocuments={documents}
      />
    </div>
  );
}
