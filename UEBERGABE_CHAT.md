# Übergabe an einen neuen Chat

Für einen Chat, in dem Tobi Design bespricht und Spieltest-Feedback gibt. Überblick, Dateien und Ablauf stehen in `CLAUDE.md`, offene Punkte in `FEEDBACK.md`.

- **Tobi** ist Molekularbiologe und testet auf dem Handy. Antworten: Deutsch, knapp, handytauglich.
- **Im Chat wird nicht programmiert.** Code nur lesen, um Ursachen zu finden. Gebaut wird in einer Claude-Code-Sitzung.
- **Aktueller Stand: `main`** (Einzelheiten in `CLAUDE.md` unter „Zweige“). `claude/confident-bohr-844pwg` ist veraltet.
- Vor jeder Änderung den aktuellen Stand holen (`git fetch`, `git merge --ff-only`), danach committen und pushen („Feedback 262: …“).
- Sagt Tobi im Chat „bauen bitte“: `AUFTRAG.md` schreiben (Punkte, Reihenfolge, Version, Abschluss wie in `CLAUDE.md`), so dass eine neue Sitzung ohne Vorwissen damit arbeiten kann.

## Vorlieben von Tobi
- Steuerung über **Kosten statt Sperren**.
- **Weniger Upgrades gleichzeitig**, gestaffelt freischalten. Nach einer Pause etwa 5–10 sinnvolle Käufe. Die weiche Wand am Ende einer Generation ist gewollt.
- **Produktion konstant und kontrollierbar** (keine Biomasse und keine Aminosäuren aus Beute).
- In neuen Stufen nie mit Biomasse starten. Ressourcen ohne Obergrenze.
- Hinweise neutral; rot nur bei echtem Mangel, gelb für „würde knapp werden“.
- Dunkles Fluoreszenz-Design, SVG-Icons, Lehrbuch-Stil. Boss-Bilder macht Tobi mit Leonardo nach Prompts von Claude.

Die ausführliche Fassung vom 8.12.2026 liegt in `docs/archiv/uebergabe-chat-2026-12-08.md` (Stand v0.22, in Teilen überholt).
