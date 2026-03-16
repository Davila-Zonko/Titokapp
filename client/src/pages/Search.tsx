import { useState, useEffect } from "react";
import { Search as SearchIcon, User, Video } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

export default function Search() {
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState<"users" | "videos">("users");
  const [results, setResults] = useState<any[]>([]);
  const [, navigate] = useLocation();

  // Mock search results - in production, would call API
  useEffect(() => {
    if (query.trim().length === 0) {
      setResults([]);
      return;
    }

    // Simulate search delay
    const timer = setTimeout(() => {
      if (searchType === "users") {
        // Mock user results
        setResults([
          {
            id: 1,
            name: `User matching "${query}"`,
            avatarUrl: null,
            followerCount: Math.floor(Math.random() * 10000),
          },
        ]);
      } else {
        // Mock video results
        setResults([
          {
            id: 1,
            caption: `Video about ${query}`,
            likeCount: Math.floor(Math.random() * 1000),
            creator: { name: "Creator" },
          },
        ]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, searchType]);

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      {/* Search header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="relative mb-6">
            <SearchIcon className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search users and videos..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-10"
              autoFocus
            />
          </div>

          {/* Search type tabs */}
          <div className="flex gap-2">
            <Button
              variant={searchType === "users" ? "default" : "outline"}
              onClick={() => setSearchType("users")}
              className="gap-2"
            >
              <User className="w-4 h-4" />
              Users
            </Button>
            <Button
              variant={searchType === "videos" ? "default" : "outline"}
              onClick={() => setSearchType("videos")}
              className="gap-2"
            >
              <Video className="w-4 h-4" />
              Videos
            </Button>
          </div>
        </div>
      </div>

      {/* Search results */}
      <div className="max-w-2xl mx-auto px-4 py-8">
        {query.trim().length === 0 ? (
          <div className="text-center py-12">
            <SearchIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">Start typing to search</p>
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              No {searchType} found matching "{query}"
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {searchType === "users" ? (
              // User results
              results.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => navigate(`/profile/${user.id}`)}
                >
                  <div className="flex items-center gap-4">
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name}
                        className="w-12 h-12 rounded-full"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                        <User className="w-6 h-6 text-primary" />
                      </div>
                    )}
                    <div>
                      <p className="font-semibold">{user.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {user.followerCount} followers
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    View
                  </Button>
                </div>
              ))
            ) : (
              // Video results
              results.map((video) => (
                <div
                  key={video.id}
                  className="flex gap-4 p-4 rounded-lg border border-border hover:bg-muted/50 cursor-pointer transition-colors"
                >
                  <div className="w-24 h-24 rounded-lg bg-black flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold line-clamp-2">
                      {video.caption}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      by {video.creator.name}
                    </p>
                    <div className="flex gap-4 text-sm text-muted-foreground mt-2">
                      <span>❤️ {video.likeCount} likes</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
