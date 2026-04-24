# RFP Copilot Supabase Setup Guide

This guide walks through the process of setting up Supabase for the RFP Copilot application.

## Prerequisites

- A Supabase account ([Sign up here](https://app.supabase.com))
- Basic understanding of PostgreSQL and SQL queries
- Access to the RFP Copilot codebase

## Step 1: Create a New Supabase Project

1. Log in to the [Supabase Dashboard](https://app.supabase.com)
2. Click "New Project"
3. Enter a name (e.g., "RFP Copilot")
4. Choose a strong database password (save this securely)
5. Select a region close to your users
6. Click "Create new project"

## Step 2: Run the Migration Script

1. Once your project is created, navigate to the "SQL Editor" in the left sidebar
2. Create a new query
3. Copy the contents of `supabase/migrations/20240423_initial_schema.sql` from this repository
4. Paste into the SQL Editor
5. Click "Run" to execute the migration script
6. Verify that all tables have been created by checking the "Table Editor" section

## Step 3: Configure Storage Buckets

1. Navigate to "Storage" in the left sidebar
2. Click "Create Bucket"
3. Create the following buckets:
   - `rfp-documents` - For RFP files
   - `proposal-artifacts` - For proposal-related files
   - `organization-assets` - For organization logos and other assets

For each bucket:
- Set "Public Bucket" to **OFF** (security best practice)
- Create appropriate security policies (example below)

Example storage policy for `rfp-documents`:

```sql
CREATE POLICY "Users can upload RFP documents for their organization"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'rfp-documents'
  AND (
    EXISTS (
      SELECT 1 FROM organization_members
      WHERE auth_id = auth.uid()
    )
  )
);

CREATE POLICY "Users can view RFP documents for their organization"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'rfp-documents'
  AND (
    EXISTS (
      SELECT 1
      FROM rfp_documents rd
      JOIN projects p ON rd.project_id = p.id
      JOIN organization_members om ON p.organization_id = om.organization_id
      WHERE
        storage.filename(name) = rd.file_url
        AND om.auth_id = auth.uid()
    )
  )
);
```

## Step 4: Set Up Authentication Integration

RFP Copilot uses Clerk for authentication, but we need to connect this to Supabase:

1. When a user signs up with Clerk, create a corresponding record in `organization_members`
2. The `auth_id` in `organization_members` should be the Clerk user ID
3. Use Supabase's Row Level Security (RLS) policies to restrict access based on organization membership

## Step 5: Get Your API Credentials

1. Go to "Project Settings" > "API" in the sidebar
2. You'll need:
   - **Project URL** (for `NEXT_PUBLIC_SUPABASE_URL`)
   - **anon/public** key (for `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - **service_role** key (for `SUPABASE_SERVICE_ROLE_KEY` - keep this secure!)

## Step 6: Configure Environment Variables

1. In your RFP Copilot project, copy `.env.example` to `.env.local`
2. Add your Supabase credentials:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

## Database Schema Overview

The RFP Copilot database consists of these primary tables:

- **organizations** - Companies/teams using the platform
- **organization_members** - Users with access to organizations
- **projects** - RFP response projects
- **rfp_documents** - The RFP documents uploaded for analysis
- **rfp_sections** - Sections extracted from RFP documents
- **requirements** - Requirements extracted from RFP sections
- **compliance_matrix_rows** - Compliance status for each requirement
- **proposal_sections** - Sections of the proposal document
- **evaluations** - Evaluations/reviews of proposal sections
- **artifacts** - Additional files/attachments

See `supabase/migrations/20240423_initial_schema.sql` for complete table definitions and relationships.

## Working with TypeScript Types

The application includes TypeScript types that match the database schema:

```typescript
import { supabase } from '@/lib/supabase/client';
import type { Project, RfpDocument } from '@/types/supabase';

// Example: Fetch projects for the current user's organization
async function getProjects(organizationId: string) {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('organization_id', organizationId);

  if (error) {
    console.error('Error fetching projects:', error);
    return [];
  }

  return data as Project[];
}
```

## Migrations and Schema Updates

When updating the schema:

1. Create a new migration file in `supabase/migrations/` with an incremental date prefix
2. Update the TypeScript types in `src/types/supabase.ts` to match the schema changes
3. Run the migration in the Supabase SQL Editor

## Troubleshooting

- **RLS Policy Issues**: Check "Auth" > "Policies" to ensure policies are correctly defined
- **Database Errors**: Review logs in "Database" > "Logs"
- **Storage Access Problems**: Verify storage bucket policies are correctly set up
- **Type Errors**: Ensure TypeScript types match the actual database schema

## Additional Resources

- [Supabase Documentation](https://supabase.io/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Row Level Security (RLS) Guide](https://supabase.com/docs/guides/auth/row-level-security)
