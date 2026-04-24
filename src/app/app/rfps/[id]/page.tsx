import { getRfpDocument } from '@/app/api/actions/rfp-documents';
import { getProject } from '@/app/api/actions/projects';
import { Button } from '@/components/ui/button';
import { SectionsView } from '@/components/rfps/sections-view';
import Link from 'next/link';
import { ArrowLeft, FileText, Download, ExternalLink } from 'lucide-react';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { formatDateString, formatFileSize, getFileExtension } from '@/lib/utils';

interface RfpDocumentPageProps {
  params: {
    id: string;
  };
}

export default async function RfpDocumentPage({ params }: RfpDocumentPageProps) {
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

  // Get document file type icon
  const getFileIcon = () => {
    const extension = getFileExtension(document.file_url || document.name);

    if (extension === 'pdf') {
      return <FileText className="h-8 w-8 text-red-500" />;
    } else if (['doc', 'docx'].includes(extension)) {
      return <FileText className="h-8 w-8 text-blue-500" />;
    }

    return <FileText className="h-8 w-8 text-gray-500" />;
  };

  // Get document processing status
  const getStatusLabel = (document) => {
    if (document.is_processed) {
      return "Processed";
    }

    switch (document.processing_status) {
      case 'processing': return "Processing";
      case 'pending': return "Pending Processing";
      case 'failed': return "Processing Failed";
      default: return "Not Processed";
    }
  };

  // Get status color class
  const getStatusColor = (document) => {
    if (document.is_processed) {
      return "bg-green-100 text-green-800";
    }

    switch (document.processing_status) {
      case 'processing': return "bg-blue-100 text-blue-800";
      case 'pending': return "bg-yellow-100 text-yellow-800";
      case 'failed': return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  // Get sections for this document
  const { data: sections } = await supabase
    .from('rfp_sections')
    .select('*')
    .eq('rfp_document_id', document.id)
    .order('section_number', { ascending: true });

  // Get requirements for this document
  const { data: requirements } = await supabase
    .from('requirements')
    .select('*')
    .eq('rfp_id', document.id)
    .order('requirement_code', { ascending: true });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href={`/app/projects/${project.id}/documents`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Document Details</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Document details */}
        <div className="md:col-span-1">
          <div className="border rounded-lg p-6 bg-background">
            <div className="flex items-start gap-4">
              {/* Document icon */}
              <div className="flex-shrink-0">
                {getFileIcon()}
              </div>

              {/* Document details */}
              <div className="flex-1">
                <h2 className="text-xl font-semibold">{document.name}</h2>
                <div className="flex flex-col gap-1 mt-2">
                  <span className="text-sm text-muted-foreground">
                    Uploaded {formatDateString(document.created_at)}
                  </span>

                  {document.file_size_bytes && (
                    <span className="text-sm text-muted-foreground">
                      {formatFileSize(document.file_size_bytes)}
                    </span>
                  )}

                  <div className="mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(document)}`}>
                      {getStatusLabel(document)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <a
                    href={document.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>View Document</span>
                  </a>

                  <a
                    href={document.file_url}
                    download
                    className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 ml-4"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Project link */}
            <div className="mt-6 pt-4 border-t">
              <p className="text-sm text-muted-foreground">Project</p>
              <Link
                href={`/app/projects/${project.id}`}
                className="font-medium hover:text-blue-600"
              >
                {project.name}
              </Link>
            </div>

            {/* Processing details */}
            {document.processing_status === 'failed' && document.processing_error && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm font-medium text-red-600 mb-1">Processing Error</p>
                <p className="text-sm text-muted-foreground">
                  {document.processing_error}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Parsed content */}
        <div className="md:col-span-2">
          <SectionsView
            documentId={document.id}
            sections={sections || []}
            requirements={requirements || []}
          />
        </div>
      </div>
    </div>
  );
}
