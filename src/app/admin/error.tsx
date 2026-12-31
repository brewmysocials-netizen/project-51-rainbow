"use client";

import AdminMessage from "@/app/components/admin/AdminMessage";
import styles from "@/app/components/admin/Admin.module.css";

export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <AdminMessage
      title="The dashboard did not load"
      text="The content database could not be reached. Nothing you saved is lost."
    >
      <button type="button" className={styles.primary} onClick={() => retry()}>
        Try again
      </button>
    </AdminMessage>
  );
}
