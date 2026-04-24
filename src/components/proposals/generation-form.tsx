'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Loader2, Sparkles, FileText } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface RfpDocument {
  id: string;
  name: string;
  created_at: string;
}

interface ProposalGenerationFormProps {
  projectId: string;
  rfpDocuments: RfpDocument[];
  onGeneratedContent: (content: string, sectionId?: string) => void;
}

export function ProposalGenerationForm({
  projectId,
  rfpDocuments,
  onGeneratedContent
}: ProposalGenerationFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [rfpId, setRfpId] = useState('');
  const [sectionTitle, setSectionTitle] = useState('');
  const [sectionDescription, setSectionDescription] = useState('');
  const [style, setStyle] = useState('formal');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!rfpId) {
      toast({
        title: "Missing information",
        description: "Please select an RFP document",
        variant: "destructive"
      });
      return;
    }

    if (!sectionTitle) {
      toast({
        title: "Missing information",
        description: "Please enter a section title",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch('/api/generate-proposal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          projectId,
          rfpId,
          sectionTitle,
          sectionDescription,
          style,
          saveToDatabase: true
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate proposal section');
      }

      const data = await response.json();

      toast({
        title: "Proposal section generated",
        description: `Successfully generated "${sectionTitle}" section`
      });

      // Pass the generated content and section ID to the parent component
      onGeneratedContent(
        data.generatedSection.content,
        data.savedSection?.id
      );

    } catch (error) {
      console.error("Error generating proposal section:", error);
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate proposal section",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <form onSubmit={handleGenerate} className="space-y-4">
      <div>
        <label htmlFor="rfp-select" className="block text-sm font-medium mb-1">
          RFP Document *
        </label>
        <Select value={rfpId} onValueChange={setRfpId}>
          <SelectTrigger id="rfp-select">
            <SelectValue placeholder="Select an RFP document" />
          </SelectTrigger>
          <SelectContent>
            {rfpDocuments.length === 0 ? (
              <SelectItem value="none" disabled>
                No RFP documents available
              </SelectItem>
            ) : (
              rfpDocuments.map(doc => (
                <SelectItem key={doc.id} value={doc.id}>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-500" />
                    <span>{doc.name}</span>
                  </div>
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label htmlFor="section-title" className="block text-sm font-medium mb-1">
          Section Title *
        </label>
        <input
          id="section-title"
          type="text"
          value={sectionTitle}
          onChange={(e) => setSectionTitle(e.target.value)}
          className="w-full rounded-md border border-input px-3 py-1.5 text-sm"
          placeholder="e.g., Executive Summary, Technical Approach, Implementation Plan"
          required
        />
        <p className="text-xs text-muted-foreground mt-1">
          Enter a descriptive title for the proposal section you want to generate
        </p>
      </div>

      <div>
        <label htmlFor="section-description" className="block text-sm font-medium mb-1">
          Section Description
        </label>
        <Textarea
          id="section-description"
          value={sectionDescription}
          onChange={(e) => setSectionDescription(e.target.value)}
          placeholder="Describe what should be included in this section..."
          className="resize-y"
          rows={3}
        />
        <p className="text-xs text-muted-foreground mt-1">
          Optional. Provide additional context or specific points to be addressed in this section.
        </p>
      </div>

      <div>
        <label htmlFor="style-select" className="block text-sm font-medium mb-1">
          Writing Style
        </label>
        <Select value={style} onValueChange={setStyle}>
          <SelectTrigger id="style-select">
            <SelectValue placeholder="Select a writing style" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="formal">Formal</SelectItem>
            <SelectItem value="technical">Technical</SelectItem>
            <SelectItem value="persuasive">Persuasive</SelectItem>
            <SelectItem value="concise">Concise</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground mt-1">
          Choose the appropriate tone and style for this section
        </p>
      </div>

      <div className="pt-2">
        <Button
          type="submit"
          className="w-full"
          disabled={isGenerating || !rfpId || !sectionTitle}
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Generate Proposal Section
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
