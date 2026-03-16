import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { storagePut } from "./storage";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Video procedures
  video: router({
    // Get infinite feed of videos
    feed: publicProcedure
      .input(z.object({
        limit: z.number().min(1).max(50).default(10),
        offset: z.number().min(0).default(0),
      }))
      .query(async ({ input }) => {
        const videos = await db.getVideoFeed(input.limit, input.offset);
        return videos.map(item => ({
          ...item.video,
          creator: item.user,
        }));
      }),

    // Get single video with details
    getById: publicProcedure
      .input(z.object({ videoId: z.number() }))
      .query(async ({ input }) => {
        const result = await db.getVideoById(input.videoId);
        if (!result) throw new TRPCError({ code: "NOT_FOUND" });
        return {
          ...result.video,
          creator: result.user,
        };
      }),

    // Upload video
    upload: protectedProcedure
      .input(z.object({
        title: z.string().optional(),
        caption: z.string().optional(),
        videoBase64: z.string(), // Base64 encoded video
        thumbnailBase64: z.string().optional(),
        duration: z.number().optional(),
        width: z.number().optional(),
        height: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          // Convert base64 to buffer
          const videoBuffer = Buffer.from(input.videoBase64, 'base64');
          const videoKey = `videos/${ctx.user.id}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.mp4`;
          
          const { url: videoUrl } = await storagePut(videoKey, videoBuffer, 'video/mp4');

          let thumbnailUrl: string | undefined;
          if (input.thumbnailBase64) {
            const thumbBuffer = Buffer.from(input.thumbnailBase64, 'base64');
            const thumbKey = `thumbnails/${ctx.user.id}/${Date.now()}.jpg`;
            const { url } = await storagePut(thumbKey, thumbBuffer, 'image/jpeg');
            thumbnailUrl = url;
          }

          const result = await db.createVideo({
            userId: ctx.user.id,
            title: input.title,
            caption: input.caption,
            videoUrl,
            videoKey,
            thumbnailUrl,
            duration: input.duration,
            width: input.width,
            height: input.height,
          });

          // Increment user video count
          const user = await db.getUserById(ctx.user.id);
          if (user) {
            await db.getDb().then(dbInstance => {
              if (dbInstance) {
                return dbInstance.update(require("../drizzle/schema").users)
                  .set({ videoCount: user.videoCount + 1 })
                  .where(require("drizzle-orm").eq(require("../drizzle/schema").users.id, ctx.user.id));
              }
            });
          }

          return { success: true };
        } catch (error) {
          console.error("Video upload error:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to upload video",
          });
        }
      }),

    // Get user's videos
    getUserVideos: publicProcedure
      .input(z.object({
        userId: z.number(),
        limit: z.number().min(1).max(50).default(20),
        offset: z.number().min(0).default(0),
      }))
      .query(async ({ input }) => {
        return db.getUserVideos(input.userId, input.limit, input.offset);
      }),
  }),

  // Like procedures
  like: router({
    // Check if user liked video
    isLiked: publicProcedure
      .input(z.object({ videoId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (!ctx.user) return false;
        const like = await db.getUserLike(ctx.user.id, input.videoId);
        return !!like;
      }),

    // Like a video
    create: protectedProcedure
      .input(z.object({ videoId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        return db.createLike(ctx.user.id, input.videoId);
      }),

    // Unlike a video
    remove: protectedProcedure
      .input(z.object({ videoId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        return db.removeLike(ctx.user.id, input.videoId);
      }),
  }),

  // Comment procedures
  comment: router({
    // Get comments for a video
    list: publicProcedure
      .input(z.object({
        videoId: z.number(),
        limit: z.number().min(1).max(50).default(20),
        offset: z.number().min(0).default(0),
      }))
      .query(async ({ input }) => {
        const comments = await db.getVideoComments(input.videoId, input.limit, input.offset);
        return comments.map(item => ({
          ...item.comment,
          user: item.user,
        }));
      }),

    // Create comment
    create: protectedProcedure
      .input(z.object({
        videoId: z.number(),
        content: z.string().min(1).max(500),
      }))
      .mutation(async ({ input, ctx }) => {
        return db.createComment(ctx.user.id, input.videoId, input.content);
      }),
  }),

  // Follow procedures
  follow: router({
    // Check if following
    isFollowing: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input, ctx }) => {
        if (!ctx.user) return false;
        return db.isFollowing(ctx.user.id, input.userId);
      }),

    // Follow user
    create: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (input.userId === ctx.user.id) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Cannot follow yourself" });
        }
        return db.createFollow(ctx.user.id, input.userId);
      }),

    // Unfollow user
    remove: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        return db.removeFollow(ctx.user.id, input.userId);
      }),
  }),

  // Share procedures
  share: router({
    // Track share
    create: protectedProcedure
      .input(z.object({ videoId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        return db.createShare(ctx.user.id, input.videoId);
      }),
  }),

  // User procedures
  user: router({
    // Get user profile
    getProfile: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input }) => {
        const user = await db.getUserById(input.userId);
        if (!user) throw new TRPCError({ code: "NOT_FOUND" });
        return user;
      }),

    // Update user profile
    updateProfile: protectedProcedure
      .input(z.object({
        name: z.string().optional(),
        bio: z.string().optional(),
        avatarBase64: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        let avatarUrl: string | undefined;
        
        if (input.avatarBase64) {
          const buffer = Buffer.from(input.avatarBase64, 'base64');
          const key = `avatars/${ctx.user.id}/${Date.now()}.jpg`;
          const { url } = await storagePut(key, buffer, 'image/jpeg');
          avatarUrl = url;
        }

        const dbInstance = await db.getDb();
        if (!dbInstance) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        const updateData: Record<string, any> = {};
        if (input.name) updateData.name = input.name;
        if (input.bio) updateData.bio = input.bio;
        if (avatarUrl) updateData.avatarUrl = avatarUrl;

        if (Object.keys(updateData).length > 0) {
          const { users } = require("../drizzle/schema");
          const { eq } = require("drizzle-orm");
          await dbInstance.update(users)
            .set(updateData)
            .where(eq(users.id, ctx.user.id));
        }

        return { success: true };
      }),
  }),

  // Notification procedures
  notification: router({
    // Get user notifications
    list: protectedProcedure
      .input(z.object({
        limit: z.number().min(1).max(50).default(20),
        offset: z.number().min(0).default(0),
      }))
      .query(async ({ input, ctx }) => {
        const notifications = await db.getUserNotifications(ctx.user.id, input.limit, input.offset);
        return notifications.map(item => ({
          ...item.notification,
          actor: item.actor,
        }));
      }),

    // Mark as read
    markAsRead: protectedProcedure
      .input(z.object({ notificationId: z.number() }))
      .mutation(async ({ input }) => {
        return db.markNotificationAsRead(input.notificationId);
      }),
  }),
});

export type AppRouter = typeof appRouter;
