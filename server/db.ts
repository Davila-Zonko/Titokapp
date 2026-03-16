import { eq, desc, and, not, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, videos, likes, comments, follows, notifications, shares } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Video queries
export async function getVideoFeed(limit: number = 10, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      video: videos,
      user: {
        id: users.id,
        name: users.name,
        avatarUrl: users.avatarUrl,
      },
    })
    .from(videos)
    .innerJoin(users, eq(videos.userId, users.id))
    .orderBy(desc(videos.createdAt))
    .limit(limit)
    .offset(offset);

  return result;
}

export async function getUserVideos(userId: number, limit: number = 20, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(videos)
    .where(eq(videos.userId, userId))
    .orderBy(desc(videos.createdAt))
    .limit(limit)
    .offset(offset);

  return result;
}

export async function getVideoById(videoId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select({
      video: videos,
      user: {
        id: users.id,
        name: users.name,
        avatarUrl: users.avatarUrl,
      },
    })
    .from(videos)
    .innerJoin(users, eq(videos.userId, users.id))
    .where(eq(videos.id, videoId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function createVideo(data: {
  userId: number;
  title?: string;
  caption?: string;
  videoUrl: string;
  videoKey: string;
  thumbnailUrl?: string;
  duration?: number;
  width?: number;
  height?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(videos).values(data);
  return result;
}

// Like queries
export async function getUserLike(userId: number, videoId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(likes)
    .where(and(eq(likes.userId, userId), eq(likes.videoId, videoId)))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function createLike(userId: number, videoId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if already liked
  const existing = await getUserLike(userId, videoId);
  if (existing) return existing;

  // Create like and increment video like count
  await db.insert(likes).values({ userId, videoId });
  await db.update(videos).set({ likeCount: sql`likeCount + 1` }).where(eq(videos.id, videoId));

  // Create notification
  const video = await getVideoById(videoId);
  if (video && video.user.id !== userId) {
    await db.insert(notifications).values({
      userId: video.user.id,
      actorId: userId,
      type: "like",
      videoId,
    });
  }

  return { userId, videoId };
}

export async function removeLike(userId: number, videoId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(likes).where(and(eq(likes.userId, userId), eq(likes.videoId, videoId)));
  await db.update(videos).set({ likeCount: sql`GREATEST(likeCount - 1, 0)` }).where(eq(videos.id, videoId));

  return true;
}

// Comment queries
export async function getVideoComments(videoId: number, limit: number = 20, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      comment: comments,
      user: {
        id: users.id,
        name: users.name,
        avatarUrl: users.avatarUrl,
      },
    })
    .from(comments)
    .innerJoin(users, eq(comments.userId, users.id))
    .where(eq(comments.videoId, videoId))
    .orderBy(desc(comments.createdAt))
    .limit(limit)
    .offset(offset);

  return result;
}

export async function createComment(userId: number, videoId: number, content: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(comments).values({ userId, videoId, content });

  // Increment comment count
  await db.update(videos).set({ commentCount: sql`commentCount + 1` }).where(eq(videos.id, videoId));

  // Create notification
  const video = await getVideoById(videoId);
  if (video && video.user.id !== userId) {
    await db.insert(notifications).values({
      userId: video.user.id,
      actorId: userId,
      type: "comment",
      videoId,
    });
  }

  return { userId, videoId, content };
}

// Follow queries
export async function isFollowing(followerId: number, followingId: number) {
  const db = await getDb();
  if (!db) return false;

  const result = await db
    .select()
    .from(follows)
    .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)))
    .limit(1);

  return result.length > 0;
}

export async function createFollow(followerId: number, followingId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if already following
  const existing = await isFollowing(followerId, followingId);
  if (existing) return existing;

  // Create follow relationship
  await db.insert(follows).values({ followerId, followingId });

  // Update follower/following counts
  await db.update(users).set({ followingCount: sql`followingCount + 1` }).where(eq(users.id, followerId));
  await db.update(users).set({ followerCount: sql`followerCount + 1` }).where(eq(users.id, followingId));

  // Create notification
  await db.insert(notifications).values({
    userId: followingId,
    actorId: followerId,
    type: "follow",
  });

  return true;
}

export async function removeFollow(followerId: number, followingId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(follows).where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));

  // Update follower/following counts
  await db.update(users).set({ followingCount: sql`GREATEST(followingCount - 1, 0)` }).where(eq(users.id, followerId));
  await db.update(users).set({ followerCount: sql`GREATEST(followerCount - 1, 0)` }).where(eq(users.id, followingId));

  return true;
}

// Share queries
export async function createShare(userId: number, videoId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(shares).values({ userId, videoId });
  await db.update(videos).set({ shareCount: sql`shareCount + 1` }).where(eq(videos.id, videoId));

  return true;
}

// Notification queries
export async function getUserNotifications(userId: number, limit: number = 20, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      notification: notifications,
      actor: {
        id: users.id,
        name: users.name,
        avatarUrl: users.avatarUrl,
      },
    })
    .from(notifications)
    .innerJoin(users, eq(notifications.actorId, users.id))
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit)
    .offset(offset);

  return result;
}

export async function markNotificationAsRead(notificationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(notifications).set({ read: true }).where(eq(notifications.id, notificationId));
  return true;
}
