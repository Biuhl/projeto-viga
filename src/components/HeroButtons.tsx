import styles from "./HeroButtons.module.css";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function LoginButton() {
  return (
    <a href={`${basePath}/login`} className={styles["login-button"]}>
      <span className={styles.lock} aria-hidden="true">
        <span className={styles.shackle}></span>
        <span className={styles.body}></span>
        <span className={styles.check}>
          <svg viewBox="0 0 14 12">
            <path d="M1 6 L5 10 L13 1" />
          </svg>
        </span>
      </span>
      LOGIN
      <span className={styles.arrow} aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M4 12h15M13 5l7 7-7 7" />
        </svg>
      </span>
    </a>
  );
}
