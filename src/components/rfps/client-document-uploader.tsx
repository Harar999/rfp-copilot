'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileUploader, UploadedFile } from '@/components/uploads/file-uploader';
import { DocumentList } from '@/components/rfps/document-list';
import { RfpDocument } from '@/types/supabase';

interface ClientDocumentUploaderProps {
  projectId: string;
  initialDocuments: RfpDocument[];
}

export function ClientDocumentUploader({ projectId, initialDocuments }: ClientDocumentUploaderProps) {
  const router = useRouter();
  const [documents, setDocuments] = useState<RfpDocument[]>(initialDocuments);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleUploadComplete = (uploadedFiles: UploadedFile[]) => {
    // Refresh the document list
    refreshData();
  };

  const handleDocumentDeleted = () => {
    // Refresh the document list
    refreshData();
  };

  const refreshData = () => {
    setIsRefreshing(true);

    // Use router.refresh() to trigger a server-side refresh
    router.refresh();

    // After a short delay, reset the refreshing state
    setTimeout(() => {
      setIsRefreshing(false);
    }, 500);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Upload section */}
      <div className="space-y-4">
        <div className="border rounded-lg p-6 bg-background">
          <h2 className="text-lg font-semibold mb-4">Upload Documents</h2>
          <FileUploader
            projectId={projectId}
            onUploadComplete={handleUploadComplete}
            maxFiles={5}
            maxSizeMB={50}
          />
          <div className="mt-4 pt-4 border-t text-sm text-muted-foreground">
            <h3 className="font-medium text-foreground">Document Processing</h3>
            <p className="mt-1">
              After upload, documents can be processed to extract sections, requirements, and other important information.
            </p>
            <p className="mt-1">
              Processing is a separate step that can be triggered after upload.
            </p>
          </div>
        </div>
      </div>

      {/* Document list */}
      <div className="space-y-4">
        <div className="border rounded-lg p-6 bg-background">
          <h2 className="text-lg font-semibold mb-4">Uploaded Documents</h2>
          <div className={isRefreshing ? 'opacity-50 pointer-events-none' : ''}>
            <DocumentList
              documents={documents}
              onDocumentDeleted={handleDocumentDeleted}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
