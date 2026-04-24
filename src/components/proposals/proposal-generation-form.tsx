'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Loader2, FileText, Sparkles, Save, Check, AlertTriangle } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProposalEditor } from "./proposal-editor";

interface RfpDocument {
  id: string;
  project_id: string;
  name: string;
  file_url?: string;
  created_at: string;
}

interface Project {
  id: string;
  name: string;
  client_name: string;
}

interface RfpSection {
  id: string;
  rfp_document_id: string;
  title: string;
  content: string;
  section_number?: string;
}

interface Requirement {
  id: string;
  requirement_text: string;
  requirement_code?: string;
  category?: string;
  importance?: string;
}

interface ComplianceItem {
  id: string;
  requirement_id: string;
  compliance_status: string;
  response_text?: string;
  evidence_text?: string;
  proposal_section_reference?: string;
}

interface ProposalSection {
  id: string;
  project_id: string;
  title: string;
  content?: string;
  section_number?: string;
  status?: string;
}

interface ProposalGenerationFormProps {
  rfpDocument: RfpDocument;
  project: Project;
  rfpSections: RfpSection[];
  requirements: Requirement[];
  existingProposalSections: ProposalSection[];
  complianceItems: ComplianceItem[];
}

export function ProposalGenerationForm({
  rfpDocument,
  project,
  rfpSections,
  requirements,
  existingProposalSections,
  complianceItems
}: ProposalGenerationFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState<string>('');

  // Form state
  const [selectedSectionType, setSelectedSectionType] = useState<string>('executive_summary');
  const [customSectionTitle, setCustomSectionTitle] = useState<string>('');
  const [additionalContext, setAdditionalContext] = useState<string>('');
  const [selectedRequirements, setSelectedRequirements] = useState<string[]>([]);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Section type options
  const sectionTypes = [
    { value: 'executive_summary', label: 'Executive Summary' },
    { value: 'company_background', label: 'Company Background' },
    { value: 'technical_approach', label: 'Technical Approach' },
    { value: 'methodology', label: 'Methodology' },
    { value: 'team_qualifications', label: 'Team Qualifications' },
    { value: 'past_performance', label: 'Past Performance' },
    { value: 'implementation_timeline', label: 'Implementation Timeline' },
    { value: 'pricing', label: 'Pricing Strategy' },
    { value: 'custom', label: 'Custom Section' },
  ];

  // Get section title from type
  const getSectionTitle = () => {
    if (selectedSectionType === 'custom') {
      return customSectionTitle || 'Custom Section';
    }

    const sectionType = sectionTypes.find(st => st.value === selectedSectionType);
    return sectionType?.label || 'Proposal Section';
  };

  // Toggle requirement selection
  const toggleRequirement = (id: string) => {
    setSelectedRequirements(prev => {
      if (prev.includes(id)) {
        return prev.filter(reqId => reqId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  // Handle generation
  const handleGenerate = async () => {
    setIsGenerating(true);
    setGenerationError(null);

    try {
      // Get compliance responses for selected requirements
      const selectedRequirementsData = requirements
        .filter(req => selectedRequirements.includes(req.id))
        .map(req => {
          const complianceItem = complianceItems.find(ci => ci.requirement_id === req.id);
          return {
            ...req,
            response_text: complianceItem?.response_text,
            evidence_text: complianceItem?.evidence_text
          };
        });

      // Call generation API
      const response = await fetch('/api/generate-proposal-section', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId: project.id,
          projectName: project.name,
          clientName: project.client_name,
          sectionType: selectedSectionType,
          sectionTitle: getSectionTitle(),
          additionalContext,
          requirements: selectedRequirementsData,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate proposal section');
      }

      const result = await response.json();

      // Set generated content
      setGeneratedContent(result.content);
      setEditedContent(result.content);

      toast({
        title: "Section generated successfully",
        description: "Review and edit the generated content before saving",
      });
    } catch (error) {
      console.error("Error generating section:", error);
      setGenerationError(error.message || "Failed to generate proposal section");
      toast({
        title: "Error",
        description: error.message || "Failed to generate proposal section",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Handle save
  const handleSave = async () => {
    if (!generatedContent) return;

    setIsSaving(true);

    try {
      // Create proposal section in database
      const response = await fetch('/api/save-proposal-section', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId: project.id,
          title: getSectionTitle(),
          content: editedContent,
          sectionType: selectedSectionType,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save proposal section');
      }

      const result = await response.json();

      toast({
        title: "Section saved successfully",
        description: "Your proposal section has been saved to the project",
      });

      // Redirect to proposal sections list
      router.push(`/app/projects/${project.id}/proposals`);
    } catch (error) {
      console.error("Error saving section:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save proposal section",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Determine if we should show the requirement selection
  const shouldShowRequirementSelection =
    selectedSectionType !== 'company_background' &&
    selectedSectionType !== 'past_performance';

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Generation Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Section Type</label>
              <Select value={selectedSectionType} onValueChange={setSelectedSectionType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a section type" />
                </SelectTrigger>
                <SelectContent>
                  {sectionTypes.map(section => (
                    <SelectItem key={section.value} value={section.value}>
                      {section.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedSectionType === 'custom' && (
              <div>
                <label className="text-sm font-medium mb-1 block">Custom Section Title</label>
                <input
                  type="text"
                  className="w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                  placeholder="Enter section title"
                  value={customSectionTitle}
                  onChange={e => setCustomSectionTitle(e.target.value)}
                />
              </div>
            )}
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Additional Context (Optional)</label>
            <Textarea
              placeholder="Add any additional context or specific instructions for this section..."
              value={additionalContext}
              onChange={e => setAdditionalContext(e.target.value)}
              className="min-h-[100px]"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Include details about your organization's strengths, unique selling points, or specific aspects you want to highlight.
            </p>
          </div>
        </CardContent>
      </Card>

      {shouldShowRequirementSelection && (
        <Card>
          <CardHeader>
            <CardTitle>Related Requirements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Select relevant requirements to include in this section:
            </p>

            {requirements.length === 0 ? (
              <div className="py-8 text-center bg-muted/30 rounded-md">
                <p className="text-muted-foreground">No requirements found for this RFP</p>
              </div>
            ) : (
              <div className="border rounded-md overflow-hidden">
                <div className="bg-muted px-4 py-2 text-sm font-medium">
                  Requirements ({requirements.length})
                </div>
                <div className="max-h-[300px] overflow-y-auto">
                  {requirements.map(req => {
                    // Find compliance item for this requirement
                    const compliance = complianceItems.find(ci => ci.requirement_id === req.id);

                    return (
                      <div
                        key={req.id}
                        className={`px-4 py-3 border-t flex items-start gap-2 hover:bg-muted/30 transition-colors cursor-pointer ${
                          selectedRequirements.includes(req.id) ? 'bg-muted/50' : ''
                        }`}
                        onClick={() => toggleRequirement(req.id)}
                      >
                        <input
                          type="checkbox"
                          checked={selectedRequirements.includes(req.id)}
                          onChange={() => {}} // Handled by the div click
                          className="mt-1"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-mono bg-gray-100 px-1 py-0.5 rounded">
                              {req.requirement_code || 'REQ'}
                            </span>
                            {req.importance && (
                              <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                                req.importance === 'critical' ? 'bg-red-100 text-red-800' :
                                req.importance === 'high' ? 'bg-orange-100 text-orange-800' :
                                req.importance === 'medium' ? 'bg-blue-100 text-blue-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {req.importance.charAt(0).toUpperCase() + req.importance.slice(1)}
                              </span>
                            )}
                            {compliance && (
                              <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                                compliance.compliance_status === 'compliant' ? 'bg-green-100 text-green-800' :
                                compliance.compliance_status === 'partially_compliant' ? 'bg-blue-100 text-blue-800' :
                                compliance.compliance_status === 'in_progress' ? 'bg-amber-100 text-amber-800' :
                                compliance.compliance_status === 'non_compliant' ? 'bg-red-100 text-red-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {compliance.compliance_status.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                              </span>
                            )}
                          </div>
                          <p className="text-sm">{req.requirement_text}</p>
                          {compliance?.response_text && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Response: {compliance.response_text.substring(0, 100)}...
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">
                {selectedRequirements.length} requirement(s) selected
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedRequirements([])}
                >
                  Clear All
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedRequirements(requirements.map(r => r.id))}
                >
                  Select All
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-center">
        <Button
          size="lg"
          className="gap-2"
          onClick={handleGenerate}
          disabled={isGenerating || (shouldShowRequirementSelection && selectedRequirements.length === 0)}
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              Generate Section
            </>
          )}
        </Button>
      </div>

      {generationError && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="flex items-start">
            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 mr-2" />
            <div>
              <h3 className="text-sm font-medium text-red-800">Generation Error</h3>
              <p className="text-sm text-red-700 mt-1">{generationError}</p>
            </div>
          </div>
        </div>
      )}

      {generatedContent && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex justify-between items-start">
              <CardTitle>{getSectionTitle()}</CardTitle>
              <Button onClick={handleSave} disabled={isSaving} className="gap-2">
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Section
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ProposalEditor
              content={editedContent}
              onChange={setEditedContent}
            />

            {selectedRequirements.length > 0 && (
              <div className="mt-6 pt-4 border-t">
                <h3 className="text-sm font-medium mb-2">Source Requirements</h3>
                <div className="space-y-2 text-xs text-muted-foreground">
                  {requirements
                    .filter(req => selectedRequirements.includes(req.id))
                    .map(req => (
                      <div key={req.id} className="flex items-start gap-2">
                        <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">
                          {req.requirement_code || 'REQ'}
                        </span>
                        <span>{req.requirement_text}</span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
