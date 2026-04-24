import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, Edit, Send } from "lucide-react";

export default function DraftsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Drafts</h1>
          <p className="text-muted-foreground">
            Create and manage response drafts
          </p>
        </div>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" /> New Draft
        </Button>
      </div>

      <div className="grid gap-6">
        {[
          {
            id: 1,
            title: "Executive Summary - DOE Solar Initiative",
            project: "Department of Energy Solar Initiative",
            lastEdited: "Today, 2:30 PM",
            collaborators: 3,
            status: "In Progress",
          },
          {
            id: 2,
            title: "Team Composition and Experience",
            project: "Department of Energy Solar Initiative",
            lastEdited: "Today, 11:45 AM",
            collaborators: 2,
            status: "Ready for Review",
          },
          {
            id: 3,
            title: "Implementation Methodology",
            project: "Department of Energy Solar Initiative",
            lastEdited: "Yesterday, 4:15 PM",
            collaborators: 1,
            status: "In Progress",
          },
          {
            id: 4,
            title: "Security Compliance Approach",
            project: "City of Chicago IT Infrastructure",
            lastEdited: "Apr 20, 2026",
            collaborators: 4,
            status: "Ready for Review",
          },
          {
            id: 5,
            title: "Proposed Timeline and Milestones",
            project: "City of Chicago IT Infrastructure",
            lastEdited: "Apr 19, 2026",
            collaborators: 2,
            status: "In Progress",
          },
        ].map((draft) => (
          <Card key={draft.id}>
            <CardHeader className="p-4 pb-0">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{draft.title}</CardTitle>
                  <p className="text-sm text-muted-foreground">{draft.project}</p>
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                  <span>Last edited: {draft.lastEdited}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center text-sm">
                  <div className="mr-4">
                    <span className="text-muted-foreground mr-1">Collaborators:</span>
                    <span>{draft.collaborators}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground mr-1">Status:</span>
                    <span className={draft.status === "Ready for Review" ? "text-blue-500" : ""}>
                      {draft.status}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">
                    <Edit className="mr-1 h-4 w-4" />
                    Edit
                  </Button>
                  {draft.status === "Ready for Review" && (
                    <Button size="sm">
                      <Send className="mr-1 h-4 w-4" />
                      Submit
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
