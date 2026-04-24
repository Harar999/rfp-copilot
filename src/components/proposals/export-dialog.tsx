'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  FileDown,
  FileText,
  Loader2,
  CheckCircle,
  File,
  AlertTriangle
} from "lucide-react";
import {
  exportProposal,
  exportProposalSection,
  type ExportFormat
} from "@/lib/export/document-export";

interface ExportDialogProps {
  projectId: string;
  projectName: string;
  clientName: string;
  sections?: Array<{
    id: string;
    title: string;
    content: string;
    status?: string;
    version?: number;
    author?: {
      full_name?: string;
    };
    created_at?: string;
  }>;
  sectionId?: string;
  sectionTitle?: string;
  sectionContent?: string;
  triggerClassName?: string;
  variant?: "default" | "outline";
  size?: "default" | "sm" | "lg" | "icon";
}

export function ExportDialog({
  projectId,
  projectName,
  clientName,
  sections,
  sectionId,
  sectionTitle,
  sectionContent,
  triggerClassName,
  variant = "outline",
  size = "default",
}: ExportDialogProps) {
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('pdf');
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  // Determine if we're exporting a single section or multiple sections
  const isSingleSection = Boolean(sectionId && sectionTitle && sectionContent);

  // Reset state when dialog opens/closes
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      // Reset states when closing
      setExportSuccess(false);
      setExportError(null);
    }
  };

  // Handle the export action
  const handleExport = async () => {
    setIsExporting(true);
    setExportSuccess(false);
    setExportError(null);

    try {
      const projectData = {
        id: projectId,
        name: projectName,
        clientName: clientName,
      };

      // Show initial toast
      const toastId = toast({
        title: "Export started",
        description: `Preparing ${exportFormat.toUpperCase()} export...`,
      });

      let success;

      if (isSingleSection) {
        // Export single section
        success = await exportProposalSection(
          exportFormat,
          projectData,
          {
            id: sectionId!,
            title: sectionTitle!,
            content: sectionContent!,
          },
          {
            filename: `${projectName} - ${sectionTitle}`,
            includeMetadata: true
          }
        );
      } else if (sections && sections.length > 0) {
        // Export multiple sections
        const formattedSections = sections.map(section => ({
          id: section.id,
          title: section.title,
          content: section.content,
          status: section.status,
          version: section.version,
          author: section.author?.full_name,
          createdAt: section.created_at,
        }));

        success = await exportProposal(
          exportFormat,
          projectData,
          formattedSections,
          {
            filename: `${projectName} - Complete Proposal`,
            includeMetadata: true,
            includeTableOfContents: true
          }
        );
      } else {
        throw new Error('No sections available to export');
      }

      if (success) {
        setExportSuccess(true);
        toast({
          title: "Export successful",
          description: `Proposal ${isSingleSection ? 'section' : ''} exported as ${exportFormat.toUpperCase()}`,
          variant: "default"
        });
      }
    } catch (error) {
      console.error("Error exporting proposal:", error);
      setExportError((error as Error).message || "An unknown error occurred");
      toast({
        title: "Export failed",
        description: (error as Error).message || "Failed to export proposal",
        variant: "destructive"
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={triggerClassName}
        >
          <FileDown className="mr-2 h-4 w-4" />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export Proposal{isSingleSection ? ' Section' : ''}</DialogTitle>
          <DialogDescription>
            {isSingleSection
              ? `Export "${sectionTitle}" as a document file.`
              : `Export the complete proposal with ${sections?.length || 0} sections.`}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">
              Export Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant={exportFormat === 'pdf' ? 'default' : 'outline'}
                className="flex items-center justify-start gap-2"
                onClick={() => setExportFormat('pdf')}
                disabled={isExporting}
              >
                <File className="h-4 w-4 text-red-500" />
                <span>PDF</span>
              </Button>

              <Button
                type="button"
                variant={exportFormat === 'docx' ? 'default' : 'outline'}
                className="flex items-center justify-start gap-2"
                onClick={() => setExportFormat('docx')}
                disabled={isExporting}
              >
                <File className="h-4 w-4 text-blue-500" />
                <span>DOCX</span>
              </Button>

              <Button
                type="button"
                variant={exportFormat === 'markdown' ? 'default' : 'outline'}
                className="flex items-center justify-start gap-2"
                onClick={() => setExportFormat('markdown')}
                disabled={isExporting}
              >
                <FileText className="h-4 w-4 text-gray-500" />
                <span>Markdown</span>
              </Button>
            </div>
          </div>

          <div className="rounded-md bg-muted p-3 text-sm">
            <p className="text-muted-foreground">
              {exportFormat === 'pdf' && "Exports as a PDF document with formatting preserved."}
              {exportFormat === 'docx' && "Exports as a Word document that can be edited in Microsoft Word or similar applications."}
              {exportFormat === 'markdown' && "Exports as a plain text Markdown file that can be edited in any text editor."}
            </p>
          </div>

          {exportError && (
            <div className="rounded-md bg-red-50 p-3 text-sm flex items-start gap-2 text-red-800 border border-red-200">
              <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Export failed</p>
                <p>{exportError}</p>
              </div>
            </div>
          )}

          {exportSuccess && (
            <div className="rounded-md bg-green-50 p-3 text-sm flex items-start gap-2 text-green-800 border border-green-200">
              <CheckCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Export successful</p>
                <p>Your document has been downloaded successfully.</p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
            disabled={isExporting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleExport}
            disabled={isExporting || exportSuccess}
          >
            {isExporting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Exporting...
              </>
            ) : exportSuccess ? (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Exported
              </>
            ) : (
              <>
                <FileDown className="mr-2 h-4 w-4" />
                Export {exportFormat.toUpperCase()}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
