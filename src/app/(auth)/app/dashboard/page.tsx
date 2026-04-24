import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Your RFP responses overview and recent activity
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Active RFPs</CardTitle>
            <CardDescription>You have 5 active RFPs in progress</CardDescription>
          </CardHeader>
          <CardContent className="text-3xl font-bold">5</CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Drafts</CardTitle>
            <CardDescription>Draft responses awaiting review</CardDescription>
          </CardHeader>
          <CardContent className="text-3xl font-bold">12</CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Reviews</CardTitle>
            <CardDescription>Responses requiring your review</CardDescription>
          </CardHeader>
          <CardContent className="text-3xl font-bold">3</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Your latest RFP work</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between border-b pb-4">
              <div>
                <p className="font-medium">Draft submitted for review</p>
                <p className="text-sm text-muted-foreground">Department of Energy Solar Initiative RFP</p>
              </div>
              <p className="text-sm text-muted-foreground">2h ago</p>
            </div>

            <div className="flex justify-between border-b pb-4">
              <div>
                <p className="font-medium">Compliance matrix updated</p>
                <p className="text-sm text-muted-foreground">City of Chicago IT Infrastructure RFP</p>
              </div>
              <p className="text-sm text-muted-foreground">Yesterday</p>
            </div>

            <div className="flex justify-between border-b pb-4">
              <div>
                <p className="font-medium">New RFP added to your projects</p>
                <p className="text-sm text-muted-foreground">Microsoft Azure Services RFP</p>
              </div>
              <p className="text-sm text-muted-foreground">2 days ago</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
