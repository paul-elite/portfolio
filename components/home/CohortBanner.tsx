import s from './cohortBanner.module.css';

// A strip across the top of the home page for the cohort (the user, 2026-12-05: "lets have a cohort banner at the top
// of the paulelite.com"). It links to the cohort's page, whose Join buttons go to the Selar checkout.
export default function CohortBanner() {
  return (
    <a className={s.banner} href="https://cohort.paulelite.com" target="_blank" rel="noopener noreferrer">
      <span className={s.dot} aria-hidden="true" />
      <span className={s.text}>
        <strong>Design Tales 3.0</strong>
        <span className={s.line}>, a live cohort on building better software with AI.</span>
        <span className={s.deal}> Early access is 33% off until Sunday 6 December.</span>
      </span>
      <span className={s.cta}>Join the cohort <span aria-hidden="true">→</span></span>
    </a>
  );
}
