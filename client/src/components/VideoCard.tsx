import { useState, useRef, useEffect } from "react";
import { Heart, MessageCircle, Share2, User } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import CommentSection from "./CommentSection";

interface VideoCardProps {
  video: {
    id: number;
    title?: string;
    caption?: string;
    videoUrl: string;
    thumbnailUrl?: string;
    likeCount: number;
    commentCount: number;
    shareCount: number;
    viewCount: number;
    creator: {
      id: number;
      name?: string;
      avatarUrl?: string;
    };
  };
}

export default function VideoCard({ video }: VideoCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(video.likeCount);
  const [isCommentOpen, setIsCommentOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  // Check if liked
  const { data: liked } = trpc.like.isLiked.useQuery({ videoId: video.id });
  useEffect(() => {
    if (liked !== undefined) setIsLiked(liked);
  }, [liked]);

  // Like mutation
  const likeMutation = trpc.like.create.useMutation({
    onSuccess: () => {
      setIsLiked(true);
      setLikeCount(prev => prev + 1);
    },
  });

  const unlikeMutation = trpc.like.remove.useMutation({
    onSuccess: () => {
      setIsLiked(false);
      setLikeCount(prev => Math.max(0, prev - 1));
    },
  });

  // Auto-play on scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsPlaying(true);
            if (videoRef.current) {
              videoRef.current.play().catch(() => {});
            }
          } else {
            setIsPlaying(false);
            if (videoRef.current) {
              videoRef.current.pause();
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const handleLike = () => {
    if (!isAuthenticated) {
      navigate("/");
      return;
    }
    if (isLiked) {
      unlikeMutation.mutate({ videoId: video.id });
    } else {
      likeMutation.mutate({ videoId: video.id });
    }
  };

  const handleShare = () => {
    if (!isAuthenticated) {
      navigate("/");
      return;
    }
    // Share functionality
    if (navigator.share) {
      navigator.share({
        title: video.title || "Check out this video",
        text: video.caption,
        url: window.location.href,
      });
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen md:h-auto md:max-h-screen md:rounded-2xl overflow-hidden bg-black snap-start"
    >
      {/* Video */}
      <video
        ref={videoRef}
        src={video.videoUrl}
        poster={video.thumbnailUrl}
        className="w-full h-full object-cover"
        onClick={() => {
          if (videoRef.current) {
            if (videoRef.current.paused) {
              videoRef.current.play();
              setIsPlaying(true);
            } else {
              videoRef.current.pause();
              setIsPlaying(false);
            }
          }
        }}
        loop
      />

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

      {/* Creator info - top left */}
      <div className="absolute top-4 left-4 flex items-center gap-3 z-10">
        {video.creator.avatarUrl && (
          <img
            src={video.creator.avatarUrl}
            alt={video.creator.name}
            className="w-10 h-10 rounded-full border-2 border-white/50"
          />
        )}
        {!video.creator.avatarUrl && (
          <div className="w-10 h-10 rounded-full border-2 border-white/50 bg-primary/20 flex items-center justify-center">
            <User className="w-5 h-5 text-white" />
          </div>
        )}
        <div>
          <p className="text-white font-semibold text-sm">{video.creator.name || "Unknown"}</p>
        </div>
      </div>

      {/* Video metadata - bottom left */}
      <div className="absolute bottom-20 left-4 right-16 z-10">
        {video.caption && (
          <p className="text-white text-sm line-clamp-2 mb-2">{video.caption}</p>
        )}
        {video.title && (
          <p className="text-white/80 text-xs">{video.title}</p>
        )}
      </div>

      {/* Interaction buttons - right side */}
      <div className="absolute bottom-20 right-4 flex flex-col gap-4 z-10">
        {/* Like button */}
        <button
          onClick={handleLike}
          className="flex flex-col items-center gap-1 group"
        >
          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:bg-white/30 transition-colors">
            <Heart
              className={`w-6 h-6 ${isLiked ? "fill-red-500 text-red-500" : "text-white"}`}
            />
          </div>
          <span className="text-white text-xs font-semibold">{likeCount}</span>
        </button>

        {/* Comment button */}
        <button
          onClick={() => setIsCommentOpen(true)}
          className="flex flex-col items-center gap-1 group"
        >
          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:bg-white/30 transition-colors">
            <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-semibold">{video.commentCount}</span>
        </button>

        {/* Share button */}
        <button
          onClick={handleShare}
          className="flex flex-col items-center gap-1 group"
        >
          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:bg-white/30 transition-colors">
            <Share2 className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-semibold">{video.shareCount}</span>
        </button>
      </div>

      {/* Play/Pause indicator */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center z-5 pointer-events-none">
          <div className="w-16 h-16 rounded-full bg-white/30 backdrop-blur-sm flex items-center justify-center">
            <div className="w-0 h-0 border-l-8 border-l-white border-t-5 border-t-transparent border-b-5 border-b-transparent ml-1" />
          </div>
        </div>
      )}

      {/* Comment section modal */}
      <CommentSection
        videoId={video.id}
        isOpen={isCommentOpen}
        onClose={() => setIsCommentOpen(false)}
      />
    </div>
  );
}
