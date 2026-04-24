# RFP Copilot

RFP Copilot is a comprehensive web application designed to streamline the process of responding to Requests for Proposals (RFPs). It helps teams extract requirements, generate proposal content, track compliance, and collaborate on proposal development.

![RFP Copilot Dashboard](https://ext.same-assets.com/ej2y4f3v/rfp-copilot-dashboard.png)

## Features

- **Document Analysis**: Upload and analyze RFP documents to automatically extract requirements and sections
- **Proposal Generation**: AI-powered proposal content generation based on extracted requirements
- **Compliance Tracking**: Track compliance status for each requirement
- **Collaborative Editing**: Real-time collaborative editing of proposal sections
- **Evaluation & Scoring**: Evaluate proposal sections against requirements
- **Document Export**: Export proposals in multiple formats (PDF, DOCX, Markdown)
- **Artifact Tracking**: Comprehensive tracking of all operations within the system

## Tech Stack

- **Frontend**: Next.js 15, React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Next.js Server Actions, Supabase
- **Authentication**: Clerk Auth
- **Database**: PostgreSQL (via Supabase)
- **Real-time**: Supabase Realtime
- **AI Integration**: Ready for integration with LLM services

## Setup Instructions

### Prerequisites

- Node.js 18+ (20+ recommended)
- Bun 1.0.0+ (recommended over npm)
- Supabase account
- Clerk account for authentication

### Local Development

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/rfp-copilot.git
   cd rfp-copilot
   ```

2. Install dependencies:
   ```bash
   bun install
   ```

3. Create a `.env.local` file from the example:
   ```bash
   cp .env.example .env.local
   ```

4. Fill in the required environment variables in `.env.local` (see Environment Variables section below)

5. Start the development server:
   ```bash
   bun run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

### Environment Variables

The following environment variables are required:

```
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/app/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/app/dashboard

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Storage Configuration
NEXT_PUBLIC_RFP_DOCUMENTS_BUCKET=rfp-documents
NEXT_PUBLIC_PROPOSAL_ARTIFACTS_BUCKET=proposal-artifacts
NEXT_PUBLIC_ORGANIZATION_ASSETS_BUCKET=organization-assets

# Application Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_ENABLE_AI_FEATURES=true
```

### Database Setup

1. Create a new Supabase project

2. Navigate to the SQL Editor in your Supabase dashboard

3. Execute the SQL migrations in order:
   - First run `supabase/migrations/20240423_initial_schema.sql`
   - Then run `supabase/migrations/20240424_add_process_artifacts.sql`

4. Create the following storage buckets:
   - `rfp-documents`
   - `proposal-artifacts`
   - `organization-assets`

5. Set up bucket policies to restrict access to authenticated users

## Deployment

### Netlify Deployment

1. Add the project to Netlify:
   ```bash
   netlify init
   ```

2. Set up the environment variables in the Netlify dashboard

3. Deploy the application:
   ```bash
   netlify deploy --prod
   ```

### Custom Domain Setup

1. In the Netlify dashboard, navigate to your site and click on "Domain settings"
2. Add your custom domain and follow the DNS configuration instructions
3. Enable HTTPS for your custom domain

## MVP Scope

The current MVP implementation includes:

- Basic project and team management
- Document upload and analysis
- Requirement extraction and compliance tracking
- Proposal section generation and collaborative editing
- Export functionality with multiple formats
- Process artifact tracking for auditability
- Basic dashboard with metrics and visualizations

## Known Limitations

- **Document Parsing**: The current implementation uses mock data for document parsing. Integration with a real document analysis service is needed for production use.
- **AI Generation**: Proposal generation currently uses predefined templates instead of real AI. Integration with a production LLM service is needed.
- **Evaluation**: Evaluation is based on a simple algorithm rather than a sophisticated scoring system.
- **Concurrent Editing**: Real-time collaborative editing may have synchronization issues with many concurrent users.
- **Export Formatting**: PDF and DOCX exports have limited formatting options.
- **Security**: Additional security measures should be implemented for production deployment.
- **Performance**: Large documents and projects may experience performance issues.

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- [Clerk](https://clerk.dev/) for authentication
- [Supabase](https://supabase.io/) for database and storage
- [shadcn/ui](https://ui.shadcn.com/) for UI components
- [Next.js](https://nextjs.org/) for the framework
