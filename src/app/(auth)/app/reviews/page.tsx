import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, Check, X, Clock } from "lucide-react";

export default function ReviewsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reviews</h1>
        <p className="text-muted-foreground">
          Review and provide feedback on draft responses
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Pending Reviews</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-bold">6</CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reviewed This Week</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-bold">12</CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Average Time to Review</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-bold">1.2 days</CardContent>
        </Card>
      </div>

      <div className="grid gap-6">
        <h2 className="text-xl font-semibold mt-6">Assigned to You</h2>
        {[
          {
            id: 1,
            title: "Team Composition and Experience",
            project: "Department of Energy Solar Initiative",
            author: "Sarah Johnson",
            submitted: "Today, 11:45 AM",
            dueBy: "Apr 26, 2026",
            status: "pending",
          },
          {
            id: 2,
            title: "Security Compliance Approach",
            project: "City of Chicago IT Infrastructure",
            author: "Michael Chen",
            submitted: "Apr 20, 2026",
            dueBy: "Apr 25, 2026",
            status: "pending",
          },
          {
            id: 3,
            title: "Cost Structure and Budget Justification",
            project: "Financial Services Security Audit",
            author: "David Williams",
            submitted: "Apr 18, 2026",
            dueBy: "Apr 24, 2026",
            status: "pending",
          },
        ].map((review) => (
          <Card key={review.id}>
            <CardHeader className="p-4 pb-0">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{review.title}</CardTitle>
                  <p className="text-sm text-muted-foreground">{review.project}</p>
                </div>
                <div className="flex items-center text-sm">
                  {review.status === "pending" && (
                    <span className="inline-flex items-center bg-yellow-100 text-yellow-800 rounded-full px-2.5 py-0.5 text-xs">
                      <Clock className="mr-1 h-3 w-3" />
                      Pending Review
                    </span>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="flex justify-between items-center">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Author</p>
                    <p className="font-medium">{review.author}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Submitted</p>
                    <p className="font-medium">{review.submitted}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Due By</p>
                    <p className="font-medium">{review.dueBy}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm">
                    <MessageSquare className="mr-1 h-4 w-4" />
                    Review
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        <h2 className="text-xl font-semibold mt-6">Recently Reviewed</h2>
        {[
          {
            id: 4,
            title: "Technical Approach and Methodology",
            project: "Microsoft Azure Services",
            author: "Jennifer Lee",
            reviewedBy: "You",
            reviewedOn: "Apr 15, 2026",
            status: "approved",
          },
          {
            id: 5,
            title: "Past Performance References",
            project: "City of Chicago IT Infrastructure",
            author: "Robert Taylor",
            reviewedBy: "You",
            reviewedOn: "Apr 12, 2026",
            status: "rejected",
          },
        ].map((review) => (
          <Card key={review.id}>
            <CardHeader className="p-4 pb-0">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{review.title}</CardTitle>
                  <p className="text-sm text-muted-foreground">{review.project}</p>
                </div>
                <div className="flex items-center text-sm">
                  {review.status === "approved" && (
                    <span className="inline-flex items-center bg-green-100 text-green-800 rounded-full px-2.5 py-0.5 text-xs">
                      <Check className="mr-1 h-3 w-3" />
                      Approved
                    </span>
                  )}
                  {review.status === "rejected" && (
                    <span className="inline-flex items-center bg-red-100 text-red-800 rounded-full px-2.5 py-0.5 text-xs">
                      <X className="mr-1 h-3 w-3" />
                      Changes Requested
                    </span>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="flex justify-between items-center">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Author</p>
                    <p className="font-medium">{review.author}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Reviewed By</p>
                    <p className="font-medium">{review.reviewedBy}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Reviewed On</p>
                    <p className="font-medium">{review.reviewedOn}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">
                    <MessageSquare className="mr-1 h-4 w-4" />
                    View
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
