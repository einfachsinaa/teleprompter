# Teleprompter

Kamera mit Text obendrauf, für Story- und Reel-Aufnahmen: https://einfachsinaa.github.io/teleprompter/

- `skripte.json`: die Texte, Claude pflegt sie.
- `google-skript.gs`: nimmt nach „Story fertig“ die Videos an und legt sie im Google Drive ab
  (Digital.mit.Maya / Stories Digital mit Maya / Eingang Teleprompter). Je Story ein Ordner mit
  `Folie-01.mp4` … und `fertig.json` (Modus `sofort`, `plan` oder `zeit`).
