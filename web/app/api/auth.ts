import { createMutation } from "react-query-kit";
import { request } from "~/lib/api-client";
import type { LoginValues, RegisterValues } from "~/schemas/auth";
import type { AuthSession, OkResponse } from "~/types/auth";

export const useRegister = createMutation<AuthSession, RegisterValues>({
  mutationFn: (variables) =>
    request<AuthSession>("/auth/register", { method: "POST", body: variables }),
});

export const useLogin = createMutation<AuthSession, LoginValues>({
  mutationFn: (variables) =>
    request<AuthSession>("/auth/login", { method: "POST", body: variables }),
});

export const useLogout = createMutation<OkResponse, void>({
  mutationFn: () => request<OkResponse>("/auth/logout", { method: "POST" }),
});

