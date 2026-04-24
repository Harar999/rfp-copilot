'use client';

import { useState } from 'react';
import { RfpDocument } from '@/types/supabase';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { formatFileSize, formatDateString, getFileExtension } from '@/lib/utils';
import { deleteRfpDocument } from '@/app/api/actions/rfp-documents';
import Link from 'next/link';
import {
  MoreHorizontal,
  FileText,
  FilePdf,
  FileWord,
  Trash2,
  Download,
  ExternalLink,
  RefreshCw,
  Check,
  AlertCircle,
  Clock
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

interface DocumentListProps {
  documents: RfpDocument[];
  onDocumentDeleted?: () => void;
}

export function DocumentList({ documents, onDocumentDeleted }: DocumentListProps) {
  const { toast } = useToast();
  const [processingDocIds, setProcessingDocIds] = useState<string[]>([]);
  const [deletingDocIds, setDeletingDocIds] = useState<string[]>([]);

  if (!documents || documents.length === 0) {
    return (
      <div className="text-center py-8 bg-gray-50 rounded-md border border-dashed">
        <p className="text-gray-500">No documents uploaded yet.</p>
      </div>
    );
  }

  const getFileIcon = (document: RfpDocument) => {
    const extension = getFileExtension(document.file_url || document.name);

    if (extension === 'pdf') {
      return <FilePdf className="h-5 w-5 text-red-500" />;
    }

    if (['doc', 'docx'].includes(extension)) {
      return <FileWord className="h-5 w-5 text-blue-500" />;
    }

    return <FileText className="h-5 w-5 text-gray-500" />;
  };

  const getStatusBadge = (document: RfpDocument) => {
    const isProcessing = processingDocIds.includes(document.id);

    if (isProcessing) {
      return (
        <span className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
          <RefreshCw className="h-3 w-3 animate-spin" />
          Processing
        </span>
      );
    }

    if (document.is_processed) {
      return (
        <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
          <Check className="h-3 w-3" />
          Processed
        </span>
      );
    }

    switch (document.processing_status) {
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
            <RefreshCw className="h-3 w-3 animate-spin" />
            Processing
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded-full">
            <AlertCircle className="h-3 w-3" />
            Failed
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">
            <Clock className="h-3 w-3" />
            Pending
          </span>
        );
    }
  };

  const handleDelete = async (document: RfpDocument) => {
    if (confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
      setDeletingDocIds(prev => [...prev, document.id]);

      try {
        const result = await deleteRfpDocument(document.id);

        if (result.success) {
          toast({
            title: 'Document deleted',
            description: `Successfully deleted "${document.name}"`,
            variant: 'default',
          });

          if (onDocumentDeleted) {
            onDocumentDeleted();
          }
        } else {
          throw new Error(result.error?.message || 'Failed to delete document');
        }
      } catch (error) {
        console.error('Error deleting document:', error);
        toast({
          title: 'Error',
          description: error.message || 'Failed to delete document',
          variant: 'destructive',
        });
      } finally {
        setDeletingDocIds(prev => prev.filter(id => id !== document.id));
      }
    }
  };

  // Updated handleProcessDocument function to call new API endpoint
  const handleProcessDocument = async (document: RfpDocument) => {
    setProcessingDocIds(prev => [...prev, document.id]);

    try {
      // Call the new document parsing API endpoint
      const response = await fetch('/api/parse-document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ documentId: document.id }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to start processing');
      }

      const result = await response.json();

      toast({
        title: 'Processing started',
        description: `Document processing has been initiated`,
        variant: 'default',
      });
    } catch (error: any) {
      console.error('Error processing document:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to start processing',
        variant: 'destructive',
      });
    } finally {
      // Remove from processing list after a short delay to show the animation
      setTimeout(() => {
        setProcessingDocIds(prev => prev.filter(id => id !== document.id));
      }, 2000);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border rounded-md bg-white overflow-hidden">
        <div className="bg-gray-50 px-4 py-2 text-sm font-medium text-gray-700 border-b">
          Documents
        </div>
        <ul className="divide-y">
          {documents.map(document => (
            <li key={document.id} className="p-4">
              <div className="flex items-start gap-3">
                {/* Document icon */}
                <div className="flex-shrink-0 mt-1">
                  {getFileIcon(document)}
                </div>

                {/* Document details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 truncate">{document.name}</h3>
                      <p className="text-xs text-gray-500 mt-1">
                        Uploaded {formatDateString(document.created_at)}
                        {document.file_size_bytes && ` • ${formatFileSize(document.file_size_bytes)}`}
                      </p>
                    </div>

                    {/* Status badge */}
                    <div className="ml-2">
                      {getStatusBadge(document)}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end mt-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" disabled={deletingDocIds.includes(document.id)}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => window.open(document.file_url, '_blank')}>
                          <ExternalLink className="mr-2 h-4 w-4" />
                          <span>View</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem asChild>
                          <a
                            href={document.file_url}
                            download
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Download className="mr-2 h-4 w-4" />
                            <span>Download</span>
                          </a>
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        {!document.is_processed && document.processing_status !== 'processing' && (
                          <DropdownMenuItem
                            onClick={() => handleProcessDocument(document)}
                            disabled={processingDocIds.includes(document.id)}
                          >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            <span>{processingDocIds.includes(document.id) ? 'Processing...' : 'Parse Document'}</span>
                          </DropdownMenuItem>
                        )}

                        <DropdownMenuItem
                          className="text-red-600 focus:text-red-600"
                          onClick={() => handleDelete(document)}
                          disabled={deletingDocIds.includes(document.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          <span>{deletingDocIds.includes(document.id) ? 'Deleting...' : 'Delete'}</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
