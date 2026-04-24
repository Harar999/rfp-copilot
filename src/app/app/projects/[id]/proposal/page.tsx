import { getProject } from '@/app/api/actions/projects';
import { getProposalSections } from '@/app/api/actions/proposal-sections';
import { getRequirements } from '@/app/api/actions/requirements';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from "next/link";
import { ArrowLeft, Plus, PlusCircle, FileText, FileDown, Clock, CheckCircle, ArrowRightCircle, FileCheck } from 'lucide-react';
import { ExportDialog } from '@/components/proposals/export-dialog';
import { ExportHistory } from '@/components/proposals/export-history';
import { BatchEvaluation } from '@/components/proposals/batch-evaluation';
import { notFound } from 'next/navigation';
import { formatDateString } from '@/lib/utils';
import { supabase } from '@/lib/supabase/client';

interface ProposalOverviewPageProps {
  params: {
    id: string;
  };
}

export default async function ProposalOverviewPage({ params }: ProposalOverviewPageProps) {
  // Get project details
  const project = await getProject(params.id);

  if (!project) {
    notFound();
  }

  // Get all proposal sections with evaluation data
  let { data: sections, error: sectionsError } = await supabase
    .from('proposal_sections')
    .select(`
      *,
      evaluations(count),
      evaluations_avg: evaluations(score)
    `)
    .eq('project_id', params.id)
    .order('created_at', { ascending: false });

  if (sectionsError) {
    console.error('Error fetching sections:', sectionsError);
    // Fall back to basic section data
    const basicSections = await getProposalSections(project.id);
    sections = basicSections;
  }

  // Process sections to extract evaluation data
  const processedSections = sections.map(section => {
    // Get evaluation count
    const evaluationCount = section.evaluations?.length || 0;

    // Calculate average score
    let avgScore = null;
    if (section.evaluations_avg && section.evaluations_avg.length > 0) {
      const scores = section.evaluations_avg.map(e => e.score).filter(Boolean);
      if (scores.length > 0) {
        avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
      }
    }

    return {
      ...section,
      evaluationCount,
      avgScore
    };
  });

  // Calculate statistics
  const stats = {
    totalSections: processedSections.length,
    draftSections: processedSections.filter(s => s.status === 'draft').length,
    reviewSections: processedSections.filter(s => s.status === 'review').length,
    approvedSections: processedSections.filter(s => s.status === 'approved').length,
    finalSections: processedSections.filter(s => s.status === 'final').length,
    evaluatedSections: processedSections.filter(s => s.evaluationCount > 0).length,
  };

  // Get requirements for the project
  const requirements = await getRequirements(params.id);

  // For BatchEvaluation, we want to pass the original proposal sections (not processed)
  const proposalSections = sections;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href={`/app/projects/${project.id}`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Proposal</h1>
            <p className="text-muted-foreground">
              {project.name} — {project.client_name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href={`/app/projects/${project.id}/generate-proposal`}>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Generate New Section
            </Button>
          </Link>
          <BatchEvaluation
            projectId={project.id}
            sections={proposalSections}
            requirements={requirements}
            onComplete={() => {
              // This will refresh the page after evaluation is done
            }}
          />
          <ExportDialog
            projectId={project.id}
            projectName={project.name}
            clientName={project.client_name}
            sections={processedSections}
            variant="outline"
          />
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <span className="text-3xl font-bold">{stats.totalSections}</span>
              <p className="text-sm text-muted-foreground mt-1">Total Sections</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2">
                <Clock className="h-5 w-5 text-blue-500" />
                <span className="text-3xl font-bold">{stats.draftSections}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">In Draft</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2">
                <ArrowRightCircle className="h-5 w-5 text-amber-500" />
                <span className="text-3xl font-bold">{stats.reviewSections}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">In Review</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="text-3xl font-bold">{stats.approvedSections + stats.finalSections}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">Approved/Final</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2">
                <FileCheck className="h-5 w-5 text-purple-500" />
                <span className="text-3xl font-bold">{stats.evaluatedSections}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">Evaluated</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Export History */}
      <ExportHistory projectId={project.id} limit={3} />

      {/* Sections List */}
      <Card>
        <CardHeader>
          <CardTitle>Proposal Sections</CardTitle>
        </CardHeader>
        <CardContent>
          {processedSections.length === 0 ? (
            <div className="text-center py-12 bg-muted/30 rounded-md">
              <p className="text-muted-foreground mb-4">
                No proposal sections exist yet
              </p>
              <Link href={`/app/projects/${project.id}/generate-proposal`}>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Generate First Section
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y">
              {processedSections.map((section) => (
                <Link
                  key={section.id}
                  href={`/app/projects/${project.id}/proposal/${section.id}`}
                  className="block"
                >
                  <div className="py-4 hover:bg-muted/20 px-2 -mx-2 rounded-md transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <FileText className="h-5 w-5 text-blue-500 mt-0.5" />
                        <div>
                          <h3 className="font-medium">{section.title}</h3>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground mt-0.5">
                            <span>Last updated {formatDateString(section.updated_at)}</span>
                            {section.evaluationCount > 0 && (
                              <span className="flex items-center gap-1 text-xs">
                                <FileCheck className="h-3 w-3" />
                                {section.evaluationCount} {section.evaluationCount === 1 ? 'review' : 'reviews'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${
                          section.status === 'draft' ? 'bg-blue-100 text-blue-800' :
                          section.status === 'review' ? 'bg-yellow-100 text-yellow-800' :
                          section.status === 'approved' ? 'bg-green-100 text-green-800' :
                          section.status === 'final' ? 'bg-purple-100 text-purple-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {section.status.charAt(0).toUpperCase() + section.status.slice(1)}
                        </span>
                        {section.avgScore && (
                          <span className="px-2 py-0.5 rounded-full text-xs bg-blue-100 text-blue-800">
                            Score: {Math.round(section.avgScore * 10) / 10}/10
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          v{section.version}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 text-sm text-muted-foreground line-clamp-2 pl-8">
                      {section.content.substring(0, 150)}...
                    </div>

                    {/* Quick action links */}
                    <div className="mt-2 pl-8 flex gap-2">
                      <Link href={`/app/projects/${project.id}/proposal/${section.id}/review`}
                            className="text-xs text-blue-600 hover:underline"
                            onClick={(e) => e.stopPropagation()}>
                        Review & Score
                      </Link>

                      <span className="text-xs text-muted-foreground">•</span>

                      <Link href={`/app/projects/${project.id}/proposal/${section.id}`}
                            className="text-xs text-blue-600 hover:underline"
                            onClick={(e) => e.stopPropagation()}>
                        Edit Content
                      </Link>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
