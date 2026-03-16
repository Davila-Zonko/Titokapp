import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Loader2, TrendingUp, Clock, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

type TrendingFilter = "24h" | "7d" | "all";

export default function Explore() {
  const [filter, setFilter] = useState<TrendingFilter>("24h");
  const [videos, setVideos] = useState<any[]>([]);

  // Fetch all videos and sort by engagement
  const { data: allVideos, isLoading } = trpc.video.feed.useQuery(
    { limit: 50, offset: 0 },
    { enabled: true }
  );

  useEffect(() => {
    if (allVideos) {
      // Sort by engagement score (likes + comments + shares)
      const sorted = [...allVideos].sort((a, b) => {
        const scoreA = (a.likeCount || 0) + (a.commentCount || 0) + (a.shareCount || 0);
        const scoreB = (b.likeCount || 0) + (b.commentCount || 0) + (b.shareCount || 0);
        return scoreB - scoreA;
      });
      setVideos(sorted);
    }
  }, [allVideos]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-6">
            <TrendingUp className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold">Explore</h1>
          </div>

          {/* Filter buttons */}
          <div className="flex gap-2">
            <Button
              variant={filter === "24h" ? "default" : "outline"}
              onClick={() => setFilter("24h")}
              className="gap-2"
            >
              <Clock className="w-4 h-4" />
              24 Hours
            </Button>
            <Button
              variant={filter === "7d" ? "default" : "outline"}
              onClick={() => setFilter("7d")}
              className="gap-2"
            >
              <Zap className="w-4 h-4" />
              This Week
            </Button>
            <Button
              variant={filter === "all" ? "default" : "outline"}
              onClick={() => setFilter("all")}
            >
              All Time
            </Button>
          </div>
        </div>
      </div>

      {/* Trending videos grid */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {videos.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No trending videos yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {videos.map((video, index) => {
              const engagementScore =
                (video.likeCount || 0) +
                (video.commentCount || 0) +
                (video.shareCount || 0);

              return (
                <div
                  key={video.id}
                  className="group relative rounded-lg overflow-hidden bg-black cursor-pointer hover:shadow-lg transition-shadow"
                >
                  {/* Rank badge */}
                  <div className="absolute top-2 left-2 z-10 bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center font-bold text-sm">
                    #{index + 1}
                  </div>

                  {/* Video thumbnail */}
                  <video
                    src={video.videoUrl}
                    poster={video.thumbnailUrl}
                    className="w-full h-40 object-cover group-hover:opacity-75 transition-opacity"
                  />

                  {/* Overlay with stats */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                    <p className="text-white text-xs font-semibold truncate">
                      {video.creator.name || "Creator"}
                    </p>
                    <div className="flex gap-2 text-white text-xs mt-2">
                      <span>❤️ {video.likeCount}</span>
                      <span>💬 {video.commentCount}</span>
                      <span>📤 {video.shareCount}</span>
                    </div>
                    <p className="text-primary text-xs font-bold mt-2">
                      Score: {engagementScore}
                    </p>
                  </div>

                  {/* Caption preview */}
                  {video.caption && (
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                      <p className="text-white text-xs line-clamp-2">
                        {video.caption}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
