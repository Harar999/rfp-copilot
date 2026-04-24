'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Check,
  Clock,
  AlertTriangle,
  X,
  Filter,
  ChevronDown,
  User,
  CheckCircle2,
  FileCheck
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { saveComplianceRow, bulkUpdateComplianceStatus } from "@/app/api/actions/compliance-matrix";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface RequirementWithCompliance {
  requirement: {
    id: string;
    project_id: string;
    requirement_text: string;
    requirement_code?: string;
    category?: string;
    is_mandatory?: boolean;
    importance?: string;
    extraction_confidence?: number;
  };
  compliance: {
    id?: string;
    project_id: string;
    requirement_id: string;
    compliance_status: 'not_started' | 'in_progress' | 'compliant' | 'partially_compliant' | 'non_compliant' | 'not_applicable';
    response_text?: string;
    assigned_to_id?: string;
    compliance_strategy?: string;
    evidence_text?: string;
    proposal_section_reference?: string;
  } | null;
  team_members: Array<{
    id: string;
    full_name: string;
    avatar_url?: string;
  }>;
}

interface ComplianceMatrixProps {
  projectId: string;
  requirements: RequirementWithCompliance[];
  categories: string[];
}

export function ComplianceMatrix({ projectId, requirements, categories }: ComplianceMatrixProps) {
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [importanceFilter, setImportanceFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [filteredRequirements, setFilteredRequirements] = useState<RequirementWithCompliance[]>(requirements);
  const [selectedRequirements, setSelectedRequirements] = useState<string[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);

  const { toast } = useToast();

  // Apply filters whenever they change
  useState(() => {
    let filtered = [...requirements];

    if (activeFilter) {
      filtered = filtered.filter(item => item.requirement.category === activeFilter);
    }

    if (importanceFilter) {
      filtered = filtered.filter(item => item.requirement.importance === importanceFilter);
    }

    if (statusFilter) {
      filtered = filtered.filter(item => {
        if (!item.compliance) {
          return statusFilter === 'not_started';
        }
        return item.compliance.compliance_status === statusFilter;
      });
    }

    setFilteredRequirements(filtered);
  });

  const handleSelectAllToggle = () => {
    if (selectedRequirements.length === filteredRequirements.length) {
      // If all are selected, deselect all
      setSelectedRequirements([]);
    } else {
      // Otherwise select all filtered requirements
      setSelectedRequirements(filteredRequirements.map(req => req.requirement.id));
    }
  };

  const handleRequirementSelect = (id: string) => {
    setSelectedRequirements(prev => {
      if (prev.includes(id)) {
        return prev.filter(reqId => reqId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleBulkStatusUpdate = async (status: string) => {
    if (selectedRequirements.length === 0) return;

    setIsUpdating(true);

    try {
      const result = await bulkUpdateComplianceStatus(
        projectId,
        selectedRequirements,
        { compliance_status: status }
      );

      if (result.success) {
        toast({
          title: "Status updated",
          description: `Updated ${result.stats.updated + result.stats.created} requirements`,
        });

        // Clear selections after successful update
        setSelectedRequirements([]);
      } else {
        throw new Error(result.error?.message || "Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update status",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleBulkAssignment = async (userId: string) => {
    if (selectedRequirements.length === 0) return;

    setIsUpdating(true);

    try {
      const result = await bulkUpdateComplianceStatus(
        projectId,
        selectedRequirements,
        { assigned_to_id: userId }
      );

      if (result.success) {
        toast({
          title: "Assignment updated",
          description: `Assigned ${result.stats.updated + result.stats.created} requirements`,
        });

        // Clear selections after successful update
        setSelectedRequirements([]);
      } else {
        throw new Error(result.error?.message || "Failed to update assignments");
      }
    } catch (error) {
      console.error("Error updating assignments:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update assignments",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const updateComplianceStatus = async (requirementId: string, status: string) => {
    // Find the requirement
    const reqWithComp = requirements.find(r => r.requirement.id === requirementId);
    if (!reqWithComp) return;

    try {
      const result = await saveComplianceRow({
        id: reqWithComp.compliance?.id,
        project_id: projectId,
        requirement_id: requirementId,
        compliance_status: status as any,
        response_text: reqWithComp.compliance?.response_text,
        assigned_to_id: reqWithComp.compliance?.assigned_to_id,
        compliance_strategy: reqWithComp.compliance?.compliance_strategy as any,
        evidence_text: reqWithComp.compliance?.evidence_text,
        proposal_section_reference: reqWithComp.compliance?.proposal_section_reference,
      });

      if (!result.success) {
        throw new Error(result.error?.message || "Failed to update status");
      }

      toast({
        title: "Status updated",
        description: `Updated requirement status`,
      });
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update status",
        variant: "destructive",
      });
    }
  };

  // Status badge color and icon
  const getStatusBadge = (compliance: RequirementWithCompliance['compliance']) => {
    if (!compliance) {
      return (
        <div className="flex items-center gap-1.5 text-gray-500">
          <Clock className="h-4 w-4" />
          <span>Not Started</span>
        </div>
      );
    }

    switch (compliance.compliance_status) {
      case 'compliant':
        return (
          <div className="flex items-center gap-1.5 text-green-600">
            <Check className="h-4 w-4" />
            <span>Compliant</span>
          </div>
        );
      case 'partially_compliant':
        return (
          <div className="flex items-center gap-1.5 text-blue-600">
            <CheckCircle2 className="h-4 w-4" />
            <span>Partially Compliant</span>
          </div>
        );
      case 'in_progress':
        return (
          <div className="flex items-center gap-1.5 text-amber-600">
            <Clock className="h-4 w-4" />
            <span>In Progress</span>
          </div>
        );
      case 'non_compliant':
        return (
          <div className="flex items-center gap-1.5 text-red-600">
            <X className="h-4 w-4" />
            <span>Non-Compliant</span>
          </div>
        );
      case 'not_applicable':
        return (
          <div className="flex items-center gap-1.5 text-gray-500">
            <X className="h-4 w-4" />
            <span>Not Applicable</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-1.5 text-gray-500">
            <Clock className="h-4 w-4" />
            <span>Not Started</span>
          </div>
        );
    }
  };

  // Importance badge color
  const getImportanceBadge = (importance?: string) => {
    switch (importance) {
      case 'critical':
        return <span className="px-2 py-0.5 bg-red-100 text-red-800 text-xs rounded-full">Critical</span>;
      case 'high':
        return <span className="px-2 py-0.5 bg-orange-100 text-orange-800 text-xs rounded-full">High</span>;
      case 'medium':
        return <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">Medium</span>;
      case 'low':
        return <span className="px-2 py-0.5 bg-gray-100 text-gray-800 text-xs rounded-full">Low</span>;
      default:
        return null;
    }
  };

  // Get assigned user
  const getAssignedUser = (assignedToId?: string) => {
    if (!assignedToId) return null;

    const member = requirements[0]?.team_members?.find(m => m.id === assignedToId);
    if (!member) return null;

    return (
      <div className="flex items-center gap-1.5">
        <div className="w-4 h-4 rounded-full bg-gray-200 flex items-center justify-center text-[10px]">
          {member.full_name.charAt(0)}
        </div>
        <span className="text-sm">{member.full_name}</span>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-center">
          <CardTitle>Compliance Matrix</CardTitle>
          <div className="flex gap-2">
            {selectedRequirements.length > 0 ? (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-1" disabled={isUpdating}>
                      <Clock className="h-3.5 w-3.5" />
                      <span>Set Status</span>
                      <ChevronDown className="h-3 w-3 opacity-50" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Update Status</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleBulkStatusUpdate('in_progress')}>
                      <Clock className="mr-2 h-4 w-4 text-amber-500" />
                      <span>In Progress</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkStatusUpdate('compliant')}>
                      <Check className="mr-2 h-4 w-4 text-green-500" />
                      <span>Compliant</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkStatusUpdate('partially_compliant')}>
                      <CheckCircle2 className="mr-2 h-4 w-4 text-blue-500" />
                      <span>Partially Compliant</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkStatusUpdate('non_compliant')}>
                      <X className="mr-2 h-4 w-4 text-red-500" />
                      <span>Non-Compliant</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBulkStatusUpdate('not_applicable')}>
                      <X className="mr-2 h-4 w-4 text-gray-500" />
                      <span>Not Applicable</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {requirements[0]?.team_members?.length > 0 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="gap-1" disabled={isUpdating}>
                        <User className="h-3.5 w-3.5" />
                        <span>Assign</span>
                        <ChevronDown className="h-3 w-3 opacity-50" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Assign To</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {requirements[0].team_members.map(member => (
                        <DropdownMenuItem
                          key={member.id}
                          onClick={() => handleBulkAssignment(member.id)}
                        >
                          <div className="w-4 h-4 rounded-full bg-gray-200 flex items-center justify-center text-[10px] mr-2">
                            {member.full_name.charAt(0)}
                          </div>
                          <span>{member.full_name}</span>
                        </DropdownMenuItem>
                      ))}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => handleBulkAssignment('')}>
                        <X className="mr-2 h-4 w-4" />
                        <span>Unassign</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1">
                    <Filter className="h-3.5 w-3.5" />
                    <span>Filter</span>
                    <ChevronDown className="h-3 w-3 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Filter By Category</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className={activeFilter === null ? "bg-accent" : ""}
                    onClick={() => setActiveFilter(null)}
                  >
                    All Categories
                  </DropdownMenuItem>
                  {categories.map(category => (
                    <DropdownMenuItem
                      key={category}
                      className={activeFilter === category ? "bg-accent" : ""}
                      onClick={() => setActiveFilter(category)}
                    >
                      {category}
                    </DropdownMenuItem>
                  ))}

                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Filter By Importance</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className={importanceFilter === null ? "bg-accent" : ""}
                    onClick={() => setImportanceFilter(null)}
                  >
                    All Priorities
                  </DropdownMenuItem>
                  {['critical', 'high', 'medium', 'low'].map(importance => (
                    <DropdownMenuItem
                      key={importance}
                      className={importanceFilter === importance ? "bg-accent" : ""}
                      onClick={() => setImportanceFilter(importance)}
                    >
                      {importance.charAt(0).toUpperCase() + importance.slice(1)}
                    </DropdownMenuItem>
                  ))}

                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Filter By Status</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className={statusFilter === null ? "bg-accent" : ""}
                    onClick={() => setStatusFilter(null)}
                  >
                    All Statuses
                  </DropdownMenuItem>
                  {['not_started', 'in_progress', 'compliant', 'partially_compliant', 'non_compliant', 'not_applicable'].map(status => (
                    <DropdownMenuItem
                      key={status}
                      className={statusFilter === status ? "bg-accent" : ""}
                      onClick={() => setStatusFilter(status)}
                    >
                      {status.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {filteredRequirements.length === 0 ? (
          <div className="text-center py-12 border rounded-md bg-gray-50">
            <p className="text-muted-foreground">
              {requirements.length === 0
                ? "No requirements found for this project. Process an RFP document to extract requirements."
                : "No requirements match the current filters."}
            </p>
          </div>
        ) : (
          <div className="border rounded-md overflow-hidden">
            <div className="grid grid-cols-12 gap-2 py-2 px-3 bg-muted font-medium text-sm">
              <div className="col-span-1 flex items-center">
                <input
                  type="checkbox"
                  checked={selectedRequirements.length === filteredRequirements.length && filteredRequirements.length > 0}
                  onChange={handleSelectAllToggle}
                  className="rounded border-gray-300"
                />
              </div>
              <div className="col-span-2">ID</div>
              <div className="col-span-4">Requirement</div>
              <div className="col-span-1">Priority</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-2">Assigned To</div>
            </div>

            {filteredRequirements.map(({ requirement, compliance }) => (
              <div
                key={requirement.id}
                className="grid grid-cols-12 gap-2 py-3 px-3 border-t hover:bg-gray-50"
              >
                <div className="col-span-1 flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedRequirements.includes(requirement.id)}
                    onChange={() => handleRequirementSelect(requirement.id)}
                    className="rounded border-gray-300"
                  />
                </div>
                <div className="col-span-2 font-mono text-sm">
                  {requirement.requirement_code || '-'}
                </div>
                <div className="col-span-4 text-sm">
                  {requirement.requirement_text}
                </div>
                <div className="col-span-1">
                  {getImportanceBadge(requirement.importance)}
                </div>
                <div className="col-span-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger className="w-full flex">
                      {getStatusBadge(compliance)}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuItem onClick={() => updateComplianceStatus(requirement.id, 'in_progress')}>
                        <Clock className="mr-2 h-4 w-4 text-amber-500" />
                        <span>In Progress</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => updateComplianceStatus(requirement.id, 'compliant')}>
                        <Check className="mr-2 h-4 w-4 text-green-500" />
                        <span>Compliant</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => updateComplianceStatus(requirement.id, 'partially_compliant')}>
                        <CheckCircle2 className="mr-2 h-4 w-4 text-blue-500" />
                        <span>Partially Compliant</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => updateComplianceStatus(requirement.id, 'non_compliant')}>
                        <X className="mr-2 h-4 w-4 text-red-500" />
                        <span>Non-Compliant</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => updateComplianceStatus(requirement.id, 'not_applicable')}>
                        <X className="mr-2 h-4 w-4 text-gray-500" />
                        <span>Not Applicable</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="col-span-2 text-sm">
                  {getAssignedUser(compliance?.assigned_to_id)}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Stats Row */}
        <div className="mt-4 flex justify-between items-center text-sm">
          <div>
            {selectedRequirements.length > 0 ? (
              <span>{selectedRequirements.length} requirement{selectedRequirements.length !== 1 ? 's' : ''} selected</span>
            ) : (
              <span>Showing {filteredRequirements.length} of {requirements.length} requirement{requirements.length !== 1 ? 's' : ''}</span>
            )}
          </div>

          <div className="flex gap-4">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span>Compliant: {requirements.filter(r => r.compliance?.compliance_status === 'compliant').length}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span>Partially: {requirements.filter(r => r.compliance?.compliance_status === 'partially_compliant').length}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-amber-500"></div>
              <span>In Progress: {requirements.filter(r => r.compliance?.compliance_status === 'in_progress').length}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span>Non-Compliant: {requirements.filter(r => r.compliance?.compliance_status === 'non_compliant').length}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
