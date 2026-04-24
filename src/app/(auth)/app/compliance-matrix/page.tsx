import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, AlertTriangle, Clock } from "lucide-react";

export default function ComplianceMatrixPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Compliance Matrix</h1>
          <p className="text-muted-foreground">
            Track and ensure compliance with RFP requirements
          </p>
        </div>
        <div className="flex gap-2">
          <Button>Export Matrix</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="p-4 pb-0">
          <div className="flex items-center justify-between">
            <CardTitle>Department of Energy Solar Initiative</CardTitle>
            <div className="flex gap-4 text-sm">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                <span>Met: 24</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-yellow-500 mr-2"></div>
                <span>Pending: 8</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-red-500 mr-2"></div>
                <span>At Risk: 3</span>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          <div className="border rounded-md">
            <div className="grid grid-cols-12 gap-4 p-3 bg-muted font-medium text-sm">
              <div className="col-span-1">ID</div>
              <div className="col-span-7">Requirement</div>
              <div className="col-span-2">Section</div>
              <div className="col-span-2">Status</div>
            </div>

            {[
              {
                id: "R-001",
                requirement: "Provide detailed experience with solar panel installation for government facilities",
                section: "Qualifications",
                status: "met",
              },
              {
                id: "R-002",
                requirement: "Include certified project management professionals on the team",
                section: "Team Composition",
                status: "met",
              },
              {
                id: "R-003",
                requirement: "Demonstrate experience with at least 3 similar projects in the past 5 years",
                section: "Experience",
                status: "met",
              },
              {
                id: "R-004",
                requirement: "Submit detailed maintenance plan for post-installation support",
                section: "Maintenance",
                status: "pending",
              },
              {
                id: "R-005",
                requirement: "Provide detailed cost breakdown including material, labor, and ongoing maintenance",
                section: "Pricing",
                status: "atrisk",
              },
              {
                id: "R-006",
                requirement: "Include detailed implementation timeline with milestones",
                section: "Timeline",
                status: "pending",
              },
              {
                id: "R-007",
                requirement: "Outline quality assurance processes and standards",
                section: "Quality",
                status: "met",
              },
            ].map((item) => (
              <div key={item.id} className="grid grid-cols-12 gap-4 p-3 border-t text-sm">
                <div className="col-span-1 font-mono">{item.id}</div>
                <div className="col-span-7">{item.requirement}</div>
                <div className="col-span-2">{item.section}</div>
                <div className="col-span-2">
                  {item.status === "met" && (
                    <div className="flex items-center">
                      <Check className="text-green-500 h-4 w-4 mr-1" />
                      <span>Met</span>
                    </div>
                  )}
                  {item.status === "pending" && (
                    <div className="flex items-center">
                      <Clock className="text-yellow-500 h-4 w-4 mr-1" />
                      <span>Pending</span>
                    </div>
                  )}
                  {item.status === "atrisk" && (
                    <div className="flex items-center">
                      <AlertTriangle className="text-red-500 h-4 w-4 mr-1" />
                      <span>At Risk</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
