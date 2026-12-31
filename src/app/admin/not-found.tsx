import type { Metadata } from "next";
import AdminMessage from "@/app/components/admin/AdminMessage";
import styles from "@/app/components/admin/Admin.module.css";

export const metadata: Metadata = { title: "Page not found | 51 Rainbow dashboard" };

export default function AdminNotFound() {
  return (
    <AdminMessage title="This page does not exist" text="The dashboard has everything in one place.">
      {/* A full page load, so the dashboard starts fresh. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/admin" className={styles.primary}>
        Go to the dashboard
      </a>
    </AdminMessage>
  );
}
