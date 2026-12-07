import s from './cohortBanner.module.css';

// A strip across the top of the home page for the cohort (the user, 2026-12-05: "lets have a cohort banner at the top
// of the paulelite.com"). It links to the cohort's page. 2026-12-07: the green dot and the discount line are gone, and
// "Join the cohort" is a button without an arrow.
export default function CohortBanner() {
  return (
    <a className={s.banner} href="https://cohort.paulelite.com" target="_blank" rel="noopener noreferrer">
      <span className={s.text}>
        <strong>Design Tales 3.0</strong>
        <span className={s.line}>, a live cohort on building better software with AI.</span>
      </span>
      <span className={s.cta}>Join the cohort</span>
    </a>
  );
}
