'use client';

import { Card, CardContent } from "@/components/ui/card";
import { type RfpDocument } from "@/types/supabase";
import Link from "next/link";
import { File, FileType, FileQuestion, FileText, Download, MoreHorizontal, Trash2, Edit, ExternalLink } from "lucide-react";
import { formatDateString, formatFileSize } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { deleteRfpDocument } from "@/app/api/actions/rfp-documents";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface RfpDocumentCardProps {
  document: RfpDocument;
}

export function RfpDocumentCard({ document }: RfpDocumentCardProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  // Select icon based on document type
  const DocumentIcon = () => {
    switch (document.document_type) {
      case 'rfp':
        return <FileText className="h-10 w-10 text-blue-500" />;
      case 'rfq':
        return <FileType className="h-10 w-10 text-purple-500" />;
      case 'rfi':
        return <FileQuestion className="h-10 w-10 text-amber-500" />;
      default:
        return <File className="h-10 w-10 text-gray-500" />;
    }
  };

  // Format document type for display
  const getDocumentTypeLabel = (type?: string) => {
    if (!type) return 'Document';

    const typeMap: Record<string, string> = {
      'rfp': 'Request for Proposal',
      'rfq': 'Request for Quote',
      'rfi': 'Request for Information',
      'addendum': 'Addendum',
      'q_and_a': 'Q&A Document',
      'other': 'Other Document',
    };

    return typeMap[type] || 'Document';
  };

  // Format processing status
  const getStatusLabel = (status?: string) => {
    if (!status) return 'Not processed';

    const statusMap: Record<string, string> = {
      'pending': 'Pending processing',
      'processing': 'Processing...',
      'completed': 'Processing complete',
      'failed': 'Processing failed',
    };

    return statusMap[status] || 'Not processed';
  };

  // Delete document handler
  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
      setIsDeleting(true);

      try {
        const result = await deleteRfpDocument(document.id);

        if (result.success) {
          toast({
            title: 'Document deleted',
            description: `Successfully deleted "${document.name}"`,
            variant: 'default',
          });
        } else {
          throw new Error(result.error?.message || 'Failed to delete document');
        }
      } catch (error) {
        console.error('Error deleting document:', error);
        toast({
          title: 'Error',
          description: error.message || 'Failed to delete document. Please try again.',
          variant: 'destructive',
        });
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <Card className="h-full">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          {/* Document icon */}
          <div className="flex-shrink-0">
            <DocumentIcon />
          </div>

          {/* Document info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-md font-medium line-clamp-1">{document.name}</h3>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => window.open(document.file_url, '_blank')}>
                    <ExternalLink className="mr-2 h-4 w-4" />
                    <span>Open in new tab</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={document.file_url} download target="_blank" rel="noopener noreferrer">
                      <Download className="mr-2 h-4 w-4" />
                      <span>Download</span>
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push(`/app/rfps/${document.id}/edit`)}>
                    <Edit className="mr-2 h-4 w-4" />
                    <span>Edit</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-red-600 focus:text-red-600"
                    onClick={handleDelete}
                    disabled={isDeleting}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="mt-1">
              <span className="text-xs text-muted-foreground">
                {getDocumentTypeLabel(document.document_type)}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              <div>
                <p>Uploaded {formatDateString(document.created_at)}</p>
                {document.file_size_bytes && (
                  <p className="mt-1">{formatFileSize(document.file_size_bytes)}</p>
                )}
              </div>
              <div>
                <p className={document.processing_status === 'failed' ? 'text-red-600' : ''}>
                  {getStatusLabel(document.processing_status)}
                </p>
                {document.page_count && (
                  <p className="mt-1">{document.page_count} pages</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
