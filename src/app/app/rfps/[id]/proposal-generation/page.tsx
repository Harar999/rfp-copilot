import { getRfpDocument } from '@/app/api/actions/rfp-documents';
import { getProject } from '@/app/api/actions/projects';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { ProposalGenerationForm } from '@/components/proposals/proposal-generation-form';

interface ProposalGenerationPageProps {
  params: {
    id: string;
  };
}

export default async function ProposalGenerationPage({ params }: ProposalGenerationPageProps) {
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

  // Get RFP sections
  const { data: sections } = await supabase
    .from('rfp_sections')
    .select('*')
    .eq('rfp_document_id', document.id)
    .order('section_number', { ascending: true });

  // Get requirements for this RFP
  const { data: requirements } = await supabase
    .from('requirements')
    .select(`
      id,
      requirement_text,
      requirement_code,
      category,
      importance
    `)
    .eq('rfp_id', document.id)
    .order('requirement_code', { ascending: true });

  // Get existing proposal sections
  const { data: proposalSections } = await supabase
    .from('proposal_sections')
    .select('*')
    .eq('project_id', project.id)
    .order('created_at', { ascending: false });

  // Get compliance items with their responses
  const { data: complianceItems } = await supabase
    .from('compliance_matrix_rows')
    .select(`
      id,
      requirement_id,
      compliance_status,
      response_text,
      evidence_text,
      proposal_section_reference
    `)
    .eq('project_id', project.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href={`/app/rfps/${document.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Proposal Section Generator</h1>
          <p className="text-muted-foreground">
            Generate proposal sections based on RFP requirements
          </p>
        </div>
      </div>

      <div className="grid gap-6">
        <ProposalGenerationForm
          rfpDocument={document}
          project={project}
          rfpSections={sections || []}
          requirements={requirements || []}
          existingProposalSections={proposalSections || []}
          complianceItems={complianceItems || []}
        />
      </div>
    </div>
  );
}
