import { LocaleSwitcher } from "@/components/LocaleSwitcher/LocaleSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle/ThemeToggle";
import { CartLink } from "@/features/cart/components/CartLink/CartLink";
import { Link } from "@/i18n/navigation";
import styles from "./Header.module.scss";

export function Header() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo}>
        EShop
      </Link>
      <div className={styles.actions}>
        <CartLink />
        <LocaleSwitcher />
        <ThemeToggle />
      </div>
    </header>
  );
}
