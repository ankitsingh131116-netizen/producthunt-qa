import { describe, test, expect, beforeAll } from "bun:test";
import { getClient, ProductHuntClient } from "../src/client";
import { PostSchema } from "../src/types";
import type { PostConnection } from "../src/types";

let client: ProductHuntClient;

beforeAll(() => {
  client = getClient();
});

function assertDefined<T>(value: T | null | undefined, label: string): asserts value is T {
  if (value == null) throw new Error(`Expected ${label} to be defined, got ${value}`);
}

describe("Schema contract validation", () => {
  test("Post response matches Zod schema exactly", async () => {
    const { data } = await client.query<{ posts: PostConnection }>(`{
      posts(first: 1, order: RANKING) {
        edges {
          node {
            id name tagline slug url
            votesCount commentsCount createdAt
            description featuredAt website
            reviewsRating isVoted isCollected
          }
        }
      }
    }`);

    assertDefined(data, "posts data");

    const post = data.posts.edges[0].node;
    const result = PostSchema.safeParse(post);

    expect(result.success, `Schema mismatch: ${JSON.stringify(result.error?.issues, null, 2)}`).toBe(true);
  });
});
