"use client";

import { type LoginRequest, loginRequestSchema } from "@eshop/shared/contracts";
import { Button, Form, PasswordField, TextField } from "@eshop/shared/frontend";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useLogin } from "@/features/auth/model/useLogin";
import { getErrorMessage } from "@/shared/api/error-message";

export function LoginForm() {
  const { mutateAsync: login, error } = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { email: "", password: "" },
  });

  const submit = async (request: LoginRequest): Promise<void> => {
    await login(request).catch(() => undefined);
  };

  return (
    <Form
      errorMessage={error && getErrorMessage(error)}
      onSubmit={handleSubmit(submit)}
    >
      <TextField
        type="email"
        autoComplete="username"
        label="Email"
        error={errors.email && "Перевірте email"}
        {...register("email")}
      />
      <PasswordField
        autoComplete="current-password"
        label="Пароль"
        showLabel="Показати"
        hideLabel="Сховати"
        error={errors.password && "Введіть пароль"}
        {...register("password")}
      />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Входимо…" : "Увійти"}
      </Button>
    </Form>
  );
}
