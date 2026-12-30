import { useTranslations } from "next-intl";
import { AuthCard } from "@/features/auth/components/AuthCard/AuthCard";
import { GuestOnly } from "@/features/auth/components/GuestOnly/GuestOnly";
import { LoginForm } from "@/features/auth/components/LoginForm/LoginForm";

export function LoginScreen({ returnPath }: { returnPath: string }) {
  const t = useTranslations("auth");

  return (
    <GuestOnly returnPath={returnPath}>
      <AuthCard
        title={t("login.title")}
        question={t("login.question")}
        link={{
          pathname: "/register",
          label: t("register.submit"),
          returnPath,
        }}
      >
        <LoginForm />
      </AuthCard>
    </GuestOnly>
  );
}
