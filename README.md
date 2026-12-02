# Gym Log

An English-language retro arcade dashboard served by GitHub Pages. The overview, Load/Reps chart, interactive muscle map and archive use the existing published Hevy snapshot. The snapshot does not synchronize automatically.

- Search exercises and filter by goal/data status; goal sorts use all-time best qualifying sets. Targets without matching logs remain searchable.
- Dashboard opens directly into an exercise console. Search and muscle filters stay alongside the chart on desktop; History and Other Goals are separate views.
- The combined chart shows load and paired reps on separately labeled scales when both exist, plus a dashed goal line on the appropriate scale. Goal-qualified sets are preferred; other logged sets are hollow markers. Best and latest qualifying results use all sessions. Estimates use only sustained, comparable recent progress.
- Select a body region (front or back) and an exercise on the muscle map to drive the chart. Region buttons and a 2D diagram are available without WebGL.
- Published goals load automatically and are read-only. Exercise targets live in Progress; Other Goals lists the remainder. Load-based results show reps from the same best qualifying Hevy set.
- Prime-age benchmarks cover each logged exercise by its exact name; machine settings, assistance, time and carry distance are not converted into other lifts or pace goals. The scorecard separates core outcomes (ages 32–35) from optional exercise references.
- Overall progress is the equal-weight average of capped percentages across goals with recorded results; unmeasured goals are excluded.

The Pages workflow runs syntax and model tests before deploying `pages/` on pushes to `main`.
