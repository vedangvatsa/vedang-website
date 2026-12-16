# Resend dashboard bulk delete — observation + automation loop (Brave)

Brave **Audience → Contacts**, **General** segment (`2db4b31c-7b5b-46b9-b2b1-98ae142d289b`). **Not** Daily1000 (`d707e197-265c-4029-9f94-304b6534857b`).

Parallel API trim: `scripts/resend-audience-trim.mjs --mode delete-file` — do **not** stop that process.

Extended notes also live in `Web3-Jobs/docs/resend-dashboard-bulk-delete-observe.md`.

---

## Operator / automation loop (authorized flow)

1. Open `https://resend.com/audience?segmentId=2db4b31c-7b5b-46b9-b2b1-98ae142d289b&limit=120&page=<n>`.
2. Confirm segment dropdown = **General** (not Daily1000).
3. Note **ALL CONTACTS** count (`AXStaticText` after label `ALL CONTACTS`).
4. Click header **select-all** checkbox (first `AXCheckBox` in table header row, left of `Email`).
   - AX `set_value` on the checkbox is unreliable; prefer coordinate click or scroll-to-visible on checkbox then click.
5. Press **Backspace** or **Delete** (opens bulk delete modal; toolbar also shows “N selected”).
6. Read confirm phrase from modal (do **not** hard-code `120`):
   - UI shows: `Type ` **`DELETE {N} CONTACTS`** ` to confirm.`
   - Accessibility: `AXStaticText` value exactly `DELETE {N} CONTACTS` (sibling of “Copy to clipboard”).
   - `{N}` equals selected row count (usually `limit=120` for full page).
7. Focus confirm `AXTextField` (placeholder `Enter contact email`) and type the **exact** uppercase string, e.g. `DELETE 120 CONTACTS`.
8. Confirm with **⌘↩** (`cmd+Return`) or press `AXButton` `Delete contacts ⌘ ↩︎` when enabled.
9. Wait for modal close + table refresh; re-check ALL CONTACTS decreased (~`N` per page, minus parallel API deletes).
10. Repeat same page or increment `page=` / pagination **Newer** / **Older**.

**Cancel modal:** `Esc` or `Cancel Esc` button. **Close:** `Close dialog`.

---

## Confirm string pattern

| Field | Pattern |
|--------|---------|
| Exact input | `DELETE {N} CONTACTS` |
| `N` | Integer; read from modal each iteration (typically 120 when `limit=120`) |
| Case | All caps `DELETE`, `CONTACTS` |
| Spacing | Single spaces: `DELETE ` + `{N}` + ` CONTACTS` |
| Punctuation | No trailing period |

Example AX snippet (modal open):

```text
[37] AXStaticText value="DELETE 120 CONTACTS"
[42] AXTextField placeholder="Enter contact email"
[43] AXButton name="Delete contacts ⌘ ↩︎"  # disabled until phrase matches
```

---

## Modal copy (captured 2025-12-11)

- **Title:** Delete contacts
- **Body:** Are you sure you want to delete **{N} contacts** and remove them from all segments? **This can not be undone.**
- **Instruction:** Type `DELETE {N} CONTACTS` (with copy-to-clipboard control) to confirm.

---

## Selectors (refresh each snapshot)

| Control | AX hint |
|---------|---------|
| Segment | `AXPopUpButton` name `General` |
| ALL CONTACTS count | `AXStaticText` following `ALL CONTACTS` |
| Header select-all | First table `AXRow` → first `AXCheckBox` |
| Pagination | Footer text includes `– {pageSize} items` **Newer** / **Older** |

**Avoid:** `Choose file: No file chosen` / CSV import — can spawn macOS **Open** sheet (`resend.com wants to open`) and block the delete modal.

---

## Computer Use loop pseudocode

```text
count_start = read ALL CONTACTS
for i in 1..10:
  assert segment == General
  click header checkbox (re-screenshot; coordinate_token required for clicks)
  key Backspace or Delete
  app_state → phrase = AXStaticText "DELETE N CONTACTS" → N
  type "DELETE {N} CONTACTS" into confirm field
  key cmd+Return
  wait until modal gone and (optional) count drops
  if blocked by file sheet: Cancel/Escape, retry
count_end = read ALL CONTACTS
```

---

## Session log (2025-12-11 automation)

| Event | Detail |
|--------|--------|
| Browser | Brave `pid=12203`, `com.brave.Browser` |
| Segment | General confirmed |
| Count at loop start | 128,312 → 128,130 → 127,933 (parallel dashboard + API activity) |
| Confirm pattern | `DELETE 120 CONTACTS` verified in AX |
| Blocker | macOS Open sheet for CSV in Downloads; dismiss with **Cancel** before continuing |
| API job | `delete-file` pid **20873** left running |