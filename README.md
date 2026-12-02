# Gym Log

An English-language retro arcade dashboard served by GitHub Pages. The overview, Load/Reps chart, interactive muscle map and archive use the existing published Hevy snapshot. The snapshot does not synchronize automatically.

- Search exercises and filter by goal/data status; goal sorts use all-time best qualifying sets. Targets without matching logs remain searchable.
- Goal charts compare qualifying sets against a dashed target line. Best and latest use all available logged sessions, and the plotted series uses the chosen period. Session estimates are shown only for sustained, comparable recent progress.
- Load charts show the top load (or lowest assistance) per session along with reps from that same set. Reps charts show the highest reps in one working set per session. Warm-ups are excluded.
- Select a body region (front or back) and an exercise on the muscle map to drive the chart. Region buttons and a 2D diagram are available without WebGL.
- Published goals load automatically and are read-only. Exercise targets live in Progress; Other Goals lists the remainder. Load-based results show reps from the same best qualifying Hevy set.
- Overall progress is the equal-weight average of capped percentages across goals with recorded results; unmeasured goals are excluded.

The Pages workflow runs syntax and model tests before deploying `pages/` on pushes to `main`.
