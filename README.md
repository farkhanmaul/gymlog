# Gym Log

An English-language retro arcade dashboard served by GitHub Pages. The overview, Load/Reps chart, interactive muscle map and archive use the existing published Hevy snapshot. The snapshot does not synchronize automatically.

- Load charts show the top load (or lowest assistance) per session along with reps from that same set. Reps charts show the highest reps in one working set per session. Warm-ups are excluded.
- Select a body region (front or back) and an exercise on the muscle map to drive the chart. Region buttons and a 2D diagram are available without WebGL.
- Personal goals are imported from a separate JSON file and saved only to that browser's storage. They are not in the repository or the Hevy snapshot. Export them privately to move to another browser. The Goals panel includes a public-safe template.
- Progress is relative to the goal's saved baseline, or explicitly labelled as a percentage of target for eligible increasing metrics. Unmeasured goals have no invented percentage. A matching exercise may use the best qualifying logged set.

The Pages workflow runs syntax and model tests before deploying `pages/` on pushes to `main`.
