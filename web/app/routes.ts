import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("register", "routes/register.tsx"),
  route("register/resume", "routes/register.resume.tsx"),
  route("register/parsing", "routes/register.parsing.tsx"),
  route("register/review", "routes/register.review.tsx"),
  route("register/manual", "routes/register.manual.tsx"),
  route("login", "routes/login.tsx"),
  route("jobs", "routes/jobs.tsx"),
  route("jobs/:id", "routes/jobs.$id.tsx"),
  route("jobs/:id/apply", "routes/jobs.$id.apply.tsx"),
  route("applications", "routes/applications.tsx"),
  route("settings", "routes/settings.tsx"),
] satisfies RouteConfig;
