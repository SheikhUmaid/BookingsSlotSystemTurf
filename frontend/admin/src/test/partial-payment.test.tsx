import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { adminFetch } from "@/lib/api";
import { Route } from "@/routes/settings";

vi.mock("@/lib/api", () => ({ adminFetch: vi.fn() }));
vi.mock("@/lib/useSubscription", () => ({ useSubscription: () => ({ isInactive: false }) }));

it("requires a whole-rupee advance and saves it as a number", async () => {
  const settings = { business_name: "Test Arena", allow_partial_payments: true };
  const api = vi.mocked(adminFetch).mockResolvedValue({ settings });
  const Settings = Route.options.component!;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Settings />
    </QueryClientProvider>,
  );

  await screen.findByDisplayValue("Test Arena");
  const toggle = screen.getByRole("switch", { name: /allow partial/i });
  expect(toggle).not.toBeChecked();
  fireEvent.click(toggle);
  const input = screen.getByLabelText(/advance amount/i);
  const save = screen.getByRole("button", { name: /save changes/i });
  for (const value of ["", "0", "10.5"]) {
    fireEvent.change(input, { target: { value } });
    fireEvent.click(save);
    expect(api).toHaveBeenCalledTimes(1);
  }

  fireEvent.change(input, { target: { value: "350" } });
  fireEvent.click(save);
  const getUpdate = () => api.mock.calls.find(([, options]) => options?.method === "PUT");
  await waitFor(() => expect(getUpdate()).toBeDefined());
  expect(JSON.parse(String(getUpdate()?.[1]?.body))).toMatchObject({
    allow_partial_payments: true,
    partial_payment_amount: 350,
  });
});
