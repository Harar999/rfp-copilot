'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProposalGenerationForm } from "@/components/proposals/generation-form";
import { ProposalEditor } from "@/components/proposals/proposal-editor";
import { FileEdit } from "lucide-react";
import Link from 'next/link';

interface RfpDocument {
  id: string;
  name: string;
  created_at: string;
}

interface ProposalSection {
  id: string;
  title: string;
  content: string;
  status: string;
  version: number;
  created_at: string;
  updated_at: string;
}

interface GenerationPageClientProps {
  projectId: string;
  rfpDocuments: RfpDocument[];
  existingSections: ProposalSection[];
}

export function GenerationPageClient({
  projectId,
  rfpDocuments,
  existingSections
}: GenerationPageClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('generate');
  const [generatedContent, setGeneratedContent] = useState('');
  const [generatedSectionId, setGeneratedSectionId] = useState<string | undefined>();

  const handleGeneratedContent = (content: string, sectionId?: string) => {
    setGeneratedContent(content);
    setGeneratedSectionId(sectionId);
    setActiveTab('preview');
  };

  const handleEditFull = () => {
    if (generatedSectionId) {
      router.push(`/app/projects/${projectId}/proposal/${generatedSectionId}`);
    }
  };

  return (
    <div className="space-y-4">
      <Tabs defaultValue="generate" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="generate">Generate</TabsTrigger>
          <TabsTrigger value="preview" disabled={!generatedContent}>Preview</TabsTrigger>
        </TabsList>

        <TabsContent value="generate">
          <ProposalGenerationForm
            projectId={projectId}
            rfpDocuments={rfpDocuments}
            onGeneratedContent={handleGeneratedContent}
          />
        </TabsContent>

        <TabsContent value="preview">
          {generatedContent && (
            <div className="space-y-4">
              <ProposalEditor
                sectionId={generatedSectionId || ''}
                projectId={projectId}
                initialContent={generatedContent}
                title={existingSections.find(s => s.id === generatedSectionId)?.title || 'Generated Section'}
                status="draft"
                version={1}
                readOnly={!generatedSectionId}
              />

              {generatedSectionId && (
                <div className="flex justify-end">
                  <Button onClick={handleEditFull}>
                    <FileEdit className="mr-2 h-4 w-4" />
                    Edit in Full Editor
                  </Button>
                </div>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="mt-6 pt-4 border-t">
        <h3 className="text-sm font-medium mb-2">Tips for Better Proposal Generation</h3>
        <ul className="text-xs text-muted-foreground space-y-1 list-disc pl-5">
          <li>Make sure your RFP document has been processed to extract requirements</li>
          <li>Complete the compliance matrix to provide detailed responses to requirements</li>
          <li>Provide a descriptive title and context in the section description</li>
          <li>Review and edit generated content to add specific details about your approach</li>
          <li>Generate complementary sections to build a complete proposal</li>
        </ul>
      </div>
    </div>
  );
}
