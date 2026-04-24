'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface RfpSection {
  id: string;
  rfp_document_id: string;
  project_id: string;
  title: string;
  content: string;
  section_number?: string;
  parent_section_id?: string;
  importance?: string;
  extraction_confidence?: number;
  created_at: string;
  updated_at: string;
}

interface Requirement {
  id: string;
  project_id: string;
  rfp_section_id?: string;
  requirement_text: string;
  requirement_code?: string;
  category?: string;
  is_mandatory?: boolean;
  importance?: string;
  extraction_confidence?: number;
  created_at: string;
  updated_at: string;
}

interface SectionsViewProps {
  documentId: string;
  sections: RfpSection[];
  requirements: Requirement[];
}

export function SectionsView({ documentId, sections, requirements }: SectionsViewProps) {
  const [activeTab, setActiveTab] = useState('sections');

  // Sort sections by section number
  const sortedSections = [...sections].sort((a, b) => {
    if (!a.section_number) return 1;
    if (!b.section_number) return -1;

    const aParts = a.section_number.split('.').map(Number);
    const bParts = b.section_number.split('.').map(Number);

    for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
      const aVal = i < aParts.length ? aParts[i] : 0;
      const bVal = i < bParts.length ? bParts[i] : 0;

      if (aVal !== bVal) {
        return aVal - bVal;
      }
    }

    return 0;
  });

  // Group requirements by importance
  const groupedRequirements = {
    critical: requirements.filter(r => r.importance === 'critical'),
    high: requirements.filter(r => r.importance === 'high'),
    medium: requirements.filter(r => r.importance === 'medium'),
    low: requirements.filter(r => r.importance === 'low'),
  };

  // Get importance badge color
  const getImportanceBadgeColor = (importance?: string) => {
    switch (importance) {
      case 'critical': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-blue-100 text-blue-800';
      case 'low': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className="border">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">
          Parsed Document Content
        </CardTitle>
        <Tabs defaultValue="sections" onValueChange={setActiveTab} value={activeTab}>
          <TabsList className="grid grid-cols-2 w-[300px]">
            <TabsTrigger value="sections">Sections ({sections.length})</TabsTrigger>
            <TabsTrigger value="requirements">Requirements ({requirements.length})</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>

      <CardContent>
        <TabsContent value="sections" className="mt-0">
          {sortedSections.length === 0 ? (
            <div className="py-6 text-center text-muted-foreground">
              No sections have been parsed from this document.
            </div>
          ) : (
            <div className="space-y-4 max-h-[500px] overflow-auto pr-2">
              {sortedSections.map((section) => (
                <div key={section.id} className="border rounded-md p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-mono text-muted-foreground">
                      {section.section_number || ''}
                    </span>
                    <h3 className="font-medium">{section.title}</h3>
                  </div>
                  <div className="text-sm whitespace-pre-wrap">
                    {section.content}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="requirements" className="mt-0">
          {requirements.length === 0 ? (
            <div className="py-6 text-center text-muted-foreground">
              No requirements have been extracted from this document.
            </div>
          ) : (
            <div className="space-y-6 max-h-[500px] overflow-auto pr-2">
              {['critical', 'high', 'medium', 'low'].map((importance) => {
                const reqs = groupedRequirements[importance];
                if (reqs.length === 0) return null;

                return (
                  <div key={importance} className="space-y-2">
                    <h3 className="font-medium capitalize">{importance} Priority Requirements</h3>
                    <div className="space-y-2">
                      {reqs.map((req) => (
                        <div key={req.id} className="border rounded-md p-3">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-gray-100">
                              {req.requirement_code || ''}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${getImportanceBadgeColor(req.importance)}`}>
                              {req.importance || 'unknown'}
                            </span>
                          </div>
                          <div className="text-sm">
                            {req.requirement_text}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </CardContent>
    </Card>
  );
}
