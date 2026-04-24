import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, Download, Search } from "lucide-react";

export default function RFPsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">RFPs</h1>
          <p className="text-muted-foreground">
            Manage and analyze request for proposals
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Search className="mr-2 h-4 w-4" /> Import RFP
          </Button>
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" /> New RFP
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        {[
          {
            id: 1,
            name: "Department of Energy Solar Initiative RFP",
            issuer: "US Department of Energy",
            releaseDate: "Apr 10, 2026",
            dueDate: "Jun 15, 2026",
            status: "Analyzing",
          },
          {
            id: 2,
            name: "City of Chicago IT Infrastructure RFP",
            issuer: "City of Chicago",
            releaseDate: "Apr 5, 2026",
            dueDate: "Jul 22, 2026",
            status: "Analyzed",
          },
          {
            id: 3,
            name: "Microsoft Azure Services RFP",
            issuer: "Microsoft Corporation",
            releaseDate: "Apr 1, 2026",
            dueDate: "Aug 10, 2026",
            status: "Not Analyzed",
          },
          {
            id: 4,
            name: "Financial Services Security Audit RFP",
            issuer: "Acme Financial Group",
            releaseDate: "Mar 15, 2026",
            dueDate: "Sep 5, 2026",
            status: "Not Analyzed",
          },
        ].map((rfp) => (
          <Card key={rfp.id} className="overflow-hidden">
            <CardHeader className="p-4 pb-0">
              <CardTitle className="flex items-start justify-between text-lg">
                <span>{rfp.name}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm mb-4">
                <div>
                  <p className="text-muted-foreground">Issuer</p>
                  <p className="font-medium">{rfp.issuer}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Release Date</p>
                  <p className="font-medium">{rfp.releaseDate}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Due Date</p>
                  <p className="font-medium">{rfp.dueDate}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <p className="font-medium">{rfp.status}</p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="outline">
                  <Download className="mr-2 h-4 w-4" /> Download
                </Button>
                <Button size="sm">View Details</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
