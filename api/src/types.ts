import { z } from "zod";

export const PostSchema = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string(),
  slug: z.string(),
  url: z.string().url(),
  votesCount: z.number().int().nonnegative(),
  commentsCount: z.number().int().nonnegative(),
  createdAt: z.string().datetime({ offset: true }),
  description: z.string().nullable(),
  featuredAt: z.string().datetime({ offset: true }).nullable(),
  website: z.string().url(),
  reviewsRating: z.number().nonnegative(),
  isVoted: z.boolean(),
  isCollected: z.boolean(),
});

export type Post = z.infer<typeof PostSchema>;

export const TopicSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  url: z.string().url(),
  followersCount: z.number().int().nonnegative(),
  postsCount: z.number().int().nonnegative(),
  createdAt: z.string().datetime({ offset: true }),
  isFollowing: z.boolean(),
});

export type Topic = z.infer<typeof TopicSchema>;

export const CollectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string(),
  url: z.string().url(),
  followersCount: z.number().int().nonnegative(),
  createdAt: z.string().datetime({ offset: true }),
  description: z.string().nullable(),
  isFollowing: z.boolean(),
});

export type Collection = z.infer<typeof CollectionSchema>;

export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  username: z.string(),
  url: z.string(),
  headline: z.string().nullable(),
  isMaker: z.boolean(),
  isFollowing: z.boolean(),
  createdAt: z.string().nullable(),
  twitterUsername: z.string().nullable(),
  websiteUrl: z.string().nullable(),
});

export type User = z.infer<typeof UserSchema>;

export const PageInfoSchema = z.object({
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
  startCursor: z.string().nullable(),
  endCursor: z.string().nullable(),
});

export type PageInfo = z.infer<typeof PageInfoSchema>;

export interface GraphQLResponse<T = unknown> {
  data: T | null;
  errors?: GraphQLError[];
}

export interface GraphQLError {
  message?: string;
  error?: string;
  error_description?: string;
  locations?: Array<{ line: number; column: number }>;
  path?: string[];
}

export interface PostConnection {
  edges: Array<{ cursor: string; node: Post }>;
  pageInfo: PageInfo;
  totalCount: number;
}

export interface TopicConnection {
  edges: Array<{ cursor: string; node: Topic }>;
  pageInfo: PageInfo;
  totalCount: number;
}

export interface CollectionConnection {
  edges: Array<{ cursor: string; node: Collection }>;
  pageInfo: PageInfo;
  totalCount: number;
}
