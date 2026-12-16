# v0.3.0 interface evaluation preview

Owner approved the dashboard visual baseline on December 16, 2026. Automated regression baseline `4e26c94f08a966cde44ce10c19e25fdf44ff9281` passed GitHub Actions run 49804691316. The preview launcher was added in `133a4c476905887b947937b56cc92d54fa86879e`; its separate CI verification is pending. This is not a tagged release or native FPP acceptance build.

## Mac preview

Stop the previous simulator with Ctrl+C. In the existing separate preview clone:

```sh
cd ~/FPP-Assistant-v030
git fetch origin
git checkout 133a4c476905887b947937b56cc92d54fa86879e
bash qa/preview.sh
```

Open http://127.0.0.1:8765. Keep the terminal open. The launcher selects the existing local Node 22 installation or a compatible system Node, prints the revision and runs only the loopback simulator. It does not install software or update FPP.

## Owner evaluation

- Overview initially shows Not checked; no automatic FPP reads.
- Run read-only checks, review findings, return to Overview and inspect reported status and timestamp.
- Guided setup progress, back navigation and recommendations.
- Diagnostics symptom selection, next steps, verification and collapsed technical evidence.
- Helper verbal guidance and previous/next navigation.
- Narrow-window layout and support report.

All values in the simulator are fixtures, not production evidence. Visual acceptance, native theme integration, independent review and native FPP installation remain outstanding. Do not install on production FPP.
