import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { User, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface CommentSectionProps {
  videoId: number;
  isOpen: boolean;
  onClose: () => void;
}

export default function CommentSection({ videoId, isOpen, onClose }: CommentSectionProps) {
  const { isAuthenticated } = useAuth();
  const [commentText, setCommentText] = useState("");
  const [comments, setComments] = useState<any[]>([]);

  const { data: commentsData } = trpc.comment.list.useQuery(
    { videoId, limit: 50 },
    { enabled: isOpen }
  );

  const createCommentMutation = trpc.comment.create.useMutation({
    onSuccess: () => {
      setCommentText("");
    },
  });

  useEffect(() => {
    if (commentsData) {
      setComments(commentsData);
    }
  }, [commentsData]);

  const handleSubmit = () => {
    if (!commentText.trim() || !isAuthenticated) return;
    createCommentMutation.mutate({ videoId, content: commentText });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center md:justify-center">
      <div className="bg-background w-full md:max-w-md md:rounded-2xl rounded-t-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="font-bold text-lg">Comments</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            ✕
          </button>
        </div>

        {/* Comments list */}
        <div className="flex-1 overflow-y-auto">
          {comments.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground">
              No comments yet. Be the first!
            </div>
          ) : (
            <div className="divide-y divide-border">
              {comments.map((comment) => (
                <div key={comment.id} className="p-4">
                  <div className="flex gap-3">
                    {comment.user.avatarUrl ? (
                      <img
                        src={comment.user.avatarUrl || ""}
                        alt={comment.user.name}
                        className="w-8 h-8 rounded-full flex-shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-primary" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{comment.user.name || "User"}</p>
                      <p className="text-sm text-foreground break-words">{comment.content}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(comment.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comment input */}
        {isAuthenticated && (
          <div className="p-4 border-t border-border">
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="Add a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") handleSubmit();
                }}
                maxLength={500}
              />
              <Button
                size="sm"
                onClick={handleSubmit}
                disabled={!commentText.trim() || createCommentMutation.isPending}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
