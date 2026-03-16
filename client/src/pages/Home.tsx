import { useEffect, useRef, useState, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import VideoCard from "@/components/VideoCard";
import { Loader2 } from "lucide-react";

export default function Home() {
  const [offset, setOffset] = useState(0);
  const [videos, setVideos] = useState<any[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const observerTarget = useRef<HTMLDivElement>(null);

  const { data: feedData, isLoading, isFetching } = trpc.video.feed.useQuery(
    { limit: 10, offset },
    { enabled: true }
  );

  // Update videos when feed data changes
  useEffect(() => {
    if (feedData) {
      setVideos(prev => offset === 0 ? feedData : [...prev, ...feedData]);
      setHasMore(feedData.length === 10);
    }
  }, [feedData, offset]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !isFetching) {
          setOffset(prev => prev + 10);
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasMore, isFetching]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-screen overflow-y-auto smooth-scroll pb-20 md:pb-0">
      <div className="max-w-md mx-auto">
        {videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-screen gap-4">
            <p className="text-muted-foreground">No videos yet. Be the first to share!</p>
          </div>
        ) : (
          <>
            {videos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
            <div ref={observerTarget} className="h-10 flex items-center justify-center">
              {isFetching && offset > 0 && <Loader2 className="w-6 h-6 animate-spin text-primary" />}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
