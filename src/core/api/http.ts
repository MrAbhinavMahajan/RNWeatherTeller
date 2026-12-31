export async function getJson(
  endpoint: string,
  params: Record<string, string>,
  signal?: AbortSignal,
) {
  const response = await fetch(`${endpoint}?${new URLSearchParams(params)}`, { signal });
  if (!response.ok) {
    throw new Error(`Request failed: HTTP ${response.status} from ${endpoint}`);
  }
  return response.json();
}
