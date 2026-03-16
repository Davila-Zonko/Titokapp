import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Loader2, User, Edit2 } from "lucide-react";

export default function Profile() {
  const [params, query] = useRoute("/profile/:userId");
  const { user: currentUser, isAuthenticated } = useAuth();
  const userId = query && "userId" in query ? parseInt(query.userId as string) : currentUser?.id;
  const isOwnProfile = userId === currentUser?.id;

  const { data: profile, isLoading } = trpc.user.getProfile.useQuery(
    { userId: userId || 0 },
    { enabled: !!userId }
  );

  const { data: videos, isLoading: videosLoading } = trpc.video.getUserVideos.useQuery(
    { userId: userId || 0, limit: 20 },
    { enabled: !!userId }
  );

  const { data: isFollowing } = trpc.follow.isFollowing.useQuery(
    { userId: userId || 0 },
    { enabled: !!userId && !isOwnProfile && isAuthenticated }
  );

  const followMutation = trpc.follow.create.useMutation();
  const unfollowMutation = trpc.follow.remove.useMutation();

  const handleFollow = () => {
    if (!userId) return;
    if (isFollowing) {
      unfollowMutation.mutate({ userId });
    } else {
      followMutation.mutate({ userId });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">User not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      {/* Profile header */}
      <div className="bg-gradient-to-br from-primary/10 to-secondary/10 px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-start justify-between gap-6">
            <div className="flex items-center gap-4">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl || ""}
                  alt={profile.name || "User"}
                  className="w-20 h-20 rounded-full border-4 border-primary"
                />
              ) : (
                <div className="w-20 h-20 rounded-full border-4 border-primary bg-primary/20 flex items-center justify-center">
                  <User className="w-10 h-10 text-primary" />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold">{profile.name || "User"}</h1>
                {profile.bio && <p className="text-muted-foreground mt-1">{profile.bio}</p>}
              </div>
            </div>

            {isOwnProfile ? (
              <Button variant="outline" size="sm" className="gap-2">
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </Button>
            ) : isAuthenticated ? (
              <Button
                onClick={handleFollow}
                variant={isFollowing ? "outline" : "default"}
                size="sm"
              >
                {isFollowing ? "Following" : "Follow"}
              </Button>
            ) : null}
          </div>

          {/* Stats */}
          <div className="flex gap-8 mt-6">
            <div className="text-center">
              <p className="text-2xl font-bold">{profile.videoCount}</p>
              <p className="text-sm text-muted-foreground">Videos</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{profile.followerCount}</p>
              <p className="text-sm text-muted-foreground">Followers</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{profile.followingCount}</p>
              <p className="text-sm text-muted-foreground">Following</p>
            </div>
          </div>
        </div>
      </div>

      {/* Videos grid */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h2 className="text-xl font-bold mb-6">Videos</h2>

        {videosLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : videos && videos.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {videos.map((video) => (
              <div
                key={video.id}
                className="relative group rounded-lg overflow-hidden bg-black cursor-pointer"
              >
                <video
                  src={video.videoUrl}
                  poster={video.thumbnailUrl || undefined}
                  className="w-full h-40 object-cover group-hover:opacity-75 transition-opacity"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="text-white text-center">
                      <p className="text-sm font-semibold">{video.likeCount} likes</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No videos yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
