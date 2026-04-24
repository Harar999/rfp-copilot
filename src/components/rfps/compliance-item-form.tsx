'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { saveComplianceRow } from "@/app/api/actions/compliance-matrix";
import { useRouter } from 'next/navigation';
import { Check, Clock, X, CheckCircle2, Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ComplianceItemFormProps {
  projectId: string;
  requirement: {
    id: string;
    project_id: string;
    requirement_text: string;
    requirement_code?: string;
    category?: string;
    importance?: string;
  };
  complianceItem: {
    id: string;
    compliance_status: 'not_started' | 'in_progress' | 'compliant' | 'partially_compliant' | 'non_compliant' | 'not_applicable';
    response_text?: string;
    assigned_to_id?: string;
    compliance_strategy?: string;
    evidence_text?: string;
    proposal_section_reference?: string;
  } | null;
  teamMembers: Array<{
    id: string;
    full_name: string;
    avatar_url?: string;
  }>;
}

export function ComplianceItemForm({
  projectId,
  requirement,
  complianceItem,
  teamMembers
}: ComplianceItemFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [status, setStatus] = useState<string>(
    complianceItem?.compliance_status || 'not_started'
  );
  const [responseText, setResponseText] = useState<string>(
    complianceItem?.response_text || ''
  );
  const [assignedTo, setAssignedTo] = useState<string>(
    complianceItem?.assigned_to_id || ''
  );
  const [complianceStrategy, setComplianceStrategy] = useState<string>(
    complianceItem?.compliance_strategy || ''
  );
  const [evidenceText, setEvidenceText] = useState<string>(
    complianceItem?.evidence_text || ''
  );
  const [proposalReference, setProposalReference] = useState<string>(
    complianceItem?.proposal_section_reference || ''
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const result = await saveComplianceRow({
        id: complianceItem?.id,
        project_id: projectId,
        requirement_id: requirement.id,
        compliance_status: status as any,
        response_text: responseText || null,
        assigned_to_id: assignedTo || null,
        compliance_strategy: complianceStrategy as any || null,
        evidence_text: evidenceText || null,
        proposal_section_reference: proposalReference || null,
      });

      if (result.success) {
        toast({
          title: "Success",
          description: "Compliance details saved successfully",
        });

        // Redirect back to compliance matrix
        router.refresh();
        router.push(`/app/rfps/${requirement.project_id}/compliance-matrix`);
      } else {
        throw new Error(result.error?.message || "Failed to save compliance details");
      }
    } catch (error) {
      console.error("Error saving compliance details:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save compliance details",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Compliance Status *
          </label>
          <div className="grid grid-cols-3 gap-2">
            <Button
              type="button"
              variant={status === 'compliant' ? 'default' : 'outline'}
              className={`flex items-center justify-start gap-2 ${status === 'compliant' ? 'border-green-500' : ''}`}
              onClick={() => setStatus('compliant')}
            >
              <Check className="h-4 w-4 text-green-500" />
              <span>Compliant</span>
            </Button>

            <Button
              type="button"
              variant={status === 'partially_compliant' ? 'default' : 'outline'}
              className={`flex items-center justify-start gap-2 ${status === 'partially_compliant' ? 'border-blue-500' : ''}`}
              onClick={() => setStatus('partially_compliant')}
            >
              <CheckCircle2 className="h-4 w-4 text-blue-500" />
              <span>Partially</span>
            </Button>

            <Button
              type="button"
              variant={status === 'in_progress' ? 'default' : 'outline'}
              className={`flex items-center justify-start gap-2 ${status === 'in_progress' ? 'border-amber-500' : ''}`}
              onClick={() => setStatus('in_progress')}
            >
              <Clock className="h-4 w-4 text-amber-500" />
              <span>In Progress</span>
            </Button>

            <Button
              type="button"
              variant={status === 'non_compliant' ? 'default' : 'outline'}
              className={`flex items-center justify-start gap-2 ${status === 'non_compliant' ? 'border-red-500' : ''}`}
              onClick={() => setStatus('non_compliant')}
            >
              <X className="h-4 w-4 text-red-500" />
              <span>Non-Compliant</span>
            </Button>

            <Button
              type="button"
              variant={status === 'not_applicable' ? 'default' : 'outline'}
              className={`flex items-center justify-start gap-2 ${status === 'not_applicable' ? 'border-gray-500' : ''}`}
              onClick={() => setStatus('not_applicable')}
            >
              <X className="h-4 w-4 text-gray-500" />
              <span>Not Applicable</span>
            </Button>

            <Button
              type="button"
              variant={status === 'not_started' ? 'default' : 'outline'}
              className={`flex items-center justify-start gap-2 ${status === 'not_started' ? 'border-gray-400' : ''}`}
              onClick={() => setStatus('not_started')}
            >
              <Clock className="h-4 w-4 text-gray-400" />
              <span>Not Started</span>
            </Button>
          </div>
        </div>

        <div>
          <label htmlFor="compliance_strategy" className="block text-sm font-medium mb-1">
            Compliance Strategy
          </label>
          <Select value={complianceStrategy} onValueChange={setComplianceStrategy}>
            <SelectTrigger>
              <SelectValue placeholder="Select a compliance strategy" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">
                None Selected
              </SelectItem>
              <SelectItem value="fully_compliant">
                Fully Compliant - We meet this requirement
              </SelectItem>
              <SelectItem value="future_compliant">
                Future Compliant - We will meet this by delivery
              </SelectItem>
              <SelectItem value="alternative">
                Alternative Approach - We offer an alternative solution
              </SelectItem>
              <SelectItem value="partial_compliance">
                Partial Compliance - We partially meet this requirement
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label htmlFor="assigned_to" className="block text-sm font-medium mb-1">
            Assigned To
          </label>
          <Select value={assignedTo} onValueChange={setAssignedTo}>
            <SelectTrigger>
              <SelectValue placeholder="Assign to team member" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">
                Unassigned
              </SelectItem>
              {teamMembers.map(member => (
                <SelectItem key={member.id} value={member.id}>
                  {member.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label htmlFor="response_text" className="block text-sm font-medium mb-1">
            Compliance Response
          </label>
          <Textarea
            id="response_text"
            placeholder="Describe how you meet (or plan to meet) this requirement..."
            rows={4}
            value={responseText}
            onChange={(e) => setResponseText(e.target.value)}
            className="resize-y"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Explain how your solution addresses this requirement
          </p>
        </div>

        <div>
          <label htmlFor="evidence_text" className="block text-sm font-medium mb-1">
            Supporting Evidence
          </label>
          <Textarea
            id="evidence_text"
            placeholder="Provide evidence or references that support your compliance claim..."
            rows={3}
            value={evidenceText}
            onChange={(e) => setEvidenceText(e.target.value)}
            className="resize-y"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Include references to documentation, case studies, or certifications
          </p>
        </div>

        <div>
          <label htmlFor="proposal_reference" className="block text-sm font-medium mb-1">
            Proposal Section Reference
          </label>
          <input
            type="text"
            id="proposal_reference"
            placeholder="e.g., Section 3.2.1"
            value={proposalReference}
            onChange={(e) => setProposalReference(e.target.value)}
            className="w-full rounded-md border border-input px-3 py-1.5 text-sm"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Reference to the section in your proposal that addresses this requirement
          </p>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Changes
        </Button>
      </div>
    </form>
  );
}
