import { describe, test, expect, beforeAll } from "bun:test";
import { getClient, ProductHuntClient } from "../src/client";

let client: ProductHuntClient;

beforeAll(() => {
  client = getClient();
});

describe("Error handling", () => {
  test("returns GraphQL errors for a malformed query", async () => {
    const { errors } = await client.query(`{
      this_is_not_a_valid_field { id }
    }`);

    expect(errors).toBeDefined();
    expect(errors!.length).toBeGreaterThan(0);
  });

  test("rejects requests without valid authentication", async () => {
    const unauthed = new ProductHuntClient("invalid_token_value");
    const { data, errors } = await unauthed.query(`{
      posts(first: 1) { edges { node { id } } }
    }`);

    expect(data).toBeNull();
    expect(errors).toBeDefined();
    expect(errors!.length).toBeGreaterThan(0);
  });
});
