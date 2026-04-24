import { getProject } from '@/app/api/actions/projects';
import { getRfpDocuments } from '@/app/api/actions/rfp-documents';
import { getProposalSections } from '@/app/api/actions/proposal-sections';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GenerationPageClient } from './client';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { notFound } from 'next/navigation';

interface GenerateProposalPageProps {
  params: {
    id: string;
  };
}

export default async function GenerateProposalPage({ params }: GenerateProposalPageProps) {
  // Get project details
  const project = await getProject(params.id);

  if (!project) {
    notFound();
  }

  // Get RFP documents for this project
  const rfpDocuments = await getRfpDocuments(project.id);

  // Get existing proposal sections for this project
  const existingSections = await getProposalSections(project.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href={`/app/projects/${project.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Generate Proposal Section</h1>
          <p className="text-muted-foreground">
            Create AI-generated proposal sections from RFP requirements
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Generation Form */}
        <Card>
          <CardHeader>
            <CardTitle>Generate Content</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <p className="text-sm text-muted-foreground mb-2">
                Project: <span className="font-medium text-foreground">{project.name}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                Client: <span className="font-medium text-foreground">{project.client_name}</span>
              </p>
            </div>

            <GenerationPageClient
              projectId={project.id}
              rfpDocuments={rfpDocuments}
              existingSections={existingSections}
            />
          </CardContent>
        </Card>

        {/* Existing Sections */}
        <Card>
          <CardHeader>
            <CardTitle>Existing Proposal Sections</CardTitle>
          </CardHeader>
          <CardContent>
            {existingSections.length === 0 ? (
              <div className="text-center py-12 bg-muted/30 rounded-md">
                <p className="text-muted-foreground mb-4">
                  No proposal sections exist yet
                </p>
                <p className="text-sm text-muted-foreground">
                  Generate your first section using the form on the left
                </p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-auto pr-2">
                {existingSections.map((section) => (
                  <Link
                    key={section.id}
                    href={`/app/projects/${project.id}/proposal/${section.id}`}
                    className="block"
                  >
                    <div className="border rounded-md p-4 hover:border-primary/50 transition-colors">
                      <h3 className="font-medium">{section.title}</h3>
                      <div className="flex justify-between items-center mt-2 text-sm">
                        <span className="text-muted-foreground">
                          {new Date(section.created_at).toLocaleDateString()}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${
                          section.status === 'draft' ? 'bg-blue-100 text-blue-800' :
                          section.status === 'review' ? 'bg-yellow-100 text-yellow-800' :
                          section.status === 'approved' ? 'bg-green-100 text-green-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {section.status.charAt(0).toUpperCase() + section.status.slice(1)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
