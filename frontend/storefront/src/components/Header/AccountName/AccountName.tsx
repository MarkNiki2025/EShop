"use client";

import { useQuery } from "@tanstack/react-query";
import { profileQueryOptions } from "@/entities/profile/profile.queries";
import styles from "./AccountName.module.scss";

export function AccountName() {
  const { data: profile } = useQuery(profileQueryOptions);
  if (!profile) {
    return null;
  }

  const [firstName] = profile.name.split(" ");
  return <span className={styles.name}>{firstName}</span>;
}
