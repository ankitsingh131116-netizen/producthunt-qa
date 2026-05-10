import { describe, test, expect, beforeAll } from "bun:test";
import { getClient, ProductHuntClient } from "../src/client";
import type { TopicConnection } from "../src/types";

let client: ProductHuntClient;

beforeAll(() => {
  client = getClient();
});

function assertDefined<T>(value: T | null | undefined, label: string): asserts value is T {
  if (value == null) throw new Error(`Expected ${label} to be defined, got ${value}`);
}

describe("Cursor-based pagination", () => {
  test("second page returns different results with no overlap", async () => {
    const page1 = await client.query<{ topics: TopicConnection }>(`{
      topics(first: 3, order: FOLLOWERS_COUNT) {
        edges {
          cursor
          node { id slug }
        }
        pageInfo { hasNextPage endCursor }
      }
    }`);

    assertDefined(page1.data, "page 1 data");
    const edges1 = page1.data.topics.edges;
    expect(edges1.length).toBeGreaterThan(0);
    expect(page1.data.topics.pageInfo.hasNextPage).toBe(true);

    const cursor = page1.data.topics.pageInfo.endCursor;

    const page2 = await client.query<{ topics: TopicConnection }>(`
      query NextPage($after: String!) {
        topics(first: 3, order: FOLLOWERS_COUNT, after: $after) {
          edges { node { id slug } }
          pageInfo { hasPreviousPage }
        }
      }
    `, { after: cursor });

    assertDefined(page2.data, "page 2 data");
    const edges2 = page2.data.topics.edges;
    expect(edges2.length).toBeGreaterThan(0);
    expect(page2.data.topics.pageInfo.hasPreviousPage).toBe(true);

    const ids1 = new Set(edges1.map((e) => e.node.id));
    const ids2 = edges2.map((e) => e.node.id);
    const overlap = ids2.filter((id) => ids1.has(id));
    expect(overlap).toHaveLength(0);
  });
});
