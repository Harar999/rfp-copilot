import { getProject } from '@/app/api/actions/projects';
import { getProposalSection } from '@/app/api/actions/proposal-sections';
import { getEvaluationsForSection } from '@/app/api/actions/evaluations';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EvaluationForm } from '@/components/proposals/evaluation-form';
import { EvaluationResult } from '@/components/proposals/evaluation-result';
import { ProposalEditor } from '@/components/proposals/proposal-editor';
import Link from 'next/link';
import { ArrowLeft, FileText, CheckCircle2 } from 'lucide-react';
import { notFound } from 'next/navigation';
import { auth } from '@clerk/nextjs';

interface ReviewPageProps {
  params: {
    id: string;
    sectionId: string;
  };
}

export default async function ReviewPage({ params }: ReviewPageProps) {
  const { userId } = auth();
  if (!userId) {
    return null; // Handle unauthenticated users
  }

  // Get project details
  const project = await getProject(params.id);

  if (!project) {
    notFound();
  }

  // Get section details
  const section = await getProposalSection(params.sectionId);

  if (!section || section.project_id !== project.id) {
    notFound();
  }

  // Get evaluations for this section
  const evaluations = await getEvaluationsForSection(params.sectionId);

  // Check if current user has already submitted an evaluation
  const userEvaluation = evaluations.find(eval => eval.reviewer_id === userId);

  // Check if any evaluations have approved the section
  const isApproved = evaluations.some(eval => eval.is_approved);

  // Calculate average score if there are evaluations
  const averageScore = evaluations.length > 0
    ? Math.round(evaluations.reduce((sum, eval) => sum + eval.score, 0) / evaluations.length * 10) / 10
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href={`/app/projects/${project.id}/proposal/${params.sectionId}`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Proposal Review</h1>
            <p className="text-muted-foreground">
              {section.title}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isApproved && (
            <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" />
              <span>Approved</span>
            </span>
          )}
          {averageScore !== null && (
            <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
              Score: {averageScore}/10
            </span>
          )}
          <span className={`px-2 py-1 rounded-full text-xs ${
            section.status === 'draft' ? 'bg-blue-100 text-blue-800' :
            section.status === 'review' ? 'bg-yellow-100 text-yellow-800' :
            section.status === 'approved' ? 'bg-green-100 text-green-800' :
            'bg-gray-100 text-gray-800'
          }`}>
            {section.status.charAt(0).toUpperCase() + section.status.slice(1)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left column: Content preview */}
        <Card>
          <CardHeader>
            <CardTitle>Section Content</CardTitle>
          </CardHeader>
          <CardContent>
            <ProposalEditor
              sectionId={section.id}
              projectId={project.id}
              initialContent={section.content}
              title={section.title}
              status={section.status}
              version={section.version}
              readOnly={true}
            />
          </CardContent>
        </Card>

        {/* Right column: Evaluation */}
        <Card>
          <CardHeader>
            <CardTitle>Evaluation</CardTitle>
          </CardHeader>
          <CardContent>
            {userEvaluation ? (
              <div className="mb-4 pb-4 border-b">
                <h3 className="text-lg font-medium mb-4">Your Evaluation</h3>
                <EvaluationResult
                  evaluation={userEvaluation}
                  currentUserId={userId}
                  projectId={project.id}
                  sectionId={section.id}
                />
              </div>
            ) : (
              <EvaluationForm
                projectId={project.id}
                sectionId={section.id}
                sectionTitle={section.title}
              />
            )}

            {/* Other evaluations */}
            {evaluations.length > 0 && evaluations.filter(e => e.reviewer_id !== userId).length > 0 && (
              <div className="mt-8 pt-4 border-t">
                <h3 className="text-lg font-medium mb-4">Other Evaluations</h3>
                <div className="space-y-6">
                  {evaluations
                    .filter(e => e.reviewer_id !== userId)
                    .map(evaluation => (
                      <EvaluationResult
                        key={evaluation.id}
                        evaluation={evaluation}
                        currentUserId={userId}
                        projectId={project.id}
                        sectionId={section.id}
                      />
                    ))
                  }
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end gap-2">
        <Link href={`/app/projects/${project.id}/proposal/${params.sectionId}`}>
          <Button variant="outline">
            Back to Edit
          </Button>
        </Link>
        <Link href={`/app/projects/${project.id}/proposal`}>
          <Button variant="outline">
            All Sections
          </Button>
        </Link>
      </div>
    </div>
  );
}
