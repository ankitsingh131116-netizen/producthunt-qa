import { describe, test, expect, beforeAll } from "bun:test";
import { getClient, ProductHuntClient } from "../src/client";
import { FIXTURES } from "../src/fixtures";
import type { PostConnection, TopicConnection } from "../src/types";

let client: ProductHuntClient;

beforeAll(() => {
  client = getClient();
});

function assertDefined<T>(value: T | null | undefined, label: string): asserts value is T {
  if (value == null) throw new Error(`Expected ${label} to be defined, got ${value}`);
}

describe("Core queries", () => {
  test("fetches ranked posts with expected fields", async () => {
    const { data, errors } = await client.query<{ posts: PostConnection }>(`{
      posts(first: 5, order: RANKING) {
        edges {
          node {
            id name tagline slug url
            votesCount commentsCount createdAt website
          }
        }
        totalCount
      }
    }`);

    expect(errors).toBeUndefined();
    assertDefined(data, "posts response data");

    expect(data.posts.edges.length).toBeGreaterThan(0);
    expect(data.posts.totalCount).toBeGreaterThan(0);

    const post = data.posts.edges[0].node;
    expect(post.id).toBeTruthy();
    expect(post.name).toBeTruthy();
    expect(post.tagline).toBeTruthy();
    expect(post.slug).toBeTruthy();
    expect(typeof post.votesCount).toBe("number");
  });

  test("looks up a single post by slug", async () => {
    const list = await client.query<{ posts: PostConnection }>(`{
      posts(first: 1, order: RANKING) {
        edges { node { slug } }
      }
    }`);
    assertDefined(list.data, "posts list data");
    const slug = list.data.posts.edges[0].node.slug;

    const { data, errors } = await client.query<{
      post: { id: string; name: string; slug: string; votesCount: number };
    }>(`query GetPost($slug: String!) {
      post(slug: $slug) { id name slug votesCount }
    }`, { slug });

    expect(errors).toBeUndefined();
    assertDefined(data, "single post data");
    expect(data.post.slug).toBe(slug);
    expect(data.post.name).toBeTruthy();
    expect(data.post.votesCount).toBeGreaterThanOrEqual(0);
  });

  test("fetches a topic by slug with metadata", async () => {
    const { data, errors } = await client.query<{
      topic: {
        id: string; name: string; slug: string;
        followersCount: number; postsCount: number;
      };
    }>(`query GetTopic($slug: String!) {
      topic(slug: $slug) {
        id name slug followersCount postsCount
      }
    }`, { slug: FIXTURES.knownTopicSlug });

    expect(errors).toBeUndefined();
    assertDefined(data, "topic data");
    expect(data.topic.slug).toBe(FIXTURES.knownTopicSlug);
    expect(data.topic.name).toBeTruthy();
    expect(data.topic.followersCount).toBeGreaterThan(0);
  });

  test("looks up a user profile by username", async () => {
    const { data, errors } = await client.query<{
      user: {
        id: string; name: string; username: string;
        isMaker: boolean; isFollowing: boolean;
      };
    }>(`query GetUser($username: String!) {
      user(username: $username) {
        id name username isMaker isFollowing
      }
    }`, { username: FIXTURES.knownUsername });

    expect(errors).toBeUndefined();
    assertDefined(data, "user data");
    expect(data.user.id).toBeTruthy();
    expect(typeof data.user.isMaker).toBe("boolean");
  });
});
