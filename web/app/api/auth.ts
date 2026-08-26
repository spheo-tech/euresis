import { createMutation } from "react-query-kit";
import { request } from "~/lib/api-client";

interface RegisterVariables {
  email: string;
  password: string;
  resume: File;
}

interface RegisterResponse {
  userId: string;
  resumeId: string;
  profileStatus: string;
}

export const useRegister = createMutation<RegisterResponse, RegisterVariables>({
  mutationFn: async ({ email, password, resume }) => {
    const form = new FormData();
    form.set("email", email);
    form.set("password", password);
    form.set("resume", resume);
    return request<RegisterResponse>("/auth/register", { method: "POST", body: form });
  },
});

interface LoginVariables {
  email: string;
  password: string;
}

interface LoginResponse {
  userId: string;
  profileStatus: string;
}

export const useLogin = createMutation<LoginResponse, LoginVariables>({
  mutationFn: (variables) => request<LoginResponse>("/auth/login", { method: "POST", body: variables }),
});

export const useLogout = createMutation<{ ok: boolean }, void>({
  mutationFn: () => request<{ ok: boolean }>("/auth/logout", { method: "POST" }),
});
