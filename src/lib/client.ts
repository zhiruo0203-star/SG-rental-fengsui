export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "content-type": "application/json" }),
      ...(init?.headers || {}),
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    if (response.status === 401 || data.error === "unauthorized") {
      throw new Error("暂时读不到你的看房数据，请刷新页面后再试。");
    }
    throw new Error(data.error || "请求失败");
  }
  return data;
}

export function money(value: number | null | undefined) {
  if (value == null) return "—";
  return `S$${value.toLocaleString("en-SG")}`;
}

export function unitPrice(value: number | null | undefined) {
  if (value == null) return "—";
  return `S$${value.toFixed(2)}`;
}

export function photoUrl(id: number | null | undefined) {
  return id ? `/api/photos/${id}` : "";
}
