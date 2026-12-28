<<<<<<< HEAD
import styles from "./page.module.scss";

export default function HomePage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>EShop storefront</h1>
      <p>Placeholder page.</p>
    </main>
  );
=======
import { HomeScreen } from "@/screens/home/HomeScreen";

export default function Page() {
  return <HomeScreen />;
>>>>>>> feat/frontend-scaffold
}
