import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { supabase } from '@/lib/supabase/client';
import { Check, Clock, AlertTriangle, FileText } from "lucide-react";
import { formatDateString } from "@/lib/utils";

async function getProjectsWithComplianceData() {
  // Get all projects
  const { data: projects, error: projectsError } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (projectsError) {
    console.error('Error fetching projects:', projectsError);
    return [];
  }

  // For each project, get compliance statistics
  const projectsWithData = await Promise.all(
    projects.map(async (project) => {
      // Get requirements for this project
      const { data: requirements, error: reqError } = await supabase
        .from('requirements')
        .select('id, project_id')
        .eq('project_id', project.id);

      if (reqError || !requirements) {
        return {
          ...project,
          totalRequirements: 0,
          complianceItems: [],
          compliancePercentage: 0,
          status: 'no_requirements'
        };
      }

      // Get compliance items for these requirements
      const { data: complianceItems, error: compError } = await supabase
        .from('compliance_matrix_rows')
        .select('*')
        .eq('project_id', project.id);

      if (compError) {
        return {
          ...project,
          totalRequirements: requirements.length,
          complianceItems: [],
          compliancePercentage: 0,
          status: 'no_compliance'
        };
      }

      // Calculate stats
      const totalReqs = requirements.length;
      const compliantCount = complianceItems?.filter(
        item => ['compliant', 'partially_compliant', 'not_applicable'].includes(item.compliance_status)
      ).length || 0;

      // Get associated RFP documents
      const { data: rfpDocs, error: rfpError } = await supabase
        .from('rfp_documents')
        .select('*')
        .eq('project_id', project.id)
        .limit(1);

      return {
        ...project,
        totalRequirements: totalReqs,
        complianceItems: complianceItems || [],
        compliancePercentage: totalReqs > 0 ? Math.round((compliantCount / totalReqs) * 100) : 0,
        status: requirements.length > 0 ? 'has_requirements' : 'no_requirements',
        rfpDocument: rfpDocs?.length > 0 ? rfpDocs[0] : null
      };
    })
  );

  return projectsWithData;
}

export default async function ComplianceMatrixPage() {
  const projectsWithData = await getProjectsWithComplianceData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Compliance Matrix</h1>
        <p className="text-muted-foreground">
          Track and ensure compliance with RFP requirements
        </p>
      </div>

      <div className="grid gap-6">
        {projectsWithData.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">No projects with requirements found</p>
              <Link href="/app/projects">
                <Button>View Projects</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          projectsWithData.map(project => (
            <Card key={project.id} className="overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">{project.name}</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {project.client_name}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {project.status === 'no_requirements' ? (
                      <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">
                        No Requirements
                      </span>
                    ) : project.compliancePercentage >= 80 ? (
                      <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700">
                        {project.compliancePercentage}% Compliant
                      </span>
                    ) : project.compliancePercentage >= 50 ? (
                      <span className="px-2 py-1 text-xs rounded-full bg-amber-100 text-amber-700">
                        {project.compliancePercentage}% Compliant
                      </span>
                    ) : (
                      <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-700">
                        {project.compliancePercentage}% Compliant
                      </span>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-2">
                  <div className="col-span-2">
                    <div className="text-sm space-y-3">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-muted-foreground">Compliance Progress</span>
                          <span className="font-medium">{project.compliancePercentage}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              project.compliancePercentage >= 80
                                ? 'bg-green-500'
                                : project.compliancePercentage >= 50
                                ? 'bg-amber-500'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${project.compliancePercentage}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-green-500" />
                          <span>
                            {project.complianceItems.filter(item => item.compliance_status === 'compliant').length} Compliant
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-blue-500" />
                          <span>
                            {project.complianceItems.filter(item => item.compliance_status === 'partially_compliant').length} Partially
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-amber-500" />
                          <span>
                            {project.complianceItems.filter(item => item.compliance_status === 'in_progress').length} In Progress
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-red-500" />
                          <span>
                            {project.complianceItems.filter(item => item.compliance_status === 'non_compliant').length} Non-Compliant
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-gray-400" />
                          <span>
                            {project.totalRequirements - project.complianceItems.length} Not Started
                          </span>
                        </div>
                      </div>

                      <div className="pt-1">
                        <span className="text-muted-foreground text-xs">
                          Total Requirements: {project.totalRequirements}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3">
                    {project.rfpDocument ? (
                      <Link href={`/app/rfps/${project.rfpDocument.id}/compliance-matrix`}>
                        <Button>
                          <FileText className="mr-2 h-4 w-4" />
                          View Matrix
                        </Button>
                      </Link>
                    ) : (
                      <Link href={`/app/projects/${project.id}`}>
                        <Button variant="outline">
                          View Project
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>

                {project.rfpDocument && (
                  <div className="mt-3 pt-3 border-t flex items-center gap-2 text-sm">
                    <FileText className="h-4 w-4 text-blue-500" />
                    <span className="text-muted-foreground">
                      From document: {project.rfpDocument.name}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      Uploaded {formatDateString(project.rfpDocument.created_at)}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
