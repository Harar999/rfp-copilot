// Find the line where we render the RFP Documents section
// It's probably inside a card in the grid layout
// Change that section to show a preview and a link to the documents page

import { getProject } from '@/app/api/actions/projects';
import { getRfpDocuments } from '@/app/api/actions/rfp-documents';
import { Button } from "@/components/ui/button";
import { RfpDocumentCard } from "@/components/rfps/rfp-document-card";
import { formatCurrency, formatDateString, daysRemaining } from "@/lib/utils";
import Link from "next/link";
import {
  ArrowLeft,
  Edit,
  Upload,
  Calendar,
  Building,
  DollarSign,
  Clock,
  AlertTriangle,
  ChevronRight
} from "lucide-react";
import { notFound } from 'next/navigation';
import { DocumentList } from '@/components/rfps/document-list';

interface ProjectDetailPageProps {
  params: {
    id: string;
  };
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  // Fetch project and RFP documents
  const project = await getProject(params.id);

  if (!project) {
    notFound();
  }

  const rfpDocuments = await getRfpDocuments(project.id);

  // Calculate days until due
  const daysUntilDue = project.due_date ? daysRemaining(project.due_date) : null;

  // Format status for display
  const formatStatus = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  // Status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'active': return 'bg-blue-100 text-blue-800';
      case 'submitted': return 'bg-purple-100 text-purple-800';
      case 'won': return 'bg-green-100 text-green-800';
      case 'lost': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-amber-100 text-amber-800';
      case 'archived': return 'bg-slate-100 text-slate-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Link href="/app/projects">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-muted-foreground">{project.client_name}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(project.status)}`}>
                {formatStatus(project.status)}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/app/projects/${project.id}/edit`}>
            <Button variant="outline">
              <Edit className="mr-2 h-4 w-4" /> Edit Project
            </Button>
          </Link>
          <Link href={`/app/projects/${project.id}/generate-proposal`}>
            <Button variant="outline">
              <FileText className="mr-2 h-4 w-4" /> Proposal Sections
            </Button>
          </Link>
          <Link href={`/app/projects/${project.id}/documents`}>
            <Button>
              <Upload className="mr-2 h-4 w-4" /> Manage Documents
            </Button>
          </Link>
        </div>
      </div>

      {/* Project Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border rounded-lg p-6 bg-background">
          <h2 className="text-xl font-semibold mb-4">Project Details</h2>
          <div className="grid grid-cols-2 gap-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Client</p>
              <div className="flex items-center gap-1 mt-0.5">
                <Building className="h-4 w-4 text-gray-500" />
                <p className="font-medium">{project.client_name}</p>
              </div>
              {project.client_website && (
                <a
                  href={project.client_website.startsWith('http') ? project.client_website : `https://${project.client_website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:underline mt-0.5 block"
                >
                  Website
                </a>
              )}
            </div>

            {project.due_date && (
              <div>
                <p className="text-sm text-muted-foreground">Due Date</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <p className="font-medium">{formatDateString(project.due_date)}</p>
                </div>
                {daysUntilDue !== null && (
                  <div className="mt-0.5">
                    {daysUntilDue === 0 && (
                      <span className="text-sm text-amber-600">Due today</span>
                    )}
                    {daysUntilDue > 0 && (
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {daysUntilDue} day{daysUntilDue !== 1 ? 's' : ''} left
                        </span>
                      </div>
                    )}
                    {daysUntilDue < 0 && (
                      <div className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 text-red-600" />
                        <span className="text-sm text-red-600">
                          Overdue by {Math.abs(daysUntilDue)} day{Math.abs(daysUntilDue) !== 1 ? 's' : ''}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {project.opportunity_size && (
              <div>
                <p className="text-sm text-muted-foreground">Opportunity Size</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <DollarSign className="h-4 w-4 text-gray-500" />
                  <p className="font-medium">{formatCurrency(project.opportunity_size, project.currency || 'USD')}</p>
                </div>
              </div>
            )}

            {project.submission_date && (
              <div>
                <p className="text-sm text-muted-foreground">Submission Date</p>
                <p className="font-medium">{formatDateString(project.submission_date)}</p>
              </div>
            )}
          </div>

          {project.description && (
            <div className="mt-6">
              <p className="text-sm text-muted-foreground mb-1">Description</p>
              <p className="text-sm">{project.description}</p>
            </div>
          )}
        </div>

        <div className="border rounded-lg p-6 bg-background">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Documents</h2>
            <Link href={`/app/projects/${project.id}/documents`}>
              <Button variant="outline" size="sm" className="gap-1">
                <span>View All</span>
                <ChevronRight className="h-3 w-3" />
              </Button>
            </Link>
          </div>

          {rfpDocuments.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-6 text-center bg-muted/40 rounded-lg">
              <p className="text-muted-foreground mb-4">No RFP documents uploaded yet</p>
              <Link href={`/app/projects/${project.id}/documents`}>
                <Button>
                  <Upload className="mr-2 h-4 w-4" /> Upload Documents
                </Button>
              </Link>
            </div>
          ) : (
            <div>
              {/* Show max 3 documents with a link to view all */}
              <DocumentList
                documents={rfpDocuments.slice(0, 3)}
              />

              {rfpDocuments.length > 3 && (
                <div className="mt-3 text-center">
                  <Link href={`/app/projects/${project.id}/documents`}>
                    <Button variant="ghost" size="sm">
                      View all {rfpDocuments.length} documents
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
