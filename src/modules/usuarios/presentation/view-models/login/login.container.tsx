"use client";

import { LoginForm } from "@/presentation/components/organisms/login-form.component";

import { useLogin } from "./use-login.hook";

export function LoginContainer() {
  return <LoginForm {...useLogin()} />;
}
