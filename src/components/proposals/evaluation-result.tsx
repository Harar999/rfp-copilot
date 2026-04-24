'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { deleteEvaluation } from "@/app/api/actions/evaluations";
import { useRouter } from 'next/navigation';
import {
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
  FileCheck,
  Calendar,
  User,
  Trash2,
  Loader2
} from "lucide-react";
import { formatDateString } from "@/lib/utils";

interface EvaluationResultProps {
  evaluation: {
    id: string;
    score: number;
    feedback?: string;
    is_approved?: boolean;
    review_date: string;
    created_at: string;
    reviewer: {
      id: string;
      full_name: string;
      avatar_url?: string;
    };
    strengths?: string[];
    weaknesses?: string[];
    missing_requirements?: string[];
    improvement_suggestions?: string[];
  };
  currentUserId: string;
  onDeleted?: () => void;
  projectId: string;
  sectionId: string;
}

export function EvaluationResult({
  evaluation,
  currentUserId,
  onDeleted,
  projectId,
  sectionId
}: EvaluationResultProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = async () => {
    if (confirmDelete) {
      setIsDeleting(true);

      try {
        const result = await deleteEvaluation(evaluation.id);

        if (result.success) {
          toast({
            title: "Evaluation deleted",
            description: "The evaluation has been deleted",
          });

          if (onDeleted) {
            onDeleted();
          }

          // Refresh the page
          router.refresh();
        } else {
          throw new Error(result.error?.message || "Failed to delete evaluation");
        }
      } catch (error) {
        console.error("Error deleting evaluation:", error);
        toast({
          title: "Delete failed",
          description: error.message || "Failed to delete evaluation",
          variant: "destructive"
        });
      } finally {
        setIsDeleting(false);
        setConfirmDelete(false);
      }
    } else {
      setConfirmDelete(true);

      // Auto-reset after 5 seconds
      setTimeout(() => {
        setConfirmDelete(false);
      }, 5000);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 8) return "text-green-600";
    if (score >= 6) return "text-amber-600";
    return "text-red-600";
  };

  const getScoreLabel = (score) => {
    if (score >= 9) return "Excellent";
    if (score >= 8) return "Very Good";
    if (score >= 7) return "Good";
    if (score >= 6) return "Satisfactory";
    if (score >= 5) return "Needs Improvement";
    return "Poor";
  };

  const isCurrentUserReviewer = evaluation.reviewer.id === currentUserId;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary">
            <FileCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-medium">Proposal Evaluation</h3>
            <p className="text-sm text-muted-foreground">
              {evaluation.is_approved
                ? "Approved"
                : evaluation.score >= 5
                  ? "Needs improvement"
                  : "Not approved"}
            </p>
          </div>
        </div>

        <div className={`text-2xl font-bold ${getScoreColor(evaluation.score)}`}>
          {evaluation.score}/10
          <div className="text-xs font-normal text-muted-foreground text-right">
            {getScoreLabel(evaluation.score)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <span>Reviewed by {evaluation.reviewer.full_name}</span>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span>{formatDateString(evaluation.review_date || evaluation.created_at)}</span>
        </div>
      </div>

      {evaluation.feedback && (
        <div className="border rounded-md p-3 bg-muted/20">
          <p className="text-sm italic">{evaluation.feedback}</p>
        </div>
      )}

      {/* Strengths and Weaknesses */}
      {(evaluation.strengths?.length > 0 || evaluation.weaknesses?.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Strengths */}
          {evaluation.strengths?.length > 0 && (
            <div className="border rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <ThumbsUp className="h-4 w-4 text-green-500" />
                <h4 className="font-medium text-sm">Strengths</h4>
              </div>

              <ul className="space-y-1 text-sm list-disc pl-5">
                {evaluation.strengths.map((strength, index) => (
                  <li key={index}>{strength}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Weaknesses */}
          {evaluation.weaknesses?.length > 0 && (
            <div className="border rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <ThumbsDown className="h-4 w-4 text-red-500" />
                <h4 className="font-medium text-sm">Weaknesses</h4>
              </div>

              <ul className="space-y-1 text-sm list-disc pl-5">
                {evaluation.weaknesses.map((weakness, index) => (
                  <li key={index}>{weakness}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Missing Requirements */}
      {evaluation.missing_requirements?.length > 0 && (
        <div className="border rounded-lg p-3 bg-red-50">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-4 w-4 text-red-500" />
            <h4 className="font-medium text-sm">Missing Requirements</h4>
          </div>

          <p className="text-sm mb-2">
            {evaluation.missing_requirements.length} critical or high importance requirements not addressed
          </p>
        </div>
      )}

      {/* Improvement Suggestions */}
      {evaluation.improvement_suggestions?.length > 0 && (
        <div className="border rounded-lg p-3">
          <h4 className="font-medium text-sm mb-2">Suggested Improvements</h4>

          <ul className="space-y-1 text-sm list-disc pl-5">
            {evaluation.improvement_suggestions.map((suggestion, index) => (
              <li key={index}>{suggestion}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Delete button for user's own evaluations */}
      {isCurrentUserReviewer && (
        <div className="flex justify-end pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDelete}
            disabled={isDeleting}
            className={confirmDelete ? "bg-red-50 text-red-600 border-red-200" : ""}
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                Deleting...
              </>
            ) : confirmDelete ? (
              <>
                <Trash2 className="mr-2 h-3 w-3" />
                Confirm Delete
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-3 w-3" />
                Delete
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
