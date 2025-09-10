/*
 * SPDX-FileCopyrightText: (C) 2022 Sean Condon
 * SPDX-License-Identifier: Apache-2.0
 */

import { PyangContext } from "./pyangContext";

const baseUrl = process.env.REACT_APP_API_BASE; // from env file

export type ErrorWrapper<TError> =
  | TError
  | { status: "unknown"; payload: string };

export type PyangFetcherOptions<TBody, THeaders, TQueryParams, TPathParams> = {
  url: string;
  method: string;
  body?: TBody;
  headers?: THeaders;
  queryParams?: TQueryParams;
  pathParams?: TPathParams;
  signal?: AbortSignal;
} & PyangContext["fetcherOptions"];

export async function pyangFetch<
  TData,
  TError,
  TBody extends {} | undefined | null,
  THeaders extends {},
  TQueryParams extends {},
  TPathParams extends {}
>({
  url,
  method,
  body,
  headers,
  pathParams,
  queryParams,
  signal,
}: PyangFetcherOptions<
  TBody,
  THeaders,
  TQueryParams,
  TPathParams
>): Promise<TData> {
  const relativeBaseUrl =
    baseUrl === "window_location_origin" ? window.location.origin : baseUrl;
  const response = await window.fetch(
    `${relativeBaseUrl}${resolveUrl(url, queryParams, pathParams)}`,
    {
      signal,
      method: method.toUpperCase(),
      body: body ? JSON.stringify(body) : undefined,
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
    }
  );
  if (!response.ok) {
    let error: ErrorWrapper<TError>;
    try {
      error = await response.json();
    } catch (e) {
      error = {
        status: "unknown" as const,
        payload:
          e instanceof Error
            ? `Unexpected error (${e.message})`
            : "Unexpected error",
      };
    }
    throw error;
  }

  if (response.headers.get("content-type")?.includes("json")) {
    return await response.json();
  } else {
    // if it is not a json response, assume it is a blob and cast it to TData
    return (await response.blob()) as unknown as TData;
  }
}

const resolveUrl = (
  url: string,
  queryParams: Record<string, string> = {},
  pathParams: Record<string, string> = {}
) => {
  let query = new URLSearchParams(queryParams).toString();
  if (query) query = `?${query}`;
  return url.replace(/\{\w*\}/g, (key) => pathParams[key.slice(1, -1)]) + query;
};
