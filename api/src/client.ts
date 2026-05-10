import type { GraphQLResponse } from "./types";

const API_ENDPOINT = "https://api.producthunt.com/v2/api/graphql";

export class ProductHuntClient {
  private token: string;

  constructor(token?: string) {
    this.token = token ?? process.env.PH_API_TOKEN ?? "";
  }

  async query<T = unknown>(
    queryString: string,
    variables?: Record<string, unknown>
  ): Promise<GraphQLResponse<T>> {
    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.token}`,
      },
      body: JSON.stringify({ query: queryString, variables }),
    });

    if (!response.ok && response.status !== 401) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const text = await response.text();
    if (!text) {
      return { data: null, errors: [{ message: "Empty response body" }] };
    }

    return JSON.parse(text) as GraphQLResponse<T>;
  }

}

export function getClient(): ProductHuntClient {
  const token = process.env.PH_API_TOKEN;
  if (!token) {
    throw new Error(
      "PH_API_TOKEN is not set. Get a token at https://www.producthunt.com/v2/oauth/applications"
    );
  }
  return new ProductHuntClient(token);
}
