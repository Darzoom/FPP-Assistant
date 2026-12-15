# Owner demonstration — isolated simulator
Verified revision: 0b42ed946aed94d540e7a06d2656a27805f12c86; CI 49626847932 passed.
On Mac with Git and Node installed:
```sh
git clone https://github.com/Darzoom/FPP-Assistant.git FPP-Assistant-demo
cd FPP-Assistant-demo
git checkout 0b42ed946aed94d540e7a06d2656a27805f12c86
node qa/server.js
```
Open http://127.0.0.1:8765. Stop with Ctrl+C. No FPP connection or install.
| ID | Walkthrough | Expected | Owner result |
|---|---|---|---|
| D01 | Guided setup, choose role, connection, controller and audio | Clear recommendations, back navigation | Pending |
| D02 | Discover equipment | Reported inventory, uncertainty, no active scan | Pending |
| D03 | Troubleshoot music missing | Safe steps and all applicable findings | Pending |
| D04 | Open technical details | Optional cape and import controls hidden initially | Pending |
| D05 | Download support report | Summaries and timings, no raw configuration | Pending |
| D06 | Zoom Room Helper, guide verbally | Caller guidance without local API requests | Pending |
| D07 | Switch workflow during checks | No obsolete results | Pending |
| D08 | Review seven symptom choices | Understandable choices and actionable guidance | Pending |
Record actual behavior, clarity, defects and owner disposition. Simulator data is synthetic; no native acceptance or release approval implied. No production testing.
