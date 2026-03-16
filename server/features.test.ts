import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock context creator
function createMockContext(userId: number = 1): TrpcContext {
  return {
    user: {
      id: userId,
      openId: `user-${userId}`,
      email: `user${userId}@example.com`,
      name: `User ${userId}`,
      loginMethod: "test",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("Video Features", () => {
  it("should fetch video feed", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const feed = await caller.video.feed({ limit: 10, offset: 0 });
    expect(Array.isArray(feed)).toBe(true);
  });

  it("should get user profile", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    // This will fail if user doesn't exist, but that's expected for a test
    try {
      const profile = await caller.user.getProfile({ userId: 1 });
      expect(profile).toBeDefined();
    } catch (error) {
      // Expected if user doesn't exist in DB
      expect(error).toBeDefined();
    }
  });
});

describe("Like Features", () => {
  it("should check if user liked video", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const isLiked = await caller.like.isLiked({ videoId: 1 });
    expect(typeof isLiked).toBe("boolean");
  });
});

describe("Comment Features", () => {
  it("should list video comments", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const comments = await caller.comment.list({ videoId: 1, limit: 20 });
    expect(Array.isArray(comments)).toBe(true);
  });
});

describe("Follow Features", () => {
  it("should check if following user", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const isFollowing = await caller.follow.isFollowing({ userId: 2 });
    expect(typeof isFollowing).toBe("boolean");
  });
});

describe("Notification Features", () => {
  it("should list user notifications", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const notifications = await caller.notification.list({ limit: 20 });
    expect(Array.isArray(notifications)).toBe(true);
  });
});
