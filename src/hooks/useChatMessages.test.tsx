import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useChatMessages } from "./useChatMessages";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), single: vi.fn(), range: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: () => {
    const builder = { select: () => builder, eq: () => builder, order: () => builder, range: mocks.range,
      insert: (value: unknown) => { mocks.insert(value); return builder; }, single: mocks.single };
    return builder;
  },
  channel: () => { const channel = { on: () => channel, subscribe: () => channel }; return channel; },
  removeChannel: vi.fn(),
} }));
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return renderHook(() => useChatMessages("customer", "admin"), {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
}
describe("chat replies", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.range.mockResolvedValue({ data: [], error: null }); });
  it("sends the reply to the selected customer with the administrator as sender", async () => {
    mocks.single.mockResolvedValue({ data: { id: "reply", user_id: "customer", sender_id: "admin", message: "Hola" }, error: null });
    const { result } = setup();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    await act(async () => { await result.current.send.mutateAsync("  Hola  "); });
    expect(mocks.insert).toHaveBeenCalledWith({ user_id: "customer", sender_id: "admin", message: "Hola" });
    await waitFor(() => expect(result.current.send.isSuccess).toBe(true));
  });
  it("reports a failed save instead of treating the reply as sent", async () => {
    const error = new Error("save failed");
    mocks.single.mockResolvedValue({ data: null, error });
    const { result } = setup();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    await act(async () => { await expect(result.current.send.mutateAsync("Hola")).rejects.toThrow("save failed"); });
    await waitFor(() => expect(result.current.send.isError).toBe(true));
  });
  it("does not send blank messages", async () => {
    const { result } = setup();
    await act(async () => { await expect(result.current.send.mutateAsync("   ")).rejects.toThrow(); });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
