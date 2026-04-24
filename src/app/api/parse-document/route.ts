import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs";
import { getRfpDocument } from "@/app/api/actions/rfp-documents";
import { parseRfpDocument } from "@/lib/parsing/rfp-parser";

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Get document ID from request
    const { documentId } = await request.json();

    if (!documentId) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      );
    }

    // Check if the document exists and the user has access
    try {
      const document = await getRfpDocument(documentId);

      // If already processed or processing, return appropriate status
      if (document.is_processed) {
        return NextResponse.json(
          { message: "Document already processed", documentId },
          { status: 200 }
        );
      }

      if (document.processing_status === 'processing') {
        return NextResponse.json(
          { message: "Document is already being processed", documentId },
          { status: 200 }
        );
      }

      // Update document status to "processing" before parsing
      // This is done inside the parseRfpDocument function

      // Start the parsing process
      // For real implementation, this could be a background job
      const parseResult = await parseRfpDocument(documentId, userId);

      if (!parseResult.success) {
        return NextResponse.json(
          { error: parseResult.error },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Document parsed successfully",
        documentId,
        stats: parseResult.stats
      });
    } catch (error) {
      console.error("Error fetching document:", error);
      return NextResponse.json(
        { error: "Document not found or you don't have access" },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error("Error parsing document:", error);
    return NextResponse.json(
      { error: "Error parsing document" },
      { status: 500 }
    );
  }
}
