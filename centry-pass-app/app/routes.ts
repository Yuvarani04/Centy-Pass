import { type RouteConfig, route, index } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("registration-success", "routes/registration-success.tsx"),
  route("visitor-pass", "routes/visitor-pass.tsx"),
  route("confirm-arrival", "routes/confirm-arrival.tsx"),
  route("gate-registration-qr", "routes/gate-registration-qr.tsx"),
  route("sign-in", "routes/sign-in.tsx"),
  route("security-dashboard", "routes/security-dashboard.tsx"),
  route("security-visitors", "routes/security-visitors.tsx"),
  route("admin-dashboard", "routes/admin-dashboard.tsx"),
  route("admin-visitors", "routes/admin-visitors.tsx"),
  route("admin-employees", "routes/admin-employees.tsx"),
  route("admin-security-users", "routes/admin-security-users.tsx"),
  route("admin-reports", "routes/admin-reports.tsx"),
] satisfies RouteConfig;
