
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, User, Users } from 'lucide-react';
import Logo from '@/components/Logo/Logo';
import styles from './page.module.css';

export default function Home() {
  return (
    <main className={styles.container}>
      <header className={styles.header}>

      </header>

      <div className={styles.content}>
        <div className={styles.title}>
          <Logo size="large" />
        </div>
        <p className={styles.subtitle}>
          The perfect start for your new journey.
        </p>


        <section className={styles.roleSelection}>
          <h2 className={styles.roleHeading}>Choose Your Position</h2>

          <div className={styles.cards}>
            <Link href="/login?role=hr" className={styles.card}>
              <div className={styles.iconWrapper}>
                <Users size={32} />
              </div>
              <h3>Human Resources</h3>
              <p>Manage employees and workflows</p>
              <div className={styles.arrow}><ArrowRight size={20} /></div>
            </Link>

            <Link href="/login?role=employee" className={styles.card}>
              <div className={styles.iconWrapper}>
                <User size={32} />
              </div>
              <h3>New Employee</h3>
              <p>View your onboarding tasks</p>
              <div className={styles.arrow}><ArrowRight size={20} /></div>
            </Link>
          </div>
        </section>
      </div>

      {/* Decorative Background Elements */}
      <div className={styles.blob1} />
      <div className={styles.blob2} />
    </main>
  );
}
