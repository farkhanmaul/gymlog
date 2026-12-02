# Gym Log

A static GitHub Pages dashboard. The published Hevy snapshot does not sync automatically.

## Workout data contract

Use JSON as the source of truth. Workouts contain nested exercise blocks and sets; CSV is better treated as an export format. The original snapshot is a single JSON block in `pages/index.html` (`hevy-data`). Goals are a separate data file, `pages/published-goals.json`. Do not add a second copy of the workout data.

`pages/workout-core.js` validates and converts the legacy payload to version 1 at the boundary. A new importer can supply the same contract directly:

```json
{
  "version": 1,
  "syncedAt": null,
  "sessions": [{
    "title": "Example session",
    "date": "2026-01-01T18:00:00+07:00",
    "durationMinutes": 50,
    "exercises": [{
      "name": "Example lift (Machine)",
      "sets": [{"kg": 20, "reps": 10, "type": "normal", "seconds": null, "meters": null}]
    }]
  }]
}
```

- `null` means not recorded; `0 kg` is a valid recorded value. Use numeric fields, explicit units, ISO dates with a timezone, and set types `normal`, `warmup`, `dropset`, or `failure`.
- Goals join by exact exercise name, not a loose equipment alias. The core selects one recorded set per exercise and session, with all reported measurements from that set. By default higher is better, except assistance or goals explicitly marked lower-is-better. Warm-up sets are excluded from trends and goal scores, but remain in History.
- Goal qualification runs independently. The graph always plots the recorded result and uses a hollow point when that set does not qualify. A different set in the same session can qualify and still count toward the goal. Rep-only results stay in the summary and table, not on the graph.
- Dashboard and Goals read the same normalized store. The History component uses a compatibility view of that same data. Overall progress averages only scored goals.
- Run `node --test scripts/*.test.mjs`. Regressions cover exact goal matching, data coverage, benchmark qualification, and the Hip Abduction case.
