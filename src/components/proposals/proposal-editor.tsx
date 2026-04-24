'use client';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { updateProposalSection } from "@/app/api/actions/proposal-sections";
import { useRouter } from 'next/navigation';
import { Loader2, Save, FileDown } from "lucide-react";
import ReactMarkdown from 'react-markdown';

interface ProposalEditorProps {
  sectionId: string;
  projectId: string;
  initialContent: string;
  title: string;
  status?: string;
  version?: number;
  readOnly?: boolean;
  onSave?: () => void;
}

export function ProposalEditor({
  sectionId,
  projectId,
  initialContent,
  title,
  status = 'draft',
  version = 1,
  readOnly = false,
  onSave
}: ProposalEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [content, setContent] = useState(initialContent);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [lastSavedContent, setLastSavedContent] = useState(initialContent);

  // Auto-save timer
  useEffect(() => {
    if (readOnly) return;

    // If content has changed and is different from last saved
    if (content !== lastSavedContent) {
      // Set up auto-save timer (5 seconds after last edit)
      const timer = setTimeout(() => {
        handleSave(true);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [content, lastSavedContent, readOnly]);

  const handleSave = async (isAutoSave = false) => {
    if (readOnly || isSaving || content === lastSavedContent) return;

    setIsSaving(true);

    try {
      const result = await updateProposalSection(sectionId, {
        project_id: projectId,
        title,
        content,
        status: status as any,
        version,
      });

      if (result.success) {
        setLastSavedContent(content);

        if (!isAutoSave) {
          toast({
            title: "Saved",
            description: "Proposal section saved successfully",
          });
        }

        if (onSave) onSave();
        router.refresh();
      } else {
        throw new Error(result.error?.message || "Failed to save proposal section");
      }
    } catch (error) {
      console.error("Error saving proposal section:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save proposal section",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleEdit = () => {
    if (readOnly) return;
    setIsEditing(!isEditing);
    setPreviewMode(false);
  };

  const exportAsDocx = () => {
    // This is a placeholder for exporting to DOCX
    // In a real implementation, we'd need a more sophisticated solution
    toast({
      title: "Export feature",
      description: "Export to DOCX feature not yet implemented",
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">{title}</h3>
        <div className="flex gap-2">
          {!readOnly && (
            <>
              {isEditing ? (
                <>
                  <Button
                    variant={previewMode ? "outline" : "default"}
                    size="sm"
                    onClick={() => setPreviewMode(!previewMode)}
                    disabled={isSaving}
                  >
                    {previewMode ? "Edit" : "Preview"}
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => handleSave(false)}
                    disabled={isSaving || content === lastSavedContent}
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Save
                      </>
                    )}
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleEdit}
                >
                  Edit
                </Button>
              )}
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={exportAsDocx}
          >
            <FileDown className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        {isEditing && !previewMode ? (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full h-[500px] p-4 font-mono text-sm focus:outline-none resize-none border-0"
            placeholder="Write your proposal section here using Markdown..."
            disabled={isSaving}
          />
        ) : (
          <div className="p-4 prose prose-sm max-w-none h-[500px] overflow-auto bg-white">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        )}
      </div>

      {!readOnly && isEditing && (
        <div className="text-xs text-muted-foreground">
          <p>Use Markdown formatting:</p>
          <ul className="list-disc pl-5 mt-1 grid grid-cols-2 md:grid-cols-4 gap-x-4">
            <li># Heading 1</li>
            <li>## Heading 2</li>
            <li>**bold**</li>
            <li>*italic*</li>
            <li>`code`</li>
            <li>[Link](url)</li>
            <li>![Image](url)</li>
            <li>- Bullet point</li>
          </ul>
        </div>
      )}
    </div>
  );
}
