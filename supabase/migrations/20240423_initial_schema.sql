-- RFP Copilot - Initial Schema Migration (2024-04-23)
-- This migration creates all tables for the RFP Copilot MVP

-- Enable PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ORGANIZATIONS
-- Stores companies/teams using the platform
CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    logo_url TEXT,
    website TEXT,
    industry TEXT,
    size TEXT CHECK (size IN ('1-10', '11-50', '51-200', '201-1000', '1000+')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_organizations_slug ON organizations(slug);

-- ORGANIZATION MEMBERS
-- Users who are members of organizations
CREATE TABLE IF NOT EXISTS organization_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    auth_id TEXT NOT NULL UNIQUE, -- External auth system ID (e.g., Clerk)
    email TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'reviewer')),
    avatar_url TEXT,
    last_active_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_organization_members_org_id ON organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_organization_members_auth_id ON organization_members(auth_id);
CREATE INDEX IF NOT EXISTS idx_organization_members_email ON organization_members(email);

-- PROJECTS
-- RFP response projects
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    client_name TEXT NOT NULL,
    client_website TEXT,
    status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'submitted', 'won', 'lost', 'cancelled', 'archived')),
    opportunity_size NUMERIC(15, 2),
    currency TEXT DEFAULT 'USD',
    due_date TIMESTAMPTZ,
    submission_date TIMESTAMPTZ,
    owner_id UUID REFERENCES organization_members(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_organization_id ON projects(organization_id);
CREATE INDEX IF NOT EXISTS idx_projects_owner_id ON projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);

-- RFP DOCUMENTS
-- The RFP documents uploaded for analysis
CREATE TABLE IF NOT EXISTS rfp_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    document_type TEXT CHECK (document_type IN ('rfp', 'rfq', 'rfi', 'addendum', 'q_and_a', 'other')),
    file_url TEXT NOT NULL,
    file_type TEXT,
    file_size_bytes INTEGER,
    page_count INTEGER,
    is_processed BOOLEAN NOT NULL DEFAULT FALSE,
    processing_status TEXT CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
    processing_error TEXT,
    uploader_id UUID REFERENCES organization_members(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rfp_documents_project_id ON rfp_documents(project_id);
CREATE INDEX IF NOT EXISTS idx_rfp_documents_is_processed ON rfp_documents(is_processed);

-- RFP SECTIONS
-- Sections extracted from RFP documents
CREATE TABLE IF NOT EXISTS rfp_sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rfp_document_id UUID NOT NULL REFERENCES rfp_documents(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    page_number INTEGER,
    page_range TEXT, -- e.g., "10-15"
    section_number TEXT, -- e.g., "3.2.1"
    parent_section_id UUID REFERENCES rfp_sections(id) ON DELETE CASCADE,
    importance TEXT CHECK (importance IN ('low', 'medium', 'high', 'critical')),
    extraction_confidence NUMERIC(5, 2), -- 0-100%
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rfp_sections_document_id ON rfp_sections(rfp_document_id);
CREATE INDEX IF NOT EXISTS idx_rfp_sections_project_id ON rfp_sections(project_id);
CREATE INDEX IF NOT EXISTS idx_rfp_sections_parent_id ON rfp_sections(parent_section_id);

-- REQUIREMENTS
-- Requirements extracted from RFP sections
CREATE TABLE IF NOT EXISTS requirements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    rfp_section_id UUID NOT NULL REFERENCES rfp_sections(id) ON DELETE CASCADE,
    requirement_text TEXT NOT NULL,
    requirement_code TEXT, -- e.g., "REQ-001"
    category TEXT,
    is_mandatory BOOLEAN DEFAULT TRUE,
    importance TEXT CHECK (importance IN ('low', 'medium', 'high', 'critical')),
    extraction_confidence NUMERIC(5, 2), -- 0-100%
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_requirements_project_id ON requirements(project_id);
CREATE INDEX IF NOT EXISTS idx_requirements_rfp_section_id ON requirements(rfp_section_id);
CREATE INDEX IF NOT EXISTS idx_requirements_category ON requirements(category);
CREATE INDEX IF NOT EXISTS idx_requirements_is_mandatory ON requirements(is_mandatory);

-- COMPLIANCE MATRIX ROWS
-- Compliance status for each requirement
CREATE TABLE IF NOT EXISTS compliance_matrix_rows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    requirement_id UUID NOT NULL REFERENCES requirements(id) ON DELETE CASCADE,
    compliance_status TEXT NOT NULL CHECK (compliance_status IN ('not_started', 'in_progress', 'compliant', 'partially_compliant', 'non_compliant', 'not_applicable')),
    response_text TEXT,
    assigned_to_id UUID REFERENCES organization_members(id) ON DELETE SET NULL,
    compliance_strategy TEXT CHECK (compliance_strategy IN ('fully_compliant', 'future_compliant', 'alternative', 'partial_compliance')),
    evidence_text TEXT,
    proposal_section_reference TEXT, -- Reference to section in proposal
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(requirement_id, project_id)
);

CREATE INDEX IF NOT EXISTS idx_compliance_matrix_project_id ON compliance_matrix_rows(project_id);
CREATE INDEX IF NOT EXISTS idx_compliance_matrix_requirement_id ON compliance_matrix_rows(requirement_id);
CREATE INDEX IF NOT EXISTS idx_compliance_matrix_assigned_to ON compliance_matrix_rows(assigned_to_id);
CREATE INDEX IF NOT EXISTS idx_compliance_matrix_status ON compliance_matrix_rows(compliance_status);

-- PROPOSAL SECTIONS
-- Sections of the proposal document
CREATE TABLE IF NOT EXISTS proposal_sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT,
    section_number TEXT, -- e.g., "3.2.1"
    parent_section_id UUID REFERENCES proposal_sections(id) ON DELETE CASCADE,
    status TEXT CHECK (status IN ('draft', 'review', 'approved', 'final')),
    version INTEGER DEFAULT 1,
    author_id UUID REFERENCES organization_members(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_proposal_sections_project_id ON proposal_sections(project_id);
CREATE INDEX IF NOT EXISTS idx_proposal_sections_parent_id ON proposal_sections(parent_section_id);
CREATE INDEX IF NOT EXISTS idx_proposal_sections_status ON proposal_sections(status);
CREATE INDEX IF NOT EXISTS idx_proposal_sections_author_id ON proposal_sections(author_id);

-- EVALUATIONS
-- Evaluations/reviews of proposal sections
CREATE TABLE IF NOT EXISTS evaluations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    proposal_section_id UUID NOT NULL REFERENCES proposal_sections(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES organization_members(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('pending', 'in_progress', 'completed')),
    score INTEGER CHECK (score >= 1 AND score <= 10),
    feedback TEXT,
    is_approved BOOLEAN,
    review_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_evaluations_proposal_section_id ON evaluations(proposal_section_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_reviewer_id ON evaluations(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_status ON evaluations(status);

-- ARTIFACTS
-- Additional files/attachments
CREATE TABLE IF NOT EXISTS artifacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    file_url TEXT NOT NULL,
    file_type TEXT,
    file_size_bytes INTEGER,
    type TEXT NOT NULL CHECK (type IN ('proposal_document', 'supporting_document', 'reference', 'image', 'other')),
    uploader_id UUID REFERENCES organization_members(id) ON DELETE SET NULL,
    proposal_section_id UUID REFERENCES proposal_sections(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_artifacts_project_id ON artifacts(project_id);
CREATE INDEX IF NOT EXISTS idx_artifacts_uploader_id ON artifacts(uploader_id);
CREATE INDEX IF NOT EXISTS idx_artifacts_proposal_section_id ON artifacts(proposal_section_id);
CREATE INDEX IF NOT EXISTS idx_artifacts_type ON artifacts(type);

-- Create trigger functions for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply the trigger to all tables with updated_at
DO $$
DECLARE
    t text;
BEGIN
    FOR t IN
        SELECT table_name
        FROM information_schema.columns
        WHERE column_name = 'updated_at'
        AND table_schema = 'public'
    LOOP
        EXECUTE format('
            DROP TRIGGER IF EXISTS set_updated_at ON %I;
            CREATE TRIGGER set_updated_at
            BEFORE UPDATE ON %I
            FOR EACH ROW
            EXECUTE FUNCTION update_updated_at_column();
        ', t, t);
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Row Level Security (RLS)
-- Enable RLS on all tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE rfp_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE rfp_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_matrix_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposal_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE artifacts ENABLE ROW LEVEL SECURITY;

-- Create policies for each table (these are basic examples and should be refined for production)
CREATE POLICY "Users can view their own organizations" ON organizations
    FOR SELECT USING (
        id IN (
            SELECT organization_id FROM organization_members
            WHERE auth_id = auth.uid()
        )
    );

CREATE POLICY "Users can view members in their organization" ON organization_members
    FOR SELECT USING (
        organization_id IN (
            SELECT organization_id FROM organization_members
            WHERE auth_id = auth.uid()
        )
    );

-- Example policy for projects
CREATE POLICY "Users can view projects in their organization" ON projects
    FOR SELECT USING (
        organization_id IN (
            SELECT organization_id FROM organization_members
            WHERE auth_id = auth.uid()
        )
    );

-- Add similar policies for other tables as needed
