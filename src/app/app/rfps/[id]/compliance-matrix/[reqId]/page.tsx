import { getRfpDocument } from '@/app/api/actions/rfp-documents';
import { getProject } from '@/app/api/actions/projects';
import { Button } from '@/components/ui/button';
import { ComplianceItemForm } from '@/components/rfps/compliance-item-form';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';

interface ComplianceItemPageProps {
  params: {
    id: string;
    reqId: string;
  };
}

export default async function ComplianceItemPage({ params }: ComplianceItemPageProps) {
  // Get document details
  const document = await getRfpDocument(params.id);

  if (!document) {
    notFound();
  }

  // Get project details
  const project = await getProject(document.project_id);

  if (!project) {
    notFound();
  }

  // Get requirement details
  const { data: requirement, error: reqError } = await supabase
    .from('requirements')
    .select('*')
    .eq('id', params.reqId)
    .single();

  if (reqError || !requirement) {
    notFound();
  }

  // Get compliance item if it exists
  const { data: complianceItem } = await supabase
    .from('compliance_matrix_rows')
    .select('*')
    .eq('requirement_id', params.reqId)
    .eq('project_id', project.id)
    .single();

  // Get team members for assignment
  const { data: teamMembers } = await supabase
    .from('organization_members')
    .select(`
      id,
      full_name,
      avatar_url
    `)
    .eq('organization_id', project.organization_id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href={`/app/rfps/${document.id}/compliance-matrix`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Requirement Details</h1>
          <p className="text-muted-foreground">
            Manage compliance for this requirement
          </p>
        </div>
      </div>

      <div className="grid gap-6">
        {/* Requirement details */}
        <div className="border rounded-lg p-5 bg-background">
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono bg-gray-100 px-2 py-0.5 rounded">
                  {requirement.requirement_code || 'REQ-UNKNOWN'}
                </span>
                {requirement.importance && (
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    requirement.importance === 'critical' ? 'bg-red-100 text-red-800' :
                    requirement.importance === 'high' ? 'bg-orange-100 text-orange-800' :
                    requirement.importance === 'medium' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {requirement.importance.charAt(0).toUpperCase() + requirement.importance.slice(1)}
                  </span>
                )}
              </div>

              <h3 className="text-lg font-medium mt-2">{requirement.requirement_text}</h3>

              {requirement.category && (
                <p className="text-sm text-muted-foreground mt-1">
                  Category: {requirement.category}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Compliance form */}
        <div className="border rounded-lg p-5 bg-background">
          <h2 className="text-xl font-medium mb-4">Compliance Details</h2>

          <ComplianceItemForm
            projectId={project.id}
            requirement={requirement}
            complianceItem={complianceItem || null}
            teamMembers={teamMembers || []}
          />
        </div>
      </div>
    </div>
  );
}
