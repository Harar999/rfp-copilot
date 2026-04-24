'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { getProjectArtifacts } from '@/app/api/actions/process-artifacts';
import { ProcessArtifact } from '@/lib/supabase/types';
import {
  FileDown,
  Clock,
  CheckCircle,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  FileText,
  File,
} from "lucide-react";
import { formatDistanceToNow } from 'date-fns';

interface ExportHistoryProps {
  projectId: string;
  sectionId?: string;
  limit?: number;
  className?: string;
  showHeader?: boolean;
}

export function ExportHistory({
  projectId,
  sectionId,
  limit = 5,
  className = "",
  showHeader = true
}: ExportHistoryProps) {
  const { toast } = useToast();
  const [artifacts, setArtifacts] = useState<ProcessArtifact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  // Fetch export artifacts
  useEffect(() => {
    const fetchArtifacts = async () => {
      setIsLoading(true);

      try {
        // Construct fetch options based on whether we're filtering by section
        const fetchOptions: any = {
          artifactType: 'export',
          limit: limit,
          orderBy: 'created_at',
          orderDirection: 'desc'
        };

        // If sectionId is provided, filter by parent entity ID
        if (sectionId) {
          fetchOptions.parentEntityId = sectionId;
          fetchOptions.parentEntityType = 'proposal_section';
        }

        const { artifacts } = await getProjectArtifacts(projectId, fetchOptions);

        setArtifacts(artifacts);
      } catch (error) {
        console.error("Error fetching export artifacts:", error);
        toast({
          title: "Error",
          description: "Failed to load export history",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchArtifacts();
  }, [projectId, sectionId, limit, toast]);

  // Toggle expanded item
  const toggleExpand = (id: string) => {
    setExpandedItemId(expandedItemId === id ? null : id);
  };

  // Format date for display
  const formatDate = (dateStr: string) => {
    try {
      return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
    } catch (e) {
      return "Unknown date";
    }
  };

  // Get format icon
  const getFormatIcon = (format: string | undefined) => {
    if (!format) return <FileDown className="h-4 w-4" />;

    const lowerFormat = format.toLowerCase();
    if (lowerFormat.includes('pdf')) {
      return <File className="h-4 w-4 text-red-500" />;
    } else if (lowerFormat.includes('docx') || lowerFormat.includes('word')) {
      return <File className="h-4 w-4 text-blue-500" />;
    } else if (lowerFormat.includes('markdown') || lowerFormat.includes('md')) {
      return <FileText className="h-4 w-4 text-gray-500" />;
    }
    return <FileDown className="h-4 w-4" />;
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'processing':
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-800">
            <Clock className="h-3 w-3 mr-1 animate-spin" />
            Processing
          </Badge>
        );
      case 'completed':
        return (
          <Badge variant="outline" className="bg-green-50 text-green-800">
            <CheckCircle className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="outline" className="bg-red-50 text-red-800">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
        );
    }
  };

  return (
    <Card className={className}>
      {showHeader && (
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileDown className="h-5 w-5" />
            Export History
          </CardTitle>
        </CardHeader>
      )}
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Clock className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : artifacts.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <FileDown className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No exports found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {artifacts.map((artifact) => (
              <div
                key={artifact.id}
                className="border rounded-md overflow-hidden"
              >
                <div
                  className="p-3 flex justify-between items-center cursor-pointer hover:bg-muted/50"
                  onClick={() => toggleExpand(artifact.id)}
                >
                  <div className="flex items-center gap-2">
                    {getFormatIcon(artifact.metadata?.format)}
                    <div>
                      <p className="font-medium text-sm">{artifact.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(artifact.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(artifact.status)}
                    {expandedItemId === artifact.id ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </div>
                </div>

                {expandedItemId === artifact.id && (
                  <div className="p-3 border-t bg-muted/20">
                    <div className="text-sm space-y-2">
                      <p className="text-muted-foreground text-xs">{artifact.description}</p>

                      {artifact.metadata && (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2 text-xs">
                          {artifact.metadata.format && (
                            <div>
                              <p className="font-medium">Format</p>
                              <p>{artifact.metadata.format.toUpperCase()}</p>
                            </div>
                          )}

                          {artifact.metadata.sections_count && (
                            <div>
                              <p className="font-medium">Sections</p>
                              <p>{artifact.metadata.sections_count}</p>
                            </div>
                          )}

                          {artifact.metadata.section_title && (
                            <div className="col-span-2">
                              <p className="font-medium">Section</p>
                              <p>{artifact.metadata.section_title}</p>
                            </div>
                          )}

                          {artifact.metadata.filename && (
                            <div className="col-span-2">
                              <p className="font-medium">Filename</p>
                              <p>{artifact.metadata.filename}</p>
                            </div>
                          )}

                          {artifact.metadata.error_message && (
                            <div className="col-span-2 text-red-600">
                              <p className="font-medium">Error</p>
                              <p>{artifact.metadata.error_message}</p>
                            </div>
                          )}

                          {artifact.metadata.export_completed && (
                            <div className="col-span-2">
                              <p className="font-medium">Completed</p>
                              <p>{new Date(artifact.metadata.export_completed).toLocaleString()}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
