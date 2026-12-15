# Gym app source
- `gym-log.html`: the whole app (plan, logging, progress, settings, figures inlined). Edit this, never index.html.
- `anim.js`: readable copy of the inlined figure code (AN.EX / AN.frame / AN.phase, AN.look "focus"|"full").
- `ui-test.js`: click test (jsdom; on the PC its body was run in headless Edge instead): `node src/ui-test.js src/gym-log.html` must print "ui test done" with no "Assertion failed".
- Build: `python build.py` from the repo root (writes index.html + sw.js), then commit + push. GitHub Pages serves it in ~1 min.
- Logs live only in each phone's localStorage (keys gymlog, gymlog-settings): keep exercise ids and storage keys unchanged.
