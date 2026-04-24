import { getRfpDocument } from '@/app/api/actions/rfp-documents';
import { getProject } from '@/app/api/actions/projects';
import { getRequirementsWithCompliance, getRequirementCategories } from '@/app/api/actions/compliance-matrix';
import { Button } from '@/components/ui/button';
import { ComplianceMatrix } from '@/components/rfps/compliance-matrix';
import Link from 'next/link';
import { ArrowLeft, FileText, Download } from 'lucide-react';
import { notFound } from 'next/navigation';
import { formatDateString } from '@/lib/utils';

interface ComplianceMatrixPageProps {
  params: {
    id: string;
  };
}

export default async function ComplianceMatrixPage({ params }: ComplianceMatrixPageProps) {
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

  // Get requirements with compliance data
  const requirements = await getRequirementsWithCompliance(project.id);

  // Get unique categories
  const categories = await getRequirementCategories(project.id);

  // Stats
  const stats = {
    total: requirements.length,
    compliant: requirements.filter(r => r.compliance?.compliance_status === 'compliant').length,
    partiallyCompliant: requirements.filter(r => r.compliance?.compliance_status === 'partially_compliant').length,
    inProgress: requirements.filter(r => r.compliance?.compliance_status === 'in_progress').length,
    nonCompliant: requirements.filter(r => r.compliance?.compliance_status === 'non_compliant').length,
    notApplicable: requirements.filter(r => r.compliance?.compliance_status === 'not_applicable').length,
    notStarted: requirements.filter(r => !r.compliance || r.compliance.compliance_status === 'not_started').length,
  };

  // Calculate compliance percentage
  const compliancePercentage = stats.total > 0
    ? Math.round(((stats.compliant + stats.partiallyCompliant + stats.notApplicable) / stats.total) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href={`/app/rfps/${document.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Compliance Matrix</h1>
          <p className="text-muted-foreground">
            Track and manage RFP requirements compliance
          </p>
        </div>
      </div>

      <div className="grid gap-6">
        {/* Document and Project Info */}
        <div className="flex flex-col md:flex-row gap-4 bg-muted/30 rounded-lg p-4">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">Document</p>
            <div className="flex items-center gap-2 mt-0.5">
              <FileText className="h-4 w-4 text-blue-500" />
              <h2 className="font-medium">{document.name}</h2>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Uploaded {formatDateString(document.created_at)}
            </p>
          </div>

          <div className="flex-1">
            <p className="text-sm text-muted-foreground">Project</p>
            <h2 className="font-medium">{project.name}</h2>
            <p className="text-xs text-muted-foreground mt-1">
              {project.client_name}
            </p>
          </div>

          <div className="flex-1">
            <p className="text-sm text-muted-foreground">Compliance Status</p>
            <div className="flex items-center gap-2 mt-0.5">
              <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                <div
                  className={`h-2 rounded-full ${
                    compliancePercentage > 80
                      ? 'bg-green-500'
                      : compliancePercentage > 50
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${compliancePercentage}%` }}
                ></div>
              </div>
              <span className="font-medium text-sm">{compliancePercentage}%</span>
            </div>
            <div className="grid grid-cols-2 mt-2 gap-x-2 gap-y-0.5 text-xs">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                <span>Compliant: {stats.compliant}</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                <span>Partially: {stats.partiallyCompliant}</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                <span>In Progress: {stats.inProgress}</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                <span>Non-Compliant: {stats.nonCompliant}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Requirements Matrix */}
        <ComplianceMatrix
          projectId={project.id}
          requirements={requirements}
          categories={categories}
        />
      </div>
    </div>
  );
}
