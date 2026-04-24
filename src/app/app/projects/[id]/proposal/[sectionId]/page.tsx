import { getProject } from '@/app/api/actions/projects';
import { getProposalSection } from '@/app/api/actions/proposal-sections';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CollaborativeEditor } from '@/components/proposals/collaborative-editor';
import Link from 'next/link';
import { ArrowLeft, FileText, FileCheck } from 'lucide-react';
import { ExportDialog } from '@/components/proposals/export-dialog';
import { ExportHistory } from '@/components/proposals/export-history';
import { notFound, redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs';
import { ArtifactHistory } from '@/components/artifacts/artifact-history';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';
import { Suspense } from 'react';

interface ProposalSectionPageProps {
  params: {
    id: string;
    sectionId: string;
  };
}

export default async function ProposalSectionPage({ params }: ProposalSectionPageProps) {
  const { userId } = auth();
  if (!userId) {
    notFound();
  }

  return (
    <Suspense fallback={<LoadingState />}>
      <ProposalSectionContent params={params} userId={userId} />
    </Suspense>
  );
}

async function ProposalSectionContent({ params, userId }: ProposalSectionPageProps & { userId: string }) {
  // Get project details
  const project = await getProject(params.id);

  if (!project) {
    return (
      <ErrorState
        title="Project not found"
        message="The requested project could not be found. It may have been deleted or you may not have access."
        retryLabel="Go back to projects"
        onRetry={() => redirect('/app/projects')}
      />
    );
  }

  // Get section details
  const section = await getProposalSection(params.sectionId);

  if (!section || section.project_id !== project.id) {
    return (
      <ErrorState
        title="Section not found"
        message="The requested proposal section could not be found. It may have been deleted or you may not have access."
        retryLabel="Go back to project"
        onRetry={() => redirect(`/app/projects/${params.id}`)}
      />
    );
  }

  // Get user details for collaborative editing
  const currentUser = {
    id: userId,
    name: section.author?.full_name || 'Anonymous User',
    // Generate a random color for the user
    color: `hsl(${Math.floor(Math.random() * 360)}, 70%, 50%)`
  };

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb
          items={[
            { label: 'Projects', href: '/app/projects' },
            { label: project.name, href: `/app/projects/${project.id}` },
            { label: 'Proposal', href: `/app/projects/${project.id}/proposal` },
            { label: section.title },
          ]}
        />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href={`/app/projects/${project.id}/proposal`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Edit Proposal Section</h1>
            <p className="text-muted-foreground">
              {section.title}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex gap-2">
            <Link href={`/app/projects/${project.id}/proposal/${section.id}/review`}>
              <Button variant="outline">
                <FileCheck className="mr-2 h-4 w-4" />
                Review &amp; Score
              </Button>
            </Link>

            <ExportDialog
              projectId={project.id}
              projectName={project.name}
              clientName={project.client_name}
              sectionId={section.id}
              sectionTitle={section.title}
              sectionContent={section.content}
            />
          </div>

          <span className={`px-2 py-1 rounded-full text-xs ${
            section.status === 'draft' ? 'bg-blue-100 text-blue-800' :
            section.status === 'review' ? 'bg-yellow-100 text-yellow-800' :
            section.status === 'approved' ? 'bg-green-100 text-green-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {section.status.charAt(0).toUpperCase() + section.status.slice(1)}
          </span>
          <span className="text-xs text-muted-foreground">
            v{section.version}
          </span>
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          <CollaborativeEditor
            sectionId={section.id}
            projectId={project.id}
            initialContent={section.content}
            title={section.title}
            status={section.status}
            version={section.version}
            currentUser={currentUser}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Metadata Card */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Section Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Project</dt>
                <dd className="font-medium mt-1">{project.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Client</dt>
                <dd className="font-medium mt-1">{project.client_name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Created</dt>
                <dd className="font-medium mt-1">{formatDate(section.created_at)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Last Updated</dt>
                <dd className="font-medium mt-1">{formatDate(section.updated_at)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Author</dt>
                <dd className="font-medium mt-1">
                  {section.author?.full_name || 'Unknown'}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Related Sections Card */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link href={`/app/projects/${project.id}/generate-proposal`} className="block">
                <Button variant="outline" className="w-full justify-start gap-2">
                  <FileText className="h-4 w-4" />
                  Generate New Section
                </Button>
              </Link>

              <Link href={`/app/projects/${project.id}/proposal`} className="block">
                <Button variant="outline" className="w-full justify-start gap-2">
                  <FileText className="h-4 w-4" />
                  View All Sections
                </Button>
              </Link>

              <Link href={`/app/projects/${project.id}/proposal/${section.id}/review`} className="block md:col-span-2">
                <Button variant="default" className="w-full justify-center gap-2">
                  <FileCheck className="h-4 w-4" />
                  Review &amp; Score Against Requirements
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Export History Card */}
        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle className="text-lg">Export History</CardTitle>
          </CardHeader>
          <CardContent>
            <ExportHistory
              projectId={project.id}
              sectionId={section.id}
              showHeader={false}
            />
          </CardContent>
        </Card>

        {/* Artifact History Card */}
        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle className="text-lg">Artifact History</CardTitle>
          </CardHeader>
          <CardContent>
            <ArtifactHistory
              projectId={project.id}
              parentEntityId={section.id}
              parentEntityType="proposal_section"
              showFilters={false}
              limit={5}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Helper function to format date
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}
