-- RFP Copilot Database Schema
-- This file contains the SQL statements to create the database schema for the RFP Copilot application.
-- Run this in the SQL editor in the Supabase dashboard.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create tables with proper relationships and constraints

-- Organizations
CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  industry TEXT NOT NULL,
  logo_url TEXT,
  website TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- User Profiles (extends Clerk user data)
CREATE TABLE IF NOT EXISTS user_profiles (
  id TEXT PRIMARY KEY, -- Maps to Clerk user ID
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'member', 'reviewer')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Projects
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  name TEXT NOT NULL,
  client TEXT NOT NULL,
  description TEXT,
  due_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('not_started', 'in_progress', 'completed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RFP Documents
CREATE TABLE IF NOT EXISTS rfps (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id),
  title TEXT NOT NULL,
  issuer TEXT NOT NULL,
  release_date TIMESTAMPTZ NOT NULL,
  due_date TIMESTAMPTZ NOT NULL,
  description TEXT,
  status TEXT NOT NULL CHECK (status IN ('not_analyzed', 'analyzing', 'analyzed')),
  document_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RFP Requirements
CREATE TABLE IF NOT EXISTS requirements (
  id TEXT PRIMARY KEY,
  rfp_id TEXT NOT NULL REFERENCES rfps(id),
  section TEXT NOT NULL,
  text TEXT NOT NULL,
  requirement_id TEXT NOT NULL, -- E.g., "R-001" from the RFP document
  importance TEXT NOT NULL CHECK (importance IN ('low', 'medium', 'high', 'critical')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Compliance Matrix Rows
CREATE TABLE IF NOT EXISTS compliance_items (
  id TEXT PRIMARY KEY,
  requirement_id TEXT NOT NULL REFERENCES requirements(id),
  project_id TEXT NOT NULL REFERENCES projects(id),
  response TEXT,
  status TEXT NOT NULL CHECK (status IN ('not_started', 'in_progress', 'met', 'pending', 'at_risk')),
  assigned_to TEXT REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Proposal Drafts
CREATE TABLE IF NOT EXISTS proposal_drafts (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  section TEXT NOT NULL,
  version INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'review_ready', 'in_review', 'approved', 'rejected')),
  author_id TEXT NOT NULL REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Reviews
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  draft_id TEXT NOT NULL REFERENCES proposal_drafts(id),
  reviewer_id TEXT NOT NULL REFERENCES user_profiles(id),
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed')),
  score INTEGER CHECK (score >= 1 AND score <= 10),
  comments TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_profiles_organization ON user_profiles(organization_id);
CREATE INDEX IF NOT EXISTS idx_projects_organization ON projects(organization_id);
CREATE INDEX IF NOT EXISTS idx_rfps_project ON rfps(project_id);
CREATE INDEX IF NOT EXISTS idx_requirements_rfp ON requirements(rfp_id);
CREATE INDEX IF NOT EXISTS idx_compliance_requirement ON compliance_items(requirement_id);
CREATE INDEX IF NOT EXISTS idx_compliance_project ON compliance_items(project_id);
CREATE INDEX IF NOT EXISTS idx_drafts_project ON proposal_drafts(project_id);
CREATE INDEX IF NOT EXISTS idx_drafts_author ON proposal_drafts(author_id);
CREATE INDEX IF NOT EXISTS idx_reviews_draft ON reviews(draft_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer ON reviews(reviewer_id);

-- Create RLS (Row Level Security) policies
-- This ensures data isolation between organizations

-- Enable RLS on all tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE rfps ENABLE ROW LEVEL SECURITY;
ALTER TABLE requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposal_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Create policies
-- Note: In a real implementation, you would replace 'authenticated' with appropriate role checks
-- and use auth.uid() to get the authenticated user's ID

-- Organizations - users can only access their own organization
CREATE POLICY "Users can view their own organization" ON organizations
  FOR SELECT USING (
    id IN (
      SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    )
  );

-- User Profiles - users can view profiles in their organization
CREATE POLICY "Users can view profiles in their organization" ON user_profiles
  FOR SELECT USING (
    organization_id IN (
      SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    )
  );

-- Projects - users can view projects in their organization
CREATE POLICY "Users can view projects in their organization" ON projects
  FOR SELECT USING (
    organization_id IN (
      SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    )
  );

-- RFPs - users can view RFPs for projects in their organization
CREATE POLICY "Users can view RFPs in their organization" ON rfps
  FOR SELECT USING (
    project_id IN (
      SELECT id FROM projects WHERE organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
      )
    )
  );

-- Requirements - users can view requirements for RFPs in their organization
CREATE POLICY "Users can view requirements in their organization" ON requirements
  FOR SELECT USING (
    rfp_id IN (
      SELECT id FROM rfps WHERE project_id IN (
        SELECT id FROM projects WHERE organization_id IN (
          SELECT organization_id FROM user_profiles WHERE id = auth.uid()
        )
      )
    )
  );

-- Compliance Items - users can view compliance items for projects in their organization
CREATE POLICY "Users can view compliance items in their organization" ON compliance_items
  FOR SELECT USING (
    project_id IN (
      SELECT id FROM projects WHERE organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
      )
    )
  );

-- Proposal Drafts - users can view drafts for projects in their organization
CREATE POLICY "Users can view drafts in their organization" ON proposal_drafts
  FOR SELECT USING (
    project_id IN (
      SELECT id FROM projects WHERE organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
      )
    )
  );

-- Reviews - users can view reviews for drafts in their organization
CREATE POLICY "Users can view reviews in their organization" ON reviews
  FOR SELECT USING (
    draft_id IN (
      SELECT id FROM proposal_drafts WHERE project_id IN (
        SELECT id FROM projects WHERE organization_id IN (
          SELECT organization_id FROM user_profiles WHERE id = auth.uid()
        )
      )
    )
  );

-- Add more policies for INSERT, UPDATE, DELETE as needed
-- These would include checks for appropriate permissions based on user role
