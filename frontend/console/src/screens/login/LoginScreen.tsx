import { LoginForm } from "@/features/auth/components/LoginForm/LoginForm";
import { SignedOutOnly } from "@/features/auth/components/SignedOutOnly/SignedOutOnly";
import styles from "./LoginScreen.module.scss";

export function LoginScreen({ returnPath }: { returnPath: string }) {
  return (
    <SignedOutOnly returnPath={returnPath}>
      <main className={styles.page}>
        <div className={styles.card}>
          <h1>Вхід для оператора</h1>
          <LoginForm />
        </div>
      </main>
    </SignedOutOnly>
  );
}
