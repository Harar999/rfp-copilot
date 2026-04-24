import { getProjects } from '@/app/api/actions/projects';
import { Button } from "@/components/ui/button";
import { ProjectCard } from "@/components/projects/project-card";
import Link from "next/link";
import { PlusCircle } from "lucide-react";

export default async function DashboardPage() {
  // Fetch projects from the database
  const projects = await getProjects();

  // Split projects by status
  const activeProjects = projects.filter(p => p.status === 'active' || p.status === 'draft');
  const submittedProjects = projects.filter(p => p.status === 'submitted');
  const completedProjects = projects.filter(p => ['won', 'lost', 'cancelled', 'archived'].includes(p.status));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome to RFP Copilot. Manage your RFP responses and track progress.
          </p>
        </div>
        <Link href="/app/projects/new">
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" /> New Project
          </Button>
        </Link>
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center bg-muted/40 rounded-lg p-12 text-center">
          <h2 className="text-2xl font-semibold mb-2">No projects yet</h2>
          <p className="text-muted-foreground max-w-md mb-6">
            Create your first project to get started with RFP Copilot.
          </p>
          <Link href="/app/projects/new">
            <Button size="lg">
              <PlusCircle className="mr-2 h-4 w-4" /> Create Project
            </Button>
          </Link>
        </div>
      ) : (
        <>
          {/* Active Projects */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Active Projects</h2>
            {activeProjects.length === 0 ? (
              <p className="text-muted-foreground">No active projects</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            )}
          </section>

          {/* Submitted Projects */}
          {submittedProjects.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">Submitted Projects</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {submittedProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </section>
          )}

          {/* Completed/Archived Projects */}
          {completedProjects.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">Completed Projects</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {completedProjects.slice(0, 3).map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
              {completedProjects.length > 3 && (
                <div className="text-center mt-4">
                  <Link href="/app/projects?filter=completed">
                    <Button variant="outline">
                      View All Completed Projects ({completedProjects.length})
                    </Button>
                  </Link>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
