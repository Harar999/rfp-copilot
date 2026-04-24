'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type Project } from "@/types/supabase";
import Link from "next/link";
import { FolderOpen, Calendar, DollarSign, AlertCircle } from "lucide-react";
import { formatCurrency, formatDateString } from "@/lib/utils";

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  // Status badge color
  const getStatusColor = (status: Project['status']) => {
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

  // Format the status for display
  const formatStatus = (status: Project['status']) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <Link href={`/app/projects/${project.id}`} className="block">
      <Card className="h-full transition-shadow hover:shadow-md hover:border-primary/50">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <CardTitle className="text-lg line-clamp-1 mr-2">
              {project.name}
            </CardTitle>
            <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(project.status)}`}>
              {formatStatus(project.status)}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            {project.client_name}
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-sm mt-2">
            {project.due_date && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-muted-foreground">Due: {formatDateString(project.due_date)}</span>
              </div>
            )}
            {project.opportunity_size && (
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-gray-500" />
                <span className="text-muted-foreground">{formatCurrency(project.opportunity_size, project.currency || 'USD')}</span>
              </div>
            )}
          </div>

          {/* Show badge for past due date */}
          {project.due_date && new Date(project.due_date) < new Date() && project.status !== 'won' && project.status !== 'lost' && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-red-600 bg-red-50 px-2 py-1 rounded">
              <AlertCircle className="h-3 w-3" />
              <span>Past due date</span>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
