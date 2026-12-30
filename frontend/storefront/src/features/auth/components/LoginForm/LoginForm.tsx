"use client";

import { type LoginRequest, loginRequestSchema } from "@eshop/shared/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button/Button";
import { Form } from "@/components/ui/Form/Form";
import { PasswordField } from "@/components/ui/PasswordField/PasswordField";
import { TextField } from "@/components/ui/TextField/TextField";
import { useLogin } from "@/features/auth/model/useLogin";

export function LoginForm() {
  const t = useTranslations();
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
    <Form error={error} onSubmit={handleSubmit(submit)}>
      <TextField
        type="email"
        autoComplete="username"
        label={t("customer.fields.email")}
        error={errors.email && t("customer.invalid.email")}
        {...register("email")}
      />
      <PasswordField
        autoComplete="current-password"
        label={t("auth.password")}
        error={errors.password && t("auth.passwordRequired")}
        {...register("password")}
      />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? t("auth.login.sending") : t("auth.login.submit")}
      </Button>
    </Form>
  );
}
