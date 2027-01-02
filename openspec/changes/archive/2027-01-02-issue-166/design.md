# Design

- The sealed draft in page memory (`stashDraft`/`takeDraft`) also holds where the user was: the screen, the id of the open holding, and the date of the open recording. It is sealed with the vault's data key like the rest, so nothing readable stays in the page while locked. It is kept whenever the screen is not Overview, not only when something was typed.
- `show()` restores the screen from the draft instead of always using Overview. A holding id that no longer exists leads to Holdings; a recording date that no longer exists leads to a new recording.
- Typed recording input is restored together with the recording screen. Until it is opened, the draft is carried through a second lock as before.
- Passwords typed in Settings and the other password fields are never part of the draft.
- The address is reset to the bare path on lock, so it never names a holding.
