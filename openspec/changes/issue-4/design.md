## Context

The open vault, its data key and the form fields live in the app shell's memory. Locking drops them.

## Decisions

- **Idle timer:** a single timeout of 5 minutes, restarted by keydown, pointerdown, touchstart, scroll and input events while a vault is open. The length is a constant, not a setting.
- **Leaving:** the `pagehide` event locks the vault the same way the Lock button does, including the server sign-out, which is sent with `fetch(..., { keepalive: true })`. A page restored from the back/forward cache gets the sign-in screen because `pagehide` already cleared its state.
- **Unsaved input:** before the vault is dropped, the form fields are serialized and sealed with the vault's data key (the existing record encryption, with a record type that is never sent to the server). The sealed bytes stay in a module variable together with the account id, never in browser storage. After the next successful open of the same account, they are opened with the new data key and put back; they are discarded when the account differs or the page is reloaded. The data key is unwrapped from the same password and gives the same key, so the sealed input opens.
- **Locked screen:** the form fields are cleared with the vault, so nothing readable remains in the DOM.
