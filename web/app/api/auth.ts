import { createMutation } from "react-query-kit";
import { request } from "~/lib/api-client";

interface RegisterVariables {
  fullName: string;
  email: string;
  password: string;
}

interface RegisterResponse {
  userId: string;
  profileStatus: string;
}

export const useRegister = createMutation<RegisterResponse, RegisterVariables>({
  mutationFn: (variables) =>
    request<RegisterResponse>("/auth/register", { method: "POST", body: variables }),
});

interface UploadResumeResponse {
  resumeId: string;
  profileStatus: string;
}

export const useUploadResume = createMutation<UploadResumeResponse, { resume: File }>({
  mutationFn: ({ resume }) => {
    const form = new FormData();
    form.set("resume", resume);
    return request<UploadResumeResponse>("/profile/resume", { method: "POST", body: form });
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
