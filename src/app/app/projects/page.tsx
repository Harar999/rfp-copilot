import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, FolderOpen } from "lucide-react";

export default function ProjectsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">
            Manage your RFP response projects
          </p>
        </div>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" /> New Project
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[
          {
            id: 1,
            name: "Department of Energy Solar Initiative",
            client: "US Department of Energy",
            dueDate: "Jun 15, 2026",
            status: "In Progress",
          },
          {
            id: 2,
            name: "City of Chicago IT Infrastructure",
            client: "City of Chicago",
            dueDate: "Jul 22, 2026",
            status: "In Progress",
          },
          {
            id: 3,
            name: "Microsoft Azure Services",
            client: "Microsoft Corporation",
            dueDate: "Aug 10, 2026",
            status: "Not Started",
          },
          {
            id: 4,
            name: "Financial Services Security Audit",
            client: "Acme Financial Group",
            dueDate: "Sep 5, 2026",
            status: "Not Started",
          },
          {
            id: 5,
            name: "Healthcare Data Management",
            client: "Memorial Hospital System",
            dueDate: "Oct 15, 2026",
            status: "Not Started",
          },
        ].map((project) => (
          <Card key={project.id} className="hover:border-primary/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-start justify-between">
                <span>{project.name}</span>
                <Button size="icon" variant="ghost" className="h-6 w-6">
                  <FolderOpen className="h-4 w-4" />
                </Button>
              </CardTitle>
              <CardDescription>{project.client}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between text-sm">
                <div>
                  <p className="text-muted-foreground">Due Date</p>
                  <p className="font-medium">{project.dueDate}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <p className="font-medium">{project.status}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
