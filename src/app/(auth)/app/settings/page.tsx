import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UserRound, Building, Bell, Lock, Database, CreditCard } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account settings and preferences
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center space-x-3">
              <UserRound className="h-5 w-5" />
              <CardTitle>Personal Information</CardTitle>
            </div>
            <CardDescription>
              Update your personal information and email settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid gap-1">
                <label className="text-sm font-medium">Name</label>
                <input
                  type="text"
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                  placeholder="Your name"
                  disabled
                />
              </div>
              <div className="grid gap-1">
                <label className="text-sm font-medium">Email Address</label>
                <input
                  type="email"
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                  placeholder="your@email.com"
                  disabled
                />
              </div>
              <div className="flex justify-end">
                <Button disabled>Update Profile</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center space-x-3">
              <Building className="h-5 w-5" />
              <CardTitle>Organization</CardTitle>
            </div>
            <CardDescription>
              Update your organization details and team members
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid gap-1">
                <label className="text-sm font-medium">Organization Name</label>
                <input
                  type="text"
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                  placeholder="Your organization"
                  disabled
                />
              </div>
              <div className="grid gap-1">
                <label className="text-sm font-medium">Industry</label>
                <input
                  type="text"
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                  placeholder="Your industry"
                  disabled
                />
              </div>
              <div className="flex justify-end">
                <Button disabled>Update Organization</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center space-x-3">
              <Bell className="h-5 w-5" />
              <CardTitle>Notifications</CardTitle>
            </div>
            <CardDescription>
              Configure how you receive notifications
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid gap-1.5">
                <label className="flex items-center gap-2">
                  <input type="checkbox" disabled checked />
                  <span className="text-sm font-medium">Email Notifications</span>
                </label>
                <p className="text-xs text-muted-foreground">
                  Receive email notifications for important updates
                </p>
              </div>
              <div className="grid gap-1.5">
                <label className="flex items-center gap-2">
                  <input type="checkbox" disabled checked />
                  <span className="text-sm font-medium">Review Assignments</span>
                </label>
                <p className="text-xs text-muted-foreground">
                  Get notified when you're assigned a review
                </p>
              </div>
              <div className="grid gap-1.5">
                <label className="flex items-center gap-2">
                  <input type="checkbox" disabled checked />
                  <span className="text-sm font-medium">RFP Deadlines</span>
                </label>
                <p className="text-xs text-muted-foreground">
                  Get reminders about approaching RFP deadlines
                </p>
              </div>
              <div className="flex justify-end">
                <Button disabled>Save Preferences</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center space-x-3">
              <Lock className="h-5 w-5" />
              <CardTitle>Security</CardTitle>
            </div>
            <CardDescription>
              Manage your password and security settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid gap-1">
                <label className="text-sm font-medium">Password</label>
                <input
                  type="password"
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                  placeholder="••••••••"
                  disabled
                />
              </div>
              <div className="grid gap-1.5">
                <label className="flex items-center gap-2">
                  <input type="checkbox" disabled />
                  <span className="text-sm font-medium">Two-Factor Authentication</span>
                </label>
                <p className="text-xs text-muted-foreground">
                  Add an additional layer of security to your account
                </p>
              </div>
              <div className="flex justify-end">
                <Button disabled>Update Security</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center space-x-3">
              <CreditCard className="h-5 w-5" />
              <CardTitle>Subscription</CardTitle>
            </div>
            <CardDescription>
              Manage your subscription and billing information
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="rounded-md bg-muted p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Pro Plan</h3>
                  <span className="text-sm bg-primary text-primary-foreground px-2 py-0.5 rounded">Active</span>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Your subscription renews on May 15, 2026
                </p>
                <div className="flex gap-3">
                  <Button variant="outline" disabled>Manage Subscription</Button>
                  <Button variant="outline" disabled>Billing History</Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center space-x-3">
              <Database className="h-5 w-5" />
              <CardTitle>API Integration</CardTitle>
            </div>
            <CardDescription>
              Manage API keys and external integrations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid gap-1">
                <label className="text-sm font-medium">API Key</label>
                <div className="flex">
                  <input
                    type="text"
                    className="flex-1 rounded-l-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value="••••••••••••••••••••••••"
                    disabled
                  />
                  <Button className="rounded-l-none" disabled>
                    Copy
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Your API key provides full access to your account. Never share it publicly.
                </p>
              </div>
              <div className="grid gap-1.5">
                <h3 className="text-sm font-medium">Integrations</h3>
                <div className="rounded-md border p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Supabase</p>
                      <p className="text-xs text-muted-foreground">
                        Database connection for your RFP data
                      </p>
                    </div>
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                      Connected
                    </span>
                  </div>
                </div>
                <div className="rounded-md border p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Clerk</p>
                      <p className="text-xs text-muted-foreground">
                        Authentication and user management
                      </p>
                    </div>
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                      Connected
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <Button disabled>Manage Integrations</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
