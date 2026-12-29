import { AccountName } from "@/components/Header/AccountName/AccountName";
import { NavLinks } from "@/components/Header/NavLinks/NavLinks";
import { LocaleSwitcher } from "@/components/LocaleSwitcher/LocaleSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle/ThemeToggle";
import { CartLink } from "@/features/cart/components/CartLink/CartLink";
import { Link } from "@/i18n/navigation";
import styles from "./Header.module.scss";

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.group}>
        <Link href="/" className={styles.logo}>
          EShop
        </Link>
        <NavLinks />
      </div>
      <div className={styles.group}>
        <CartLink />
        <LocaleSwitcher />
        <ThemeToggle />
        <AccountName />
      </div>
    </header>
  );
}
