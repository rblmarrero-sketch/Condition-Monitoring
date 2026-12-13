# Condition Monitoring — what anyone working on this has to know first

> **READ `docs/PROJECT_FACTS.md` FIRST (CM_FACTS_V1, 25.10.2026).** It holds the current state of the system, kept
> together with the reliability project (askpi-site KB), and **it wins over anything in this file**. Out of date below:
> Yandex is deleted (20.10), every phone uses Google; `ADMIN_SECRET` IS set in the script editor and office deletes are ON
> (20.10); PECHANKA follows Drive including deletions (CM_FINAL_V1); the github-actions[bot] work-order commits are
> expected. When you redeploy `google-upload.gs`, keep BOTH the `ROOT_FOLDER_ID` and the `ADMIN_SECRET` lines from the
> editor. If your work changes one of those facts, update `docs/PROJECT_FACTS.md` in the same PR and tell the maintainer.

Baimskaya, Chukotka. 1,128 machines. Three surfaces, one engine:
`mobile/index.html` (the phone, offline-first PWA), `dashboard/index.html`
(the office) and `dashboard-next/index.html` (a second, PERMANENT office
surface — see "TWO OFFICE DASHBOARDS, BOTH PERMANENT" below; it is not a
redesign staged to replace `dashboard/index.html` and no cutover is
planned). All three load `mobile/report-core.js`, so a report change lands
in all three or none — and the same is true of any genuine bug fix
anywhere in the shared engine, not only the report path.

---

## TWO BACKENDS ARE LIVE: GOOGLE (FIREBASE PHONES) AND YANDEX (OLD PHONES)

**Corrected 2026-10-06 — Google is NOT retired.** Everything below this
section that says "Google is retired" or "never deploy `google-upload.gs`"
predates this and is superseded by it.

**Where the app reaches people:**

- **Phones: `https://relconditionmonitoring.web.app` (Firebase).** GitHub Pages
  is blocked at site. Pechanka (the company server) republishes the live branch
  to Firebase within 15 min of each push.
  **Since build 534 (2026-10-07) the source IS what Firebase serves** — the
  Google changes that used to be a Pechanka-only overlay are in the files:
  - the main slot's swap is `google-back-2026-10` (Yandex → Google Apps Script);
  - `postT()` leaves the `x.upload` listeners off for `script.google.com` URLs
    only (simple POSTs — Apps Script has no `doOptions` and cannot answer a
    preflight) and starts the overall max clock instead;
  - the landing page (`index.html`) opens `dashboard-next/`, classic linked in
    the footer.
  Pechanka's overlay (`docs/firebase/fb_overlay.py`) recognises all of this as
  "already in the source"; it is switched off (`cm_firebase.sh app-plain`), so
  Firebase BUILD = GitHub BUILD. A fix reaches the phones by the normal path
  only: branch → PR → merge into the live branch → Pechanka publishes (≤15 min)
  → BUILD bump makes every phone take it. There is no second copy to patch.
- **Office: `maintenance.vegadevelopment.com/cm/dashboard/` and
  `/cm/dashboard-next/`** — this branch, copied every 15 min, with
  `upload-defaults.js` replaced to use Pechanka's `/cm-api`
  (backend=`pechanka`; writes forwarded to Google; deletes paused during the
  changeover).

**The backends:**

- **Google Apps Script — main backend for Firebase phones, live again since
  2026-10-06.** Deployment `AKfycbwWJ1vb…/exec`, writing to Drive folder
  `CM_backup_Pechanka` (`ROOT_FOLDER_ID` `1cw-t83KlEZ8Nc103-iVbXKKBHNvxrS37`).
  `docs/google-upload.gs` is meant to be exactly what is deployed, with
  `ROOT_FOLDER_ID` / `ADMIN_SECRET` as placeholders in the repo — the real
  values are set only in the script editor. **`ADMIN_SECRET` is empty by
  decision**, so delete / rewrite / resolve are OFF on Google
  (`canDelete:false`); uploads and edits work.
- **Yandex — `https://baimskaya-cm.duckdns.org`** (`docs/yandex/function.js`
  under `server.js` on the VM) stays up for phones still on the old
  GitHub-Pages app until everyone has moved, then it will be switched off.
- **Pechanka collects both**: Yandex → Pechanka every 5 min, Google →
  Pechanka every 2 min. It never overwrites a newer file and never deletes.

**Rules (asked for 2026-10-06):**

- **Do not change** the swap/retire settings, the `postT` upload lines, or
  `ROOT_FOLDER_ID` / `ADMIN_SECRET` without asking the maintainer.
- **A backend change → ask which backend (Google Apps Script or Yandex) before
  deploying.** Keep `function.js` and `google-upload.gs` in field-for-field
  agreement either way; both are live code now, not one live and one archive.
- The destination id stays `gas` whichever URL it points at. Branch on the id,
  never on the URL.

## YANDEX DETAILS (still live for old-app phones)

The rest of this section was written while Yandex was the only backend. It is
still correct for the Yandex VM; read "Google is retired" in it as superseded.


**The live endpoint is `https://baimskaya-cm.duckdns.org`** — `docs/yandex/function.js`
running under `server.js` on a small VM. That is the only backend the fleet talks to.

Both changeovers in `mobile/upload-defaults.js` are **armed**, and every phone has
already done them once:

```
swap    "yandex-2026-08"      Apps Script URL  →  baimskaya-cm.duckdns.org   (main slot)
retire  "google-off-2026-08"  dest "mirror"    →  off                        (the Google copy)
```

So:

- **Never tell anyone to deploy or redeploy `docs/google-upload.gs`.** It is a
  retired backend. Saying otherwise has wasted the maintainer's time three times.
- A backend fix means **`docs/yandex/function.js`**, and it is not live on push —
  see the deploy steps below.
- `docs/google-upload.gs` is still kept field-for-field in step with `function.js`,
  for one reason only: *two backends for one document have to agree on what the
  document IS*, so a backend that is ever switched back on cannot silently
  disagree about the shape of a record. Keeping it in sync is correct. Deploying
  it is not a thing that happens.
- The destination **id** stays `gas` after the swap while its URL points at
  Yandex. Code that branches on `d.id === "gas"` is therefore talking to Yandex.
  Branch on the id, never on the URL.

### IF IT NEEDS THE VM, SAY SO AND HAND OVER THE COMMANDS

**Standing rule, asked for on 2026-09-14.** A change under `docs/yandex/` is not
live when it is pushed. So any answer that ships one must END with the deploy
block, ready to paste into PowerShell — never "this needs a VM deploy" on its
own, and never a pointer to this file. The maintainer is on Windows; the
commands are written for the terminal they actually have open.

State three things every time: **what** is waiting, **what it changes on the
running server**, and **what is still true until it runs** — a backend fix
described as done, sitting undeployed, is this project's signature defect with
a person's memory as the place the value gets lost.

A change that needs NO deploy should say that too, in one clause, so the two
cases are never confused.

Copy-paste block (also in `docs/yandex/VM-SETUP.md` §12, with the verification):

```powershell
ssh cmadmin@baimskaya-cm.duckdns.org
```
then, on the VM:
```bash
cd /opt/cm
sudo curl -fsSLO https://raw.githubusercontent.com/rblmarrero-sketch/Condition-Monitoring/claude/magnetic-plug-dashboard-llv4wc/docs/yandex/function.js
sudo curl -fsSLO https://raw.githubusercontent.com/rblmarrero-sketch/Condition-Monitoring/claude/magnetic-plug-dashboard-llv4wc/docs/yandex/server.js
sudo systemctl restart cm
sudo systemctl status cm --no-pager
```

`cm.env` is never among the replaced files.

**No double quotes inside a command sent through `ssh` from PowerShell** — it
strips them, so `grep "cm endpoint"` arrives as two arguments and a deploy that
worked reports a failure on its last line. Use a pattern that needs no quoting
(`grep cm.endpoint`). VM-SETUP §12 carries the case.

**Every expected number comes off the file in the repository as the instruction
is written, never from memory.** A check quoting the wrong figure reports a
working deploy as a broken one, and what the reader learns is to stop believing
the check. It has happened twice: `MEDIA_MAX` was quoted as 0 when the file's
own comment carries the old name once, and the `grep "cm endpoint"` quoting
above. Both deploys were fine.

**Always include a check that proves the NEW file is the one running** — a deploy that did not happen looks exactly
like one that did, which is how the request cut sat at two minutes for months
while everyone believed it was ten.

### Deploying a backend change

The phone and the dashboard are GitHub Pages — a push puts them in front of
everyone. **The server does not update itself.** Full procedure and failure
handling: `docs/yandex/VM-SETUP.md` §12. In short:

```
ssh cmadmin@baimskaya-cm.duckdns.org
cd /opt/cm
sudo curl -fsSLO https://raw.githubusercontent.com/rblmarrero-sketch/Condition-Monitoring/claude/magnetic-plug-dashboard-llv4wc/docs/yandex/function.js
sudo curl -fsSLO https://raw.githubusercontent.com/rblmarrero-sketch/Condition-Monitoring/claude/magnetic-plug-dashboard-llv4wc/docs/yandex/server.js
sudo systemctl restart cm
sudo systemctl status cm --no-pager
```

`cm.env` — the keys and the admin password — is **not** among the replaced files.

---

## TWO OFFICE DASHBOARDS, BOTH PERMANENT

`dashboard/index.html` and `dashboard-next/index.html` are both live,
production office surfaces, used by two different groups for real work,
indefinitely, in parallel, against the same live backend. **No cutover is
planned.** `dashboard-next/index.html` started as a redesign candidate and
that period is over — treating it as a staging area, a preview, or
"the one nobody's depending on yet" is now simply wrong, and every rule
below follows from that.

**BUILD lockstep is not optional for either file.** `dashboard-next/index.html`'s
own `?v=` tag used to be allowed to lag the mainline's `BUILD` on purpose —
correct while it was a candidate nobody's daily work depended on, wrong the
moment that stopped being true. Its tag now moves with `BUILD` exactly the
way `dashboard/index.html`'s always has: `tests/bump.cjs`'s tracked file set
includes `dashboard-next/`, and `tests/ver.cjs` checks its tags agree with
`BUILD` the identical way it already checks `dashboard/index.html`'s. See
"BUMP `BUILD` OR THE WORK DOES NOT REACH ANYBODY" below — there is one rule,
not a stricter one for `dashboard/` and a looser one for `dashboard-next/`.

**Every real bug fix goes to all three files, every time, with no
exception for "the redesign will get it eventually."** A genuine bug fixed
in `mobile/index.html`, `dashboard/index.html` or `dashboard-next/index.html`
must be checked against, and applied to, the other two wherever it applies
— not because a cutover is coming and the two dashboards need to match by
some future date, but because two real groups are relying on their own
dashboard being correct TODAY, and a bug fixed on one desk while the other
desk silently keeps the bug is this project's own signature defect
(a real fix rendered as nothing, for whoever is not looking at the copy
that got it) wearing a second-surface costume. This applies whether the
bug was found on `dashboard/` and needs porting to `dashboard-next/`, or
the other way around — dashboard-next is not the perpetual downstream
copy, either surface can be where a bug is found first.

**This does NOT mean the two dashboards must look or behave identically.**
`docs/dashboard-next-parity.md` carries the accumulated record of
DELIBERATE differences between them — redesigned layouts, reorganized
controls, a mockup's own chosen wording — found and confirmed, by direct
code reading, to be intentional choices rather than accidents. Those are
never "mirrored back" into agreement; doing so would silently undo a
real design decision under the banner of consistency. The dividing line is
the same this project already draws everywhere else: a DEFECT (the app
does something wrong, or something different from what its own design
intends) gets fixed on both; a DESIGN DIFFERENCE (the two pages were built
to look or work differently, on purpose) gets left alone and recorded, so
the next person reading the code does not mistake one for the other and
"fix" a difference that was never a bug.

**Both write to the same live backend, concurrently, from two different
office desks — and, checked directly rather than assumed, this was a real
gap, not an already-solved case of a familiar problem.** Two PHONES saving
the same round concurrently is why `saveOne()`'s rival-file mechanism
exists — a `headObj()` check before the write, a `~dev` variant name for
the loser, a conflict marker naming both. Neither `saveEdit()` (a
dashboard's correction/disposition save) nor `resolveConflict()` (a
dashboard's conflict resolution) has ever had any version of that: both are
dashboard-only paths with no device-id concept to build a rival filename
from, and confirmed directly against the deployed `docs/yandex/function.js`
(not inferred from reading it — see `tests/crossdashedit.cjs`, which drives
this through two real browser sessions, one on each dashboard file) to
silently and permanently destroy the loser's note, fields, assignments, or
resolution the moment a second desk saved the same key. No trace, no
marker, no error to either desk.

The fix that shipped is smaller than `saveOne()`'s own mechanism, on
purpose — turning these two into a full rival/device system was rejected as
too large a change to make safely under time pressure. `saveEdit()` and
`resolveConflict()` now back up the document they are about to replace to
`_meta/backup/<stamp>/<key>` (the same pattern `rewriteObject()` already
used for an admin rewrite, and a location the reader already excludes from
live records) before every overwrite, and the response carries an
`overwrote: {by, at}` (or `{by, keep, at}` for a resolution) field whenever
a real prior document — from a different author, or an already-resolved
conflict with a different decision — is what got replaced.

**The audit of 2026-10-01 showed that backup was not enough, and the write
is now checked.** The backup above copied "the prior document" — but two
saves that OVERLAP (B reads before A writes) both read the same prior, both
back it up, and A's correction lands in neither the live file nor any
backup. The old `tests/crossdashedit.cjs` fired its two saves one after the
other, so it could never see this. Three things now hold in
`docs/yandex/function.js`: every read-decide-write of an edit or conflict
document — `saveEdit()`, `resolveConflict()` and the phones' own
`markConflict()` — runs under `withDocLock(path)`, a per-document lock, so
overlapping requests are taken in turn; a client that names the version it
edited (`ifAt`, the server-stamped `at`; `""` = "I saw none") is REFUSED
with `{ok:false, conflict:true, current}` when that is no longer the
version on the server (`staleWrite()`, the same idea as `rewriteObject()`'s
`ifSha`); and whatever is replaced is still backed up first. **The lock is
per process** — true of this deployment (`server.js`, one Node process, one
VM) and not true of a multi-instance cloud function; say so before ever
moving it to one. A request with no `ifAt` is an older client and is let
through (serialised and backed up), never refused for predating the rule.

On the page: `CMDrive.saveEdit` reads the version from `CMDash.editBase(key)`
at the moment the request goes out (a copy from the folder carries the
server's `at` as `_srvAt`; an optimistic copy inherits it), queues saves of
one key from one desk one after another so a desk never clashes with
itself, and stamps the server's reply onto the page (`stampEdit`). A
refusal rolls the optimistic copy back as any failure does, then puts the
server's copy on the page (`adoptEdit`) and says who changed it and when
(`ed_conflict_by`), in the page's language. `CMDrive.resolve` names the marker's
`at` the same way (`conflictBase`). `tests/crossdashedit.cjs` runs
`tests/ya-srv.cjs` with `CM_BUCKET_DELAY_MS` so reads and writes take real
time and two requests genuinely interleave, and fires them with
`Promise.all`: two desks saving at once (one lands, one is refused and
then lands on top), two older clients at once (both kept, one live and one
in backup), two desks resolving at once, two phones' rival copies at once
(the marker names all three devices). Run against the pre-fix function it
fails 14 assertions, two of them outright data loss. `docs/google-upload.gs`
carries the identical check under `LockService`, unreached by live traffic
but kept in the field-for-field agreement this file requires of it.

---

## BUMP `BUILD` OR THE WORK DOES NOT REACH ANYBODY

`BUILD` lives in `mobile/index.html` and `mobile/sw.js`, and is repeated as the
`?v=` tag on every shared script in `mobile/index.html`, `dashboard/index.html`
**and `dashboard-next/index.html`** — about 59 places across the first two,
plus dashboard-next's own ~35. **Every change that touches those files has to
bump it.** dashboard-next joined this rule the day it stopped being a redesign
candidate and became a second permanent office surface — see "TWO OFFICE
DASHBOARDS, BOTH PERMANENT" below. There is no lesser tier of this rule for
it; a stale cache key on a dashboard a real group uses daily is exactly the
defect this section is named for.

This is not a version label. It is the cache key:

- `CACHE = "plug-capture-v" + BUILD` — leave BUILD alone and the service worker
  goes on serving the previous files to every installed phone, for ever.
- `checkForNewBuild()` fetches `sw.js`, reads its `const BUILD`, and **returns
  early when it equals its own**. An un-bumped build does not merely fail to
  arrive; the phone actively concludes there is nothing new.
- The dashboard's `?v=` tags do the same for the browser cache, and `#dashVer`
  reads its badge off those tags — so the page reports the stale number too.

It has already happened once: an entire body of work — the class-aware intervals,
the photo editor fixes, the send-state vocabulary, re-file, the conflict
comparison, the read-after-write confirmation — was written, tested, committed
and pushed while BUILD stayed at 162. Pages published all of it and not one phone
saw any of it. The pure form of this project's signature defect: a real change
rendered as nothing.

To bump:

```
sed -i 's/v=<old>/v=<new>/g; s/const BUILD = "<old>"/const BUILD = "<new>"/; s/const BUILD="<old>"/const BUILD="<new>"/' \
  mobile/sw.js mobile/index.html dashboard/index.html dashboard-next/index.html
node tests/ver.cjs
```

`tests/ver.cjs` checks the stamps agree **with each other**, on all three
files — it runs the identical check against `dashboard-next/index.html` that
it always has against `dashboard/index.html`, not a lighter one. It cannot
know whether a change should have bumped them, and it passed every run while
the fleet sat on a stale build — agreement is not freshness.

**`tests/bump.cjs` is the guard.** It asks git instead of the page: since the
commit that introduced the current BUILD, has any file under `mobile/`,
`dashboard/`, `dashboard-next/` or `data/` changed — committed or still in the
working tree? If so the number is stale and the work is invisible, and it
prints the exact sed line to fix it. It runs in under a second, needs no
browser, and is first in `tests/runall.sh`.

**In CI both checks now block** (audit of 2026-10-01). `ver.cjs` ran in
`build-freshness.yml` behind `|| echo "::warning::..."` because the runner had
no browser, so it failed every run in silence; the job now installs Chromium
and a failure stops the job. The post-publish check is `tests/livebuild.sh`
(runnable by hand): it read the expected build with a pattern that wanted
spaces round the `=` while `sw.js` writes `const BUILD="492"`, so it died on
its first line on every push and never asked the live site anything, and it
never looked at `dashboard-next/` at all. It now reads the build tolerantly,
says so in words when it cannot, and checks the phone, both dashboards'
`?v=` tags and the normalizer on the public URLs.

**Run it before every push:**

```
node tests/bump.cjs
```

The full sweep takes about ninety minutes; this takes one, and it is the check
that decides whether any of the work reaches a human being.

---

## THE UPDATE HAS TO REACH THE PHONE BY ITSELF

Bumping `BUILD` is necessary and it is not sufficient. A build sitting on
GitHub Pages that no handset has fetched is the same as no build at all — the
signature defect one level up: real work rendered as nothing, this time by
never arriving.

**Standing rule for every change: assume nobody will ever tap "update".**
An inspector at −40 with gloves on, mid-round, will not read a banner and will
not go looking for a version number. If the update needs a decision from them,
it does not happen. Every technician's phone must end up on the new build with
no action taken by the technician, and the manual route exists only as the
last resort for a phone that has somehow fallen behind.

What the app already does — verify these still work after touching anything in
this path, because each was added to close a real gap:

| When | What happens |
|---|---|
| 1.5 s after boot | `checkForNewBuild()` |
| every 5 minutes, always | `setInterval(checkForNewBuild, 300000)` — a phone is opened at the start of a shift and never closed, so "check on open" means "checked once, twelve hours ago" |
| the app becomes visible | `visibilitychange` → check **and** apply |
| the radio comes back | `online` → check |
| a newer BUILD is seen | `reg.update()` starts the download **immediately**, without waiting for a tap |
| the download completes | the worker takes over only once every essential file is cached — `sw.js` refuses to `skipWaiting()` on an incomplete precache |
| a download stalls | every file is fetched under one deadline for headers AND body (`FILE_WAIT`, abortable). Until build 260 the timeout raced fetch(), which resolves on the headers, so a stalled stream held an install open for a whole shift and every later check did nothing (`tests/updheal.cjs`) |
| a build cannot finish downloading | the install FAILS (throws) when a build is already in charge, so the worker is redundant rather than parked in waiting; the next ordinary check from ANY build of the page installs it afresh, reusing what is cached. A phone's very first install still activates incomplete, to serve the offline page (`tests/updheal.cjs`, `tests/swfail.cjs`) |
| the round is saved | `applyUpdateIfIdle()` — reloads the moment the app is idle, so the new build lands between rounds and never mid-capture |
| a round is left half-walked | a draft counts as work only while somebody is working on it: after `IDLE_MS` (3 min) with no touch, key or typing, `busy()` is false, `reloadForUpdate()` flushes the draft and reloads, and `offerDraft()` brings the round back WITHOUT asking (`cm_resume_silent`). Until build 263 an abandoned draft blocked every update for as long as it lived. A dialog on screen still waits (`tests/autoupd.cjs`) |
| the check fails | **it re-arms itself**: `armCheck` 20 s backing off to 5 min (`CHECK_MIN`/`CHECK_MAX`), so the build lands seconds after the server is reachable again, not at the next five-minute tick. The deadline is `CHECK_WAIT` (25 s) over headers AND body — until build 264 it was 8 s, which a one-bar link misses. `UPD` (`window.__upd`) records every check — when, what the server said, why it failed — and `#updDiag` under the version line prints it: surface (installed app / browser tab), host, reason, last time the server answered, next try. The readiness card reads the same record; it never says "the newest there is" without having heard from the server (`tests/updretry.cjs`) |
| the page's own fetches all fail | **the worker asks instead** (`sw-check`): it fetches `sw.js` from its own process — separate connection, Safari runs workers out of process — and if the server is ahead calls `self.registration.update()` from in there. Build 262 in the field: a Safari tab on a phone with signal read "No signal" on every request while the installed app on the same phone reached the server in the same minute |
| nothing reaches the server for 8 min while the phone reports a network | `stuckHeal()`: STUCK_N (5) failed checks over STUCK_MS through both paths, `navigator.onLine` true, a worker in charge, nobody working → `reloadForUpdate()` once, at most every STUCK_GAP (1 h, `cm_stuck_reload`). iOS is known to hand a page brought back from the background a dead network until it is loaded again; a reload under the worker is served from the cache and costs nothing offline |
| the app is CLOSED | **(retired with the Yandex VM on 20.10.2026: nothing sends Web Push now; only Android's Periodic Background Sync still wakes a closed app, see build 566 below)** the worker is woken by a push (sw.js `wake`): the VM sends one when a build ships (it polls Pages `sw.js` every 5 min and remembers the last build in `_meta/push/_state.json`), when the folder changes (debounced 3 min, at most one per 15 min) and once a day at `PUSH_DAILY_UTC` (18:00 UTC = 06:00 Baimskaya). The woken worker fetches the build, finishes its cache, prefetches the fleet list from the phone's cursor (`cm_config` cache, key `__team-prefetch` — no `./`, because `tests/lint.cjs` and `static.cjs` read every `"./…"` in sw.js as a file to precache — merged by `teamPull(…, pre)` at the next open, even an open in the pit), counts the queue, and shows "Ready for the field" / "Not ready" — iOS REQUIRES a notification per push. Subscriptions are the document `_meta/push/<sha>.json` (`op:subscribe`/`unsubscribe`, `action=vapid`); the keys are `VAPID_*` in `cm.env` or `/opt/cm/vapid.json`, generated by server.js. Crypto is RFC 8291/8292 by hand, held to the RFC's own vector in `tests/bgpush.cjs`. **The one tap that cannot be removed: "Allow notifications", once, on an installed app** — the readiness card asks for it. Android also gets Periodic Background Sync. The worker cannot SEND the queue (that needs the page): the notification says "N rounds still to send — open the app" |
| the readiness check | **runs itself**: at boot, after every send, every 10 min in front, on coming to the front. A loud verdict (work not away, update unfinished, storage, setup) goes on the bar at the top of the capture screen and, when notifications are allowed, into one notification per change. Nobody opens System to learn they are not ready |
| `navigator.onLine` says anything | **nothing is gated on it.** It means "an interface is attached" and is wrong in both directions. The check, the pull, the send, opening a round, the full re-read, the speed probe — all ask; a phone with no network fails the request in a millisecond and is treated as offline in the catch (not as a failed pull, no note). The flag only chooses wording: "No signal" is said only when the phone itself reports no network, otherwise the host and the reason are named. Tests that want a phone in the pit point `up_dests` at `http://127.0.0.1:9/exec` (nobody listens) — faking the flag alone no longer keeps the app off the network |
| nothing else worked | the banner, and `#forceUpdate` → `updateNow()`: asks the worker to fetch the build, waits for it to be proven complete, reloads. If it cannot finish, nothing changes and the label says so |

**A build's cache holds only that build's page.** Until build 343 the worker
revalidated `index.html` on every open and put whatever the server sent into
its OWN cache — so with a newer build on Pages and its install unfinished, the
old worker served the new page against the old scripts: a mixture of two
releases, and offline a 503 for every `?v=<new>` module. `keepPage()` reads
the `const BUILD` out of the page and refuses one that is not its own,
starting the install instead (`tests/swmixed.cjs`).

**A queue that cannot be read is not an empty queue.** `pendingCount()`
answers `null` when IndexedDB fails, never `0` — `0` disarmed the retry
clock and painted "All sent" over fifteen waiting rounds. The pill, the
badge, the queue screen and the sync bar all say "queue could not be read"
(`net_qbad`) instead (`tests/recovery.cjs`).

**The read-back puts a missing file back on the send list.** A file the
server lists as missing, empty, or SHORTER than what was sent is re-sent —
only that file, at most `CONF_RESEND_MAX` times per revision. A file the
server holds LARGER than what was sent is a different file: recorded on
`conf.differs`, named on the row, never overwritten from the phone. Two
rules keep that from looping: the listing is searched under the name the
server said it FILED the file as (`STORED`, a rival device's `~DEV`
variant), and a listing entry with no size makes no finding (`null`, not
0). **A test mock that accepts an upload must list it afterwards** —
`tests/mock.cjs` records single-file POSTs in `UPLOADED` for exactly this
reason; a mock that accepts and forgets now makes every round re-send.

**The readiness card routes a waiting queue by what is wrong with it**
(`yardCheck` §5): a photograph that needs recovery (`localState:
"unreadable"`, no `serverHeld`) → "Recovery inventory"; a queue nobody has
attempted for `STALL_MS` while the server answers → stalled, assistance;
otherwise waiting, and "Connection interrupted. Upload will resume
automatically." when the last failure was the link. Verdict keys
`queue_recover` / `queue_stalled` outrank `queue`.

**A photograph the phone can no longer read does not hold the round when
the manifest's receipt proves the server holds those bytes** (`serverHolds`:
receipt sha256 equal to the wire or stored hash). It is marked
`localState:"unreadable"`, `serverHeld:1`, said on the row, and never
sent; without the receipt the round waits and the photograph is named.

**`recover.html` is also the recovery inventory** (`#inventory`): read-only
— every round, every attachment with the manifest's claim beside what the
phone can read now, and an export one file at a time (record JSON per round,
readable photographs under the app's own names, `RECOVERY_REPORT.txt`
naming the rest with their server copies). The app's own ZIP no longer
aborts on one unreadable photograph and reports real counts
(`tests/recoverinv.cjs`, `tests/recovery.cjs`). The dashboard's file index
says when it could NOT be refreshed (`CMDrive.mediaIndexState`,
`tests/medstale.cjs`) instead of handing back the stale count as fresh.

**A photograph one reader refuses is not a photograph the phone has lost.**
Read off a handset on build 347: every photograph of every round failed in
`FileReader.readAsDataURL` — "can no longer be read … Retake the position",
62 attempts on one round, zero photographs on the server — while the same
phone's recovery inventory read every one of them in full through
`blob.arrayBuffer()` four minutes later and hashed them to the manifest. The
same phone had stored 3–5 MB camera originals for every round since
2026-09-12 21:45Z where every earlier round held 300–1,100 KB, because
`createImageBitmap` had been refusing the same files and nothing was shrunk.
`readBlobBytes` asks `arrayBuffer()`, then FileReader as an ArrayBuffer, then
as a data URL, and calls a file unreadable only when every reader has refused
it — the error carries each reader's verdict (`e.readers`) and the banner
prints them (`up_noread`), and never tells anybody to retake a position.
`decodeImage` falls back from `createImageBitmap` to an `<img>`. The upload
reads each photograph ONCE, decodes from a memory copy of those bytes, and
sends the stored file again only where nothing shrank. A test that wants a
reclaimed file must rig ALL THREE readers (`tests/staleblob.cjs`,
`tests/recovery.cjs`); one that rigs FileReader alone is the field case, and
the photograph is expected to be SENT (`tests/readpath.cjs`).

**A FAILURE WITH NOWHERE TO GO STILL LEAVES A MARK** (`bad`, `window.__errs`,
build 372). `try{ dbDel(DRAFT_ID); }catch(e){}` reads as a guard and catches
nothing: the call returns a promise before it can fail, so the catch never runs
and the failure becomes an unhandled rejection — which neither surface listened
for. Six had shipped. The one with a round in it is `resetForm()`: on a phone
whose IndexedDB refuses writes the draft outlives its own round and
`offerDraft()` restores it on the resume path WITHOUT ASKING, which is how one
walk reaches the folder twice (`draftStale` makes that path ask). The others
were the readiness card at three call sites — a rejection left the card showing
its previous verdict — the worker's config mirror and `askPersist`. The cut is
in two places, not six: `bad(where,e)` plus `unhandledrejection` and window
`error` listeners ABOVE EVERY OTHER SCRIPT on both surfaces, so a failure
nobody handled is recorded anyway, including in code written later; and
`tests/audit-scan.cjs` refuses a sync `try` around a call the file declares
`async` (`tests/norej.cjs`).

**AN IDLE OFFICE PAGE MAKES NO WORK FOR ITSELF** (build 374). Equipment
History, a unit with photographs, a backend attached: the whole history
destroyed and rebuilt every 15 ms — 210 repaint batches in three seconds,
measured, with nobody touching the page. `renderHistory()` ends by asking for
the unit's photographs, `pullDrivePhotos()` repaints when photographs arrive,
and `ensurePhotos()` answered with how many the unit WANTS rather than how many
that call ADDED, so with everything cached it was truthy for ever. Under it,
the cache pass held every stored copy to the INDEX's claimed length — right for
a re-sent round landing under the same name with other bytes, but a file whose
index size is simply wrong is then dropped and refetched on every pass, with a
request in it. What a person sees is not "slow": it is a photograph that cannot
be CLICKED, because the card is rebuilt under the cursor before the press
lands. The pull reports what it added; the cache is held to our own measurement
once we have one, and `stale()` remains the one place "the index now says a
different length" is answered (`tests/noloop.cjs`).

**THE UPLOAD IS PREFLIGHTED, AND `function.js` ANSWERING OPTIONS IS LOAD-BEARING.**
`postT` is an XMLHttpRequest because fetch cannot watch its own upload, and
ATTACHING ANY LISTENER TO `xhr.upload` makes a request non-simple whatever its
content type — so "both clients send text/plain, so no preflight is needed"
stopped being true the day the idle timeout arrived, silently, and two comments
went on asserting it. Live it costs one round trip an hour, not one per file
(`Access-Control-Max-Age: 3600`). Two things follow: this endpoint must GO ON
answering OPTIONS — remove it and every photograph and sidecar stops uploading
everywhere at once — and the retired Apps Script has `doGet` and `doPost` and no
`doOptions` and cannot serve one, so switching the old backend back on is NOT a
one-step fallback. `tests/audit.cjs` §8 asserts the preflight happens and is
answered.

**A RED SUITE THAT NOBODY READS IS THE NOISE THE NEXT FAILURE HIDES IN.** Four
suites — `phase3`, `prevmeas`, `wedge`, `audit` — were carried as "known" for
months. Every one was correct; one was reporting the re-render loop above. None
needed a judgement call to diagnose: a DOM mutation counter, a request log, a
stack trace and the app's own constants settled all four. Three of them were
keeping their own copy of something the app owns — a page count the report's
stated shape had outgrown, a 30 s deadline where the app gives
`TEAM_TIMEOUT_FULL` 150, a network flag flipped while a paint was still in
flight (`netfresh`, which failed under load and passed alone, i.e. "flaky").
**A failing suite is fixed or explained the same day; it is never carried.**

**AND EVERY INSTRUMENT PROVES IT CAN STILL SEE, ON EVERY RUN.** A clean report
and a blind one are the same text, so each tightening of a check is a step
toward one that looks at nothing and never complains. `tests/audit-scan.cjs`
plants one fault of every kind it knows and reports a check that misses its own
as BLIND, in place of the clean bill; `tests/crawl.cjs` plants a throw and a
`console.error`; `tests/noloop.cjs` plants a repaint. Each also states what it
READ — the language tables' sizes, the constants compared, the screens visited —
because a zero over a zero is not an answer. The scanner's own first two
answers were wrong in exactly the two shapes this project produces: 86 findings
that were artefacts of its parser, then silence caused by a lexer that did not
know a regex literal from a division and read a template literal as "up to the
next backtick". Every unit's braces must balance to exactly zero; that balance
is the proof the reading is real.

**NOTHING REACHES STORAGE THAT THIS PAGE HAS NOT READ END TO END** (`ownBytes`,
called unconditionally from `intakeNoted`). Read off a handset on 2026-09-14,
38 GB free and every earlier photograph cleared: `1 photo(s) could not be read
… (NotFoundError)`. `NotFoundError` is the whole diagnosis and it is not build
347's fault — NotReadable means the bytes resist, NotFound means the file the
Blob points AT is gone, which is also why all three readers failed together.
A `File` from `<input type=file>` is not bytes: on WebKit it is a reference to
an item in the browser's temporary store, `new File([thatFile], name)` copies
the REFERENCE (the spec permits a lazy copy and WebKit takes it), and iOS
clears the camera's staging file on its own schedule — IndexedDB is then
holding a faithful pointer to nothing. Six paths returned the picker's own File
to storage: a JPEG already inside the limit, a re-encode that came out no
smaller, a video, bytes that are not a photo type, "Original" chosen on
purpose, and a HEIC the decoder refused. A frame that went through the canvas
in `reencode` came back as a blob the PAGE had made — which is why one round on
that phone verified byte for byte in the same hour another lost every
photograph. The read is unconditional, a canvas blob included, because a rule
with an exception is a rule somebody has to remember; and it is the earliest
possible detection — it happens with the inspector still at the machine, where
retaking costs ten seconds, not at the upload after they have driven away. A
file that is ALREADY gone is kept, never discarded, and said as its own reason
(`gal_odd_own`, via `intakeWhyKey`). The `?` in a saved round's thumbnail is
this same defect showing itself hours earlier. `askPersist()` is asked at boot,
not at the first save (`tests/ownbytes.cjs`).

**An upload is dead when its bytes stop moving, not when a clock runs out.**
"Press Sync four times and it goes through" (build 348): `fetchT` gave a POST
90 s whatever it was doing, a 4 MB original at 55 KB/s needs 100, the server
kept the file the client abandoned, and the next press found it and gave up
on the next one. `postT` (XMLHttpRequest, because fetch cannot see its own
upload) bounds a POST by `UP_IDLE` of silence while the body goes up,
`UP_REPLY` once it is all up and the server is hashing and writing it, and
`UP_MAX` outright; the error is the app's own timeout sentence
(`tests/upidle.cjs`). `fetchT` stays for GETs and the ping.

**A BATCH THAT PARTLY FAILED IS A FAILED BATCH.** `putBatch` threw only when
EVERY file of a chunk was refused, so a reply of `{saved:3, failed:1}` returned
as success: the lane took the chunk as done, the round went `up:1` with a
photograph never sent, and the read-back was its only rescue — once. It now
raises on any `failed` entry; the names that landed are already in `sent`, so
the retry costs only the file that failed. A receipt saying `verified:false`
counts as failed too (the server measured its own object and the check did not
agree), and `function.js` re-writes a "duplicate" whose read-back now fails
instead of answering "already here" for ever.

**THE SAME NAME AT THE SAME LENGTH IS NOT THE SAME FILE.** `landedAnyway` — the
lost-reply recovery — also reads the listing's `updated` and requires the
folder's copy to have been written since the request began (`LANDED_SKEW` for a
phone clock that runs ahead). Without it an edited round's re-sent sidecar, very
often the same byte length as the one already there, was marked sent, never
sent, and read back as confirmed.

**A POST IS NOT CUT SHORT BY THE SERVER EITHER.** `server.js` set
`requestTimeout = 120000` believing it was lengthening Node's default; Node 18's
default is 300 s, so it was SHORTENING it to two minutes — under the phone's own
`UP_CLOCKS.max` (900 s) and under what a 2 MB batch takes at the 55 KB/s a
handset measured with three lanes sharing the link. That is the shape of "press
Sync four times": each press lost the slowest request, the others landed, and
the last press found little enough left to fit. It is 960 s now, with
`headersTimeout` short and `MAX_BODY` still the guard. **This is a VM change and
is not live on push** — see the deploy steps. `putAll` also drops to one lane
while any chunk is over `LANE_SOLO_BYTES`.

**A PRESS DURING A RUN IS KEPT, NOT DROPPED.** `syncNow` returned immediately
when `syncing`, and the run it collided with was usually the retry clock's,
twenty seconds after the error the inspector was reading — a press that did
nothing looked exactly like a press that failed.

**A PHOTOGRAPH OUT OF THE GALLERY IS BROUGHT INTO ONE SHAPE** (`standardise`,
`sniffType`, `reencode`): the BYTES decide what a file is, not the picker's
`type` — an empty type, `application/octet-stream` and `image/heic` all failed
`isPhotoType` and skipped the shrink entirely, so a 12 MP frame went into the
queue whole. Every photograph is re-encoded to JPEG at `photoPx()`; a frame
already JPEG and inside the limit is handed back untouched. What this phone
cannot convert (HEIC on Android) is KEPT, named with its real extension —
`extOf` used to call everything `.jpg`, which is how an intact file became a
broken frame in the office — and said out loud (`gal_odd_heic`). `intake`
returns the attachment as it always did; `intakeNoted` returns the reason as
well (`tests/intake.cjs`).

**THE OFFICE NORMALISES IDENTITY ON THE WAY IN TOO** (`idType` / `idDate` in
`dashboard/index.html`, the phone's `teamType` / `teamDate` word for word). It
did not, and every index it builds is keyed on the raw strings: a sidecar
written `insp` or `31.07.2026` was dropped from Due in silence and listed as
NEVER INSPECTED, while the phone counted the same round as walked. The office
also READS DELETION MARKERS now (`setDeleted`, a tombstone set): only the
browser that pressed Delete removed the round, so a second desk kept it in every
count and report for as long as its cache lived. `autoRefresh` is no longer
gated on `navigator.onLine`.

**THE DATE A DEFECT WAS RAISED IS NOT THE DATE SOMEBODY PLANS TO FIX IT.**
The Defects raised register read its date off **"Start date plan"** — the
second candidate in `CM_FIELDS` and the one this workbook has — so a defect
written up this morning and scheduled for the 28th was filed under the 28th,
the panel sorted newest-first on a column of FUTURE dates, and the twelve rows
dated next week sat above everything raised today. From a desk that is exactly
what a stopped feed looks like: *"already 24 hours since Defects raised
updated, but it has been updated in FTP every hour"* — while the file behind
it had refreshed six times that day. The workbook's own column is
**"Work request creation date"** (58 of 61) and it is now the only thing
`date` is read from; the planned start and the detection date are carried in
their own fields (`planStart`, `detected`), every row says which of the three
it was filed under (`dateFrom`), and the file totals them (`cmDateFrom`) so a
future workbook that stops carrying the creation date makes the panel SAY so
instead of quietly sorting on the plan again. A fallback is not a degraded
answer to this question — it is the answer to a different one
(`tests/cmraised.cjs`).

**AND THE CAUSE IS WRITTEN IN THREE PLACES, AT THREE DIFFERENT MOMENTS.** The
register read it off `WODefect cause` — the WORK ORDER's field, which the
office named and which is correct — but 1C only fills that once a work order
has actually been raised. Measured on 2026-09-14: of 48 defects, every one of
the 19 at status "Registered" had a blank cause and every one of the 29 past it
had one. Not eighteen of nineteen. All of them. A defect at Registered is still
a WORK REQUEST and the cause the inspector typed is in `WRDefect cause`, so a
field the site treats as mandatory printed an em-dash against an answer that
had been given. All three are read now, in the order 1C settles them (work
order, then request, then certification), each row records which one it came
from (`causeFrom`) and the file totals them (`cmCauseFrom`) — so "nobody has
typed one yet" can never again be confused with "this file looked in the wrong
column", and the office gets a number to chase instead of a row of dashes.

**ONE WORK ORDER, ONE CAPTION IN THE PLAN GRID.** A tier includes the tiers
below it, so TK156's 4,000 h order is four rounds — and each one printed the
same `WO-015691` and the same `4000h · 13.09` under its own pill. Four
identical captions in a cell 90 px wide is three lines of noise in front of the
one thing a planner is reading, and it made the fortnight grid three times
taller than the work in it. The rounds of one order on one day share a caption
now: pills on one line, the order and the hours once beneath them, each pill
titled with its OWN round name. Nothing is merged across orders — two orders on
one day are two visits — and the key is every word the caption would say
(order, hours, plan date, and whether it is a pre-check), so two entries share
one only when it would have been identical.

**AND NOTHING IN A CELL MAY READ AS A CLOCK TIME.** The caption said
`1000h · PM 07.09`, and at 11 px mono the interpunct is a colon and "PM"
after a number is a meridiem, so it spelled **ten in the evening** — on data
that carries no time at all. Reported from the office as "what's with the
time in INSP?". It is `1000 h` with a space now, and the pre-check note is
its own line in words. `tests/progchg.cjs` fails on any cell text matching a
clock shape or containing a bare "PM".

**A ROUND WALKED AHEAD OF ITS SERVICE IS MARKED IN A CHANNEL COLOUR CANNOT
TAKE AWAY.** The General Inspection is carried out `PA_PREINSP_DAYS` before
the service it belongs to, so it sits three columns left of the order it is
for — and that was said in the FILL alone, amber for a pre-check. A pill on a
day already gone turns red for being late and red wins, so exactly the
pre-checks somebody most needs to see lost the only mark saying what they
were, while the subtitle went on promising "General Inspection is
highlighted". It carries a **dashed ring** (`.pa-pre`) now, which is
orthogonal to the fill and survives greyscale and print, and the caption
states the gap **measured from the two dates on screen** — `3 d before
service 10.09`, `the service is today`, `service was 01.08 — not carried
out`. Never the rule's own 3 quoted back: a pre-check clamped forward to
today, or one whose service has passed, is not three days ahead of anything.
The key under the grid shows the ring rather than describing it.

**AN UNREADABLE DOCUMENT IS COUNTED ONCE, BY NAME.** `action=records` now
returns `failedKeys` beside `failed`; the phone keeps the set (`badNote`). The
count used to be ADDED on every incremental pull, and an unreadable document
sits on the cursor — so one bad file made the Due screen's warning climb by one
every five minutes, 288 times a day.

**A COMPONENT IS NEVER PRINTED IN TWO HALVES, AND THE RULE THAT PROMISED THAT
MATCHED NOTHING.** `atomBands` tells the cutter where a fold may not fall, and
its list said `.cell` — a class no element on this report has ever carried. The
component card is `.cel`. One letter: no error, no warning, nothing protected,
for as long as the list has existed, and a filter card sheared across the page
break in a signed PDF. The height cap was the second half: a literal 520 canvas
pixels, about a fifth of a page, where a card with a photograph is 814. It is
one page's worth now, passed in by the paginator — anything that CAN fit on a
page is moved whole, anything taller must still break or the document never
advances. `tests/rptclean.cjs` puts `.cell` back and watches a 631 px card get
cut, so the selector can never again select nothing in silence.

**"NOT RECORDED" IS FOR A FIELD THAT SHOULD CARRY SOMETHING AND DOES NOT.** A
position graded Normal with no defect has no direct cause and no detection
method, and printing "Not recorded" against it says an inspector left a form
half-filled when what happened is they found the machine in order — the
false-alarm half of this project's signature defect. `tbClean`/`tbNA` give a
clean position an em-dash and keep "Not recorded" wherever a finding makes the
field expected. The Maintenance action strip is the same story one level up:
`flagged` counted `it.action`, EVERY position carries one (a Normal one carries
"Monitor / re-inspect next PM"), so a round of nothing but 1s printed five
empty fields. It counts a defect, a cause or a grade of 3 and up; a clean round
gets one sentence — and still gets the heading, because an absent section reads
as a lost one.

**THE INSPECTOR'S OWN WORDS REACH THE OFFICE SHEET, IN THE GRADE'S INK.** A
table-bodied round — FC, INSP, TEMP, GET — had no column for the comment and no
row under the position, so everything an inspector typed about a filter was on
the phone, in the record, in the export, and nowhere on the document a
superintendent reads. `typeTable` gives it a `.rnote` row under its position.
The colour is `GRADE.TEXT`, a ramp of the same five grades **as ink on white**:
the chip HEX is a fill and set as 10.5 px type its middle collapses (the amber
is 1.83:1). The ink ramp measures 5.9–6.8 against white, past the report's own
floor. Never use `HEX` for text; never use `TEXT` for a chip.

**THE MASTHEAD IS NOT REPEATED THREE CENTIMETRES BELOW ITSELF.** The four-cell
MODEL / SMU / INSPECTED BY / LOCATION strip went on 2026-09-14: the subtitle
line already says the unit, the date, the SMU and the model, and the approval
table already names the inspector with the date beside it. What was only there
is the location, and that is one quiet line when the round carries a fix and
nothing when it does not. `metaStrip` still exists and still answers — it just
answers with the one fact the sheet does not already hold.

**THE CONDITION SCALE IS COLOUR-CODED AND THE COLUMN IS NAMED AS ISO NAMES IT.**
The scale wears the sheet's own five colours as filled swatches with the number
inside and the name beside, so it maps to the chip above without the reader
carrying five pairs in their head, and so it still maps in monochrome. The cell
headed LEVEL is headed SEVERITY / ISO 14224 and carries the class code
(`GRADE.iso`: NOF · INC · DEG · DEG · CRI) after the grade's own name.

**THE GRADE ALREADY KNOWS BY WHEN.** A target date is filled in rather than
asked for: 3 gets the next planned service for that round on that machine
(`DUE.days` with the class AND the unit, so DZ011's 500 h filter cut is its
own), 4 gets seven days, 5 gets tomorrow (`GRADE_DUE_DAYS`, `defaultTargetFor`).
A default and not a rule — only into an empty field, written into the record the
same instant it appears, and never over a date somebody typed.

**THE REPORT CARRIES ITS OWN FONT AND ITS OWN RESOLUTION.** `CMR.FONT_CSS`
embeds CM Sans (a kerned subset of Liberation Sans, Cyrillic in full, ~15 kB a
weight) as data URIs — a relative font URL would resolve against the wrong
directory on the office page, and `system-ui` meant a different set of glyph
widths, line breaks and page counts on every device. **Keep the `kern` feature
when re-subsetting**: the first subset dropped it and every capital T grew a
gap. The default raster scale is `2.4` on both surfaces (`RPT_SCALE`,
`DEF_SCALE`, `PHONE_PDF`) — the page IS a bitmap, so the scale is the print
resolution: 105 ppi × scale on A4, i.e. 253 instead of 190. The matrix timed the
same nine pages at 207/209/208 s across three qualities, so this costs size
(~290 kB a page), not time. Nothing in the report is lighter than `#5b6670` and
no label is under 9.5 px; `.alt` — the second language — is `.94em`, not
`.84em`; the vector footer is 8.5 pt at `#5b6670`. `CMR.PHOTO_PX` / `PHOTO_Q`
say once how big a photograph goes in, and the phone reads them.

**A TEAM SHEET SAYS WHEN IT IS MISSING PHOTOGRAPHS.** `teamPhotosFor` returns
what it asked for and what arrived; a deadline that expired mid-fetch used to
print three photographs where six were taken with nothing on the page saying so
(`rep_nophoto_part`, and `norm.gap` so the document's status can see it).
`rep_nophoto_off` was unreachable — it sat in the branch where there is no
destination at all.

**A PHONE THAT CANNOT WRITE DOWN WHAT IT SENT SAYS SO, LOUDLY.** Read off a
handset on 2026-09-13: nineteen rounds "waiting to upload", every one of them
already complete on the server — checked file by file against the folder, all
23 rounds that phone held, 18 byte for byte and 5 at the resized size the app
is designed to send (that phone stored 2–5 MB camera originals and shrank them
at upload; on 11 and 12 September the manifest and the folder match exactly,
because those were shrunk at capture). The phone's IndexedDB was refusing
writes, so `fresh.up = 1` could never be stored, the queue never shrank, and
every run sent all nineteen again over a pit link. `bookFail` holds the rounds
whose upload finished and whose bookkeeping failed, and the readiness card
says it in those words — the count, and that the server has them verified.
**It does NOT skip the record on the next run**: the retry is also what marks
the round up the moment the phone can write again, and it re-sends nothing to
do it, because `sent` already holds every name (`tests/recovery.cjs` §7 caught
exactly that when the first attempt skipped it). The verdict key is
`storage_nowrite`, ranked BELOW `queue_recover` and `queue_stalled` and kept
apart from `storage`: a quota estimate is the browser's opinion and reads
comfortable while the writes are already failing. The same phone also throws
`NotFoundError` on photographs the OS has reclaimed, which fails locally in
under a second — that is the "instant error on pressing Sync", and no request
was ever made.

**A SUBSCRIPTION THE PUSH SERVICE REFUSES IS RETIRED BY THE END THAT KNOWS.**
Read off the VM on 2026-09-13: six of seven handsets refused by Apple with
`BadJwtToken`, two of them since 6 September — every build push, every folder
push and every daily readiness push lost, with nothing visible but a log line
claiming the phone "re-subscribes by itself at its next open". It does not, and
it cannot: the phone decides by reading the key its subscription was MADE with,
Safari does not expose it, so the phone falls back to what the page remembers
storing — which matches — and a dead subscription is indistinguishable from a
live one from the handset. So `pushAll` counts consecutive 401/403 on the
subscription document and drops it at `PUSH_BAD_MAX` (2, not 1 — a push service
can have a bad minute and retiring a healthy phone costs it every wake-up); a
success clears the count; `op:"held"` lets a phone ask whether the server still
has it, and the phone acts on `held:false` ONLY, never on silence
(`tests/pushdead.cjs`). Both backends answer `held`.

**THE 1C PULL REFRESHES ITSELF, AT BOTH ENDS.** `data/work_orders.js` is a
`<script>` tag: read once at load, never again — so an office screen opened at
the start of the shift showed the work orders as they stood at breakfast, all
day, while the inspections beside them refreshed every three minutes.
`woRefresh()` fetches the file every `WO_MS` (10 min) and on returning to the
tab, parses the object out of it as JSON rather than evaluating it, replaces
`window.CM_WO_DATA` only when `generated` actually moved, and redraws just the
tab on screen (`tests/wofresh.cjs`). The cache is stepped past with a
timestamp, never the build tag: the hourly job deliberately does NOT bump
BUILD, so the tag cannot carry this file's freshness. At the other end,
**GitHub's schedule is best-effort** — the "hourly" job was measured running at
21:49, 23:35, 02:09 and 07:47 — so `server.js` watches the pipeline's WO.xlsx
by its HEADERS every `WO_POLL_MS` and dispatches the workflow the moment they
change, at most one run per `WO_GH_GAP_MS`. It is off unless `WO_GH_TOKEN` is
in `cm.env`, and says so once when it is not (VM-SETUP §12).

**AND THE PHONE IS THE THIRD END.** `data/schedule_slim.json` — the same pull,
sliced for the handset — was fetched on exactly three occasions, every one of
them requiring somebody to touch the Due screen: the toggle going on, This week
being opened, and a Due paint that found the cached copy over an hour old. The
shift that produces is the one the office reported: a phone opened at the crib
room, Due looked at once at 06:30, then carried around on the capture screen
all day while the pull behind it refreshed six times. `schedRefresh()` runs on
a `SCHED_MS` (10 min) timer, on `visibilitychange` and on `online`; the
freshness gate is `SCHED_STALE_MS`, cut from an hour to **15 minutes** because
an hour-long gate does not track an hourly source, it tracks it with up to an
hour of lag on top. `schedEnsureLoaded` refreshes the cache's timestamp on
every pull but replaces `SCHED` — and tells the caller to repaint — only when
1C's own `generated` has moved, so a timer, a visibility change and a paint
arriving together cannot make three requests or redraw under a thumb. The Due
screen states the age (`schedAge`, beside `histAge`) and says so only where 1C
is actually on screen (`tests/duetoday.cjs`).

**AND THE CLASS HISTORY BEHIND IT COMES FROM GOOGLE, AND SAYS WHEN IT IS
STALE (audit 26.10 C7, check 27.10 N6).** `ingest/fetch_cm_history.cjs` read
the deleted Yandex VM, and the Pechanka workflow ran it with
`continue-on-error` and a duckdns default, so `cm_history.generated.json`
stopped at 18.10 without a word. A class walked for the first time after that
never reached the class/round map. It now reads the Google Apps Script the
phones upload to: the address comes from `mobile/upload-defaults.js` (`swap.to`),
it uses `action=index&slim=1` paged by `truncated`/`cursor`, and it falls back
to `action=records` only when the index has never been built. A duckdns address
(an old `CM_BACKEND` repository variable) is ignored with a warning. A pull with
under half the pairs already on file is refused rather than written. The
workflow's last step, `--check-age 48`, runs after the commit and turns the run
red with a `::error` when the committed history is older than 48 h
(`tests/histpull.cjs`).

**A MACHINE HELD OFF A ROUND IS HELD OFF IT ON EVERY SCREEN.** `DUE.OFF` is
the one place a machine comes off a round, and `DUE.offRound` the one way to
ask. Two things went wrong with it in two days.

It was ENUMERATED: INSP on 12 September, then MP and TB the same day. Those
three are the rounds class HT puts a KAMAZ on, so the three together happened
to mean "no Condition Monitoring work at all" — happened to. When the site
asked on the 14th for that to be the rule, an enumerated list could not state
it: add a ninth round type, or move one KAMAZ into a class carrying FC or
LUBE, and work reappears for a machine nobody put back on. It is `OFF['*']`
now, a wildcard every round type reads, and `offRound` concatenates it with
anything stated for the round in particular, so a machine held off everything
AND named under one round does not depend on which list is read first.

And `dueWeekRows` — the phone's agenda — was **the only reader of the schedule
that never called it**. planRows had it, dueRows had it, neverRows had it, the
office's duePlanRows had it. So from the 12th the List stopped proposing INSP
for the KAMAZ trucks while the calendar beside it went on drawing INSP for the
same trucks on the same days: two screens, one fact, two answers, and the
wrong one is the one somebody drives out on — the same shape as the
`schedWalkedFor` split, in the same pair of functions. Reported from the field
with TK030 and TK041 circled. Held-off rounds are DROPPED there, not struck
through: `done` is struck through because a walked round is work that
happened, and a held-off round is not work at all (`tests/dueweek.cjs` §6,
`tests/dueplan.cjs`, `tests/onevisit.cjs` — the last two each held a literal
`["FC"]` copy of the 12 September decision and so failed on correct code).

**THE GRADE FILLS IN THE DATE AND THE OWNER, AND KEEPS FILLING THEM IN.**
A 3 gets the round's own interval for this machine, a 4 seven days, a 5
tomorrow (`GRADE_DUE_DAYS`, `defaultTargetFor`); a 3 goes to the Maintenance
Supervisor and a 4 and a 5 to the Superintendent (`GRADE_RESP`,
`defaultRespFor`). Three things had to be true and only the first was.

FOLLOWING THE GRADE. The guard was `if(!p.target)` — fill only when empty.
The condition cards are tapped in order down the screen, so a 3 is usually
selected on the way to a 5; the 3 filled the field and nothing touched it
again. Read off a handset on EX016: a 5 selected, target 03.11.2026, fifty
days — the FC interval on an excavator, the answer for a 3, against "this
machine stops now". A default that cannot follow the thing it is a default OF
is not a default, it is the first tap made permanent. `targetAuto` and
`respAuto` remember what the phone last proposed, so an untouched default is
recomputed on every grade change and a typed one is never moved again.

NOT PAST THE NEXT TIME THE MACHINE IS OPEN. The interval alone is right for
what it was specified against (MP 250 h = 13 days, INSP 1,000 h = 50) and
wrong at the long end: a 3 on an excavator's undercarriage (4,000 h) came out
at 200 days, April 2027. It is capped by 1C's next planned service for that
machine and only ever pulled IN, so a machine 1C has nothing booked for still
gets the interval and nothing drifts later.

ONE ROLE, ONE SPELLING. `resp` is free text printed verbatim, so the default
is written in the phone's language — which alone would put two spellings of
one role in the folder and split one owner into two in the action register.
The stable key travels beside it as `respRole`, and is DROPPED the moment a
person's name is typed over the role. The label is for people, the key is for
counting; the wording is report-core's own `ap_sup`, not a copy of it.

**AND THE WORK ORDER IS ALREADY ON THE ROW THEY TAPPED.** `schedOrdersFor`
answers two questions off the one SCHED that `schedRefresh` keeps current —
`near`, the order this round is being walked against, and `next`, when the
machine is next open — and they are never one figure. `near` fills the 1C
notification / WO field: only into an empty field, written into the record the
instant it appears, never borrowed (a round no order covers gets nothing,
because a number from another job sends the office to the wrong work).
**Its first guard was `window.SCHED &&`, and `SCHED` is `let SCHED = null` at
module scope** — never a window property, so the guard was always false and
the function would have answered "1C has nothing planned" for all 1,128
machines, for ever, with no error and no empty field to notice. This project's
signature defect inside the check written to be careful about it, found by
probing the output rather than reading the code. `tests/schedwo.cjs` §1 plants
a schedule and asserts the lookup SEES it.

**A ROUND ALREADY WALKED IS MARKED DONE, NOT LEFT AS WORK.** `schedWalkedFor`
is the one rule — a CM round of that type on that unit dated on or after the
day 1C wants the service — and it was written inline inside `planRows` and
nowhere else. So the List's 1C scope dropped a finished round within the minute
while the agenda went on listing it for the rest of the fortnight: two screens,
one fact, two answers, and the one that was wrong is the one somebody walks
off. Both read the function now and differ only in what they DO with it — the
List leaves it out because it is a worklist, the agenda marks it `done` with a
tick and the date because a calendar with the work struck off it is the answer
to "did we do it" and a blank day is not. The chips count what is left TO DO;
the day heading says both figures in words.

**The agenda draws today or the fortnight** (`dueSpan`, `cm_due_span`, chips in
`#dueSpanF`). It narrows the DAYS DRAWN and nothing else — same rows, same
source, same late marking — so the two settings can never disagree about what
is on a day. Not a third tab: it is the span of one question, not a second one,
and `tests/tabsa11y.cjs`'s four rules are about panels.

**The office's photo cache is keyed by path, and the bucket rewrites a path.**
A round the phone re-sends — a retake, a new signature — lands under the same
name with other bytes, and the dashboard served whatever it had first seen
under that name for the life of the disk (a signature where the overview
photograph belonged, on 2026-09-13). `cacheGet(id, size)` drops a cached copy
whose length is not the index's, `fetchedSize` refetches a name the index now
reports at another length, and `CMDash.signUrlOf(rec)` hands the round's
`_SIGN.png` to the report, where the Maintenance Supervisor row of the
approval table is filled from the record — name, "Verified in the field
(signed)", date, the signature as an image — and stays an open line where the
record has none (`tests/officesign.cjs`).

**The report's type scale has a floor.** No label under 8.5 px, no text
lighter than `#5b6670` (labels) or `#3d474f` (secondary text); the unit
number is the largest thing on the subtitle line and the date and hours sit
quieter beside it; a grade or severity chip is ONE line with its translation
inline after a slash; a photograph keeps its own proportions (`object-fit:
contain`, height-bounded, on white) and is never cropped into a 4:3 stamp;
the phone's report thumbnails are `THUMB_PX` (900) at `THUMB_Q` (0.8). Senior
management read this on paper; 7.5 px grey was a microscope job.

**THE PAGE MUST NEVER UNREGISTER THE WORKER OR DELETE A CACHE.** Until build
246 the Update button did exactly that — unregister every worker, delete every
cache, swallow any refetch that failed, navigate. On a flaky link that left the
phone with nothing, and the navigation came back as Safari's own "the network
connection was lost": no app, no way back until a full online load succeeded.
Reported from the field minutes after an inspector was told to tap it. `sw.js`
is arranged so a build cannot take over until it is complete and the old cache
survives until then; one handler in the page defeated all of it from outside.
`tests/updatesafe.cjs` reads `mobile/index.html` and fails on `.unregister()`
or `caches.delete(`, and proves that Update tapped offline, or while the
download cannot finish, leaves a phone that still opens offline.

**The same rule governs SYNCHRONISATION, in both directions.** Nobody should
have to press anything to find out whether what is on screen is still true.

The OUTBOUND half was always automatic: a save sends, reconnecting sends,
picking the phone up sends, and `armRetry` backs off and retries. The INBOUND
half was not — `teamPull` ran at boot, on an `online` event, and after this
phone happened to finish an upload, and nothing else. That left the case an
actual shift produces: a phone switched on at the crib room, in signal all day
so `online` never fires again, with nothing of its own to send so no upload
ever completes, and `armRetry` stops its own timer when the queue is empty.
It showed the due list it downloaded at breakfast. Another inspector walks a
machine at 09:00, this phone never hears, and somebody drives out to walk it
twice.

Inbound now runs on a five-minute timer and on `visibilitychange`, both guarded
on `!document.hidden && navigator.onLine`. `TEAM_MIN_GAP` (60 s) throttles every
automatic pull, which is what stops a timer, a visibility change and a finished
upload arriving together from making three requests at one folder — the button
is the only caller allowed to ignore it. `tests/autopull.cjs` asserts the idle
case, the throttle and the offline silence by COUNTING REQUESTS at the mock,
so "it pulls by itself" is a number rather than a promise.

The dashboard's equivalent is `AUTO_MS` (3 min) plus a refresh on returning to
the tab, and `startAuto()` only runs when a backend is attached.

The two banners say different things and are not interchangeable: the one from
`checkForNewBuild` fires when a build has been *found and started*, so its
button must force a full refetch — a plain reload would serve the cached copy
and read as broken. The one from `controllerchange` fires when the new build is
already downloaded and in charge, and only needs a reload.

**Never make an update wait on a technician, and never apply one mid-round.**
Losing a half-captured inspection to a reload is worse than a phone being an
hour behind. `applyUpdateIfIdle` checks `__swBusy()` for exactly that reason.

**1C PM PRIORITY IS RED, AMBER OR AS IT WAS, AND THE RTW MARKS ARE 44 PX
(build 549, audit 26.10 U1/U2).** `.agitem .tag` was written for the CM
agenda's round code and reused for 1C PM's priority, so every priority, P1
Critical included, was filled `--good` green. P1 and P2 now take `.p-hi`
(`--critical`, ink `--g5-ink`) and P3 `.p-mid` (`--warning`, ink `--g2-ink`);
P4/P5 and the CM agenda's tags are unchanged. The RTW Pass / Attention / N/A
buttons were 28 px; they are `min-height:44px`. `tests/duepm.cjs` §2b reads the
computed fill and its contrast in both themes, and `tests/rtw.cjs` measures
all 69 buttons. Build 550: the green tag (P4/P5 and the CM agenda's round
code) had white text at 2.9:1 in dark mode; it takes `--g1-ink` now (6.6:1),
and §2b holds all three fills to 4.5:1.

**A BUTTON THAT REFUSES A PRESS MUST LOOK LIKE ONE.** Read off a handset on
build 375: "when you choose Not being done it's not responding — it never
worked." It was never a dead handler. The chip highlighted exactly as
written, and OK's own guard fired exactly as written — but a refusal was one
small grey sentence under a dialog that stayed open, and a phone at −40 with
gloves on cannot tell that apart from a button doing nothing at all. The fix
is not to relax the rule — a reason is still required, on every one of the
ten `DUE_PUT` chips including "off" — it is that `dueNotDoing`'s OK button is
now `disabled` outright until the reason box holds three characters, on every
event that could change that (chip tap, picking from the ten, typing,
clearing), so the button is visibly unpressable rather than silently
rejecting the press; the length check inside the click handler stays as a
second guard, not the only one. Selecting a chip with no reason yet also
moves focus to wherever the reason is entered, because choosing WHEN is not
choosing WHY. `tests/deferwhy.cjs` §7b and `tests/duelist.cjs` assert the
disabled state with a real `page.click()`, which fails the way a finger does
against an element that cannot be interacted with — a program calling the
handler directly cannot tell a disabled button from a live one that merely
declines.

**AND THE CLASS BEING RIGHT IS NOT THE SAME AS THE SCREEN BEING RIGHT.** The
same handset, the same round, one build later (376, minutes after the fix
above shipped): "still don't respond and don't change color when touched."
The chip was in fact gaining `class="btn chipbtn danger"` exactly as written
— this was verified by reading `className`, which is how the first fix's own
test proved it — and NOTHING ON SCREEN CHANGED, because **`.btn.danger` had
no CSS rule on the phone at all**, ever, on any build. Not new: `ask()`'s
own dangerous-confirm button (`$("dlgOk").className="btn "+(danger?"danger":
"primary")`) — the "delete this unsent round" dialog among others — has been
setting the identical class, to the identical nothing, for as long as `ask()`
has taken a `danger` argument. A selected "Not being done" chip and a
"delete permanently" OK button both looked exactly like their own default
state; this project's signature defect one rung further down than usual,
because the STATE changed and even the MARKUP proved it, and still nothing
readable reached the glass. `.btn.danger{background:var(--critical);color:
#fff;}` is the whole fix — the dashboard already had this rule, the phone
never did. **A test that reads `className` is reading the DOM's opinion, not
the screen's**: `tests/deferwhy.cjs` §7b now also reads `getComputedStyle(...)
.backgroundColor` before and after the tap and asserts it actually changed,
which is the one question `/danger/.test(className)` was never able to ask.

**AND THE DIALOG SAVING CORRECTLY WAS NOT THE SAME AS THE SCREEN IT WAS
OPENED FROM SAYING SO.** Third report on the same feature, same shift: "when
I press OK it doesn't do anything — it should update then synchronize." By
this point the dialog genuinely was closing, genuinely was saving — `deferOf`
returned exactly the right document — and the fortnight agenda the dialog had
been opened FROM sat completely unchanged: the same count, the same row, no
mark of any kind. `dueWeekRows()` builds the agenda from 1C's schedule and
had exactly one hold-off check already (`DUE.offRound`, added for the KAMAZ
trucks) and exactly one walked-check (`schedWalkedFor`) — and had never once
asked `deferOf()`. The identical shape as both of those, in the identical
function, for the identical reason: a THIRD reader of the schedule with no
check the List has carried since deferrals existed. `syncDefer` genuinely was
queued to go out on the next run — the "synchronize" half was never broken —
but a phone reads "did anything happen" off the SCREEN, not off a queue it
cannot see, and the screen said nothing had.

The fix reuses the List's own rule rather than writing a second one:
`DUE.status`'s "live" test (`d.at >= last.d` — a deferral is answered by any
round of that type walked since) and its "put" test (a dated deferral holds
only while `d.until` is still ahead; the day it arrives the round is
ordinarily due again). A deferred row is not dropped, the way a held-off one
is — "not work at all" is true of a class the SITE took off a round; it is
not true of an occurrence one inspector answered "not now" or "no" for this
shift, and dropping it silently would be the same defect from the other
side: real work, invisible. It gets the SAME visual demotion `done` gets
(off the outstanding count, sorted to the bottom, muted styling) with its own
reason on the row, printed the same sentence the flat List already prints on
its own copy of the row (`dueRows()`'s `.dueput`) — one wording, read by
`t("due_put_to")` / `t("due_off")` on both, never a second copy. The two
badges an inspector actually watches (`#dueSpanF`'s Today / All 14 days
counts — the exact numbers open in the screenshot this bug was reported
with) now exclude a deferred round the same way they already excluded a
done one. `tests/deferwhy.cjs` §7c asserts the row is still ON the agenda
(never silently dropped), carries its reason, and that both badges actually
move.

**A DEFERRAL ENDS AT THE MACHINE'S NEXT 1C PM (build 567).** Read off a
handset on 02.11.2026: TK149 LUBE and MP "Not being done — equipment not
provided" on WO-019530. A deferral is kept per machine and round type, and
"Not being done" had no end, so it also covered the machine's NEXT work order
and every one after it until somebody walked the round. Every deferral made on
the phone now carries `pm`, the next 1C service for that machine and round
after the one being answered (`nextPmFor`): from that date `DUE.status` and
`deferState` stop honouring it, and the next PM's own agenda row is work. The
dialog offers "Next PM dd.mm" (`until = pm`) when 1C has one booked; with none
booked a deferral holds as before. Walking the round still ends it at once. A
deferred row on a late day lost its red edge (`.daygroup.past .agitem.deferred`,
the rule walked rows already had). Both dashboards word it through
`ddDeferWords`. `pm` reaches other devices only once `docs/google-upload.gs`
is redeployed (both readers pass it on); until then a phone keeps its own
`pm` when the server's copy is the same statement, and everyone else sees
the old behaviour (`tests/deferpm.cjs`, fails 7 on build 566).

**A NAME ABSENT FROM A CACHE NOBODY HAS CHECKED THIS SESSION IS SILENCE, NOT
A VERDICT.** Read live on 2026-09-15: TK115 (2026-08-05) and DZ007
(2026-08-02), weeks old and fully synced — every photograph present and
correctly sized on the server, confirmed directly against the bucket —
flashed into "10 photo file(s) missing" on the Data & Sync tab on every
dashboard reload, and cleared itself moments later with nothing else done.
`orphanPhotos()` built its MISSING placeholders from `CMDrive.hasName`,
which answers off whatever localStorage last cached; `showTab("sync")`
paints once, synchronously, off exactly that cache, and only afterward asks
the server for a fresh listing (deliberately — "the panel that says missing
has to ask last, not earliest"). The FIRST paint was reading an unconfirmed
cache as a confirmed absence. The fix does not wait for a SUCCESSFUL
refresh — `CMDrive.mediaIndexState().fresh` already exists for that, and a
caller that waited on it would wait for ever on a failing link, contradicting
the "stale beats absent" rule the rest of drive.js keeps. It waits for an
ATTEMPT: `tried` flips the instant `refreshMediaIndex()` is CALLED, not once
it settles, so a name absent from a cache this session has already asked
about is trusted as MISSING again, and one it has not yet asked about reads
as LOADING instead — costing nothing, because the keyless point still holds
the round for its own reason either way. A build with no
`CMDrive.mediaIndexState` at all trusts the cache immediately, exactly as
before this fix — there is no later, better answer for it to wait for.
`tests/quarflash.cjs`.

**AND NO BACKEND ATTACHED IS THE SAME SILENCE, NOT A CONFIRMED ABSENCE.**
The fix above still shipped a fresh way to get the wrong answer, on the very
next report: the sibling KPI tiles correctly said "no backend attached —
nothing to compare against" (`CMDrive.configured()` false, `syncScan()`'s own
`linked` guard), while the correction panel underneath them went on
confidently reporting TK115 and DZ007 as "10 photo file(s) missing."
`CMDrive.hasName` is a function whether or not a backend is configured — with
nothing to ask, it simply answers false for every name — and `idxTrust` never
checked `configured()` at all, only `tried`/`fresh`. A backend that was never
asked because there is nothing to ask is exactly as unconfirmed as one that
was asked and has not answered yet; `orphanPhotos()` now requires `linked`
before it will trust the cache as a verdict either way, matching the same
`CMDrive.configured()` check the KPI tiles already used. `tests/quarflash.cjs`.

**A GALLERY BATCH IS ONE PERMISSION GRANT, NOT ONE PER FILE PROCESSED IN
TURN.** Read off a handset on 2026-09-15: a component photographed from the
gallery failed to send; the same position retaken with the app's own camera
synchronised immediately. `ownBytes` already reads every photograph into
memory before anything is stored (build 372, the NotFoundError fix above) —
that was not the gap. The gap was ORDER: `addPicked` called `intakeNoted`
once per file, in the SAME sequence it also decoded and re-encoded them in,
and decoding a 12 MP frame is real time. A multi-select gallery pick hands
every file over behind ONE grant; file #1's canvas work held up the READ of
file #4, and by the time #4's turn came in the loop the OS could already have
taken the grant back — every reader failing together, indistinguishable from
a file that was already gone, because by then it was. The camera path never
showed this because it is always exactly one file, read the instant it is
handed over. `addPicked` now secures every photograph's bytes — one pass,
`ownBytes`, no decode — in PARALLEL, for the WHOLE batch, before the
sequential loop starts any of the slow work on any of them; a file that
still cannot be secured is passed through unsecured exactly as before, and
`intakeNoted` makes its own attempt downstream. `tests/gallerybatch.cjs`
makes decoding artificially slow and one file in a five-photo batch go
NotFoundError after a fixed delay — long enough to survive a parallel read at
pick time, too short to survive three files' decoding ahead of it in the old
order — and is the one test that tells the two orderings apart.

**A SAVE THAT SURVIVES THE WRITE CAN STILL NOT SURVIVE THE PHONE BEING SHUT.**
Read off two trucks on 2026-09-15, in the same slot both times — the last
magnetic plug of an HT round, its second photograph, always from the
gallery: no dialog at the machine (`ownBytes` had already read the file
fine), the round captured and saved entirely OFFLINE, carried for hours
with the phone shut for the ride back, and only found broken once a signal
let the first upload try — NotFoundError, the same name build 372 already
gave a meaning to, but on the STORED copy this time. Re-picking a different
photograph into the same position, on the fixed build, reproduced it again.
`ownBytes` cannot see this class of failure: it only ever answers for the
read it was just handed, at intake, before the record has an id — it has
nothing to say about what IndexedDB does with that copy afterward, on a
phone that is about to be closed and carried for a shift. **Root cause
unconfirmed** — read every reader's bytes at intake and the picker's own
reference is out of the picture, which leaves either a WebKit IndexedDB
blob-durability gap under exactly this pattern (write, then close, then a
long idle/offline stretch) or something narrower this pair of rounds
happens to share; a platform bug is not fixed by asking harder in
JavaScript, so this ships a NET, not a cure. `verifySavedRec` reads the
record straight back out of IndexedDB — by its own id, the identical read
any later upload will make — the moment Save finishes, and if a photograph
does not come back, the inspector is told BY NAME, on the save screen,
while the position can still be retaken, instead of by a banner after a
drive with nobody left at the machine to fix it. It changes nothing about
what is stored or sent — a phone's own defect is never a reason to reject a
round — only which dialog is shown next. `tests/postsave.cjs` plants an
attachment every reader already refuses before Save ever runs (the exact
rig `tests/readpath.cjs` uses for "genuinely gone", keyed on byte size
because a marker property does not survive the clone into IndexedDB) and
proves the retake dialog names it, that a clean round still gets the
ordinary one, and that the round is saved and queued either way.

**AND THE ONLY THING THIS PAGE CAN ACTUALLY HOLD BACK IS THE SCREEN.** A
phone tested with signal the whole time (BL011) has never once reproduced
the failure above; every confirmed case was captured offline and the phone
was closed for a multi-hour drive before the first upload attempt ever ran.
There is no API on this platform to demand that an IndexedDB write reach
disk on command, so the write itself cannot be made safer from here — but
whether the SCREEN is allowed to sleep on its OWN right after Save is this
page's to decide, and a technician who taps Save and puts the phone down,
rather than pressing the power button, is the ordinary case. `holdAwake()`
requests a screen wake lock for a bounded window right when Save starts —
before the write, not after — and releases it itself; a platform that
refuses the request, or does not have the API at all, is swallowed the same
way `ownBytes` swallows a picker it cannot read, because a technician
should never see a permission dialog for a screen timeout. This does not
close the gap — a deliberate power-button lock, or simply carrying the
phone past the window, still can — it only shrinks it, for the specific
case this project has actually seen twice. `tests/wakehold.cjs`.

**FIELD-TESTED THE SAME DAY: NOT SCREEN LOCK, NOT STORAGE CAPACITY, NOT
ANDROID — AND NOT ALWAYS PERMANENT.** Six controlled tests, same shift,
2026-09-15, in direct response to "this never happened before": BS004
(always online) clean; BS005 (airplane mode, 5 min offline, screen ON and
never locked) clean; BL007 — a Samsung Fold, same recipe, same minute —
clean; CD001 (airplane mode, 5 min, screen never locked) reported two named
photographs `NotFoundError` mid-attempt, then **landed all six on the
server anyway** on a later automatic retry; BS002 and BL012 (a plain wifi
toggle off/on, 5 min, screen never locked) each lost photographs for real —
confirmed directly against the server folder, not from the phone's own
say-so — and were deleted from the phone before a further retry could be
tried.

That rules out two theories this file used to carry as the leading
explanation. It is not screen lock or backgrounding: BS002/BL012's screen
was on the entire five minutes. It is not storage capacity: the handset is
a 2 TB iPhone with almost nothing on it. **It also has not reproduced on
Android** on the identical recipe (BL007) — same JavaScript, same intake
path, different engine — which points at Safari/WebKit's own handling of
stored Blobs rather than at this file's code, without this file being able
to prove it further from here.

And CD001 corrects something this file asserted as settled: a `NotFoundError`
photograph is not always gone for good. `putAll`'s own bookkeeping
(`left = payload.filter(f=>!already[f.name])`) never marks a failed read as
sent, so a photograph that fails to read is retried from scratch on *every*
later sync attempt — nothing remembers "this one is dead" and gives up on
it. CD001's two named photographs read as unreadable once and landed
successfully on a later attempt minutes afterward, with nothing done to the
phone in between. So a `NotFoundError` banner means "unreadable on this
attempt," not "unrecoverable" — the only two confirmed-permanent losses
this project has are BS002 and BL012, and both were deleted before the
automatic retry got the chance CD001's got. Don't call a photograph gone
until retries have actually been exhausted over a real span of time, not
one failed attempt.

The mechanism underneath is still unconfirmed at the WebKit level, but one
candidate was found and closed the same day: **`reArmForSave`** (added
right after the finding above). It was always the FIRST photographs of a
round that went bad, never the last — and `draftKeep()` writes the WHOLE
current draft, the very same live Blob/File objects, to IndexedDB under
`__draft__` every time a position is left (`saveCur→draftKeep`). A
photograph taken early in a round has already been the target of several
`dbPut()` calls under the draft's id before Save ever runs; Save then hands
those SAME objects to `dbPut()` again under the round's own id, and deletes
the draft record within moments. If WebKit shares or reference-counts
backing storage across separate `put()` calls for what is, in memory, the
identical object, deleting the draft could silently take the round's own
copy with it — which would also explain why `verifySavedRec` never caught
it: it runs BEFORE that delete.

This does not depend on proving that mechanism. `reArmForSave` removes the
shared identity outright: every photograph and video is re-read into a
BRAND NEW File the instant before it is the record that gets saved — an
object that has never been handed to `dbPut()` under any other id, so
there is nothing left for `dbDel(DRAFT_ID)` to reach through. The
attachment's identity (its file name, which `attIdOf` reads) survives the
swap; only the underlying bytes are a fresh, independent copy. A read that
fails here keeps the original rather than losing the evidence a second
time — `ownBytes` already proved this exact photograph readable once, at
intake, so failure at this point is not expected, only guarded against.
`tests/redraft.cjs` proves the fix's own contract directly — the final
record's photographs are never `===` the objects the draft put into
storage, same name, same bytes — since Chromium does not carry the
suspected WebKit bug and cannot be used to reproduce data loss itself.
This is a candidate closed, not a confirmed cause found; the field test
that would confirm it is the same offline recipe run again on build 386.

**A ROUND WITH NO RECEIPT FOR A FILE THE SERVER ALREADY HOLDS COULD BE STUCK
FOR EVER, NOT JUST UNTIL THE NEXT ATTEMPT.** Read off two trucks on
2026-09-16: TK161's TB round sat at "1 photo(s) could not be read on this
phone… will retry by itself" through a full app restart and, on one of the
two, through a Share Inspection to a second handset — the SAME message,
unchanged, after every recipe the field could try. It was never going to
change by itself. `putBatch` sends what it can read and then throws for
whatever it cannot, on every attempt, always — that throw is correct and
load-bearing (`tests/upload-recovery-edge.cjs`'s own control cases depend on
it) — but it propagates through `putAll` and `syncNow` and keeps the ROUND'S
OWN `up` flag at 0 for as long as one photograph on it stays locally
unreadable with no receipt this phone ever recorded. And `confirmRun` — the
read-after-write reconciliation that is the only code in this file that ever
asks the server whether a stuck file is actually there — only ever runs for
a record already at `up:1` (`justDone`). A round that never reaches `up:1`
never gets asked about, so a photograph the server has genuinely held for
minutes, landed there from a DIFFERENT device via Share Inspection or from
an attempt of this same phone whose reply never arrived, produced the exact
same alarm on the thousandth check as on the first: not a retry loop that
eventually succeeds, a loop that eventually gives the same wrong answer
for ever.

`serverHolds()` cannot rescue this — it answers only from a receipt THIS
PHONE recorded, and a phone that received the file from someone else, or
never heard back the one time it sent it, has none. The fix asks a
different question, one step earlier: before giving up on a chunk, not only
after a round has already succeeded, `putBatch`, `putAll`'s single-file
path and its `oneByOne` batch-fallback all check the destination's OWN
folder listing (the same `action=list` call `confirmRun` already trusts)
for each name they are about to declare unreadable, and what remains
genuinely missing still raises exactly the alarm it always did, naming the
photograph. It costs one GET per chunk that still has an unreadable file
after the local read attempt — nothing on a chunk that reads clean.

**A NAME PRESENT AT A NONZERO SIZE WAS NEARLY THE FIX SHIPPED, AND IT WAS
WRONG THE SAME WAY THIS PROJECT HAS ALREADY BEEN WRONG ONCE.** An
adversarial review of the draft caught it before it went out: `fileName`/
`filesForRecord` derive a photograph's name from the equipment, the
position, the date and an ordinal — never from content or revision — so a
position retaken in a LATER revision lands its new photograph under the
EXACT name an earlier upload already used. A phone that could not read the
new file and asked only "is this name on the server, at some size over
zero" would find the OLD revision's bytes and call the round complete with
the WRONG photograph confirmed and nothing ever alarming — `landedAnyway`
above exists for the identical reason ("THE SAME NAME AT THE SAME LENGTH IS
NOT THE SAME FILE"), and the first draft of this fix repeated the mistake
one function over instead of reusing the guard. It is checked now against
what THIS attachment's OWN manifest entry says it weighs — `byteSize`, the
File object's own reported size, recorded at intake (`attNote`) before
anything about the bytes could go wrong, so it still holds even once they
do — and, where the listing gives one, that the folder's copy was written
no earlier than this attachment was captured (`serverListedAsCurrent`,
`LANDED_SKEW` for a phone clock running ahead — the harder case, where a
retaken photograph coincidentally re-encodes to the same byte count the
old one had, so size alone cannot tell them apart). `tests/upload-
recovery-edge.cjs` §4 carries both controls: a listed size that does not
match this attachment's own, and a listed file written before this
attachment was even captured — same size or not, neither is accepted.

`tests/upload-recovery-edge.cjs` proves the direct case against a mock
server holding the file under no local receipt; its controls (a chunk that
fully reconciles without asking, a file genuinely absent from the listing,
a destination that cannot be listed) prove the check does not paper over a
real loss. `tests/recovery.cjs` §5 carries the same distinction in its own
fixture — dropping a name from the mock's listing (`/__drop`) is what a
truly gone file looks like, and the round still waits and still names it;
restoring the name with no receipt ever given is what TK161 looked like,
and the round now completes on the server's word alone.

**A HISTORY CARD WITH ONE FINDING AND SEVERAL PHOTOGRAPHS IS NOT THE SAME
COMPONENT LOOKING LIKE TWO REPORTS.** `.b1` alone caps a lone card at 340px
— sized for a single short finding sitting among narrower content — and
`mpEvidence` already lifts that cap (the `wide` class) for the one shape
that needs it: one item, more than one photograph. `earlierRoundSections`
(the Equipment History report's older-round cards) never carried the same
check. Read off CR005's Jaw Crusher (CRS.JAW): its 2026-09-08 card — one
position, two photographs — printed squeezed to roughly a third of the
page, while the identical position on the 2026-09-10 visit, one section up,
spanned the full width (that section uses the gallery board, which is
already immune to the cap). The same component looked like two different
reports depending on which visit was showing it. `earlierRoundSections` now
computes `wide` the same way `mpEvidence` does and adds it to the board's
class when it applies. `tests/histwide.cjs` measures the rendered board
width directly (not the class string alone) for both the two-photograph
case and a one-photograph control that must stay capped, and is confirmed
non-vacuous against the pre-fix code. Its own fixture had to learn a
lesson from the surrounding code first: two photographs seeded as the
identical data URI collapse to one on ingest (content is deduplicated), so
a test proving a two-photograph card needs two genuinely different frames,
not one frame repeated.

**A FIX MUST CHANGE ONLY WHAT WAS ASKED, NOT WHAT ELSE LOOKED WRONG ALONG
THE WAY.** The same investigation also proposed hiding an MP plug's card
when it carried no grade and no photograph — a real gap (loadPos() stamps
a work order onto whatever position is on screen the instant it opens,
so a plug merely navigated past on the way to the one actually being
checked picked one up with nothing else) — but the maintainer's own
instruction was narrower: keep the report's existing content and layout,
change nothing there. That change shipped as build 389 and was reverted in
389→390 the same day, because a fix nobody asked for is still a change to
somebody's report, live to the whole fleet the moment it is pushed. It
remains a real defect, undocumented and unfixed, should it ever be asked
for again — but it is not this file's decision to make unasked.

**THE ONE PHOTOGRAPH LEFT ON A ROW OF ITS OWN PRINTS AT ITS OWN SIZE, NOT
STRANDED IN A THIRD OF A TRACK.** Read off EX021's own report: a position
with four photographs printed three across, evenly sized — the fix build
371 shipped for this same equipment, when a portrait frame beside two
landscape ones came out an inconsistent size (`gridCols`'s own history, see
below) — and then a fourth alone on its own row, pinned small to the left
third of the card with two empty tracks beside it nothing was using.
`auto-fill` cannot single that lone photograph out; it only knows how many
200px tracks the row's OWN width admits, not how many photographs are
actually left to place in it — the exact shape a maintainer flagged by
comparing the new report against the OLD, pre-371 one, which happened to
size a genuinely lone trailing photograph larger just because it filled a
whole row of the flexbox layout that build 371 replaced (for a different,
also real, reason: `#rptRoot .cel .phg img{display:block;width:100%;
aspect-ratio:4/3;object-fit:contain}` letterboxes a photograph rather than
stretching it, but html2canvas implements neither `aspect-ratio` nor
`object-fit`, so a mixed-orientation row rasterised inconsistently in the
FILE while it looked fine in the DOM). The ask was narrow and specific —
fix the size of the last photograph, keep everything else exactly as
build 371 left it — so the fix is narrow too: the gallery grid's column
count is computed in JS (full rows of three, `Math.min(3, ph.length)` for
a shorter one) instead of left to `auto-fill`, and a photograph that ends
up GENUINELY ALONE in the final row — a remainder of exactly one after
full rows of three — is marked and given the same explicit-height,
automatic-width treatment `.ph` already uses for a position with only one
photograph: its own size up to 330px, spanning the row instead of one
narrow track. A remainder of two, or no remainder at all, is untouched —
three, five, six or one photograph print exactly as they did under build
371. `tests/galorphan.cjs` proves the marked case (four, and seven —
the same shape one row later) and every one of those controls, and is
confirmed non-vacuous against the pre-fix code.

**THREE PLACES THE UPLOAD PATH TRUSTED SILENCE AS SUCCESS.** Surfaced by an
external code investigation, verified line by line against the running
functions before anything was changed. All three are in the client, not the
deployed backend, which has always answered correctly by construction —
these are about what the phone assumes on a reply that says something else.

`putBatch` threw an "unreadable" error naming ZERO files when a chunk was
already fully reconciled: every photograph in it failed to read AND every
one was already verified on the server (`serverHolds`), so both `built` and
`unreadable` came out empty — nothing was actually wrong — but the guard
only checked `built`, not `unreadable`, and raised anyway.

A batch reply of `{ok:true, saved:[...], failed:[...]}` that left a
submitted file out of BOTH lists was read as complete. `putBatch` marks
`sent` only from `saved` and only raises for names in `failed`; a name in
neither vanished silently. Upstream, `putAll` and `syncNow` read "no throw"
as "this destination is done" and could set the round's own `up:1`, while
`attSettle`'s per-attachment state — built from the very same `sent` map —
correctly kept it `pending`: two answers to the same question on the same
record, the exact shape this file's own rules list warns against. Every
name `built` for the wire is now checked against the union of `saved` and
`failed`; one missing from both is treated as failed, so it stays out of
`sent` and goes again next attempt.

`confirmRun` double-counted a file the server lists at 0 bytes when the
phone also knows what it should weigh: `size(n)===0` satisfied both the
`empty` filter and the `short` filter (0 is never the wanted size), so
`bad = missing.concat(empty).concat(short)` carried the same name twice and
`conf.n = names.length - bad.length` went negative for one bad file in a
one-file round — a confirmation count a person could not trust. `short` now
excludes an already-empty file outright, so the two lists partition `names`
instead of overlapping.

`tests/upload-recovery-edge.cjs` reproduces all three directly against
`putBatch`/`confirmRun` (with controls proving an ordinary batch and a
genuinely unreadable, unverified file are both unaffected), and fails
against the pre-fix code on exactly the four assertions tied to the bugs —
checked by hand before this suite existed, and again after.

**THE TRAY IS DRAWN TO ITS OWN REAL SHAPE NOW, TRACED, NOT APPROXIMATED.** A
maintainer review on 2026-09-16 held the dump-body liner diagram up against
the machine and against a redesign the client had already mocked up, and
neither matched: the app drew the regions each station occupies as a generic
opened-box outline, evenly spaced, landscape, with no relationship to the
manufacturer's own plan-view drawing — readable as data, useless as a map,
because an inspector standing at the tray cannot match a rectangle to the
thing in front of them. HM400 and TR60 each carry their own outline now
(`mobile/body-points.js`'s `regions`, one polygon per zone) and their own
portrait canvas size (`BODY.of(id).vb`) — portrait because that is how the
sheet is drawn and how an inspector actually holds the phone walking a tray,
head at the top, tail at the bottom, the two side walls left and right of the
floor exactly where they sit on the real machine. FRONT/LEFT/RIGHT/TAIL (and
TR60's FLR3) are the manufacturer's own polygons, unioned untouched; only the
floor's internal FLR1/FLR2 boundaries are synthesised (`shapely`'s Voronoi,
seeded on each zone's own points, restricted to the true outline), because
the source draws the floor in horizontal ROW bands and has no per-column
ground truth to copy — a straight-cut alternative was tried and abandoned
because it clips a station out of its own zone where the plate tapers. Point
identity (`k`, `z`, `en`, `ru`, `zones[].n`, `route`) never moved; only
`regions` and `vb` did, verified the same way `tests/bodychk.cjs` always has
— every station lands inside the zone that claims it and no other — so the
whole redesign carries no migration risk and no history-join risk.

**AND EVERY STATION IS NAMED ON THE DRAWING NOW, NOT ONLY THE ONE SELECTED.**
The client's own mock-up labels all sixty-two/forty-four station codes at
once and says so on its face ("point IDs preserved") — matching a plate in
hand against a code on the phone should not cost tapping through every other
station to rule it out first. `body-map.js` prints a small `.bm-code` label
under every dot (`o.codes !== false`), positioned below rather than beside
so it never falls into a neighbouring COLUMN — the tightest columns on this
drawing sit closer side to side than top to bottom. The one adversarial check
this needed — that no two of sixty-three tightly packed labels overlap, and
none sits on a station it does not name — has to measure the REAL rendered
box, at the REAL 6.4px rule, not a default browser font standing in for it:
a first draft of the check ran against `body-map.js` and `body-points.js`
alone, with no stylesheet at all, and every label rendered at the browser's
16px default came back "colliding" against its own neighbour — a false
alarm from a test asking a question the real page was never asked. Checked
instead inside `tests/tray.cjs`, which already boots the real page with its
real CSS for exactly this reason, HM400's own sixty-three labels are clear.

**A DIVISION LINE THE SAME COLOUR AND WEIGHT AS THE OUTLINE IT SITS INSIDE
IS NOT A DIVISION, IT IS THE OUTLINE'S OWN NOISE.** The floor's three rows
(FLR1/FLR2/FLR3) are separated by a plain line (`.bm-div`) so an inspector
can tell which row a reading belongs to without counting stations — and it
shared `--bm-edge` with the zone's own boundary stroke, at the same weight,
so on the pale floor fill it read as nothing: present in the markup, invisible
on the glass. It now draws in `--muted` (the label ink, not a boundary colour)
at 1.6px instead of 1px, fully opaque instead of .7 — the same fix on the
printed report's own `.bm-div`, which had the identical problem in its own
palette. Neither surface had a test asserting this line is actually visible;
this was caught by rendering the real page and looking, the way the client
asked for it to be checked.

**A COMMENT WITH A BACKTICK IN IT INSIDE A TEMPLATE-LITERAL CSS BLOCK IS NOT
A COMMENT.** The report-side fix above was first written as `` `.bm-div` ``
and `` `#5b6670` `` inside a `/* … */` comment, because that is how a code
name or a colour is written everywhere else in this file's prose. `report-
core.js`'s CSS lives inside a JavaScript template literal, and a backtick
anywhere inside one closes it — silently, with no error at the backtick
itself, only a `SyntaxError: Invalid or unexpected token` pointing at
whatever came next, however far down the file that was. Caught by
`node --check` before the change ever reached a test, let alone a push: had
it shipped, every page that loads `report-core.js` — which is both surfaces
— would have failed to parse it and lost the report engine entirely, for a
two-word comment nobody would have thought to suspect. Plain quotes only,
never a backtick, inside any comment that lives inside a template literal.

**THE PRINTED TRAY WAS CUT FOR BOTH MODELS, AND THE LIVE DOM SAID NOTHING
WAS WRONG.** A real report on 2026-09-16, TK108's HM400: the drawing
printed a sliver about 46 CSS px wide — the L-series stations down one
edge, then nothing — with every floor, right-side and tail station simply
gone, no error, no warning. The drawing was correct: `svg.bodymap`
measured a real, right 292x640 in the very DOM handed to html2canvas, and
giving it an explicit pixel width instead of the portrait rewrite's
"auto" changed nothing, because the live box was never wrong. The mis-
render is inside html2canvas's OWN pass over an inline `<svg>`'s children
— the identical renderer `flattenUcmapPhotos` already distrusts for a
nested photograph, on a drawing that carries no photograph at all to
blame it on. Confirmed by rasterising the same markup through the
BROWSER's own SVG-to-canvas path — exactly `flattenUcmapPhotos`'s
technique — and finding every station present, correctly placed, proof
the html2canvas copy was the only thing that was ever wrong.
`CMR.flattenBodyMaps` is that same rescue for every `svg.bodymap`, no
`image` filter, wired into `CMR.paginate` beside the existing one. TR60's
own report was cut exactly the same way the same day, before either was
fixed.

`tests/bodyflatten.cjs` reads the ACTUAL RASTER html2canvas produced on
both models, never the live DOM — the live DOM was correct on 2026-09-16
too, and said nothing about the file, which is exactly how this shipped
in the first place. Confirmed non-vacuous by hand: with the call to
`flattenBodyMaps` commented out, the suite's own "still paints after
flattening" checks fail on both models. A first draft of that same check
sampled a dot's exact centre, which is a pale fill by design
(`var(--surface)`) — the same near-white as a blank page — and so it
called every station "blank" whether or not the fix was in; the check
reads the darkest pixel in a small neighbourhood instead, because a
station's own stroke ring or code label is what actually answers whether
anything was drawn there.

**A LANDSCAPE PHOTOGRAPH IN GENERAL EVIDENCE HAD NO CAP, SO IT WAS NOT A
STANDARD TILE.** `.cel .phg.gallery` (the findings gallery) caps the grid
ITEM itself — the `<img>` is its own track's occupant, and `max-width:100%`
on it is enough. `.shots`/`.genrow` (general evidence, not tied to a
finding) wrap the photo in a `<figure>` for its caption, and that figure —
the actual grid item — carried `max-width:none`, on purpose, from a
narrower fix (`object-fit:cover` cropping a stamp small enough to look
"distorted"). A landscape frame wide enough at its fixed 182px height has
nothing to stop it growing past its own track into the row's free space,
so three photographs on 2026-09-16 printed as two oversized tiles with a
gap where the third belonged — read live and reported as "landscape
photos are not standard tiles". Fitted inside a box now
(`max-width:240px;max-height:182px;width:auto;height:auto`) — the
fit-inside-a-box technique that predates `object-fit`/`aspect-ratio` and
asks html2canvas for nothing beyond what it already does correctly for a
plain `<img>`: derive size from the photo's own ratio. A portrait frame
and a landscape one now occupy the identical footprint.
`tests/rptmirror.cjs`'s own CSS-string check had encoded the BUG as the
contract (`height:182px` and nothing capping width) — updated to check the
box instead, or a real fix would have failed a passing suite.

**A PHOTOGRAPH DOWNSCALED TO 900px COULD NOT FILL A 330px-TALL CELL.**
`CMR.PHOTO_PX` caps the WIDTH a photograph is re-encoded to before it goes
into the document — correct for the ordinary 182px-tall cell, where 900
wide at any real aspect ratio carries more height than the 436 device px
that cell needs at scale 2.4. The one CELL taller than that
(`.last1`, height:330, the lone photograph on its own row) needs 792
device px, and a 4:3 LANDSCAPE photo capped to 900 wide carries only 675
— less than the cell asks for, so the page raster stretched it past its
own resolution, read on paper as soft and worse once a reader zoomed the
PDF in. Raised to 1600 — the same figure the phone already shoots at
(`PHOTO_PX_DEFAULT` in mobile/index.html), not a second capture
resolution to keep in step with the first — a landscape frame at that
width still carries more height than any cell in this report asks for,
16:9 included. Quality raised a step with it (0.86 → 0.9): the extra
bytes an inspector is already carrying at 1600 are worth less if the
second JPEG pass throws half of them away again. This is the SAME first
pass on both surfaces — the phone's own page-raster JPEG quality
(`PHONE_PDF.jpeg`, 0.86) is a separate, deliberate choice for a satellite
link and is untouched; `tests/teamopen.cjs` already asserts it.

**THE EQUIPMENT HISTORY REPORT NEVER GOT THE MASTHEAD IT WAS BUILT WITH THE
SAME MARKUP FOR.** `unitSheets` and `summarySheets` (the "Equipment History
and Trend" and fleet-summary documents) build the identical `.mhead`/`.m1`/
`.msub` masthead markup the single-round report does — title, unit number,
report-number pill — but never wrapped it in the `class="mast"` div that
carries the ACTUAL styling: the 2.5px dark divider, the 20px bold title,
the bold 17px unit number. Zero of it applied, on either document, since
the day this shape was written — the read-off-the-file complaint was "this
looks totally different, not professional" beside a round report's
masthead, and the reason was one missing wrapper class, not a design
difference. Wrapped now, matching the single-round masthead exactly.
`tests/prevmeas.cjs` had encoded the OLD bare masthead as part of its own
"one header, not one per round" check — counting `class="mast"` and
`class="mhead"` together assumed they were mutually exclusive alternatives,
which stopped being true the moment both classes could sit on the same
element; the check now counts `class="mhead"` alone, since that is the one
thing that is still true regardless: exactly one masthead, wrapped in
`mast` or not.

**A GRADE ON A MEASURED STATION CAN EXIST WITH NOWHERE TO FINISH IT.** Read
off a Dump Body Liner round on 2026-09-17: "Can not save… its saying need to
grade but we dont grade dump body… there is no selection for grade thats the
problem." The tray genuinely never shows the manual 1–5 cards — a measured
station's condition is its reading, not a pick, and that has been true since
build 86 — but the defect picker sets a grade on **any** round type when the
chosen defect carries a `defaultSeverity`, with no `gradeAppliesTo()` check of
its own. `renderGradeReq()` — the box holding the target date and the
notification tick a Critical or Serious grade requires — was ALSO gated on
`gradeApplies()`, the same flag that (correctly) hides the manual cards. So a
tray station holding a silently-assigned 5 had the one box that could ever
supply what Save demanded permanently hidden: Save asked for a target date
forever, with nothing on the screen able to give it. Fixed by dropping that
extra gate — the box now shows whenever a finding-level grade exists,
whatever set it, while the manual cards stay exactly as hidden as before.

**AND THE DEFECT THAT SET IT HAD NO MIRROR FOR TAKING IT AWAY.** The same
field visit, TK115's F95: "5 – Critical needs a defect, an action, a target
date, a comment, a close-up photograph, the notification tick" — **every**
field blank, on a station whose cards are never shown at all. Reproduced
exactly: picking a defect with a `defaultSeverity` writes `grade`/`gradeAuto`
onto the position, but clearing that defect back to "— none —", or changing
it to one with no severity of its own, left the grade standing — the code
checked `d.defaultSeverity` before writing a grade and never checked it
before **un**-writing one. On a round with manual cards this is merely
confusing (the inspector can see and correct a stray grade); on a measured
station there is no card to notice it on. The same handler now clears an
unconfirmed auto-grade (`gradeAuto` set, `gradeMan` not) the instant the
defect that proposed it stops applying — a grade a human confirmed by hand is
never touched. `tests/needgrade.cjs` reproduces both: the dead end (fixed by
the first change) and the orphaned grade (fixed by the second), each proven
non-vacuous against the pre-fix code.

**A REJECTION WITH NOTHING TO SAY STILL HAS TO SAY SOMETHING.** The same
phone: "Could not record TK150's progress on this phone **(null)** — the
phone may be out of room." The parenthesis was the whole diagnosis, and it
said nothing. `up_bookfail` builds its reason from
`String((e&&e.message)||e)`, which is right about a real `Error` — but
`dbPut`'s own `onerror` handler was `()=>rej(t.error)`, with no fallback, and
`IDBTransaction.error` is nullable by spec: a transaction can fire "error"
with `.error` still `null`. `dbPut`'s sibling `onabort` handler already knew
this (`t.error||new Error("save aborted — storage may be full")`, one line
below); `onerror` was simply never given the same treatment. A caught `null`
stringifies to the four letters a technician read on the glass. Five other
IndexedDB wrappers shared the exact gap — `idb()` itself, `dbAll`, `dbTeam`,
`dbGet`, `dbDel` — all fixed the same way. This does not explain WHY the
transaction had no error object; only that whatever reaches the technician is
now a sentence, never a null. `tests/dbnullerr.cjs`.

**A CARD WITH NOTHING ON IT IS NOT A CLEAN READING — IT IS ONE NOBODY WALKED
TO.** A printed TK150 report: two of four cards in "Equipment and component
evidence" carried a work-order tag and nothing else — no grade, no photo, no
defect, no comment — the same area on the page as a real finding and none of
its information. `loadPos()` stamps the round's own work order onto whatever
position is on screen the instant it opens, so a plug merely navigated past
on the way to the one actually being checked picks one up with nothing else.
This is the exact gap build 389 found and reverted the same day, because
hiding it was proposed but never asked for — "it remains a real defect,
undocumented and unfixed, should it ever be asked for again." It was asked
for: "remove [it] in the report if no photo or comments… or just maybe a
note that 1 and 4 not taken." `mpEvidence()` now drops a position with
neither a grade, a photograph, a defect nor a comment from the board
entirely, and names whatever it dropped in one quiet line beneath it — "Also
on this round, not inspected: 1, 4" — so the reader still knows the round
has more plugs than the ones printed rather than concluding, wrongly, that
only four exist. A grade of 1 — Normal, even with nothing else on the card —
is a real reading (the inspector stood at that plug and looked) and keeps
its card exactly as before; this is not a "hide anything sparse" filter,
only the one shape that is never a reading at all. `tests/mpskip.cjs`,
confirmed non-vacuous, and `tests/rpttypes.cjs`/`prevmeas.cjs`/`rptmirror.cjs`
re-run clean against it.

**THE PDF'S OWN FIX HAD A SECOND, SEPARATE COPY ON THE LIVE PAGE.** The build
above fixed `mpEvidence()`, in `report-core.js` — the engine both surfaces
share for a generated document. It did nothing for the dashboard's own
Equipment History screen: "still there 1 and 4, no photo and comments" —
because `renderHistory()`'s gallery card view builds its position grid with
its OWN filter, inline, never through `mpEvidence()` at all, and that filter
only ever excluded an empty position on a measured (wear-type) round —
exactly the one case that was never the complaint. A new `histShown(i,rec)`
carries the identical rule report-core's fix already proved correct (a grade,
a photograph, a defect or a comment — any one of them is a reading; none of
them is a plug nobody reached) and `renderHistory()` splits each round's
positions into `shownPos`/`skippedPos` before building the grid, with the
same one quiet line naming what was skipped. `tests/histskip.cjs` opens the
real page, not `sectionsFor()`, because that is the one thing report-core's
own test could never have caught — it never renders `dashboard/index.html`
at all.

**A PICTURE ALREADY ON THIS DISK STILL NEEDED ITS FIRST REPAINT ON A FRESH
TAB.** "find why its not loading the phot. it loads only when I click report
or edit... before it loads fast." `ensurePhotos()` (build 374's own fix for
the re-render loop, see above) answers with what it ADDED to `fetched` —
this module's in-memory map, empty on every fresh page load — never with
what the network did. The browser's own disk cache (`MEDIA_CACHE`, Cache
Storage) survives a reload; a photograph fetched in an earlier tab is still
on it. But the cache-hit loop only ever populated `fetched` and counted
nothing, so `if (!miss.length) return 0` answered "nothing to report" for a
name this PAGE had never shown before quite as confidently as it answered
for a name already painted seconds ago — the card built moments earlier had
no picture in it, and nothing told `pullDrivePhotos` to look again. The loop
now counts `added`: a name the first time THIS session sees it, whichever
store it came from, skipping only a name `fetched` already holds (the
build-374 case, unchanged) — so a page's first look at a unit earns its one
repaint whether the bytes came over the wire moments ago or off a disk a
prior visit already filled, and a second call for the same unit still adds
and repaints nothing. Proving it needed a backend of its own:
`tests/mock.cjs` always answers a photo request with a fixed 13-byte body
while declaring `size:90000` in its index, so `cacheGet`'s own size check —
correct, and load-bearing, see `landedAnyway` above — threw the "cached"
copy away as a different file on every single call, and neither this nor
`noloop.cjs` had ever actually exercised a disk-cache hit. `tests/loadonce.cjs`
carries its own tiny backend where the declared size and the served bytes
agree, the way a live folder's do, and strips the `#equipment?eq=` a first
visit's own address bar carries — restoring it on reload would re-select and
re-fetch the same unit during BOOT, before the test ever asks, which earns a
repaint for a reason the field case does not have.

**THE HISTORICAL SIDE OF A MAGNETIC PLUG ROUND WAS PACKED TWO TO A ROW; THE
CURRENT VISIT NEVER IS.** "photos report are not fixed as agreed... still
very messy photos," with TK150's Equipment History PDF attached: 4E on the
latest visit filled most of the page; the identical position one visit
earlier, in the same document's history section, printed at roughly a
quarter of that. `earlierRoundSections()` already had the lone-item "wide"
exception `histwide.cjs` proved (a single item with more than one
photograph is lifted clear of the `.b1` 340px cap) — but a Magnetic Plug
round almost never carries a lone item, it carries 4E and 4F together, and
`told.length===2` packed them into a two-column row regardless: each item's
own column already halved, and the photo grid inside that column halved it
again. The fix extends the same exception to this shape — two items, each
carrying more than one photograph — the ordinary MP pairing, not a rare
edge case. Confirmed by rendering the actual failing report through
`CMReport.sectionsFor` and measuring the rasterised `.cel` width directly:
187px before, 378px after, against the current visit's own 378px — and by a
control proving a three-item history round (which already packed correctly)
keeps its existing density (`tests/histpair.cjs`).

**RTW'S OWN SIGNATURE PAD NEVER GOT THE ONE CSS LINE THAT MAKES A TOUCHSCREEN
DRAW ON A CANVAS.** Reported plainly: "the whole signature window is not
working." The main wizard's shared pad has carried `touch-action:none` since
it shipped — without it, a real finger-drag on a canvas sitting inside a
scrolling container is a SCROLL gesture to the browser's own gesture
recognizer, not a stream of pointer events to this page's JS, and no ink
ever lands. RTW's own signature canvas sits inside `.rtw-ov-body`
(`overflow-y:auto`, because the checklist screen scrolls) and never carried
the rule. `tests/rtw.cjs`'s own `draw()` — and the main pad's
`tests/signfold.cjs` — call `canvas.dispatchEvent(new PointerEvent(...))`
directly, which invokes the registered JS handlers WITHOUT ever asking the
browser's native gesture pipeline what `touch-action` says, so both suites
passed identically with or without the rule. `.rtw-sign-pad-slot canvas`
now carries `touch-action:none`, matching `.signpad`, and `tests/rtw.cjs`
also asserts `getComputedStyle(canvas).touchAction === 'none'` directly —
the one thing a dispatchEvent-based draw test can never otherwise catch.

**THE MARK COLUMN WAS THE ONE CELL THAT NEVER WENT BILINGUAL.** `tbRtwMark`
called the bare `T("rtw_pass"/"rtw_attn"/"rtw_na")` — makeT's own contract
says the bare form is primary-language-only, for a title attribute or a
joined fragment, never a value shown in a bilingual table — while its two
neighbouring cells (the description, the release verdict) both already went
through `T.both`/`T.I`. Reported as "shifting from English to Russian in
the report has a bug": the Pass/Attention/N/A column stayed in whichever
language it was NOT switched to. Fixed to `T.I(...)`, dropping the `esc()`
wrapper `T.I` already applies. A second, related bug sat one level up:
`rtwSummary`'s release verdict and `rtwChecklist`'s row description and
section title all read `T.both(en, ru, cls)` on a FIXED en/ru pair from
`mobile/rtw.js` — `T.both` always leads with its first argument, and
outside a bilingual report prints ONLY that argument, so a Russian-only
report kept the checklist text and the verdict in English regardless. Both
are `T.pair(en, ru, cls)` now, which reorders on `T.lang` the way every
other fixed-pair caller in this file already does (see `T.pair`'s own
comment on why it exists). `tests/rtw.cjs` §11b regenerates the same round
with `cm_rep_lang` forced to `"ru"` and asserts the checklist text, the mark
column and the verdict all actually switch — not just the labels that were
never broken.

**THE WORK ORDER WAS A BOX PARTWAY DOWN THE PAGE, AND CARRIED NOTHING BUT
ITS OWN NUMBER.** Read off a real DZ014 report, with the box circled: "put
the work order number on top... also include the type of work order and
schedule of work. then put also the hours completed from schedule." The
number, its maintenance type, 1C's own plan date and the hour tier it was
raised against all exist in `ingest/ingest_work_orders.py`'s `work_orders`
rows — `build_rtw_open` only ever carried the number and a free-text
description through to the phone's Pick screen. It now also carries `type`,
`hours` and `plan` (null/blank for a defect work order, which is not
hour-tiered — never guessed); `rtwPickRow` puts them on the draft, Save
writes `rtwWoType`/`rtwSchedHours`/`rtwSchedDate` onto the record, and
**four separate places** turn that record into what a report reads —
`recToExport0` (the synced/dashboard shape), and, on the phone itself,
`rptRecords` (this phone's own PDF) and the team-round reader (a synced
round pulled from another phone) — each needed the same three fields added
by hand, the exact "one fact typed in several places" shape this file's own
rules warn about, and the reason `tests/rtw.cjs` regenerates the real report
through `buildReportSections` rather than trusting any one of them read in
isolation. `rtwHeaderStrip` prints all four facts (WO, type, schedule,
hours) in the same one-line `.sstrip` cell strip the status block already
uses, ABOVE the release verdict — one row of page height whether it carries
one fact or four, not a boxed line per fact.

**"DESCRIPTION OF OPERATIONS" PRINTED TWICE, ONCE PER SECTION, ON A FORM
WITH ONLY TWO.** Read off the same report, the second header row circled:
"remove the description of operation we already have on top." Each of RTW's
two sections built its own `typeTable`, so Section 2 opened with a second
copy of the No./Description/Mark header row a reader had already read once
— on a real printed sheet that reads as leaving one table and starting a
different one halfway down the page. `rtwChecklist` now builds ONE running
`<table>`: the column header prints once, and each section starts with a
divider row inside the same table. The sections are numbered on that
divider now too ("1. Pre-release inspection", "2. Service completion") —
asked for by name, and worth doing regardless: the item numbers alone
(1.1 … 2.4) never said how many sections the form has.

**COMMENTS WERE A ROW UNDERNEATH, NEVER A COLUMN, AND THAT COST A WHOLE
PAGE.** The below-row `.rnote` strip every other table-bodied type uses
(Filter Cut, General Inspection, GET) is the wrong shape for a form this
project was asked to hold to one page — a comment on its own full-width row
costs a row and a half instead of nothing extra per row, on a 23-item
checklist already close to a page's room. Comments print in their own
column now, on the right, in `.rtw-cm` (same ink as `.rnote`, same
left-border stripe technique as `.stripe`, as an ordinary cell). `.rtw-tbl`
tightens the row padding and font a step further for the same one-page
reason. Left BLANK when there is nothing to say — this is an optional
annotation, never a field the round is expected to carry, so `tbMiss`'s own
"Not recorded" rule does not apply to it (see that rule's own comment).

**RETURN TO WORK HAS ONE SIGNER, NOT THREE.** The shared `approvalBlock`
prints CM Technician / Reliability Engineer / Maintenance Supervisor for
every round type — right for a scheduled CM round, which genuinely is
walked by one person and reviewed by another before a supervisor verifies
it. RTW is a checklist one Senior Mechanic completes and signs on the spot;
there was never a second or third role in that workflow, and the other two
rows printed as open, unfillable signature lines asking for signatures the
form never needed. Circled on a real report: "Remove the CM technician and
Reliability Engineer." `approvalBlock(T, rec, onlySup)` takes an optional
third argument — RTW's own call site is the only caller that passes it —
and every other type keeps all three rows exactly as before.

**THE WORK ORDER NUMBER MOVED AGAIN — INTO THE MASTHEAD ITSELF, NOT JUST OUT
OF THE BOX.** The header strip build 436 shipped was still a box of its own
below the title; a second annotated report drew the arrow all the way to the
masthead pill beside the report number. `head` (shared by every branch — the
one thing built before RTW's own branch even runs) now appends
`" · " + rec.rtwWo` to that pill for RTW only; every other type's pill is
untouched. The strip that used to hold the WO number now states what 1C
scheduled and how this release compares to it: **priority** (just the code
— P1–P4 — read off 1C's own text, "P3 Planned (PM)" prints as P3, the same
way a plan-grid pill states priority everywhere else in this project),
**type**, **hour tier** and **plan date**, plus a **calculated** field,
"Released vs. schedule" — the whole-day difference between `rec.date` (when
the checklist was actually completed and signed) and 1C's plan date, printed
as "N d late" / "N d early" / "On schedule", never typed and never guessed:
blank when either date is missing. Priority is a FOURTH field carried the
same way type/hours/schedule already were — Pick → Save (`rtwWoPriority`) →
three read sites (`recToExport0`, `rptRecords`, the team-round reader) — the
same "one fact typed in several places" shape this file's rules warn about,
now four sites deep for this one record.

A debugging note worth keeping: the priority cell appeared to not render at
all on the first pass, and the actual bug was in the TEST, not the code —
`T.I()` wraps a bilingual LABEL in a trailing `<span class="alti">/ ...`
before the closing `</div>`, so a test regex written for the exact string
`<div class="sk">Priority</div>` never matches once bilingual is the report's
default. The same "plain string in a bilingual cell" trap `tbRtwMark`'s own
fix (above) already documents — this time in a test's own assertion rather
than in the code the test was checking. Confirmed by reading
`window.__rtwHdrDebug` off the live page (a temporary hook, removed once the
real cause was found) rather than guessing from the output alone.

**THE EYEBROW WAS GIVEN RTW'S OWN TITLE, AND THAT WAS THE SAME REDUNDANCY
MOVED UP A LINE, NOT REMOVED.** Build 438 swapped the generic eyebrow
("Field condition monitoring") for "Return to work / Контрольный осмотр
перед возвратом в работу" on RTW sheets only, asked for by name. Reverted
the same day, from an annotated report circling BOTH lines: the m1 title
one line below already reads "Return to Work / Возврат в работу", and the
new eyebrow text was not only the same fact twice, it was a LONGER
bilingual copy of it that wrapped onto two lines and visually collided with
the title underneath. "put only one" — the title already was the one; the
eyebrow went back to stating what every report on this sheet has in common,
same as every other type, and `mastHead` lost the `eyebrowKey` argument
build 438 gave it, since nothing calls it with anything but the default
once this reverted. The lesson generalises past this one line: a redundant
fact does not stop being redundant because it moved to a different field —
before adding a second place to say something, check what the FIRST one
already says.

**EDITING A SAVED RTW ROUND OPENED THE GRADED WIZARD, BECAUSE THE QUEUE'S
"EDIT" BUTTON NEVER ASKED WHAT TYPE IT WAS OPENING.** Reported plainly: "if
I select edit, its going to Inspection page, it should go to RTW." The
Saved tab's row handler called `editRecord(rec)` for every type — which
rebuilds `draft` from the GRADED shape (grade/sev/defect/cause) every other
round type carries and RTW never has, so a technician correcting a typo on
an already-signed release checklist landed in Setup → Findings → Review
instead. `rtwOpenForEdit(rec)` is RTW's own mirror of `editRecord`: it
rebuilds `rtwDraft` from the SAVED record's own fields (the shape
`rtwSave()` actually wrote — `rtwWo`/`rtwWoType`/`rtwSchedHours`/
`rtwSchedDate`/`rtwWoPriority`, each position's `mark`/`comment`/`photos`,
the general block, the existing signature reloaded onto the pad) and opens
the checklist screen directly, skipping the Pick screen entirely — the work
order this round was raised against is already on the record, there is
nothing left to pick. `rtwEditing` (parallel to the graded wizard's own
`editing`) carries the original record through to Save, which now keeps its
id and bumps `rev` the identical way the generic Save handler already does
for `editing` — a correction replaces the round, it does not fork a second
one. The queue's row handler is now `rec.type==="RTW" ? rtwOpenForEdit(rec)
: editRecord(rec)` — the only call site that changed; every other type's
edit path is untouched. `tests/rtw.cjs` §13-14 open a saved round from the
real queue list (not a direct function call), confirm the checklist screen
opens with the Pick screen skipped and the generic capture pane never
activated, that the reloaded draft carries the original work order and
senior mechanic, and that re-saving replaces the same id (bumped revision,
no duplicate left behind) rather than minting a second round.

**CONFIRMRUN HAD NO PER-RECORD ISOLATION FOR ITS OWN WRITE, THE IDENTICAL GAP
BUILD 372 ALREADY CLOSED FOR SYNCNOW'S.** Read live: D1ZMK6_2026-09-
21T23-49-53.json, `readback-throw`, "Error preparing Blob/File data to be
stored in object store" — the same blob-clone error `writeback-fail` has
been tracking since build 424 (see the watching-build-424-blob-clone-error
entries above), this time from `confirmRun()`'s own `dbPut(fresh)` rather
than `syncNow()`'s bookkeeping put. `syncNow`'s equivalent write has carried
a per-record try/catch since build 372, with the comment stating the rule
plainly: "ONE ROUND'S BOOKKEEPING MUST NOT END EVERY OTHER ROUND'S TURN."
`confirmRun` never got the same treatment — its `dbPut(fresh)` had NO catch
of its own, so a write failure on any one record propagated out through
every remaining folder and record in that call, straight to the bare,
per-CALL catch around `confirmRun()` itself, which aborted the whole
confirmation pass and reduced the failure to a plain error string
(`readback-throw`), discarding the `.phase`/`.hadReqErr` tags `dbPut`'s own
error object already carries (build 418-420) — the exact instrumentation
this project built specifically to narrow this error down, thrown away at
the one call site that hit it. `confirmRun`'s write now has its own
try/catch, logging `confirm-writeback-fail` with the same phase/hadReqErr/
vis/streak fields `writeback-fail` already captures, and processing
continues to the next record and folder rather than abandoning the pass.
No data was at risk in the traced occurrence — EX006's files had already
landed (the readback listed all 4) before the confirmation write itself
failed — this closes a real availability gap the trace exposed, not a data-
loss one. `tests/confirm.cjs`'s new isolation section rigs one record's
`dbPut` to throw this exact error inside a two-record `confirmRun` call and
proves: the call does not throw out to its caller, the failed record is
never silently marked confirmed, the OTHER record in the same pass still
is, and the logged event carries `phase`/`hadReqErr` rather than a bare
string. The deeper WebKit-level mechanism remains exactly as unconfirmed as
every other `writeback-fail` occurrence — this fix narrows what the NEXT
occurrence, wherever it strikes, will be able to say about itself.

**A GALLERY ROW TESTED CORRECTLY IN THE DOM AND STILL PRINTED CENTRED WITH
BLANK MARGINS ON BOTH SIDES.** Two real reports on TK154, 2026-09-22 — the
single-round INSP PDF ("PHOTOGRAPHS WITH FINDINGS", HS.CV Control Valves,
three photographs) and the Equipment Trend Report ("PHOTOGRAPHS", HS.DL
Hydraulic Lines, five) — showed the exact defect galshort.cjs and
galorphan.cjs already existed to prove fixed: a full row of three held
short by the GAL_MAX_H ceiling printed centred with equal blank margins on
both sides instead of reaching the line, and a fifth (remainder)
photograph printed small on a row of its own. Both suites still PASSED,
because both only ever measured the DOM through Playwright's own Chromium
— which correctly honours `justify-self:stretch` overriding the grid's
`justify-items:center`, and `justify-content:space-between` on the
resulting flex row. The PDF is not drawn by that Chromium. It is drawn by
html2canvas, against the same markup, and this file has now hit
html2canvas failing to reproduce a CSS feature three times before this one
— `object-fit`, `aspect-ratio`, a nested inline `<svg>` — every one of them
a SIZING property. This is the fourth instance and the first in an
ALIGNMENT property: html2canvas evidently does not carry `justify-self`
through to override the grid's own `justify-items:center`, so the row
never stretched to the column's full width in the raster, and centred
inside it exactly as a narrower, un-stretched box would.

The fix does not hunt for an alignment keyword html2canvas honours —
`justify-content` and `justify-self` are retired from this row entirely.
Every photograph's LEFT OFFSET is now plain arithmetic
(`position:absolute;left:Npx`), computed from the same `photoRatio()` this
row already trusted for its own HEIGHT (`justifiedH`) — a number, not a
keyword, the same reasoning that already put an explicit `height` on every
photograph in this sheet instead of `aspect-ratio`. A full row held short
by the height ceiling spends its leftover width as a wider, evenly
computed GAP between photographs, reaching both edges exactly as
`space-between` was meant to; a genuine remainder row (fewer photographs
than a full line) is never spread this way — stretching one leftover
photograph to the width of three others would not be "the same size," it
would be a different, wider tile for the identical finding — it sits at
its own natural width, the same height as the row above it, flush against
the LEFT margin, never centred in the middle of an otherwise empty line.

Getting the arithmetic to match the raster exactly needed one more
correction: `#rptRoot *{box-sizing:border-box}` means an image's explicit
`height:Npx` is the BORDER box, so the browser derives its width from a
content height two pixels shorter (the 1px top/bottom border) before
adding the 1px left/right border back — using the plain `height*ratio`
formula overestimated every photograph's width by about a pixel, and
across a four-photograph row that drifted the last hairline gap from 8px
to 9 (galmixed4.cjs's own control, previously measuring a real flex `gap`
the browser applied for us, is what caught this once the row supplied its
own numbers instead).

Both galshort.cjs and galorphan.cjs now measure the geometry the fix
promises — the row's own left/right span, the size and evenness of its
gaps, a remainder row's left edge matching the row above it — rather than
a CSS keyword, because the keyword is exactly what the real defect hid
behind. Verified against an actual `html2canvas` raster of both reported
shapes (three photographs held short, five as four-plus-one), not only the
DOM, which is the one check this class of bug has repeatedly needed and
repeatedly not had until a real printed report disagreed with it.

**A FIX PROVEN ON TWO SYNTHETIC FIXTURES IS NOT A FIX PROVEN ON THE
DOCUMENT.** The build 441 fix above closed the exact two shapes reported —
and a THIRD real report (TK117's Dump Body Thickness sheet, same day)
arrived showing what looked like the identical defect a build later.
Rendered under the already-fixed code with the same seven photographs
(mixed portrait/landscape, matching the real sheet), it measured and
rastered correctly: the full row reaches the line edge to edge, the
three-photograph remainder sits flush left at the row's own tile size.
The report the maintainer was looking at had simply been generated before
build 441 reached that browser tab — the dashboard carries no service
worker and no self-check the way the phone does, so an open tab keeps
running whatever `report-core.js` it loaded until the page itself is
reloaded, and a fixed function does nothing for a document already made
from the old one. Nothing to fix there; only something to say plainly, and
something to make certain of everywhere else this rule applies.

That "certain of everywhere else" is `tests/photostandard.cjs`: every
report type that ever calls into the shared gallery row — FC and INSP
through `photoGallery()`, GET through its own register tail, TB and UC
(the wear body) through their own trailing gallery, RTW through its own
photo section — walked through its REAL per-type body
(`CMDash.importRecords` → `CMReport.sectionsFor`, not a hand-built
section), with five photographs of five genuinely different aspect
ratios, in English, Russian and bilingual. Every one of the twenty-one
combinations reaches the line edge to edge on a full row and sits flush
left, at the row's own tile size, on a remainder — and one of them
(INSP, bilingual) is also rasterised with the bundled html2canvas and
sampled directly, because a DOM measurement is exactly what let the
underlying defect ship looking fixed twice already. galorphan.cjs,
galshort.cjs, galjustify.cjs and galmixed4.cjs each prove the shared
function against one synthetic fixture; this suite is the standing proof
that every TYPE actually reaches it, in every language the site reads
this document in, not only the ones already covered directly.

**THE GALLERY ROW WAS DELIBERATELY CHANGED FROM "SAME HEIGHT" TO "SAME
SIZE" — WITH THE OLD DEFECT NAMED BEFORE THE CHANGE WAS MADE.** Two more
real reports (TK154, TK117, 2026-09-22), on top of the build-441 fix
above: "the width of photos are not the same, they should be equal or
resize to be equal." The justified row build 441 shipped gives every
photograph its own real width at one shared height — the convention a
contact sheet or photo gallery uses, and the reason this project had
ALREADY tried equal width once and reverted it: TK126 (INSP,
2026-09-19) put two portrait photographs in equal 1fr columns and the
field read the result as "the spacing is too much," a portrait frame
sitting small in a column sized for a wider neighbour. That exact
trade-off — a landscape and a portrait photograph forced into one
uniform box will show white padding on two sides of the narrower one,
because nothing here is ever cropped or stretched past its own shape —
was put to the maintainer directly, by name, before anything was
changed, and confirmed anyway.

`tileSize`/`tiledRow` (report-core.js, replacing `justifiedH`/
`justifiedRow`) give every tile in a row the identical SQUARE footprint —
one width, sized purely from the sheet's own 746px content width and the
column count, height forced equal to it — never derived from what the
row's own photographs look like, the way the old shared-height row was.
Each photograph is letterboxed inside its own square at the largest size
that keeps its true aspect ratio: a landscape photograph fills its
tile's width and is padded top and bottom; a portrait one fills the
tile's height and is padded left and right. A square is the one tile
shape that treats either orientation exactly alike — neither is closer
to it than the other — so which way a photograph happens to be taken
never decides how much of its own tile it fills. The tile itself is
drawn as a visible bordered box so the padding around a narrower photo
reads as a deliberately centred frame, not as an accident of the grid.

The gap between tiles was ALSO asked for by name — "gap spacing should
be tight 1mm" — and is no longer a guessed hairline pixel count: this
sheet's own documented baseline is 105 CSS px per printed inch
(`RPT_SCALE`/`DEF_SCALE`'s own comment), so 1mm of paper is 105/25.4 ≈
4.13 CSS px here, rounded to 4 — replacing the older 8px.

A real bug was caught rewriting the tests for this, not found in the
field: the tile `<div>` was first sized to the photograph's own
letterboxed CONTENT area (`side - border*2`) rather than the tile's own
full outer footprint (`side`), so tiles actually touching edge to edge
were two pixels smaller than the spacing between them assumed — a gap
that looked right in isolation but drifted from the intended ~1mm the
moment two tiles were measured against each other, caught by
`galmixed4.cjs`'s own "same tile size" assertion failing by exactly that
amount. And the OLDER `#rptRoot .cel .phg.gallery img{max-height:182px}`
rule — written for the one/two-photograph technique below this branch —
matches ANY `<img>` under `.phg.gallery`, this new tile's included, so a
portrait photograph's own legitimately-taller-than-182px letterboxed
height was silently cut back to 182 while its width stayed correct;
`max-width:none;max-height:none` on the tile's own `<img>` (the same
override the old justified row already needed, for the same reason)
closes it. Both were caught by `galshort.cjs`'s own letterbox-shape
assertion and `galmixed4.cjs`'s own equal-tile-size assertion failing
against the first draft, not by a field report — the standing suites
this project keeps specifically so a redesign is checked against its own
stated contract before it ships, not after.

`galshort.cjs`, `galjustify.cjs` and `galmixed4.cjs` — all three of which
encoded the OLD "own width, shared height" contract as their premise —
are rewritten to the new one: every tile in a row is the same square
size regardless of the row's own photographs, a landscape and a portrait
row get the IDENTICAL tile (not merely the same line width at two
different heights), the gap is the new tight hairline, and a photograph
is still never cropped or stretched. `galorphan.cjs`, `galportrait.cjs`,
`photogallerysize.cjs`, `phgstretch.cjs` and `photostandard.cjs` needed
no changes — each already asserted the row-level and type-level
invariants (reaches the line, remainder matches the row above it, every
type reaches the shared function, non-gallery boards untouched) in terms
general enough to hold under either design.

**THE LETTERBOXED TILE ABOVE WAS ITSELF REVERSED — BY A REFERENCE
PHOTOGRAPH, NOT A SENTENCE — AND THE RULE WAS THEN GENERALISED PAST ONE
ROUND TYPE.** Every mockup built to prove the square-letterboxed tile was
rejected sight unseen: "that your mock up. nothing was implementted." The
flat-swatch test fixtures this project had been using to prove geometry
read, to the person looking at them, as evidence that nothing real had
shipped — a screenshot of coloured rectangles cannot be told apart from a
placeholder. What settled it was the maintainer's own photograph of four
real magnetic-plug close-ups laid out the way the report is meant to look:
four tiles, identically sized, every one of them filled COMPLETELY by its
photograph — no white bar on any side, no frame of unused tile around a
narrower shot. "this an example of same and standard." That is COVER, the
opposite fit from CONTAIN/letterbox, and it is the one place in this
project's report engine where a photograph is deliberately cropped rather
than padded — everywhere else, a photograph forced narrower than its own
shape is this project's definition of evidence altered. `tiledRow`
(report-core.js) now sizes each photograph to fill its tile on the axis
matching its shape (a landscape/square photograph to the tile's height, a
portrait one to the tile's width) and lets the other axis overflow into
the tile's own `overflow:hidden`, centred, so a crop takes equally from
both sides rather than favouring one corner. The photograph is now a CHILD
of its tile div (the clipping box) rather than a positioned sibling of it,
which is what makes the crop possible at all.

A further instruction — "this will not be applied to magnetic plug only
but to all inspection[s]... it[']s a 4 photo rule per line, all equal" —
corrected an assumption the letterboxed tile still carried: `tileSize` had
solved the tile's own size from `gcols`, the ACTUAL row's photograph count
(3 for a lone three-photograph finding, 4 only once a fourth existed), so
a full row of three photographs was sized as its own wider three-column
line — a smaller version of the exact "same rule, two different sizes"
defect this file already fixed once for the row's overall WIDTH
(galjustify.cjs's own history) and had not yet fixed for the TILE. Every
gallery row on every round type this board serves — FC, INSP, TB, UC, RTW,
Magnetic Plug, anything reaching `cell(..., gallery=true)` — is now a slot
in a FOUR-column grid, always: `GAL_TILE_COLS` is a fixed constant, never
the row's own count, so three photographs get the identical tile a full
row of four uses and simply leave the fourth slot empty, flush left,
rather than negotiating a bigger tile for themselves. `photostandard.cjs`
(FC/INSP/TEMP/GET/UC/TB/RTW × EN/RU/bilingual, 21 combinations) and a real
`html2canvas` raster of a five-photograph magnetic-plug finding built from
photorealistic (gradient-and-noise, not flat-colour) textures both prove
the tile is filled completely with no letterbox bar and that a bare
three-photograph row falls short of the line at the SAME tile size a
four-photograph row uses.

`galshort.cjs`, `galjustify.cjs`, `galmixed4.cjs` and `galorphan.cjs` are
rewritten again: every letterbox-shaped assertion (a displayed image no
larger than its tile, padded top/bottom or left/right) is replaced with a
cover-shaped one (a displayed image reaching or exceeding its tile's own
inner size on BOTH axes, cropped rather than padded on whichever one
overflows), and every "a full row of three reaches the 746px line"
assertion — true only under the old per-row sizing — is replaced with "a
full row of three falls short of the line by design, at the identical
tile size a four-photograph row uses, flush left." `galjustify.cjs` adds a
row built from a genuinely different record `type` (INSP, not MP) proving
the tile size is identical to MP's own three-photograph case, so the rule
reads as type-independent in the test the same way it is in the code.

**A THIRD REASON TO WANT THE SCHEDULE BROKE THE FREEZE BREAKER'S OWN FIX,
AND NOBODY NOTICED UNTIL THE OLD LOOP TEST WAS RE-RUN.** `renderDue()`'s
circuit breaker (build 328, `tests/thawkey.cjs`) exists for exactly one
failure mode: a resolve-triggered repaint loop (build 321) that pegs the
main thread hard enough to block the update mechanism that would otherwise
fix it. Its corrective action has always been narrow and deliberate —
reset `cm_due_sched`/`cm_due_view`, the only two settings that could ever
re-arm the cycle when it was written, and the only two keys `recover.html`
has ever cleared for a phone already frozen. RTW's own entry card later
gave `needSched` a legitimate THIRD reason to want 1C's schedule — `!SCHED`,
so the card is not left hidden for up to `SCHED_MS` on a cold boot — and
nothing updated the breaker to match: a phone that can never reach the
schedule endpoint keeps `needSched` true through `!SCHED` regardless of
what the two keys hold, so a resolve-loop of build 321's own shape,
reintroduced after `!SCHED` shipped, would trip the breaker's one-shot
latch exactly once, reset settings that were never the problem, and then
spin unthrottled for ever — the breaker's own safety margin silently
reduced to zero by a change that never touched the breaker's own code.
Caught re-running `tests/thawkey.cjs` on unrelated work, not from the
field: the suite's case 2 (the currently-shipped build reproducing the
loop) went red, exactly as it is built to do. `needSched` now reads
`!dueRunaway && (dueSched || dueView==="week" || !SCHED)` — once the
breaker has tripped, IT vetoes the kick directly, for the rest of that
page's life, instead of only clearing the two settings that used to be
its sole lever. The same investigation tried making the schedule endpoint
answer for real during the OLDER, breaker-less reconstruction the suite
also carries (build 328's own "before" case), on the theory that a
successful fetch would let the original two-key promise reach all the way
to `needSched=false` again — and it made that reconstruction's freeze
WORSE, not better: `schedEnsureLoaded`'s own cache fast-path resolves on a
bare microtask once warm, so the resolve→repaint→kick→resolve chain never
yields to the event loop at all, and even `page.evaluate()` timed out
unable to get a single tick in. The slow, always-failing round trip was
accidentally the only thing giving that reproduction room to be merely bad
instead of totally inert. That reconstruction — `!SCHED` on a build with no
breaker at all — is a combination that has never actually shipped (the
breaker predates `!SCHED` by many builds) and is not one `recover.html` was
ever able to cure; `tests/thawkey.cjs`'s own case 1 now asserts that honest,
known boundary instead of a promise this exact combination never kept.

**RTW'S OWN GENERAL PHOTOGRAPHS WERE CAPTURED, SAVED, SYNCED — AND PRINTED
NOWHERE.** Read against a real report request: "check why the overall photo/s
is not included in the report." `sane()` (report-core.js, run once before any
round-body function's own code) lifts every `it.general` item — RTW's
"Equipment, work area, other evidence" pseudo-position, `GEN_KEY` — out of
`rec.items` and into `rec.general` before ANY branch runs, exactly as it does
for every graded type; every graded branch reads it back with
`generalBlock()`. RTW's own branch never called it — it built its photo page
from `rtwPhotoItems(rec)` alone, which correctly reads `rec.items` for a
checklist line's OWN evidence, and had nothing left to find the general
photographs with once `sane()` had already moved them out. Not a save bug, not
a sync bug: the photographs were sitting in `rec.general` the whole time, and
nothing on the printed page ever asked for them. Fixed by giving RTW's photo
section the same `generalBlock(T, rec)` call every graded type's already has.
`tests/rtw.cjs` had ZERO coverage of this path — the only existing mention of
`__general` merely excluded it from a position COUNT — and now captures one,
saves it, and asserts it prints through the same `genwrap`/`genrow` markup
every other type's machine evidence uses.

**THE OFFICE'S OWN REPORT NEVER CARRIED RTW'S SCHEDULE ACROSS AT ALL.** A
second, unrelated gap found investigating the same request: `report-core.js`'s
`rtwHeaderStrip()` reads `rtwWoType`/`rtwSchedHours`/`rtwSchedDate`/
`rtwWoPriority` off the record — and `dashboard/report.js`'s `normalizeRecs()`,
the one place that turns a folder sidecar into what report-core.js actually
reads, never mapped any of the four. A round captured on the phone printed a
correct header on that phone's OWN report (`rptRecords()` carries them by
hand); the identical round, opened from the folder on the dashboard, printed
an EMPTY header strip, because `rtwHeaderStrip()` returns `""` once every
field it looks for is gone — this document's own shape of "a real value
rendered as nothing," on a document that has never had a test rendering it
from the OFFICE side rather than the phone's own IndexedDB. New suite
`tests/rtwoffice.cjs` seeds a real sidecar in a fake Drive, loads the
dashboard cold, and proves the five fields (see below) survive
`normalizeRecs()` and reach the printed strip — the one check this gap could
never have failed, because nothing had ever asked the question from that
side.

**THE HEADER ITSELF WAS FIVE FACTS SAYING THREE THINGS, AND THE TWO DATES
THAT MATTER WERE THREE LINES APART.** Asked for by name against a real
printed report: "PM service, Scheduled Date, Type of PM, Actual PM Date,
arrange it good to the eyes." The old strip's "Type" cell printed 1C's own
maintenance-type sentence — which, for every PLANNED service,
`ingest_work_orders.py`'s own filter regex guarantees is always exactly
`"{hours} Hours service Planned"` — beside an "Hours" cell stating the
identical number a second time, and a "Priority" cell truncated to a bare
code (`P1`) that was itself a deliberate, tested simplification from before
this request existed. `rtwPmService(rec)` collapses the two into one: an
hour tier stated compactly (`"250 h Service"`) when there is one, 1C's own
type text when there is not — a REPAIR work order carries no hour tier at
all (`build_rtw_open` leaves `hours` null rather than guessed) and its type
text is genuinely distinct information with nowhere else to print, so the
fallback is exact, not a guess. `rtwPmTypeText(rec.rtwWoPriority)` keeps the
code AND its own classification word (`"P3 Planned"`, `"P2 Urgent"`) — the
part of 1C's sentence that actually says whether this was planned
maintenance, an urgent job, or a planned repair, which is what "Type of PM"
asks — and drops only the trailing `(PM)`/`(Repair)` parenthetical, which
this document already states elsewhere. The scheduled date and the actual
release date now sit NEXT TO EACH OTHER in the strip (`rtwActualDate`,
reading the completion date that used to live only in the masthead subtitle
three lines up) so the comparison a reader wants — was this released on
time — is a glance sideways, not a hunt between two parts of the page; the
calculated day-count cell that already existed follows immediately after,
because it is what those two dates were leading to. `tests/rtw.cjs` §11/§12
prove both the hour-tier case and the raw-text fallback against the two
shapes `build_rtw_open` actually produces.

**THE COMPLETION DATE IS A DAY; THE REPORT NOW ALSO KNOWS THE HOUR.**
`rec.date` stays exactly what every other reader of this record already
depends on it being — plain `YYYY-MM-DD`, used raw in string concatenation
for file names, `DUE.next`, and `teamDate`/`idDate` — asked for by name:
"in the Date include time." A new, SEPARATE field, `rtwTime` (`"HH:MM"`,
defaulted to the wall clock when the checklist opens and freely editable),
rides alongside it exactly the way `rtwWoType`/`rtwSchedHours`/
`rtwSchedDate`/`rtwWoPriority` already do — the same three read sites
(`rptRecords`, the team-round reader, `recToExport0`) each needed the one
extra field, the same "one fact carried by hand at several sites" shape
this file's rules already warn about for RTW's other schedule fields.
`rtwActualDate()` appends it to the header's "Actual date" cell only when
present; nothing that reads `rec.date` on its own was touched.

**A REAL PDF, MADE OFF THE REAL SCHEDULE FILE, IS WHAT FOUND THE NEXT TWO —
NEITHER SHOWED UP IN ANY SYNTHETIC FIXTURE.** Generating an actual
DZ014/WO-016593 release through the real Pick screen (`data/schedule_slim
.json`, not a test's own `SCHED = {...}` override) and opening the resulting
PDF surfaced two defects the header-strip work above had just shipped and
every `tests/rtw.cjs` assertion had still passed against:

1. **Every label on the header strip printed its own HTML as visible text.**
   `rtwHeaderStrip`'s `cell(k, v)` called `esc(k)` on `k`, and `k` is always
   `T.I(...)` — a bilingual label that is ALREADY escaped, ALREADY-marked-up
   HTML (a `<span class="alti">` wrapping the second language, per `T.I`'s
   own contract in `makeT`). Escaping it a second time turned the literal
   markup into text: "PM Service &lt;span class=&quot;alti&quot;&gt;/
   Плановое ТО&lt;/span&gt;" rendered on the actual page, in place of "PM
   Service / Плановое ТО" in two weights. `statusStrip`'s own `cell()`, a
   few hundred lines up, looks identical and IS correct — it wraps a bare
   `T(...)` call with no markup in it — so the same four characters
   (`esc(k)`) were right in one function and wrong in the one that copied
   its shape. This is not new: nothing about it changed when the header
   was redesigned above, and the ORIGINAL "Priority" cell had exactly the
   same defect from the day it shipped — `tests/rtw.cjs`'s own regex,
   `[^<]*(?:<span[^>]*>...)?`, is greedy enough that `[^<]*` swallows the
   escaped span whole (it contains no real `<` character) and still
   matches, so the test passed whether the markup rendered as markup or as
   text. Fixed by not escaping a label that was never plain text to begin
   with; `cell()` now takes `k` raw. `tests/rtw.cjs` asserts directly that
   `&lt;span` and `&quot;alti&quot;` never reach the page — the one check
   this class of bug needs and the DOM-level regex could never provide.

2. **The day-count cell's ALTERNATE language kept the literal placeholder.**
   `rtwVsSchedule` called plain `T.I("rtw_sched_late")` and then
   `.replace("{n}", Math.abs(days))` on the RESULT, instead of passing the
   number to `T.I` directly. `T.I` already returns both languages
   concatenated — `"{n} d late<span class="alti">/ {n} дн. позже</span>"`
   — before the caller ever sees it, and `.replace()` touches only the
   FIRST match. The English half printed its number correctly; the
   Russian half, one `<span>` later, printed the four characters `{n}`
   verbatim, on every bilingual RTW report this cell has ever appeared
   in. The correct call was sitting a few hundred lines away the whole
   time: `T.I("ev_gap", { n: rec.gap.missing, ... })` already passes vars
   straight through, because `T.I`'s own `pick()` helper substitutes every
   key in the vars object across BOTH renderings in one pass — `.replace()`
   on the output was solving a problem `T.I`'s own second argument already
   solves, one language at a time instead of both. Fixed by passing
   `{ n: Math.abs(days) }` as `T.I`'s second argument directly.
   `tests/rtw.cjs` asserts the literal string `{n}` never reaches the page
   and that the Russian day-count actually carries its own number.

Neither of these failed a single existing assertion before being fixed —
both are exactly this project's own signature defect, found the way this
file's own rules say to find it: by generating the real document and
looking at it, off real data, not by trusting a synthetic fixture that
happened not to exercise the code path where the bug lived.

**ONE OR TWO PHOTOGRAPHS CENTRED WHEN EVERY OTHER ROW ON THE SHEET STARTS
LEFT — AND THE FIX HAD ALREADY SHIPPED ONCE, ON THE WRONG BOARD.** Asked
for by name against a real TK112 Magnetic Plug report: "when 1 or 2 photo
is taken it should start from left-justify, not in the center… confirm a
rule was applied to all report, mobile and web dashboard." Two things were
true at once. The standalone "PHOTOGRAPHS" gallery page (`.phg.gallery`,
`cell(..., gallery=true)`) had already been fixed for this — `justify-
content:center`/`justify-items:center` became `start`/`start` — but the
OTHER board that carries a lone or paired photograph, the per-position
"Equipment and component evidence" cards (`mpEvidence`, the `ph.length>1`
non-gallery branch every Magnetic Plug/FC/INSP position uses), reads a
DIFFERENT, base rule — `#rptRoot .cel .phg` — that the gallery-specific fix
never touched. The real report proved it: FRD's two photographs sat
centred in a wide grey card with equal blank margins on both sides,
directly above CTR's own four photographs on the row beneath it, packed
correctly and starting flush left — one board fixed, the other carrying
the identical shape untouched, because the fix was written at the more
specific selector instead of the rule both boards actually share. The base
rule is `start`/`start` now, so a photograph count of one or two starts at
the same left margin as three, four, the checklist table beside it and the
masthead above it, on every round type and on both surfaces, because both
load the identical `report-core.js`. `tests/galportrait.cjs` (the
standalone gallery's own proof) was rewritten from asserting the group was
centred to asserting it starts flush left; the mpEvidence board's own
suites (`mpcard3.cjs`, `phgstretch.cjs`, `histpair.cjs`, `histwide.cjs`)
needed no changes because none of them had ever asserted a horizontal
position, only that photographs were not stretched or squeezed — the exact
kind of assertion that survives a redesign like this one and the reason
this file's own rules ask for tests that check the INVARIANT, not the
implementation.

**A BACKTICK IN A NEW CSS-SECTION COMMENT BROKE THE REPORT ENGINE FOR
EVERY SURFACE, THE IDENTICAL MISTAKE THIS FILE ALREADY NAMED ONCE.** The
fix above was first written with the new comment's own code names
back-quoted — `` `.phg` ``, `` `tests/galportrait.cjs` `` — because that is
how a file name or a selector reads everywhere else in this project's
prose, including in comments that live inside ordinary JS function bodies
a few hundred lines further down the SAME file. This one did not: the CSS
this comment sits beside is itself a JavaScript template literal, and the
first backtick inside it closes that literal — not with an error at the
backtick, but with a `SyntaxError: Unexpected identifier` pointing at
whatever word came after it, however far down the file that landed
(`tests`, from the very next sentence). `node --check mobile/report-core.js`
caught it immediately, before any test ran — every early symptom
(`ReferenceError: CMR is not defined` in a Playwright page, one gallery
suite failing while its neighbours also failed in ways that first looked
like environment resource contention) was this same parse failure wearing
a browser's clothes. Fixed by writing the code names in the comment as
plain text, the exact rule this file's own "A COMMENT WITH A BACKTICK IN
IT INSIDE A TEMPLATE-LITERAL CSS BLOCK IS NOT A COMMENT" entry already
states — restated here because it was written once, forgotten once, and is
now worth a habit: run `node --check` on this file before trusting any
test result against it, the same reflex that entry already recommends.

**LEFT-JUSTIFIED WAS NOT THE SAME AS FILLING THE LINE, AND THE SECOND FIX
HAD TO BE NARROWER THAN THE FIRST ONE'S OWN WORDING SUGGESTED.** The
left-justify fix above (the base `.cel .phg` rule) was tested against a
real TK112 report and confirmed correct — and a SECOND real TK112 report,
sent right after, showed it was not the whole ask: "still TK112 example
not fixed... 4 photos MUST be perfectly align, fill the horizontal line.
Scan example of EX016, take the Height and Width, thats the perfect." FRD's
two photographs were correctly starting flush left; CTR's own four sat in a
small huddle at their own natural width, left-justified but nowhere near
reaching the wide grey card's own line, pointing at the standalone
"PHOTOGRAPHS" gallery page's own EX016 report (already tiled, cover-fit,
edge to edge) as the standard to match. `mpEvidence`'s per-position board
(the `ph.length>1`, non-`gallery` branch of `cell()`) had never been asked
to tile at all — it deliberately keeps `auto` columns, sized to each
photograph's own shape, specifically so a narrow multi-column board (two,
three or four positions packed side by side) shrinks gracefully instead of
overflowing.

The fix is scoped to exactly the shape the report showed: a WIDE board
(`boardCols`' own `wide` flag — one position alone, or few enough that
none would be squeezed) with three or four photographs now shares the
IDENTICAL `tileSize`/`tiledRow` function the gallery board already uses,
at the same 746px target width — same square tile, same hairline gap, same
cover-fit crop, and the same "falls short of the line by design" rule for
a bare three-photograph row that the gallery board already has. A wide
board's one or two photographs, and every photograph on a NARROW
multi-column board regardless of count, keep the existing `auto` sizing
unchanged — cramming a cover-fit square into a quarter-width column would
make an already-small photograph unreadable, and nobody asked for that.
`sh.wide` carries the flag from each of the three call sites that already
compute `boardCols` (`mpEvidence`, the graded findings board, and
`earlierRoundSections`' history board) into `cell()`, reusing the `sh`
object every one of them already threads through for the "shared facts"
band rather than adding a fourth parameter.

`tests/galmixed4.cjs`'s own "NON-GALLERY (mpEvidence) BOARD" section had
encoded the OLD behaviour (auto columns, 2px gap, a portrait photograph
narrower than its landscape neighbours) as its premise, which is exactly
what a real report proved wrong — updated to a WIDE-board case (tiled,
same square footprint as the gallery board, falls short of the line at the
same partial span a bare three-photo gallery row does) and a NARROW-board
control (four positions sharing the row, still auto-sized, never tiled)
added alongside it to prove the fix does not leak into the shape it was
never asked to touch.

**"FILL THE LINE AT FOUR" WAS NOT THE END OF IT — ONE, TWO AND THREE HAD TO
MATCH FOUR TOO, EVERYWHERE.** A THIRD real TK112 report, minutes after the
build above shipped, circled the SAME FRD position again: its two
photographs were correctly left-justified and, on a narrow board, correctly
NOT stretched — but sitting on the SAME wide-board sheet as CTR's and RRD's
now-tiled four-photograph rows, FRD's own pair still read at a visibly
smaller size than its neighbours, because "1 or 2 photographs are not
tiled" had never actually been retired, only the THRESHOLD for a full row
had moved. "if a photo is 1 to 3, it will follow the height and width of
the photos that has already 4... standardize the width and height of all
photos in all components inspected, for all type of inspections." This
reverses a rule this project had asserted twice before as deliberate
("a genuinely LONE photograph is a standard tile, not the whole line
stretched to hold one frame") — the maintainer's own later, explicit
instruction is what changes it, not a rediscovery of the same defect.

Both places a photo count under the gallery's own three-photo threshold
took a DIFFERENT path are gone. The standalone "PHOTOGRAPHS" page
(`cell(...,gallery=true)`) no longer branches on `gcols>=3` at all — every
row, one photograph included, goes through `tiledRow` at the sheet's fixed
four-column footprint; a single photograph is simply the first of that same
four-slot row, the other three left empty rather than the photograph being
stretched to fill them (`tileSize` was already independent of the row's own
count — only the branch deciding whether to USE it depended on the count,
and that branch is what's gone). `mpEvidence`'s own wide-board branch
(`ph.length>1`, non-gallery) drops its `ncols>=3` condition the same way —
`sh.wide` alone decides now — and a WIDE board's single photograph (the
`ph.length===1` case, previously always the unconstrained `.ph` treatment,
up to 330px) gets a matching new branch: tiled at the identical footprint
when `sh.wide`, left as `.ph` only when the board is narrow or `sh` carries
no board information at all. A NARROW multi-column board (several
positions packed side by side) is untouched in every case, for the same
reason the earlier fix left it alone: `tileSize`'s tile is always solved
against the fixed four-column, 746px assumption, and forcing that into a
quarter-width column would produce a tile bigger than the column itself.

Six suites had encoded the retired rule as their own premise —
`galportrait.cjs` and `galjustify.cjs` directly ("a lone photograph… keeps
its own ~137px width," "still NOT tiled to the line"), `galorphan.cjs` at
one assertion ("no g3plus, not stretched"), and `rptmirror.cjs` one level
further in: it asserted every photograph in a document shares one raw
`<img>` HEIGHT, which was only ever true because this fixture had never
before put a portrait photo through a tiled (cover-fit) row, where the
photograph's own overflowing axis is deliberately left uncropped in the DOM
measurement (cropped visually by the tile's `overflow:hidden`) — the
correct, sheet-wide invariant is that every photograph sits in the same
square TILE, not that every `<img>` reports the same box, and the suite now
measures `.phgrow > div` instead of the raw image for exactly that reason.
`photogallerysize.cjs`, `galmixed4.cjs`, `galshort.cjs`, `mpcard3.cjs` and
`phgstretch.cjs` needed no changes: each already asserted the tile-level
invariant (same tile size regardless of count, cropped not squeezed) in
terms general enough to hold under this widening the same way they held
under the narrower one.

**A BARE DATE AND A BARE NUMBER ON THE MASTHEAD WERE TWO MORE QUESTIONS A
READER HAD TO GUESS THE ANSWER TO.** A real EX019 report, subtitle circled:
"can we label the SMU/Hour Meter, Plan date, PM type (5000 Hours if
available); P3 or P4 if available... The SMU is already there just label,
and the date what is that Insp Date? or Plan Date? Make it Standard in all
report" — then, unprompted, the same rule extended past RTW: "even for
Inspection remember we have PM and Schedule from 1C they are following
that. So just put the sched Date, Ins Date, PM Type, etc." RTW's own
masthead (`rtwHeaderStrip`) already carried this shape for its release
checklist — PM Service, Type of PM, Scheduled date, Actual date — sourced
from four fields (`rtwWoType`/`rtwSchedHours`/`rtwSchedDate`/
`rtwWoPriority`) that only RTW's own Pick screen ever fills. Every OTHER
round type's masthead printed the date and the SMU bare, with no label at
all — which is exactly the ambiguity the maintainer's own question proves:
a bare date reads as "which date?" the moment a second date (1C's plan)
might also be on the page.

The date is labelled `f_insp_date` ("Insp. date" / "Дата осмотра") — a
fuller, deliberately different wording from "Scheduled date" / "Плановая
дата", chosen so the two read as clearly separate facts once both appear on
the same line, not two abbreviations a tired reader could transpose. The
SMU keeps its existing `f_smu` label, reused rather than invented, in the
`unitSheets` (Equipment History) and `summarySheets` (fleet summary)
mastheads too — those two never get the schedule strip below, because
neither is tied to one round's own 1C order the way a single-round report
is, and CLAUDE.md's own "a fix must change only what was asked" rule (see
the MP-evidence-visibility entry above) is exactly why they stop there.

A new, generic `schedStrip(T, rec)` (report-core.js) prints the SAME three
facts RTW's strip does — the hour tier or PM type text, the plan date, the
priority code — for every OTHER type, and returns `""` outright for RTW (its
own richer strip, with the actual-vs-scheduled day count, stays untouched)
and `""` when 1C has nothing for this round, never inventing a strip out of
an empty record. It reads three NEW, generic fields — `schedHours`/
`schedDate`/`schedPriority` — a deliberately separate namespace from RTW's
own four, because RTW's facts come from a work order a technician searched
for and picked by hand; every other type's come from `schedOrdersFor(equip,
type).near`, the same lookup the Due list and RTW's own Pick screen already
trust, read automatically at Save with no picker of its own.

**Captured once, at Save, and PRESERVED on an edit — never re-borrowed from
whatever 1C says on the day of a correction.** This is the identical rule
`roundWO()` already keeps for the work-order number itself (`draft.wo`, set
once and never re-read): the graded-round Save handler computes
`schedOrdersFor(equip, type).near` only `if(!editing)`, exactly mirroring
the existing `phv:(editing?(editing.phv||1):2)` branch in the same object
literal, so a round corrected days after 1C's schedule has moved on keeps
printing the plan it was actually walked against, not a later one that
happens to be live when somebody fixes a typo. Carrying the three fields to
where a report actually reads them needed the same four sites RTW's own
four fields already needed, plus the phone's own Save handler as a fifth —
the exact "one fact carried by hand at several sites" shape this file's own
rules warn about, now walked a second time for a second feature:
`recToExport0`, `rptRecords()` (the phone's own PDF), the team-round reader
(a synced round from another device), and `dashboard/report.js`'s
`normalizeRecs()` (the office's own reader of the folder) — the last of
these for the identical reason the RTW-office gap above was a real gap: a
report built from a folder sidecar reads a completely different code path
than a report built from the phone's own live record, and only carrying a
fact to one of them prints it correctly on one surface and silently drops
it on the other. `tests/schedstrip.cjs` proves the capture, the
preserve-on-edit, the empty case, the masthead labels, the generic strip on
a non-RTW type, RTW's own strip staying untouched, and the office's own
`normalizeRecs()` carrying the same three fields off a real sidecar — the
same shape `tests/rtwoffice.cjs` already proved for RTW's four.

**VIEWING A POSITION CAPTURED IT — AND THE FIRST FIX FOR THAT DELETED THE
STAMP IT WAS SUPPOSED TO PROTECT.** A multi-user/scale audit asked to test
what 50 inspectors doing ~70 rounds a day would do to this app found a
machine that counted a plug as "captured" the moment its screen was opened,
whether or not the inspector ever touched it. `loadPos()` stamps 1C's own
work order onto whatever position is open — `roundWO()`, "only into an
empty field" — and to do that it calls `curP()`, which unconditionally
creates `draft.positions[curItem]` if nothing is there yet. That phantom
entry then had `p.wo` set and nothing else, and `hasData(p)` counted `p.wo`
as evidence: a round on any machine with a 1C work order open against it
inflated its own "N of M done" count for every position an inspector so
much as looked at on the way to the one they actually meant, and a reason
picked and then picked again to un-pick it never actually returned the
position to empty, because the `wo`-only entry was still sitting there
counting as "has." `hasData()` no longer counts `p.wo` — that part of the
fix was right the first time.

What was not right the first time: `loadPos()` was also given a companion
line that DELETED the entry it had just stamped, the instant `hasData()`
said there was nothing else on it — which is exactly the entry `p.wo` was
supposed to be the ONE thing left standing in. Three suites this fix was
believed to have closed (`tests/uc.cjs`, `tests/audit.cjs`, `tests/iso.cjs`)
happened to pass regardless, because none of their own fixture equipment
had a live 1C order open at the moment they were run — so the deletion's
own defect never showed up in the very tests written to catch this class of
bug. The FULL sweep did: `tests/schedwo.cjs` — a suite that plants its own
schedule fixture rather than reading live data, specifically so it is never
at the mercy of what 1C says today — failed outright. "and it is in the
RECORD, not only on the screen" is this project's own standing rule for
this exact stamp (see "AND THE WORK ORDER IS ALREADY ON THE ROW THEY
TAPPED" above); a deletion the instant nothing else joins it is the literal
negation of that rule, for the ONE type of entry the rule is about.

The corrected fix removes the deletion from `loadPos()` entirely — the
stamped entry is simply left standing, as the original design always said
it should be. But `hasData()`'s own OR-chain is not the only place this
project treats "empty" as "delete the position": SIX separate call sites
(the undercarriage/GET reason toggles, `saveCur()`, the detect/priority/
action pickers, the defect/cause picker) each already carried their own
`if(!hasData(p)) delete draft.positions[curItem];` — a pre-existing,
correct pattern for clearing a position back to nothing when the field
being toggled was the last thing on it. Once `hasData()` stopped counting
`p.wo`, EVERY one of those six now read a WO-only position as empty too,
and deleted the stamp along with whatever else was being cleared — reached
by `tests/uc.cjs`'s OWN reason-toggle assertion once its equipment (DZ001)
was checked against a REAL live 1C order, exactly the same shape of gap
schedwo.cjs's own header comment warns about. All six now read
`if(!hasData(p) && !p.wo) delete draft.positions[curItem];` — a position is
only ever thrown away when there is truly nothing left on it, WO stamp
included.

The deeper lesson, found investigating this: `tests/audit.cjs`, `iso.cjs`
and `uc.cjs` all point their fixtures at REAL equipment (TK146, DZ001)
reading the REAL, hourly-refreshed `data/work_orders.js` / schedule files —
so whether these suites see a WO stamp at all depends on what 1C's live
schedule happens to say on the day they run, not on anything the test
itself controls. `tests/schedwo.cjs`, `tests/dueweek.cjs` and others
already had the right answer for this: plant `SCHED = {byUnit:{}}` (or a
specific fixture) before running, so the assertion is about the CODE, not
about today's data. `audit.cjs`, `iso.cjs` and `uc.cjs` now do the same —
without it, any one of the three could start silently passing or failing
again the next time 1C schedules or un-schedules a job for this fleet's own
fixture equipment, which is exactly the kind of flakiness this project's
own rules warn against keeping.

**FIVE SUITES WERE READING A PAGE THAT HAD MOVED ON WITHOUT THEM.** The same
audit pass, checking whether the test suite itself still describes the app,
found five assertions asleep at the wheel — none a real defect, all of them
a test that had quietly stopped testing anything:
- `tests/photos4.cjs`, `tests/dashrpt.cjs`, `tests/rptmiss.cjs`,
  `tests/teamphoto.cjs` all counted photographs with a bare
  `<img src="data:image...">` match, which also matches the masthead's own
  letterhead logo (`class="brand"`) on every report page — every one of
  these suites was one photo over its true count on every assertion that
  touched a rendered document. Fixed by excluding `class="brand"` (regex for
  string HTML, `:not(.brand)` for live DOM). `photos4.cjs` also still
  asserted the RETIRED CSS-grid gallery markup (`class="phg g4"`,
  `grid-template-columns`) from before the cover-fit/4-column tile redesign
  further up this file — rewritten against the current `.phgrow` /
  `position:absolute;left:` markup, confirmed against real rendered output
  (30 photographs + 1 logo = 31 images, 9 rows, all tiles the same 184×184).
- `tests/rptfit.cjs` held a flat "narrow to 90% of full height" target for
  its synthetic too-tight-room case, and unrelated report content had grown
  enough since that number was chosen that 90% had become unreachable —
  `CMR.fitPage` narrows a `.ucmaps` block to `CMR.FIT_MIN` (0.6) and gives
  up, and the frames in this fixture are only ~168px of a 758px block, so
  the achievable floor is ~689px, not the 682px the test still asked for.
  Fixed by deriving the target from the actual measured frame height and
  `CMR.FIT_MIN` — the app's own constant, not a copy of it, per this file's
  own "ask the app, don't keep your own copy" rule.
- `tests/grade5.cjs` re-derived grade 3's default target date with
  `day(DUE.days(...))`, missing the "capped by 1C's next planned service"
  rule `defaultTargetFor(3)` actually applies — invisible until live 1C
  schedule data (refreshed hourly by this project's own automated job)
  happened to move the real capped date earlier than the raw interval date
  for this fixture's equipment. Fixed by calling `defaultTargetFor(3)`
  directly.
- `tests/swrescue.cjs` reverted the schedule-kick code back to a pre-328
  shape with an exact-text `.replace()`, and a later, unrelated fix (RTW's
  own entry card, which needed the same repaint signal) had changed that
  code's exact shape — the `.replace()` silently no-op'd, so the "broken"
  build under test was actually already running the modern, non-looping
  code, and the freeze this suite exists to reproduce never happened; the
  suite still reported PASS because nothing it checked contradicted that.
  Fixed with a shape-based match (mirroring the file's own `stripBreaker`)
  and a loud failure guard — `console.error` + `process.exit(1)` — if the
  shape it is looking for ever moves again.

**THE SAME TOCTOU RACE HAD TWO CHANCES TO STAY HIDDEN AND TOOK BOTH.** The
multi-user audit's live question — 50 inspectors, ~70 rounds a day,
synchronising together — pointed at `saveOne()` (`docs/yandex/function.js`):
its only rival check is `headObj(key0)` BEFORE this device writes. Two
phones filing the same round close enough together can both pass that check
seeing no owner, both write straight to the primary key, and the existing
hand-over rival handling never fires for either. Whichever device's own
read-after-write verify happens to run AFTER the other device's write lands
gets back bytes it did not send.

The first fix written for this gated the new check on `!verifyError` —
reasoning that "verify after storage" would only be fooled by a race where
both devices happened to write byte-identical content (the one case that
verifies clean with no error at all). That reasoning solved a case that
almost never happens and missed the one that does: two inspectors' findings
on the same plug are not identical, so the read-back disagrees with `want`
and the EXISTING code already labels it `verifyError: 'stored bytes do not
match what was sent'` — true, and the wrong diagnosis. Read that way alone,
it tells the phone to retry; a retry re-heads the same key, still finds a
hash that is not its own, and writes straight over the rival again, with
neither device ever told a second person is involved. Gating the new check
on `!verifyError` excluded exactly the race it was written to catch — found
by writing the test for it (`tests/toctou.cjs`), not by inspection: the
fixture's own two devices sending genuinely different content failed 7 of
12 assertions the first time it ran, against the "fixed" code.

The corrected condition drops `!verifyError` and reads the owner metadata
as the discriminator instead of the hash: if the object's CURRENT owner is a
real device that is not this one, someone else's write landed in between,
whether or not the bytes also happen to differ. This device's own bytes
move to their own `~dev` variant and a conflict is raised — the same
hand-over mechanism the sequential case already uses, applied one step
later, on this device's own bytes, exactly as if the rival had been seen
before the write instead of after it. A genuine duplicate (this SAME device
resending bytes it already stored, verified clean before this check ever
runs) is still excluded — nothing was lost there, so nothing needs moving —
and a read-back that failed outright rather than disagreeing carries no
owner at all, so it is left as a plain read failure, never guessed at as a
rival.

`tests/toctou.cjs` cannot force a genuine two-connection race reliably (the
interleaving needed depends on which microtask slot two independent fetches
happen to resume on — exactly what makes a naive `Promise.all()` version of
this pass on one machine and miss the window on the next), so it loads the
real `docs/yandex/function.js` the way `ya-srv.cjs` does and instruments
`getObj()` to inject "the other device's write already landed" at the one
instant that matters — inside this device's own first post-write verify
read for a chosen key — instead of hoping two real requests line up.
Confirmed non-vacuous: reverted to the pre-fix code, the same fixture fails
7 of its 12 assertions. A second control proves the `!duplicate` guard is
not dead code (a real resend, with the owner metadata flipped mid-verify to
someone else's, is still answered as a duplicate, never as a rival), and a
third proves the instrumentation itself does not disturb an ordinary solo
save. `docs/google-upload.gs` needs no equivalent change: this project's own
"field-for-field" rule for that retired backend is about the RECEIPT shape
agreeing, not internal race-handling, and this fix changes neither the
receipt's fields nor their meaning.

**TWO DASHBOARD SCREENS WERE STYLED FOR A CLASS THEY DID NOT CARRY.** The
same audit's visual pass found the Data & Sync tab's Defect-work-orders
filter row (`#cwStatus`/search/Export CSV) stacked as four separate block
rows instead of one compact bar — it used `class="ddbar"`... no, it used
`class="toolbar"`, and `.toolbar` has no CSS rule anywhere in this file; the
two sibling tabs' own filter rows (Inspection Schedule, Plan vs Actual) both
use `.ddbar`, which does. Fixed by matching the sibling tabs' own class.
Separately, `openPos()`'s finding-detail drawer (`#drwBody`) renders the
exact same `.pk`/`.pl`/`.cm`/`<dl>` markup the Equipment History gallery
card (`.pos .body`) uses — but every one of those rules is scoped under
`.pos .body`, which the drawer is not inside, so none of them ever matched
and the drawer fell back to unstyled browser-default `dl`/`dt`/`dd`. Given
`#drwBody`-scoped copies of the same rules (not a `.pos` wrapper, which
would also add that card's own border/background the drawer never had).
Both confirmed visually via Playwright screenshot.

**A DEVICE ACTIVITY PANEL, BUILT FROM WHAT THE APP ALREADY COLLECTS.** The
same multi-user audit asked whether the office can see who is using the app
and when — this fleet has no login, an inspector types a name per round and
the phone's own device id is the only durable identity. Rather than build a
login system, the Data & Sync tab's Admin diagnostics section gained a
**Device activity** table: last-seen time and last round PER DEVICE, derived
entirely from `RECS` already loaded (`deviceActivity()`, no network call,
so it costs nothing to show), plus an on-demand "Check builds & storage"
button that lazily fetches each device's newest `_meta/diag` trace for its
BUILD number and storage percentage (`refreshDeviceDiag()`) — never
automatic, since it is a folder listing plus one file per device and this
tab already has enough automatic traffic. A device silent for more than a
day is flagged in the "Last activity" column, the same way a stale queue is
flagged elsewhere on this page.

**A SIGNATURE DRAWN ON THE PAD CAN STILL BECOME NOTHING, WITH NO ONE TOLD.**
Read plainly from the field: "no we put signiture but nothing on the pdf" —
for CN002 (INSP, 2026-09-24, device DMYLFQ), confirmed directly against the
server: `signed:0`, no `_SIGN.png` anywhere in that round's folder, on
BOTH surfaces, not a dashboard-fetch bug. Every other explanation was ruled
out against the real code first — filename and date-format formulas are
byte-identical between the phone and the office, the backend's own media
index already includes PNG, `runReport()` already awaits the fetch before
generating, and `reArmForSave()`'s not touching `rec.sign` is correct
rather than a gap, because a signature is captured fresh at Save and was
never previously written to IndexedDB the way a photograph is, so it was
never exposed to the shared-Blob-identity mechanism that function exists to
defeat. What was left: `signBlob()` handed `canvas.toBlob()` a callback and
trusted whatever came back, including nothing — the one piece of evidence
capture in this whole app with no read-back of what it produced, the exact
gap `ownBytes`/`readBlobBytes` closed for every photograph long ago, and
this project's own stated rule ("nothing reaches storage that this page has
not read end to end") never reached. `signBlob()` now tries `toDataURL()` —
a different code path over the same pixels — when `toBlob()` returns null
or empty, the identical "more than one reader before you call it gone" rule
photographs already get; and if a pad the inspector actually drew on still
produces nothing usable after both, Save refuses outright (`m_sign_fail_t`/
`m_sign_fail_m`) instead of filing the round with `sign:null` and letting it
surface, silently, as a blank line on a printed document days later. The
underlying WHY `toBlob()` might fail on a real device is unconfirmed — this
ships the same net-not-cure this file has already applied to `reArmForSave`,
`ownBytes` and `holdAwake` for the identical reason: the fix does not depend
on knowing the platform-level cause. `tests/signfail.cjs` proves the
ordinary case is untouched, that a `toBlob()` failure alone is invisible
(the fallback rescues it, no dialog, a real signature saved), that a total
failure on a pad that WAS drawn on blocks Save and creates no record, and
that redrawing after readers recover saves cleanly.

**A FILTER BAR SHOWING "N OF M INSPECTIONS" ABOVE A TABLE IT NEVER TOUCHES
IS THE SAME CONTROL-THAT-DOES-NOTHING DEFECT ONE LEVEL UP.** Reported
plainly: "Filters and search are not working" on Defects Raised. Two
separate things were true at once.

`showTab()` already carries the exact fix this needed, for five OTHER
tabs: the global Type/Class/Grade/Period/Status/Search bar at the top of
every page reads `RECS`, and Due, Lubrication, Sync, Reports and Plan vs
Actual each read something else entirely — so each was added to an `own`
list that puts the bar (and its filter chips) away while that tab is open,
"rather than sitting there inert above a list it does not touch," in the
comment's own words. Defects Raised reads 1C's own work-order export
(`window.CM_WO_DATA.cmWorkOrders`), exactly the same shape as Plan vs
Actual — and was simply never added to the list. The bar sat there showing
"N of M inspections" and an active "Search DR" chip that filtered nothing
below it, on every visit, since the tab shipped.

Separately, the panel's OWN search box (`cwQ`) does filter — narrowed 72
defects down correctly by person and status — but as a bare substring
match across nine free-text fields, including the system-component
description. Searching "DR" for the DR007/DR009/DR010 drills also matched
EX019 and EX004, because "DR" sits inside "Hydraulic Pumps" and inside
"EX004.DRS.ENG" (an engine system code) — confirmed against the real,
live `data/work_orders.js`, not a synthetic fixture. `cwWordMatch()`
requires the query to start at the beginning of a word (position 0, or
right after a non-alphanumeric character) rather than anywhere inside one:
a system code that genuinely STARTS with "DR" (`DRS.ENG`) still matches,
"Hydraulic" no longer does. `tests/cmwo.cjs` §7 proves the bar is hidden
on this tab and returns on one it actually narrows; §8 proves the word
match against the exact three-record shape (a real drill, a legitimate
DR-prefixed system code, and the Hydraulic decoy) that reproduced the
field report.

**A SINGLE SEARCH BOX CANNOT ASK FOR ONE COLUMN, SO THE COLUMN GOT ITS OWN.**
Read plainly, the same day, once `DRS` turned out to be a fleet-wide
system-code prefix (Engine, Cooling, Fuel, Power Take-Off — not a
drill-specific one): "still not working. We need filter and sort as well
why cant we just put a search/filter on top of the header." The
word-boundary fix above was correct as far as it went — it closed the
"Hydraulic" collision — but a free-text search across nine fields, asked to
find "the DR machines," has no way to prefer the Asset column over a system
code that also happens to start with the same two letters, because it was
never told there IS an Asset column to prefer.

Defect work orders now carries the same sortable-column header the Fleet
table (`fleetSort`) and Plan vs Actual (`paSort`) already use — click a
header, `cwSort` flips its direction, the arrow says which — plus a SECOND
header row, one plain filter input per column (`cwColQ`, keyed the same way
`CW_COLS` names them), each reading only its OWN column through the same
`cwWordMatch()` the free-text box already uses. Typing "DR" into the Asset
column's own input now finds DR007/DR009/DR010 and nothing else — a system
code elsewhere on the row is a different column's fact, and a different
column's filter, matching what "on top of the header" actually asked for.
`cwQ` (the single free-text box) is kept, unchanged — it is still the
fastest way to find one defect by any of its words when the reader does not
yet know which column it is in.

The one real risk a filter INSIDE a table this function already rebuilds
wholesale on every keystroke introduces: an input a rebuild replaces out
from under the reader's own cursor reads as a box that accepts one letter
and then stops responding — this project's own "a button that refuses a
press must look like one" shape, one layer further in, for typing instead
of tapping. `renderCmWoTab()` now captures which `.cwcf` input holds focus
and where its caret sits BEFORE replacing `#cwList`'s markup, and restores
both onto the newly built input of the same column afterward.
`tests/cmwo.cjs` §9 proves the sort (and its reversal), that an Asset-column
filter of "DR" excludes a System-component match the free-text box would
have included, and — with `page.type()`, the one way to actually dispatch
one keystroke at a time rather than setting a value in one step — that
three keystrokes typed in sequence all land in the input and the input never
loses focus across the rebuilds in between.

**A PHOTOGRAPH ADDED FROM THE OFFICE NEVER REACHED THE SERVER, ON ANY
ATTEMPT, SINCE THE DAY THE FEATURE SHIPPED.** Read off the office: TK500's
Equipment History, a photo picked from the "+" tile under Machine
photographs, "Upload failed: Missing file content" — not a flaky link, not
a bad file, every single time. `putMedia()` (`dashboard/drive.js`) builds
the same `op:"batch"` request the phones use and sends each file as
`{name, mime, data}` — the base64 sits under `data`. `saveOne()`
(`docs/yandex/function.js`), the function the batch op calls once per file,
has only ever read `b.file`: `if (!b.file) return {ok:false, error:'Missing
file content'}`. The phone's own equivalent (`filesForRecord`/`putAll`)
sends `file: await blobToB64(f.blob)` — the correct field, which is why the
identical backend has worked flawlessly for every phone upload the whole
time this office path sent the wrong one. Confirmed directly: posting the
exact `data`-keyed shape at the real function returns the exact error read
off the field, on demand, not a guess about the mechanism.

The office's OWN deferral save — `putDoc()`, `dfSave()`'s "not being done"
for a machine, found investigating the same function — carried the
identical `data` field and has been failing and silently rolling back
since it shipped too, one feature over from the one that was actually
reported. Both are `file:` now, unchanged otherwise.

**Two things had to be true for this to reach the field undetected.** The
backend was never wrong — it has rejected exactly what its own contract
says to reject, for as long as it has existed. And neither existing test of
this path ever built a real request: `tests/media.cjs`, `tests/edall.cjs`
and `tests/duework.cjs` all REPLACE `CMDrive.putMedia`/`putDoc` outright
with a stub that returns success unconditionally, so none of them had ever
asked the real `docs/yandex/function.js` whether the shape this page sends
is one it accepts — the identical "the mock accepted it and forgot" shape
this file's own Tests section already warns `tests/mock.cjs` against, one
layer up, in a different suite's own stub. `tests/putmedia.cjs` is the
first test of this path to run against the real function, over the same
in-memory bucket `tests/toctou.cjs` and `tests/dashswap.cjs` already use:
it posts the OLD `data`-keyed shape directly and gets back "Missing file
content" from the genuine backend (the mechanism, proven, not asserted),
then proves `putMedia()` and `putDoc()` now land their file for real — the
bucket actually holds it afterward, not just "the call didn't throw".

**NOTHING REACHES THE WIRE THAT THIS PAGE HAS NOT READ END TO END, applied
to the desk.** `putMedia()` read a picked file by exactly one method
(`FileReader` as a data URL) and sent back whatever it produced, including
nothing, with no check — the office-side version of the same gap
`ownBytes`/`readBlobBytes` closed for the phone build after build after
build. It now refuses a file reporting 0 bytes before either reader is even
tried, and falls back to `file.arrayBuffer()` — a different code path over
the same bytes — if the primary reader comes back empty, the identical
"more than one reader before you call it gone" rule. `tests/putmedia.cjs`
proves a 0-byte file is refused with an actual reason before any request is
made, never round-tripped to the server for an opaque answer.

**A FINDING'S OWN WORDS WERE PRINTED TWICE, AND A ROW THAT COULD ONLY EVER
SAY "PENDING" WAS ASKED FOR BY NAME TO GO.** A real EX004 report, sent back
with two things circled: an inspector's comment ("Трещины, отломило левый
адаптер ковша") appearing once under CH.BUC's row in "FINDINGS BY COMPONENT
OR SYSTEM" and again, word for word, under CH.BUC's own card in "PHOTOGRAPHS
WITH FINDINGS" — and the DATA/EVIDENCE/REVIEW/APPROVAL strip above the
approval table. "your job is to optimize the report... we have duplicate
comments (check on that)... lets remove that circled part to all report."

The duplicate was real and had one root cause reached from two directions.
`typeTable()` — the findings summary FC/INSP/TEMP/GET print — has carried a
`.rnote` row under each position since the day it shipped, comment included.
`photoGallery()`'s own board, printed straight after that table for the same
four types, calls `cell()` for each photographed position, and `cell()`
prints `it.comment` again on the card (`.cm`) — correct on its own, since
`cell()` is also `mpEvidence`'s ONLY place a Magnetic Plug position's comment
ever appears, and dropping it there unconditionally would have made the
comment vanish rather than repeat, this project's other named defect. RTW's
own gallery carried the identical shape one function over: `rtwChecklist`
already prints each line's comment in its own `.rtw-cm` column, and its
photo board (its own `cell()` call, not `photoGallery()`) said it again.

`cell()` already had the mechanism for exactly this — `sh.defect`/`sh.cause`/
`sh.action`, the "already shown on a shared band above" signals `commonBand`
sets when three or more positions agree on the same finding. `sh.comment`
joins them: `photoGallery()` and RTW's own gallery call now pass
`{comment:true}`, and `cell()` skips the `.cm` div only when it is set. Every
OTHER caller — `mpEvidence`, the graded-findings board, Equipment History's
own older-round cards — never shows a position's comment anywhere but the
card, so `sh.comment` stays unset for them and nothing is lost; a wear
round's measured-station table has no comment column at all, so its own
`cell()` call is the same "only place" case.

The status strip was simpler: REVIEW and APPROVAL have never had a record
field behind them and could only ever print "Pending," a fact the approval
table directly beneath already states in the reader's own words — an open
signature line already means not yet reviewed. Asked for as one row, not as
four cells to weigh separately, so `statusStrip()` (the single-round report)
and `fleetControls()` (the fleet/management summary and Equipment History
head, three call sites) are retired along with every call to them, and the
now-unused `ss_*`/`rc_*` label keys go with them. DATA and EVIDENCE were the
two cells with a fact printed nowhere else on the sheet — whether the office
holds the round, how many of its expected photographs arrived — and they go
too, on the same instruction; a decision the maintainer can revisit by asking
for either fact to reappear somewhere else on the document, since removing it
was the ask, not a judgement that the fact was worthless. `rtwHeaderStrip`,
`schedStrip` and `ucCondSummary` keep their own, unrelated `.sstrip` bands —
this removes two specific functions, not the CSS class every strip on the
sheet shares.

Every report type that ends in the shared sign-off loses one row's height off
every sheet it prints (FC, INSP, TEMP, GET, MP, UC, TB, LUBE — RTW never had
the strip in the first place, only its own richer header strip), and every
table-bodied type with more than a short comment stops paying for that
comment twice. `tests/rptfleet.cjs` and `tests/rpthybrid.cjs` — which had
asserted the strip as part of their own contract — are updated to its
absence instead of its presence; `tests/schedstrip.cjs` and
`tests/rtwoffice.cjs`'s own `.sstrip` checks are untouched, since both were
already reading `schedStrip`/`rtwHeaderStrip`'s own bands, never
`statusStrip`'s.

**A CORRECTION THAT WORKED COULD NEVER REGISTER AS ONE.** "can you finally fix
this thing its comming back all the time" — TK115 and DZ007, the exact two
units `quarflash.cjs`'s own history already names from 2026-09-15, back on
the Data & Sync correction panel reading "10 photo file(s) missing" — but
this time confirmed directly against the live folder, the live media index
freshly refreshed, and `generalMedia()`'s own output: all ten files were on
the server, correctly re-filed weeks earlier to general (machine) evidence,
and showing there. The 2026-09-15 stale-cache flash was real and it was
fixed; this was a second, different mechanism wearing the same two unit
numbers.

`orphanPhotos()`'s per-item shortfall (`n` claimed vs `roll.length` found)
read `roll`, which comes from `serverMediaOf()` — right for DISPLAY, since a
photograph re-filed to general evidence or another point must stop showing
under the point it left, or it prints twice — as the photograph's whole
existence. A file `assignPlan()` correctly excluded from `roll` because an
engineer had already filed it elsewhere was therefore read as "never
arrived," and the shortfall loop manufactured a fresh unnamed placeholder
for it, every render, forever. The correction panel's own fix could never
take effect on the panel that made it: apply it, and the exact same round
reappeared with the exact same accusation, because succeeding at the
re-filing is what emptied `roll` in the first place. This is the identical
shape `serverMediaOfAll()`'s own comment already names for a different
reader ("an office that tidied a plug photograph onto the machine overview
turned a complete round into '1 attachment has not arrived'") — re-filing
read as loss, the third time this project has hit that exact error in three
different functions.

The fix reads `serverNamesOf()` — the raw, pre-move list `serverMediaOf()`
itself starts from — alongside `roll` when deciding how many of an item's
claimed photographs are still genuinely outstanding, so a file confirmed on
the server counts as accounted-for whether it is currently shown here or
filed somewhere else. The DISPLAY list (`roll`, hence the visible photograph
roll on the panel) is untouched — a re-filed photograph still correctly
stops appearing under its old point — only the SHORTFALL count changes.
`tests/quarflash.cjs`'s own fixture (TK115's keyless six) gets a new
section: seeds the exact assignment doc `saveAssign()` writes when an
engineer files all six as the machine's own, and proves the round leaves the
correction panel afterward — confirmed non-vacuous, failing on the pre-fix
code with the identical shape read live (`missing:6`, `stillQuarantined:
true`).

**THE DUE TAB WAS REDESIGNED — LIST/TWO WEEKS BECOME 1C PM/CM — AND THE
REDESIGN ITSELF ALMOST REPEATED THIS FILE'S OWN SIGNATURE DEFECT SIX TIMES
OVER.** Asked for by name, with an annotated screenshot: "First remove those
text. Second make it simple. List put List=1C PM and Two Weeks=CM. Inside
1C is P1 P2 P3 P4 P5; Inside CM This day and All 14 days... The goal is for
Mechanics to use this app to see their Repair jobs... In that list I want to
see the CMMSWork order status. If we can view the small information on the
WO would be good (we can tap and View or RTW). In the Information view,
Equipment no, Component, Work request number, Type of Defect, Defect
description, WODefect cause." Three design questions were put to the
maintainer before any code moved (the CM tab's scope, whether 1C PM shows
services alone or repairs too, and what a tap on a row does), all three
answered directly: one merged agenda for CM, both services and repairs in
1C PM organised by priority, and a tap opens an info sheet with a "Start
Return to Work" button rather than the checklist directly.

**1C PM** (`renderDuePM`) replaces the small "Return to Work" entry card and
its own Pick screen outright — it reads `SCHED.rtwOpen` exactly as that
screen did (`ingest_work_orders.py`'s `build_rtw_open`, proven directly in
`tests/rtwopen.py`), day-grouped and chronological the way the old fortnight
view was, filterable by the P1–P5 priority parsed off 1C's own text
(`pmPrioOf`), and never clipped to a fixed window — a job 1C still calls
open is shown however overdue it is, the identical principle the CM tab
already holds for its own overdue rounds, because clipping either one is
exactly this file's stated defect (a real value silently hidden). Tapping a
row opens `#pmOv`, an info sheet naming the six fields asked for — Equipment
no., Component, Work request number, Type of Defect, Defect description,
WODefect cause, plus the CMMS status and priority — sourced from the same
upstream `cm_dedup` computation the dashboard's own Defect work-orders panel
already reads, extended into `build_rtw_open`'s per-row shape rather than
re-derived. "Start Return to Work" on that sheet hands the row straight to
the existing RTW checklist (`rtwPickRow`), unchanged.

**CM** (`renderDueCm`) merges what used to be four separate scope pills —
Overdue, Due soon, Never inspected, Deferred — into one list, colour-coded,
filtered only by a This day/All 14 days span, exactly as `tests/duecm.cjs`
documents: an overdue round is never bounded by the span (a round forty-five
days late is still shown under "This day"), "All 14 days" only ever adds
what is coming up, and a deferred or never-inspected round is shown
regardless of span because neither is bounded by a date the span could
clip. `dueRows()`/`neverRows()` themselves are UNCHANGED — this is a merge
of the DISPLAY, not new arithmetic.

**A DUPLICATE-ROW BUG, FOUND BY THE NEW TEST WRITTEN FOR THE MERGE, NOT BY A
FIELD REPORT.** `dueCmToday(r)` first read `r.st==="over" || (r.n &&
r.n.dueInDays<=0)` — and a round given an INDEFINITE deferral (`until:
null`, `st` becomes `"off"`) keeps its underlying `dueInDays` unchanged
(deferring a round does not alter the interval math underneath it), so a
deferred-but-still-numerically-overdue round satisfied both the overdue
bucket AND the separate put-off bucket in the same render, printing itself
twice on the same screen. Fixed by excluding `st==="put"||"off"` from
`dueCmToday`, making the three buckets (overdue, ahead, put/off) a true
partition rather than an overlapping guess — the identical shape this
file's own rules already state ("Read cells by what they ARE"). Confirmed
non-vacuous: reverting the fix and re-running `tests/duecm.cjs` finds the
row rendered twice, exactly as predicted, before the fix is restored.

**RETIRED, WITH NO SUCCESSOR NEEDED:** the "Return to Work" entry card and
its Pick screen (`rtwOpenPick`/`rtwRenderPickList`/`rtwFilterRows`/
`rtwOpenCount`/`rtwRenderDueEntry`) — 1C PM IS that list now, reached with
no extra tap. `dueWeekRows()`/`renderDueWeek()` — the 1C-schedule-based
fortnight agenda — is gone; its day-grouped, chronological layout was
reused for 1C PM's own rendering rather than its 1C-plan-matched-to-CM-round
logic, which had no equivalent ask in this redesign. The four scope pills
and their `#dueScopeF`/`#dueList` markup, the "Show 1C schedule" toggle
(`dueSchedOn`), and scan-mode `"wo"` are all gone with them.
`planRows()`/`scheduleCompareRows()` ("1C plan" and "Compare", two OLDER
scopes already retired from the UI before this redesign) are untouched and
still directly tested (`tests/dueplan.cjs`, `tests/schedcompare.cjs`) —
this redesign did not touch them, only the screen they no longer appear on.

**AND SIX SMALL FACTS LOST THEIR ONLY HOME WHEN THE OLD `#dueBasis`
PARAGRAPH THAT CARRIED THEM WAS DELETED WITH IT — FOUND FIXING THE TESTS,
NOT BEFORE.** `#dueBasis` was one paragraph assembling several independent,
unrelated facts (how stale this phone's own history is, how many machines
the fleet's dates cover, dates on this device the folder has never
confirmed, unreadable files the backend reported, machines with no
programme at all, a round type this screen cannot schedule, classes held
off a round on purpose) — and deleting the div to simplify the screen
deleted every caller of `histAge()`, `dueCoverage()`, `dueVsFolder()`,
`dueStray()`, `dueBad()`, `dueNoProgramme()`, `dueUnknown()` and
`heldOffNote()` along with it, leaving eight functions that still compute a
real answer and print it nowhere — this file's own defect class, six years
running: a real value rendered as nothing, this time by the redesign that
was trying to remove noise, not by an oversight in new code. Found only
because `tests/foldbad.cjs`, `tests/truestamp.cjs`, `tests/histage.cjs`,
`tests/histfull.cjs`, `tests/histgap.cjs`, `tests/histsrc.cjs`,
`tests/agree.cjs` and `tests/neverdone.cjs` still asserted these strings
appeared SOMEWHERE on the Due screen — updating the tests to point at the
redesign's own markup surfaced that nothing painted them at all. The MOST
important of the eight — `histAge()` — is the exact line this file's own
"MISSED 0 ON A PHONE THAT HAS NOT HEARD FROM THE FLEET" entry (above) was
written to guarantee always speaks: a phone that has never synced must
never read as "nothing due" with nothing said about why. All eight are
joined into one `#dueStrayNote` line at the bottom of the CM tab — carrying
the `.hint.warn` styling `histStale()` already defines, so a stale or
never-synced phone's line is still visibly red, not just present — except
`schedAge()` (1C's own plan freshness), which is now specific to the 1C PM
tab it actually describes and shown there instead (`#pmSchedAge`), since
"a line about a feed nobody is reading is noise" (this function's own
original comment) is truer than ever now that 1C's data has its own tab.

**AND THE FREEZE-BREAKER'S OWN TRIP LOST ITS VOICE THE SAME WAY.** Build
328's circuit breaker (`renderDue()`'s own repaint-runaway guard,
documented at length above) used to reset two settings and tell the
inspector so, on screen, in words (`due_healed`, via `#dueSchedNote`, the
same paragraph). The redesign's breaker still trips correctly — `!
dueRunaway` still vetoes every future kick for the session, the one thing
that actually stops the loop — but resetting `dueView` to its own new
default ("pm") had nowhere left to announce itself, so a tripped breaker
went back to being silent about what it had just done, the identical
"repainting itself, nothing else was changed" sentence this file's own
build-328 entry says a phone at −40 needs to see. `tests/thawkey.cjs`'s
case 2 caught it the moment its own assertions were updated to read the new
tab names instead of the retired ones. `#dueRunawayNote` now shows
`due_healed` — unused since the div holding it was deleted, still correct
word for word — the moment `dueRunaway` is true, and stays shown for the
rest of that session.

**A KNIFE-EDGE TEST FIXTURE, NOT A BUG.** `tests/duecm.cjs`'s own "ahead,
not yet due" row was originally 12 days into a 12.5-day (250 h at 20 h/day)
interval — a margin of twelve hours either side of the interval's own
boundary, decided once, at whatever time of day the file was first
written, and never revisited. `D.status`'s "soon" window (`soonH =
max(20, round(interval*0.2))`, the last 20% of the interval, floored at
20 h) does not start until the LAST 2.5 days of that 12.5-day interval —
so 12 days out was actually inside `over`'s own rounding on one run and
inside plain `ok` (comfortably not due, not "soon" at all) on another,
depending on nothing more than what hour of the day the suite happened to
run. Fixed by choosing 11 days — the middle of the actual 10-to-12.5-day
"soon" window `D.status` defines, not a number guessed at the interval's
edge — the same "ask the app, don't keep your own copy" rule this file's
Tests section already states, applied to a TIME window a test picked by
eye instead of by asking `due.js` what its own threshold actually is.

**THE TEST SUITE'S OWN FOOTPRINT MOVED WITH THE SCREEN.** `tests/duetoday.cjs`,
`tests/dueweek.cjs` and `tests/duesched.cjs` — whose entire subject was the
retired fortnight agenda and schedule toggle — are deleted; the one still
genuinely load-bearing check they carried (the schedule file's own
auto-refresh timer, throttle and silent-repaint-on-change behaviour) moved
into `tests/duepm.cjs`, the screen that now actually depends on it. Two new
suites, `tests/duepm.cjs` and `tests/duecm.cjs`, prove the two tabs
directly. `tests/duetab.cjs`, `tests/duelist.cjs`, `tests/deferwhy.cjs`,
`tests/thawkey.cjs` and `tests/thawsync.cjs` were rewritten in place rather
than replaced — each carried real, still-relevant coverage (a due.js
interval regression across four round types at once, the defer dialog's
own disabled-button and computed-style mechanics, the freeze-breaker's
three cases) that the newer, narrower suites do not repeat, adapted to the
merged screen's own selectors rather than the retired ones. `tests/s3.cjs`,
`tests/team.cjs`, `tests/bigday.cjs`, `tests/agree.cjs`, `tests/pacover.cjs`
and the six `#dueBasis`-reading suites needed smaller, surgical fixes —
a container id here, a search instead of a retired "show everything" pill
there. Every one of these files, before being touched, was read in full and
zeroing `ASSETS` where a fixture's own small history was being drowned by
the whole fleet's never-inspected rows was applied only where the file's
own assertion actually needed the isolation, following the same technique
`tests/histage.cjs`'s `emptyPure` had already established.

One pre-existing, unrelated failure surfaced while rerunning
`tests/histfull.cjs`/`tests/histgap.cjs`/`tests/histsrc.cjs`
("and the flag is retired by a read that actually stored") — confirmed, by
running the identical suite against the untouched `HEAD` commit, to fail
there too: the mock server's own page size is smaller than the fixture's
own record count, so a "full" read can never actually complete in one call
in this specific reconstruction. Left as found; it predates this session
and is orthogonal to the Due tab.

**THE FULL SWEEP CAUGHT FOUR MORE CASUALTIES A GREP PASS COULD NOT.** Every
grep for the retired names had come back clean before the redesign was
believed finished; the 150-suite sweep still found four things wrong,
because each one was a name that still existed somewhere, just not where
the code that touched it expected.

- `tests/audit-scan.cjs` FAILED on dead code, not a broken feature:
  `initDueSchedToggle()` still called `$("dueSchedOn")`, the "Show 1C
  schedule" checkbox the redesign deleted from the markup. The guard
  (`if(!el) return;`) meant nothing actually broke — the IIFE just ran and
  did nothing, forever — but this project's own static-analysis tool exists
  specifically to catch exactly this shape, and it did. The whole IIFE and
  its `dueSched` variable are deleted; the toggle's job (letting the CM tab
  see 1C's schedule) is now unconditional, since the merged agenda always
  wants it.
- `tests/fe.cjs` FAILED on orphaned CSS: `.rtw-entry`/`.rtw-entry-ic`/
  `.rtw-entry-chev` (the deleted RTW entry card) and `.agitem.pre`/
  `.agitem.done`/`.agitem.deferred` and their `.prenote`/`.donenote`/
  `.defnote` sub-rules (the old fortnight agenda's richer row states, from
  the retired `renderDueWeek()`) were still sitting in the stylesheet with
  no markup left anywhere to select. Deleted, along with the two comment
  blocks explaining rules that no longer exist.
- `tests/swrescue.cjs` FAILED as a direct, second-order consequence of the
  `dueSchedOn` cleanup above: its own freeze-reproduction technique
  string-patches the CURRENT `mobile/index.html` to reintroduce build 321's
  repaint loop, and its injected replacement text read `dueSched ||
  dueView==="week"` — both already gone. That is not a silent no-op the way
  the app's own dead code was: inside the injected code it is a
  `ReferenceError`, thrown instead of looping, so the freeze this suite
  exists to prove never happened and the suite reported the wrong thing
  passing. Fixed in the test itself — the injected line is now a bare
  `schedEnsureLoaded().then(()=>{ renderDue(); });`, matching
  `tests/thawkey.cjs`'s own `LOOP_BAD` shape, since build 321's actual bug
  needed no gate at all.
- `tests/deldue.cjs` crashed outright: `document.getElementById('dueList')`
  is `null` now (renamed `#dueCmList` by the redesign), so `.textContent`
  threw instead of returning a string. This file was missed by every earlier
  grep pass — a plain oversight, not a subtler gap — caught only once the
  sweep actually executed it. Fixed by reading `#dueCmList` and switching
  `dueScope='all'` (a retired variable) to `dueView='cm'`.

None of the four is a real defect in the shipped app — the checkbox's own
guard, and the CSS's own lack of any selector match, both mean nothing an
inspector could see was ever wrong. They are exactly this file's own
standing complaint about a "red suite nobody reads": four places where a
rename left something behind, caught only because this project keeps tools
whose one job is to notice that, and runs them.

**THE CM TAB WAS CORRECTED THE SAME DAY IT SHIPPED.** The redesign above
read "one merged agenda, color-coded" as license to build something new for
CM: fold Overdue/Due soon/Never inspected/Deferred (dueRows()/neverRows(),
CM's own interval math) into one flat, searchable, type-filterable list. The
maintainer's own correction, read plainly, the day it went live: "in the CM
only CM that are covered for now... Also in the 14 days before it was
divided in days, now its gone... CM contains only CM that are covered. Also
in today, its a long lisf [list]" — followed, once the shape of the fix was
confirmed by three rounds of clarifying questions, by: "Same as the Two
weeks before, only CM we change the name. But I like the additional tab you
put." That is the whole correction in one sentence: CM is `dueWeekRows()`/
`renderDueWeek()` again — 1C's own schedule (`SCHED`), resolved to the CM
round types that cover each work order, drawn as a day-by-day calendar,
exactly as it was under the name "Two weeks" before this session's redesign
ever touched it — renamed, and sitting next to the NEW "1C PM" tab (built
fresh this session, priority-based, from `SCHED.rtwOpen`) which the
maintainer explicitly kept: "I like the additional tab you put."

**"COVERED" WAS 1C's OWN SCHEDULE, RESOLVED TO CM ROUND TYPES, ALL ALONG.**
`dueWeekRows()` only ever draws a row for a work order whose `types` array
(computed by `ingest_work_orders.py`'s own `cmTypes` filter, the same one
`roundsOnClass()`/`gen_class_rounds.cjs` maintains) actually resolves to a
CM round — a tyre change or an engine overhaul was never drawn, the same as
Plan vs Actual's own `paCovered()` toggle already states for the office. The
flat interval list the redesign substituted read "CM" as "everything CM's
own math has an opinion about," including machines 1C has said nothing
about this fortnight — a broader, different question, and the wrong one for
this tab.

**THE FULL FORTNIGHT, DAY BY DAY, AND ITS OWN ROW STATES.** Restoring
`dueWeekRows()` also restored what the flat list's redesign had quietly
dropped: past days drawn AND marked late (a week back as well as a week
ahead, `DUE.AGENDA_BACK`/`AGENDA_FWD`), a walked round struck down to a
quiet tick with its own date rather than vanishing, and a deferred round
demoted with its reason on the row rather than folded into an undifferentiated
"put" bucket. The CSS these three row states need (`.agitem.pre`,
`.agitem.done`, `.agitem.deferred`, `.prenote`/`.donenote`/`.defnote`) had
been deleted as orphaned by this session's own `fe.cjs` pass, on the correct
reading that nothing referenced them **at the time** — restored now that
`renderDueCm()` emits them again.

**THE HEADING BADGE AND THE BOTTOM-TAB BADGE HAD QUIETLY COME TO DISAGREE.**
`renderTabs()`'s own comment already states the rule it exists to keep:
"From the list itself, not from a second copy of its arithmetic... a badge
counted magnetic plugs while the list beside it counted eight undercarriage
rounds." Before ANY of this session's redesign, `#dueCount` (the Due pane's
own h2 badge) and `#tabD` (the bottom nav's badge) were the SAME figure by
construction — both `dueRows("").filter(r=>r.st==="over").length`, the flat
"List" screen's own count, read regardless of which tab was actually
visible. The flat-CM-list redesign moved `#dueCount`'s own computation into
`renderDueCm()`, sourced from that screen's own outstanding count — and
restoring `dueWeekRows()` under the same tab meant `#dueCount` now read
1C's own schedule while `#tabD`, two lines of code away in `renderTabs()`,
went on reading `dueRows()` — the exact "one number on the tab, a different
one on the card it opens" defect `renderTabs()`'s own comment names, this
time between the tab bar and the pane it opens rather than between two
panes. Caught writing `tests/duetab.cjs`'s own badge-agreement check, not
from the field: a real fixture returned "0 vs 85". Fixed by moving
`#dueCount`'s assignment into `renderTabs()` itself, right beside `#tabD`,
reading the identical `nOver` value — the Due pane's heading is a standing
fact about CM's own overdue count, not a property of whichever tab happens
to be open, the same as it was before either tab existed.

**TWO REAL CAPABILITIES HAVE NO SCREEN LEFT TO LIVE ON, AND THAT IS A GAP
WORTH NAMING RATHER THAN QUIETLY PATCHING OVER.** The flat CM list this
session tried and reverted had two genuine strengths the restored "Two
weeks" shape does not: a machine **never inspected at all** had a row of its
own, and a search reached **any** machine in the register — even one no
round has ever been walked on — rather than only machines 1C currently has
a work order against. Neither `dueWeekRows()` (1C's schedule) nor the 1C PM
tab (also 1C's schedule, just work-order-shaped) can answer either
question, and neither could the original pre-redesign "Two weeks" screen —
this is not a regression this session introduced so much as a capability
the flat list briefly had and gave back. `neverRows()` itself is unchanged
and still exhaustively tested (`tests/neverdone.cjs`, `tests/gencatchall.cjs`)
— what has no home any more is a PLACE an inspector taps to see it. Left as
an open question for whoever next touches this screen, not invented here
unasked, per this file's own "a fix must change only what was asked" rule.

**THE TEST SUITE'S OWN FOOTPRINT MOVED A SECOND TIME.** `tests/duecm.cjs`
is rewritten wholesale — its fixture is now `dueWeekRows()`'s own SCHED
shape (ported from the deleted `tests/dueweek.cjs`, adapted onto the CM
tab's own ids) rather than the flat list's `cm_hist` shape.
`tests/duetab.cjs` is trimmed to what it still owns (tab order, the
retired dropdowns staying retired, `#dueSpanF`'s presence/translation/
sizing) — the round-type-pill and put-off-on-purpose sections it grew this
session are gone with `#dueTypeF`, which no longer exists. `tests/duelist.cjs`
— the flat list's own dedicated suite — is deleted outright; its load-bearing
regression coverage (the four-round-type interval math, the dozer-vs-
excavator UC figure) was already independently and more directly proven at
the function level in `tests/duehours.cjs`, which needed no UI to prove it
and is not repeated by a screen that no longer exists.
`tests/deferwhy.cjs`, `tests/deldue.cjs`, `tests/duehours.cjs`,
`tests/team.cjs`, `tests/neverdone.cjs`, `tests/histage.cjs`,
`tests/histfull.cjs`, `tests/histsrc.cjs` and `tests/thawkey.cjs` each had
one or more sections asserting text or `.dueitem` markup the CM tab no
longer renders (an interval note, a type-filtered row, a never-inspected
row, a stray-cleanup empty state, a `dueRows()`-driven search fallback) —
each is re-pointed at the underlying function (`dueRows()`, `neverRows()`,
`histAge()`) directly where the UI it used to read is gone, rather than
weakened or deleted outright, so the fact each one proves is still proven.
`histAge()` in particular already carries the exact three distinctions
(never-loaded / fresh / stale) the flat list's own empty-state text used to
narrate — asked for directly now, the same function `#dueStrayNote` already
reads, instead of a screen that answers a different question.

**A TEST PINNED TO A LIVE WORK ORDER DRIFTS FOR AS LONG AS 1C KEEPS
UPDATING, AND IT HAS NOW DONE IT TWICE.** Running the full sweep after the
Due tab redesign above turned up `tests/progchg.cjs` failing on the office's
plan grid: "the week grid draws every one of them, not just the first" and
"the General Inspection still split out as the pre-check" both FAILed, with
nothing drawn at all. Not a regression from the redesign — the grid code
itself (`paWeekData`, `paRows`, `paHourInfo` in `dashboard/index.html`)
carried no change this session — and not new, either: the test's own
comment already narrates the identical failure happening once before,
to a DIFFERENT hardcoded work order. It was written against WO-015691
(TK156's 4,000 h visit), which 1C marked CNF/Completed by 2026-09-20 and
was swapped for WO-016655 (TK159, the same shape) as "1C's current OPEN
stand-in." The hourly `[skip ci]` refresh of `data/work_orders.js` — visible
in this repository's own commit history as a standing automated job — has
now closed WO-016655 out from under the test the identical way, confirmed
directly: its live record reads `woStatus:"CNF"`, `cmmsStatus:"Completed"`,
`open:false`. A forward-looking plan grid correctly draws nothing for a
closed order, so `entries` came back empty for a reason that has nothing to
do with the rule under test — exactly what the file's own comment predicted
would happen "if this drifts again the same way."

Swapping in a third literal WO number would only have bought this suite a
few more days: any single work order this fleet raises eventually gets
confirmed and closed, and the test needs a MULTI-ROUND tier to be currently
open, which is a moving target by the nature of what is being tested. The
fix stops naming one: `tests/progchg.cjs` now asks `paRows()` at test time
for whichever OPEN order currently resolves the most CM round types
(three or more, General Inspection among them) — the exact shape the rule
is about — wherever in 1C's live plan it happens to sit, and asserts the
grid draws everything THAT order resolves to rather than a hardcoded count
of four. This is the same lesson this file already states for
`tests/audit.cjs`/`tests/iso.cjs`/`tests/uc.cjs` ("plant a fixture, don't
read live data for an assertion about the CODE") applied to a suite that
cannot plant a fixture — `paWeekData` reads `window.CM_WO_DATA` directly —
so the fix is to stop asking a single row and start asking the live data
for whichever row currently fits the shape, instead of one chosen once and
left to rot.

**1C PM GOT A SECOND FILTER, AND "IN PROGRESS" TURNED OUT TO BE INVISIBLE TO
THE PHONE ALREADY.** Asked for by name: "in the 1C PM can we a tab. The
Status In progress and Complete, also another tab RTW how many is done?"
Read as two separate asks, confirmed with the maintainer before anything
moved (the same three-question discipline the 1C PM/CM redesign itself used,
above): Status as chips inside 1C PM — not a third tab, so a mechanic asking
"what have I started" never loses the priority filter beside it — Complete
scoped to a recent window rather than 1C's whole archive, "In progress"
actually reaching the phone, and "how many is done" meaning this phone's own
saved RTW rounds.

Checking what `build_rtw_open()` actually sends turned up a real gap before
any UI work started: 1C's own CMMS status carries a genuine "In progress"
value (4 work orders fleet-wide the day this was checked), and every one of
them was invisible to the phone — not filtered by choice, but because
`is_open` (`act_start_d is None`) reads an actual-start date as "closed," and
a job 1C calls in progress already has one. `_pm_status_bucket()` reads the
status TEXT instead — Registered/Elimination scheduled/null still bucket
`open`, anything containing "progress" buckets `inprogress`, anything
containing "complete" or "closed" buckets `complete` — the same "ask 1C what
it actually said, don't infer it from a date" rule `pmStatus`'s own history
already states for the office's Defects register. A completed row is kept
only inside `PM_COMPLETE_WINDOW_DAYS` (30) of its own completion date — the
live fleet carries 2,379 completed work orders against 279 open ones, and
sending the whole archive to a mechanic asking "what did I just finish"
would bury the ones the list exists for. A defect work order has no
completion date of its own in `CM_FIELDS` — "End date actual" is the same
required main-sheet column the planned-service side of the identical row
already reads, so the defect's own dict now carries it too (`closed`), one
line up from where the planned-service half reads it.

`pmStatusOf()` (mobile/index.html) trusts a row's own `pmStatus` field
directly once it has one, and falls back to the identical text rule
otherwise — `schedule_slim.json` refreshes on 1C's hourly clock, not this
app's build clock, so a phone can run the code that reads `pmStatus` before
the data that carries it has been regenerated, and a filter that only works
after the next hourly job would read as broken for up to an hour on every
phone that updates before then. The fallback is kept in step with the
Python rule by hand, the same reason `docs/google-upload.gs` is kept
field-for-field with `function.js`: two readers of one fact must not
silently disagree about what the fact is. The chips themselves
(`#pmStatusF`) are counted from the same unfiltered list the priority chips
already use — a second, independent axis, never a narrowing of the first —
and hide outright when 1C's own data gives them nothing to split.
`tests/rtwopen.py` proves the bucketing and the window directly against the
real function, with a fixed `as_of` so this suite never drifts the way
`tests/progchg.cjs` already has, twice; `tests/duepm.cjs` §4b proves the
chips render, count, filter and persist across a reload, and that the
fallback derivation reads a real "In Progress" row correctly with no
`pmStatus` field on the fixture at all.

**"RTW HOW MANY IS DONE" IS THIS PHONE'S OWN STORE, NOT THE LAST-DONE
INDEX.** A third tab, `#dueViewRTW`, sits beside 1C PM and CM — the
maintainer's own word was "tab," not "chip," for this one, and it answers a
different kind of question from either: not what 1C has open, not what
due.js says is due, but how many release checklists THIS DEVICE has actually
signed. `dueRows()`'s own comment already explains why RTW carries no
interval and is excluded from due.js's machinery entirely; `histAll()`
(`cm_hist`) is a LAST-DONE index for the same reason — one date per
unit/round pair — and a unit released against two different work orders
over time would undercount to one. `renderDueRtw()` reads `dbAll()` instead,
the actual saved-record store `renderPending()`'s own Saved tab already
reads fresh on every paint, filtered to `type==="RTW"` — a real count of
every release this phone holds, not a proxy for it. Fire-and-forget from
`renderDue()`, the same pattern the SCHED fetch there already uses, since it
paints only its own `#dueRtwList`/`#dueRtwCount` and the rest of that render
never needs to wait on it.

Three tabs meant `initDueViewSeg()`'s own two-button swap-on-arrow-key logic
(built for exactly two) needed to cycle through however many exist, not be
special-cased a third time, and `renderDue()`'s own binary
`dueView==="cm"`-else-`"pm"` visibility toggle needed the same generalising —
both rewritten to read an ordered list of whatever tabs are actually present
rather than two named ones, so a fourth tab later costs adding one entry to
each map, not another rewrite. `tests/rtw.cjs` §15-16 prove the count is a
real read of the store (two releases from two different equipment, saved
earlier in that same suite, not a fixture built to match), that tapping a
row reopens the exact round `rtwOpenForEdit` already knows how to open, and
that the RTW panel and 1C PM's are never both showing at once.

**THE MOST SAFETY-CRITICAL GUARD IN THIS FILE WAS ABOUT TO GO RED EVERY
SINGLE HOUR, FOREVER.** Found running the full sweep after the feature
above, not from a field trace: `tests/bump.cjs`'s `SHIPPED` list is
`["mobile/", "dashboard/", "data/"]`, unconditionally — and the automated
hourly ingest job (`[skip ci]`, "Refresh work_orders.js from a fresh
WO.xlsx pull") commits to `data/work_orders.js` and
`data/schedule_slim.json` on the hour, every hour, and — correctly, per
this file's own "THE 1C PULL REFRESHES ITSELF" entry — never bumps BUILD,
because both files are read again at runtime on their own timer
(`woRefresh()`, `schedEnsureLoaded()`) and swapped in the instant 1C's own
`generated` timestamp moves, with no reload and no cache to bust. `bump.cjs`
had no way to tell that apart from `data/magnetic_plug.js`, which really
does need the blanket rule (loaded once, at page load, with no refresh of
its own) — so the guard that exists specifically to catch invisible work
was itself one hourly bot commit away from reporting a false "stale" on
every run, for ever. This is precisely the shape this file's own rules
warn about — "A RED SUITE THAT NOBODY READS IS THE NOISE THE NEXT FAILURE
HIDES IN" — one level up, on the guard meant to catch that shape in
everything else. `SELF_REFRESHING` names the two files by path and filters
them out of the changed/dirty set before the assertion; every other file
under `data/`, `mobile/` and `dashboard/` is still covered exactly as
before. Confirmed non-vacuous both ways: with the exclusion in place,
`bump.cjs` passes clean against the live post-ingest state (only those two
files had changed since BUILD 468 was set); touching `data/magnetic_plug.js`
by hand and re-running still correctly fails, naming it.

**A TEAM REPORT'S OWN "SOME OF THEM DID NOT ARRIVE" NOTE PRINTED THE
TEMPLATE, NOT THE NUMBERS.** Reported plainly: pressing a colleague's round's
PDF button on the Team screen said "Fetching photograph…" while it worked and
then produced a sheet with no photographs — with, on inspection, no readable
explanation of why. `addNote(o,key)` has never taken a third argument; the one
call site that needed one — `roundRpt`'s own partial-fetch handling, when
`teamPhotosFor`'s deadline expires mid-batch or a batch comes back dead after
an earlier one landed — called `addNote(norm,"rep_nophoto_part",{n:asked-gotN,
of:asked})` believing the numbers would reach the sentence. They never did:
the third argument was silently discarded, `t(key)` ran with no `vars`, and
`rep_nophoto_part`'s own `{n}`/`{of}` placeholders reached the printed sheet
as the literal four characters, in both languages, on every team report this
call site has ever produced — the exact "real value rendered as nothing" this
file's own rules describe, one function away from where CLAUDE.md already
lists it as the whole of this project's recurring defect. No suite had ever
driven this path at all: `tests/teamphoto.cjs` proves the happy path and the
total-failure path (no destination, offline) but never the PARTIAL one, so a
call site with a bug in its own signature usage shipped and stayed for as
long as `rep_nophoto_part` has existed. `addNote(o,key,vars)` now takes and
forwards `vars` to both `t(key,vars)` calls (the primary language and, through
`inOtherLang`, the alternate one) — the other three call sites pass no third
argument and are unaffected. `tests/teamphoto.cjs` calls `addNote` directly
with a real gap (`{n:2,of:5}`) and asserts the printed sentence carries "2 of
5" in both languages and never the bare `{n}`/`{of}` template; reverting the
fix alone (keeping the new test) fails it exactly as predicted, against the
literal pre-fix sentence.

**A DASHBOARD REDESIGN AUDIT FOUND A GRADE 4 FINDING PAINTS AS GREEN.** The
first pass of a maintainer-requested visual/UX overhaul (typography, tables,
pills, the Condition Trend/PF-curve/Gantt charts — see the design plan for the
rest) turned up a real correctness bug before touching any layout: four call
sites building a severity colour from `SEV[n].c` re-derived the grade→colour
map by hand with a ternary that named `"critical"`/`"serious"`/`"warning"`
and fell through to `"good"` for anything else — including `"e"` (Severe,
grade 4), which has its own colour (`var(--severe)`) the ternary never named.
A Severe finding on the action register row, the grouped register's `.wlr`
row, and two follow-up-drawer `.urow` lists (open findings, recent rounds)
all rendered with the SAME colour as a clean grade-1 reading. The fix is not
a new rule — `SEVC={1:...,2:...,3:...,4:"var(--severe)",5:...}` already
existed, a few hundred lines above, doing this exact mapping correctly; the
four sites just never used it. All four now read `SEVC[n]` directly.
`tests/follow.cjs` adds a grade-4 (`'D'`) fixture and asserts the rendered
`.wlr` row's `--sc` custom property is `var(--severe)`, never `var(--good)`;
confirmed non-vacuous against the pre-fix code, which fails with exactly
`var(--good)`.

**DASHBOARD REDESIGN, PHASE 2: THE OVERVIEW PRIORITY COLUMN LOSES ITS
BADGE.** The same maintainer-requested overhaul's first table conversion.
The Fleet/Attention table's Priority cell carried a filled, uppercase
`.pill` for the grade — five swatch colours a reader has to learn before
the busiest column on the page means anything — stacked over a second,
mostly-hidden `.attn` label for the two reasons (overdue action, unassigned
owner) a grade alone doesn't explain. Confirmed by the maintainer's own
choice when asked how to redraw it: plain text, colour spent once, on the
one grade that means "stop." `#fleetTbl`'s Priority cell now prints the
grade as plain bold text (`.sevtxt`) in the row's own ink for grades 1–4,
and only grade 5 (Critical) takes colour (`var(--crit-ink)`, the same token
`.duec.over` already uses for a genuinely overdue date) — the `.attn`
label underneath is untouched, since that part (a visible tag only for the
two reasons a grade doesn't already say, screen-reader text otherwise) was
never the complaint. The now-orphaned `#fleetTbl .pill{white-space:nowrap}`
scoped rule is deleted with it, rather than left for `tests/lint.cjs`'s
"paints something that no longer exists" scan to eventually name.
`tests/overview2.cjs` and `tests/grade5.cjs` — which read the fleet
severity off `.pill` — are repointed at `.sevtxt`; both suites' own
assertions (grade text matches the severity word, drilling to a KPI shows
only that grade, sort order) needed no other change, because the fact
being checked never depended on the badge shape. Rendered and screenshotted
against a live fixture spanning all five grades to confirm the fix from
the earlier entry holds visually too: grade 4 now reads in plain dark
text, not the green a missing ternary branch used to paint it.

Left for the next screen, deliberately not touched in this pass (this
project's own "a fix must change only what was asked" rule): the same
row's `.tag` round-type badge and the Required-Action column's amber
"Priority required" pill — real pills, on the same table, out of scope
for the grade-column fix specifically asked about this pass.

**DASHBOARD REDESIGN, PHASE 3: THE FLEET TABLE'S LAST TWO PILLS.** The
increment deliberately deferred above. Two shapes remained on the same
Overview table after the Priority column went to plain text: the
Component/Defect cell's round-type label (`class="tag"` — "Magnetic Plug",
"Filter Cut" — a filled grey badge) and the Required-Action cell's quiet
"Priority required" note (`needChips(as.miss, 1, true)`, the one call site
that ever passes `quiet:true`), a warning-coloured pill with its own
background and border. Neither is an alert needing a badge shape — the
round type is the same kind of fact as the date and inspector's name
beside it, and the "needs X" note already carries its meaning in its
warning-coloured ink, which is the flag the maintainer's own rule keeps
("flagged text is ok"); the pill shape around it was spending width the
column doesn't have for no reading a plain coloured word doesn't already
give.

Both are scoped to `#fleetTbl` only, not the shared `.tag`/`.need` classes
— `.tag` labels the round type on a dozen other screens (Equipment History
cards, the reports list, the register) that have not been through this
redesign pass yet, and `.need`'s own base rule is the Maintenance Actions
register's louder, multi-chip list of missing fields, a different table
with a different reading (several gaps named at once, not one quiet note
under a status word). Changing the shared class would have redesigned
screens nobody asked about yet, the same "one screen at a time" discipline
the Priority-column fix already followed. `#fleetTbl .tag` drops the
background/border/radius/padding and reads inline, taking its colour from
the muted metadata line it already sits on; `#fleetTbl .need.q` drops the
same properties from the quiet chip while keeping the warning ink — the
one thing that was ever the actual signal.

**DASHBOARD REDESIGN, PHASE 4: A FILTER PER COLUMN ON THE MAINTENANCE
ACTIONS REGISTER.** The next table in the "search/filter on top of the
column" ask, and the second to get it — Defects Raised already carries
this pattern (`cwColQ`/`cwWordMatch`/`CW_COLS`, one plain-text input per
column in a second header row, asked for by name: "why cant we just put a
search/filter on top of the header"). The register's own table view
already sorted by column; it had nothing to narrow one. `actColQ` is the
register's own state, keyed the same as the sort (`actSort.k`); `actColVal`
reads each column's actual displayed text (the sort's own `val()` returns
a numeric rank for Priority and a `9999-99-99` sentinel for a blank due
date — neither is what a reader would type to search for it) and the
matching itself calls the EXISTING `cwWordMatch` directly rather than
re-deriving the word-boundary rule a second time. The filter row reuses
the identical `cwfh`/`cwcf` CSS classes Defects Raised already has —
`table.grid th.cwfh input.cwcf` was never scoped to that one screen's
container, so no new CSS was needed, only the JS wiring
(`renderActions`'s own focus/caret capture-and-restore, the identical
technique `renderCmWoTab`'s own comment already documents, for the
identical reason: a rebuild mid-keystroke must not land the next character
on an input that no longer exists). A query matching nothing still leaves
the filter row on screen with an explanation row beneath it, never a table
that looks broken with no way to tell why.

One authoring mistake caught before it ever reached a browser: the first
draft of the "no rows match" fallback left a stray `}` behind when an
existing `+` between two template-literal segments was changed to `||` —
harmless-looking, and it broke the WHOLE inline script block, the same
"one syntax error early in the file reads as failures everywhere after it"
shape this file has hit with a stray backtick more than once. Caught by
`node --check` against the page's own extracted `<script>` content before
any test ran, exactly the reflex this file already recommends after the
backtick incidents — six separate Actions-register test files threw
`ReferenceError: CMDash/renderActions/showTab is not defined` from the
SAME root cause, which is what "one syntax error reads as failures
everywhere" looks like from the test runner's side. `tests/actcolq.cjs` is
the new suite: the filter row's shape, that a column filter narrows only
its own column and never a neighbour's, the word-boundary rule, the empty
state, keystroke-by-keystroke typing that never loses focus mid-rebuild
(`page.type()`, not a single value set — the one thing a programmatic
value-set can never catch), that a column filter survives a header click
(sort and filter are independent), and the Russian placeholder (reusing
the existing key, no new translation needed).

**A FILTER BOX WITH A PLACEHOLDER AND NO NAME IS SILENT TO A SCREEN
READER, AND THE FULL SWEEP IS WHAT CAUGHT IT, NOT THE NEW SUITE.**
`tests/phase6.cjs` — the accessibility pass, which walks every tab
including Actions — failed on the new filter row the moment it existed:
`<input class="cwcf" placeholder="Filter…">` has a placeholder, which
disappears the instant something is typed and was never an accessible
name to begin with, and no `aria-label`/`aria-labelledby`/`<label>` gave
it one either. Six identical inputs on the Actions register (`sev`,
`unit`, `comp`, `act`, `owner`, `wo` — one per visible column) were
therefore nameless to a screen reader, distinguishable from each other
only by position. This was true of the ORIGINAL Defects Raised filter row
too, since build 442 — it just went uncaught, because `tests/phase6.cjs`'s
own `TABS` list never includes the Defects Raised tab (`cmwo`), so nothing
had ever asked that specific row the question. `tests/actcolq.cjs` itself
never asked it either — it drives every input directly by CSS selector,
which works whether or not the input has a name. Fixed at the one function
both tables build their filter row from: each `<input class="cwcf">` now
carries `aria-label="Filter {column name}"` (`cw_colfilter_aria`, a new,
shared key), reading the same column label the header above it already
shows — the accessible name and the visible name are the same fact, not
two. Confirmed non-vacuous by stashing the change and re-running
`tests/phase6.cjs` alone, which reproduces the exact failure
(`actions: cwcf,cwcf,cwcf,cwcf,cwcf,cwcf`) against the pre-fix code, then
passes clean after it. The same regression sweep also reproduced two
already-known, unrelated failures — `tests/tray.cjs`'s A4-fit (confirmed
pre-existing earlier this session) and `tests/perfuc.cjs`'s DOM-node-count
check on the phone's own Undercarriage screen (confirmed pre-existing by
running it against the identical HEAD with this session's changes
stashed out) — neither touched by this change, left as found rather than
folded into an unrelated fix.

**THE DASHBOARD STOPPED LOADING ITS OWN CACHE THE DAY THE FLEET'S HISTORY
OUTGREW THE BROWSER.** Read plainly: "in web dashboard, why when i refresh no
data, i have to load everytime?" Confirmed directly against the live Yandex
backend (`action=records`), not guessed at: at ~70 inspections a day for three
months, this fleet's history is now several thousand records averaging 12.3 KB
each — roughly 75 MB of JSON, many times past the 5–10 MB a browser grants ONE
origin's `localStorage`. `saveDrive()` wrote the whole drive cache to
`localStorage` on every change and caught a quota-exceeded write in silence,
deleting BOTH the cache AND the sync cursor with only a `console.warn()` — a
design that reads as self-healing while the fleet's own history still fits
("losing this cache is survivable, it only means a re-read") and becomes a
permanent, silent failure on EVERY SINGLE REFRESH the day it stops fitting,
which is exactly what happened this week. Nothing on screen ever said why; a
technician just learned that the dashboard "has to load every time" now.

The fix moves the drive cache into IndexedDB, whose quota is the disk, not one
browser tab's slice of one origin — the same reasoning that already sends every
photograph to IndexedDB rather than `localStorage` on the phone. `ddbGet`/
`ddbSet` (`dashboard/index.html`) carry the identical one-shot `done`-guard
`dbPut`/`dbDel` already use on the phone (build 480, the double-fire
transaction fix above) so an aborted write cannot double-count here either.
`loadDriveCache()` reads IndexedDB first; a browser that has never written
there yet (every desk on the day this ships) falls back to whatever the OLD
`localStorage` key still holds, migrates it into IndexedDB once, and clears
the old key — so nobody loses the cache they already had crossing the upgrade.
A browser with no IndexedDB at all (never seen on this fleet, guarded anyway)
falls back to the old `localStorage`-only read, no worse than before this fix.
`saveDrive()` no longer wipes the sync cursor on a write failure — an
IndexedDB write failing is now a rare, real problem worth investigating
(`bad("drive-cache-save", e)`, the same non-silent error record `dashboard/
index.html` already keeps), not the routine, expected outcome quota-exceeded
used to be.

This is purely the browser's own local convenience-cache — Yandex has held
every one of these records safely the entire time regardless of what any
single browser tab could cache; nothing about the fix touches what the backend
stores or how a report is built from it, only how quickly a desk's OWN tab can
redraw the fleet without asking the server again.

`tests/drivecache.cjs` proves it at a fixture size (900 records, ~9.6 MB) many
times past the old ceiling: every record renders immediately from memory, no
`drive-cache-save` error is raised, `localStorage` itself never holds any of
it, and the cache survives not one but two separate reloads unattended — then
proves the migration path separately, seeding the pre-fix `localStorage`
shape, confirming it is read once, cleared, and the migrated record survives a
further reload on its own. `tests/normwire.cjs`'s own "path 3" (a pre-existing
suite proving a v163-shaped cache is repaired by the normalizer on reload)
needed one change to keep testing what it always meant to: it seeds the
pre-fix `localStorage` key directly and reloads, which is a genuine first-boot
migration only in a browser that has never written to IndexedDB — and by the
time path 3 runs, this suite's OWN path 2 has already saved real data there.
It now clears the specific IndexedDB key first (a plain `readwrite` delete,
not `deleteDatabase()` — this page already holds an open connection from path
2's save, which would leave `deleteDatabase()` blocked) so the scenario it
names is the scenario it actually creates.

**A FINE PHOTOGRAPH GOT RETAKEN FOR NOTHING, BECAUSE THE FIX ALREADY SHIPPED
FOR THIS LIVED ON THE WRONG SCREEN.** Read plainly: an inspector takes every
photograph for a round, saves, then goes back to add the one they forgot —
and an ALREADY-TAKEN photograph in the position they are correcting shows a
bare "?" instead of the picture. Reading that as "this one is broken too,"
they retake a photograph that was never actually lost. The Saved list has
turned this exact failure (a blob URL onto a File whose backing item iOS has
reclaimed — the long-tracked `ownBytes`/NotFoundError class this file
documents at length above) into a named, dashed placeholder since build
~372, with a message saying plainly that the round is intact and only that
one position needs retaking. That fix lived on the ONE row a technician taps
to get INTO a round — never on the screen they are actually looking at while
deciding whether a retake is needed: `renderMedia()`, the position's own
photo strip, and `renderMachinePhotos()`, the machine-photo grid. Both drew
a bare `<img>` with no error handling at all, so the identical failure on
either of those two screens fell straight through to Safari's own broken-
image glyph — no explanation, no reassurance, nothing to tell it apart from
a photograph that really is gone.

The fix is the same one, reached from the two places it was missing:
`thumbUnreadableEl()` is now the one shared placeholder-builder all three
sites use (the Saved list's own handler was refactored to call it too,
rather than keeping a third hand-copied version of the same markup), and
`markThumbUnreadableHere()` wires it onto `renderMedia()`/
`renderMachinePhotos()` specifically, with wording written for being already
inside the editor ("take it again" — no "open it," since there is nowhere
left to open) and a tap that shows the explanation as a DIALOG, not only a
`title` attribute — a hover tooltip is invisible on a touchscreen, and this
is exactly the screen an inspector is standing in front of, deciding.

Refactoring the shared placeholder to a single `.thumb-bad` CSS class (in
place of the Saved list's own `.pitem .thumb.bad`) found the fix's own test
had a copy of the OLD markup baked into it: `tests/ownbytes.cjs` section 6
reimplemented `renderPending()`'s handler by hand rather than calling it,
and kept passing right up until the class rename — then failed on "it is
visibly not a photograph," which is exactly the shape this file's own Tests
section warns about ("Tests must ask the app, not keep their own copy").
Fixed by having that section call the real `thumbUnreadableEl()` too, so a
future rename can never again drift a test that looks like it is testing
the real thing. New section 6b drives `renderMedia()` and
`renderMachinePhotos()` directly — a real position opened through the real
equipment/component pickers, a photograph typed `image/jpeg` but carrying no
real image bytes (which fails to decode exactly the way a reclaimed blob
does, with no need to fake WebKit's own reclaim mechanism) — and proves both
screens now mark it the same dashed, named way the Saved list already did,
and that tapping it raises the explanatory dialog.

**AND THE SAME "?" WAS ALSO FLIPPING BACK AND FORTH ON THE SAVED LIST
ITSELF, WORST RIGHT WHEN SYNCHRONISING AT THE OFFICE.** The fix above closed
the case of a genuinely unreadable photo saying nothing useful. The very next
report named a different shape of the same complaint: photographs in the
Saved list showing the ⚠ placeholder, and then NOT — the same round's
thumbnail changing from one look to the next, worst right after arriving at
the office and starting to synchronise. That timing is the tell: the Saved
list repaints in full after every file that lands during a sync burst, which
is the one moment this phone is decoding the most thumbnails at once, and a
single failed decode was treated as a final, permanent verdict for that
render — flapping back to a real photo only once the NEXT repaint happened
to try again and the browser was no longer contending with a dozen other
decodes at once. A verdict that reverses itself is worse than a slow one: it
teaches an inspector to stop trusting the mark in EITHER direction, on a
screen whose whole purpose is "your work is safe here."

This project's own rule for a failed READ of one of these blobs has been on
the books since the CD001 field test ("a `NotFoundError` photograph is not
always gone for good... don't call a photograph gone until retries have
actually been exhausted") — it had simply never reached the THUMBNAIL, which
called one failed `<img>` decode final instead of applying the same
patience. `attachThumbRetry()` gives a failing decode up to three more
chances, spaced out (`THUMB_RETRY_MS`, 300 ms/900 ms/2 s — worst case a
little over three seconds), each with a FRESH object URL from the same blob,
since a browser will not re-attempt a URL it has already failed. A file that
really is gone still ends up marked — the retries just make that verdict
arrive a few seconds later, nothing more — but one that merely lost a race
against every other thumbnail decoding at once now has room to actually win
it before anything alarming is shown. Wired into all three places a stored
photograph is rendered: `renderPending()` (the Saved list), `renderMedia()`
and `renderMachinePhotos()` (the two editor screens the build above already
fixed) — the identical mechanism, since it is the identical `<img onerror>`
failure everywhere it appears.

`renderMedia()` needed one extra step to make the retry possible at all: the
placeholder-wiring pass ran AFTER `innerHTML` had already thrown away which
blob belonged to which `<img>`, so each photo's tile now carries its own
index (`data-bi`) to look the blob back up for a retry attempt.
`renderMachinePhotos()` reads its own row's already-present `data-cat`
attribute the same way, since its retry needs to re-fetch that category's
current photo, not the one a stale closure captured before the round could
have changed underneath it.

`tests/ownbytes.cjs`'s own section 6/6b needed their wait times lengthened
past the new retry budget (400 ms was long enough to prove the OLD
immediate-fallback behaviour and too short to prove the NEW one, which
deliberately takes longer before giving up) — the exact "a test that used to
pass proves nothing about the fix it is meant to guard" trap this file's own
Tests section warns about. New section 6c proves the actual fix directly and
in isolation: a decode rigged to fail on its first attempt and succeed on
its second — a stand-in for a lost race, not a lost file — is retried and
never shown as unreadable at all, not even for a flash.

**MTBF, MTTR AND AVAILABILITY COME FROM 1C's CORRECTIVE WORK ORDERS, AND
ONE FILE WORKS THEM OUT.** The audit of 2026-10-01: Reports computed
inspection compliance and programme coverage, and nothing in either office
page computed MTBF, MTTR or availability, which are part of the job this app
supports. Nothing had the data, either: `ingest_work_orders.py` kept the planned
hour-tier services and the CM team's own defects and threw every other row of
WO.xlsx away. It now also keeps every corrective work order that started in
the last `REL_WINDOW_DAYS` (400). Each one carries its priority, actual start
and end, "Duration actual hours", "Down time by documents" (falling back to
the accumulation-register column) and "Count of break down from p1". These go
to their own file, **`data/reliability.json`**. It is not part of
`work_orders.js`: that is a `<script>` every office page loads whole, while
this is fetched only when Reports is opened. The hourly job commits it, and
`tests/bump.cjs` lists it as self-refreshing. Hours cells are read whatever
shape 1C wrote them in (a number, `3:30`, `2,5`). An unreadable cell is null,
never 0, and the shapes are COUNTED in `relProfile`, beside the maintenance
types and priorities the window holds. If a column stops arriving, or
arrives in a new shape, that shows up as a number instead of a silent zero.
**The real vocabulary of 1C's corrective rows had not been seen when this was
written** (WO.xlsx is not reachable from a development session). The first
pull after merge is where `relProfile` says what is actually there. Read it
before trusting the panel's first numbers.

`dashboard/reliability.js` (`CMRel`) is the one place the definitions live,
loaded by both office pages. Calendar hours, machines × days × 24, because
1C's operating-hour figure is a meter reading at registration and not a
running total. A failure is P1, P2 or a counted breakdown, starting in the
period (P2 added 2026-10-02, decided by the site: an urgent unplanned repair
takes the machine out of service as a breakdown does). The rule reads 1C's
priority, not its maintenance type.
Downtime comes from 1C's own figure, then the actual duration, then the
start–end dates. A failure with none of the three is counted, left out of
MTTR, and said out loud. MTBF = (T − D) ÷ failures. Availability =
(T − D) ÷ T, breakdown downtime only. The population is every machine 1C
carries a work order for (`relUnits`), broken down or not. No failures means
"no failures in N days", never an MTBF number. No file yet means a sentence,
never a row of zeros. The panel is on Reports, below the PDF form, with
period, class and a CSV. `tests/reliability.cjs` holds the arithmetic to
figures worked by hand and reads the panel on both pages in both languages;
`tests/relingest.py` builds a real WO.xlsx and runs the ingester against it.

**THE FIRST LIVE PULL SHOWED ONE OF THE THREE DOWNTIME SOURCES WAS NOT ONE.**
`relProfile` was read the day it arrived, as the entry above asked. "Down
time by documents" is blank on most recent rows, and the ingester fell back
to "Down time by accamulation register per period", which is not a figure
for the work order at all: at most two distinct values per machine across
thirteen months, the same 26.75 h on BL001's P4 repair, P1 breakdown and P2
job alike. It is a running total for the machine and period, repeated on
every row. Taken as each failure's downtime it put 926,206 h against 10,073 h
of actual duration on the same 999 breakdowns; the live panel read MTTR
380 h over 90 days where 1C's own durations say 20 h, and availability
84.4% over a year where they say 99.7%. Where "Down time by documents" IS
filled it agrees with actual duration (17,226 h against 17,205 h over the
year), so that source stands. The ingester no longer writes the register
column as `downH` (it is still counted in `relProfile`), and `CMRel.downtime`
refuses a `downFrom: "register"` figure from a pull made before that, so the
office stops seeing it the moment the page updates rather than at the next
hourly run (`tests/relingest.py`, `tests/reliability.cjs`).

**P2 COUNTS AS A FAILURE, AND THAT MOVES THE NUMBERS BY AN ORDER OF
MAGNITUDE.** Asked on 2026-10-02, once the first real pull had shown the
split: 1C carries about 10,000 "Mining Unplanned" jobs a year at P2 Urgent
against about 1,900 at P1. Counting P1 alone, the last 30 days held 16
failures (fleet MTBF about 30,700 h, MTTR 8 h, availability 99.97%);
counting P1 and P2 they hold 1,028 (MTBF 472 h, MTTR 6.1 h, availability
98.72%). The decision is the site's; `CMRel.isFailure` is the one line that
states it, and the panel's subtitle names both priorities so nobody reads
the new figures against the old definition. 70 of the year's P2 jobs are
filed under the "P4 Planned Repair" maintenance type and count, because the
rule reads priority.

**THE UNDERCARRIAGE IS WALKED ONE SIDE AT A TIME, AND NEXT NOW KNOWS IT.**
Asked from the field on 2026-10-02: "they do all the ones in left or right
side, then they go to the other side. In the app, when they press next it
shows left then right, then left then right." `ucOrder()` handed Next
`WEAR.walk` unchanged, and `WEAR.walk` lists each component's left and
right positions together (idler L-OUT, L-IN, R-OUT, R-IN, then the
carrier), which is a table's order, not a fitter's: every press sent them
across the machine. `ucOrder()` now splits the walk by side, the chosen
side first (`ucStartSide`, set by the LEFT / RIGHT buttons over the map and
kept in `uc_start_side` on the phone, so an inspector who always starts on
the right is not reset every round), keeping `WEAR.walk`'s order within
each side. Crossing to the second side turns the map over with it
(`ucStep` sets `ucSide`), the count runs on (point 19 of 36, not 1), and
Back from the first point of the second side returns to the last of the
first. `WEAR.walk` itself is untouched, so every report printed from it
keeps its table order (`tests/ucside.cjs`; `tests/sheet.cjs`'s "Enter
moves on" now lands on `CARRIER.L-OUT`, not `IDLER.R-OUT`).

**EVERY PHONE BELONGS TO A NAMED PERSON, AND EVERY ROUND SAYS WHOSE PHONE
FILED IT.** Audit item 9 (2026-10-01): "Inspected by" and "Verified by" are
typed per round and checked against nothing, and the durable identity under
every record is a random device id, which names a phone, not a person. The
decision, delegated: **assign each phone to a person once, at setup**, rather
than validating typed names against a roster. The device id and the office's
Device activity table already exist; a roster is a second list somebody has to
keep for 20–50 people, and it still would not say whose phone a round came
from. Settings carries "This phone is assigned to" (name and badge, `cm_holder`,
`holderGet()`). Every round saved on the phone carries `holder` and
`holderBadge` beside the typed `by`. They are captured at the first save and
kept on an edit, the same rule as the schedule facts. They travel in the
sidecar and the export unchanged, so no backend change is needed. A phone with
no name typed starts "Inspected by" from its holder. The readiness card names
the holder, or says the phone is assigned to nobody and offers Settings
(`rdy_v_holder`, a warning, not loud). Both office pages add "Assigned to" to
the Device activity table, from each device's newest round. The typed name is
still the inspector of record; the holder is whose phone it was, and
the two disagreeing is information (a shared or borrowed phone), never an
error (`tests/holder.cjs`).

**ON THE WATCH LIST: THE OFFICE CACHE IN INDEXEDDB, AT FULL ROLLOUT VOLUME.**
Audit item 10 (2026-10-01), flagged for watching, not changed. The dashboard's
drive cache moved from `localStorage` to IndexedDB after the fleet's history
outgrew the ~5–10 MB `localStorage` quota and every reload had to fetch
everything again ("why when I refresh no data, I have to load every time").
IndexedDB's quota is the disk, so it should hold at ~70 rounds a day for a
long time. But `tests/drivecache.cjs` proves it at 900 records / ~9.6 MB, and
the live folder at 20–50 users will pass that within weeks. What to look at
through the first few weeks of full use, on both office pages:

- **The symptom coming back.** A desk that reloads and sees "loading" for the
  whole fleet again, instead of the page drawing from its cache at once, is
  the first sign the cache stopped being written.
- **The write failing in silence.** A failed save is recorded, not shown:
  in the browser console on a desk, `__errs.filter(e => e.where === "drive-cache-save")`
  should be empty. Any entry there is the cache failing to persist.
- **How big it has got.** `navigator.storage.estimate()` in the same console
  gives usage against quota. Hundreds of MB is expected and fine; the figure
  only matters if `usage` gets near `quota`.
- **Two desks, two caches.** Each browser keeps its own copy. One desk being
  slow to reload while another is fine points at that browser's storage
  (private window, cleared site data, a storage-pressure eviction), not at
  the backend.

If any of these turns up, the place to start is `saveDrive()` / `ddbSet()`
and `loadDriveCache()` in `dashboard/index.html` (the same code in
`dashboard-next/index.html`). Take this entry off the list once a month of
full-volume use has gone by with none of the above.

**THE SWEEP OF 2026-10-03 FOUND FIVE THINGS THE LAST FEW PRs LEFT RED.**
Run in full after the undercarriage side-walk (build 501) and read to the end:
- *Holder row.* The "assign this phone to a person" readiness row (audit item 9)
  made every "clean phone is all green" suite amber (`bgpush`, `quiet`, `field`)
  — those fixtures now carry an assigned holder, and `field` counts seven
  questions, not six. `holderSave` also called `localStorage.removeItem`
  directly; it goes through `lsDel` like every other write (`histfull`).
- *Reports page taller than three screens* (`urlstate`): the reliability
  panel's "most failure downtime" list showed 15 machines; it shows 10 (the CSV
  still carries every machine).
- *`histfilt`* held fixed calendar dates against a "last 30 days" filter and
  drifted out of the window; its dates are relative to today now.
- *`sizes`* measured `ucOrder()[8]`, which the side-walk changed to a different
  station, and the station that took its place exposed what the old one hid: at
  320x568 and 360x640 Next sat 30-45 px under the fold on IDLER.L-OUT,
  ROLLER.L5 and others (the 2026-10-03 follow-up fixed it, below). `sizes` still
  measures the ninth point of `WEAR.walk`.
- *`seam`*: the browser half left a half-walked round that the shell half's page
  load (rightly) asks about; the test now answers "no" before clicking.

**THE RED LEFT OVER FROM THAT SWEEP, CLOSED THE SAME DAY.**
- `rptmirror` and `pdfprint` were this container, not the app: poppler
  (`pdfimages`) and a working `pypdf` are installed now and both pass.
- `ucKeepFrameInView` kept a 16 px strip of the map in view unless the screen
  was under 560 px tall — so an SE (568) and a 360x640 Android, with a member
  row open above the sheet, were left with Next under the fold. The clamp now
  applies from 700 px up; below that the number and the way on come first.
  `tests/ucreach.cjs` walks all 36 stations at 320x568, 360x640 and 375x667
  (and fails against the old threshold on 6+ stations).
- `tray`: the section carrying the printed tray was 1,119 px against the 1,089
  an A4 page has left, because the masthead above it had grown; `RPT_CSS_H` in
  `mobile/body-map.js` is 600, not 640.
- `truncate` was called flaky and was not: the header's connection pill is
  allowed to wrap but not to keep a word whole, so on a 360 px Russian phone the
  short status ("Всё отправлено") was squeezed to 83 px with "отправлено"
  clipped, and the long status ("Нет связи…") hid it. It passed or failed with
  the state at the moment of looking. The pill's floor is its longest word from
  341 px up (below that it would push the page sideways, and nothing in the fleet
  is narrower).
- `perfuc` counted nodes in panes nobody can see: the Due pane builds the
  1C PM list (~3,400 nodes, deliberately unclipped) and the CM agenda while
  hidden. It counts what is on screen now. Painting only the active Due tab
  was tried and reverted: nine suites read `#dueStrayNote`, which lives in the
  CM tab, and an unpainted tab is not an empty one.
- `duepm` dated its fixture "today" by the UTC date; the site's calendar is
  twelve hours ahead, so from noon UTC the fixture read as a day late. It asks
  `DUE.today()` now. Nineteen other suites build a UTC "today" the same way and
  passed when run after noon UTC, which is when they would show it.

**A FINDINGS TABLE FOLLOWED BY A PHOTOGRAPHS BOARD SAID EVERYTHING TWICE, AND
THE READER HAD TO CARRY A ROW IN THEIR HEAD TO FIND ITS PICTURES.** Read off a
real TK143 General Inspection, with the instruction "merge the two, it is
redundant... directly read the findings and relevant comment and information
below the photo, for all reports, dashboard and phone". The "Findings by
component or system" table gave the point, grade, defect, detection, action,
operating status ("RUN" on every row) and the inspector's sentence; the
"Photographs with findings" board under it gave the point and grade again, the
action again, the work order again, then "Responsible: Responsible: ...", the
target date and the status again. FC, TEMP and GET had the same pair.

`findingBoard()` (report-core.js, both surfaces — they load one file) is the one
card now: the photographs, the point and its grade, the inspector's sentence
(a stripe and ink in the grade's colour, a size up from the facts), then the
facts in the order they follow from it — defect, cause, how it was found,
action and work order, who, by when. Worst point first, round order within a
grade. Nothing is printed twice: `cell()` takes `sh.rows` for a type's own
facts (a filter's hours and particle count, a thermograph's temperatures, a
tool's wear), `sh.noReadings` so the host's pre-joined `readings` line is not
printed beside the rows that state them, and `sh.opOnce` so the machine's
operating status — the same word on every row of a round — is said once above
the cards ("Equipment status") unless the points genuinely differ. A point with
nothing to say is a line, not a card: graded Normal with no photograph, defect
or comment is "No finding" (with its hours or temperature, where the type has
one), and a point nobody recorded is "Not recorded" — named, because an absent
point reads as a lost one. A missing action on a Severe or Critical card is
said ("Not recorded"), a missing one on a Normal point is not.

GET keeps its register for the tools without photographs (a table of numbers is
the right shape for eleven clean readings) and gives each tool WITH photographs
a card with its readings in it, so a number and its picture are one thing.
Wear rounds (UC, TB) keep their readings table and their photograph cards: the
table is a measurement register of every station, which a card is not.
`photoGallery()` is gone; `typeTable()` still builds the GET register and the
other registers. The comment sits above the fields on EVERY card (MP, history,
fleet appendix), not only these, so a card reads the same wherever it appears.

`tests/findingcard.cjs` walks INSP, FC and TEMP through the real bodies in
English, Russian and bilingual and asserts the promise: no second photographs
heading, each sentence printed once, worst first, photographs above the
sentence above the facts, clean and unrecorded points as lines, status once —
and fails against the old engine on every one of those.

**EDITING A SAVED ROUND OFFLINE FAILED TO SAVE, BECAUSE THE DRAFT HELD POINTERS
TO FILES THE STORE HAD ALREADY REPLACED.** Read off TK157 on 2026-10-04
(iPhone, signal dead for 45 minutes): a round saved, Edit, photographs at a
second component, Save — "Error preparing Blob/File data to be stored in object
store", five presses, the same words each time (`save-write-fail`,
`hadReqErr:true`: the put's own request refused the value; the round's photographs
had all landed on the server byte for byte, hashes checked against the manifest).
A File read out of IndexedDB is a handle onto a file the store owns, and the store
rewrites that file whenever the record is written — which a phone on a failing
link does on every retry (that round: eleven attempts). The Saved list is painted
before those writes and Edit used the painted record, so the draft was built on
dead handles. `reArmForSave` meant to defeat exactly this by re-reading every
photograph into a fresh File, but it swallowed a read that failed and kept the
dead handle — and the put then failed. Two changes: Edit reads the round again
from the store and copies every photograph into memory before the draft is built
(`openEdit`, RTW included), and `reArmForSave` now returns what it could not
re-read so a refused Save is retried once from the store's current copy of the
same file (`recoverKept`, manifest refreshed by `attSync` first — without that the
read-back called the good bytes a different file). Phone only; no backend change,
nothing to deploy on the VM. `tests/staleedit.cjs` stands in for the dead handle
with a 7-byte File every reader refuses and for the refusal with the field's own
sentence; against the old page it reproduces the field message.

**A DAY HEADING THAT SAYS "TUE 30" IS NOT A DATE.** Asked from the field on
2026-10-04 with a screenshot of the 1C PM list: "what date are these." The
heading was weekday and day-of-month only, and the list is deliberately never
clipped (a job 1C still calls open is shown however overdue), so a work order
planned for 30 December 2025 and one planned last Tuesday read the same, and the
oldest rows sat under headings that looked recent. The groups are 1C's plan date
(`r.plan`, falling back to `r.raised`). `renderDuePM`'s `dayLabel` now says
"Tue 30 Dec 2025", the month in the phone's language. Phone only, nothing to
deploy on the VM; `tests/duepm.cjs` §3b builds the expected text from the
fixture's own dates in English and Russian. The CM tab's own headings are
unchanged: its window is a fortnight, where a bare day number is unambiguous.

**THE CAMERA NOW HAS A SQUARE FRAME, BECAUSE THE REPORT'S TILE IS A SQUARE.**
Asked from the field on 2026-10-04: "put a square or frame when they take photo
so sizes will be good, not expanded or distorted ... it looks the same from photo
to report ... even in landscape or portrait." The report prints every photograph
in one square tile cropped to fill it (`tiledRow`), so a landscape and a portrait
frame from the phone's own camera each lost a different part of the picture to
that crop, and the inspector never saw which. A web page cannot put a frame on the
phone's own camera, so `framedPhoto()` (mobile/index.html) is the page's own camera
screen: the viewfinder IS a square (`.cam-box`, video `object-fit:cover`) and the
capture takes the centre square of the stream — the same area by construction, not a
mask over a bigger picture. It is wired in through `CMNative.photo()` in
`mobile/native.js` (browser path only; the App Store shell keeps its platform
camera), so the component photograph and the machine photographs both get it, and it
returns a File like the platform camera does: `intakeNoted` -> `ownBytes`, the shrink,
the manifest and the cap are all unchanged. It never traps anybody: no camera API, a
refused permission (remembered for the session, so the phone is not asked on every
tap) or a capture that produces nothing all go to the phone's own camera input, and
"Phone camera" on the screen does the same on purpose — that camera has the flash and
the zoom. NOT changed: photographs picked from the gallery keep their own shape (the
report still crops them to the tile), and RTW's photo buttons open the OS chooser, not
a camera.

`tests/framecam.cjs` runs the real screen against Chromium's fake camera, portrait
and landscape, and found three things a screenshot or a DOM read would not have: a tap
on Cancel while the stream was still starting was lost (the buttons were wired after
the video played), a shutter press in that same moment was ignored with nothing on
screen saying so (it is greyed out until there are pixels now — "a button that refuses
a press must look like one"), and the shutter was squeezed to 48 px by flexbox. A
screenshot found the rest: Cancel stretched to the width of the screen and squeezed
its hint into a one-word-wide column, and the shutter sat off-centre. The first draft of
the hook sat in `takePhoto()` and never ran, because `window.CMNative` always exists in
a browser (it wraps the file input); the browser path is `CMNative.photo()` itself.
The first draft of the test also passed everything: `ok(c, n)` was called as
`ok(n, c)`, so every assertion was a non-empty string. Phone only; nothing to deploy
on the VM.

**THE FRAME MUST NOT COST THE REPORT ITS SHARPNESS — AND THE FIRST VERSION DID,
IN TWO PLACES.** Asked straight after the framed camera shipped: "will the new
frame reduce the quality of the photo ... not pixelated when zoom." Two honest
answers, one about each end. The REPORT is a bitmap: a gallery tile is
`(746 − 3×4) ÷ 4 ≈ 184` CSS px, and at `RPT_SCALE` 2.4 that is about 440 px of the
PDF, so any photograph above roughly 450 px a side already fills its tile and zooming
the PDF past that pixelates it whatever the source (the page raster, not the photo,
is the limit — see "THE REPORT CARRIES ITS OWN FONT AND ITS OWN RESOLUTION"). The
PHONE-side numbers do depend on the camera: the square is cut from the live stream,
and a web page is handed whatever size the browser's stream is, which is not the
native camera's 12 MP. Two real losses were found reading the pipeline, both fixed:
a frame larger than `photoPx()` (1600) was encoded at 0.92 in `framedPhoto` and then
decoded and re-encoded AGAIN by `reencode` at `PHOTO_Q` 0.78 — a generation lost for
nothing — so the square is now scaled to the limit once, with high-quality smoothing,
and encoded once at `CAM_Q` (0.92, higher than the 0.78 every native-camera original
got); a frame at or under the limit comes back from `reencode` untouched, and
"Original" (limit 0) is never scaled. And nobody could see what the stream had
delivered: the camera screen now prints the saved size (" · 1600 px") before the
shutter is pressed, and every shot writes `cam-shot` {vw, vh, side, lim} to the trace,
so the first real iPhone and Android numbers come back as data rather than as an
argument. `tests/framecam.cjs` §8 asserts the saved side, the on-screen figure, that
`reencode` handed the file back untouched, and the quality, at the default limit, at
800 and at Original. What is NOT claimed: the real stream size of an iPhone in a
home-screen app — Chromium's fake camera gave 3840×2160 here, which says nothing about
a handset. If the readout on a real phone shows a side under ~1000 px, the answer is
the "Phone camera" button for that phone, not a code change.

**ONE DEVICE'S RIVAL COPY CAN BE DELETED ALONE, BECAUSE THE ONLY ROUND DELETE
TOOK THE REAL ROUND WITH IT.** Read off the live folder on 2026-10-04: a test
run had filed rounds under other device codes (`DGW79E`, `D8H0RT`) beside real
inspections on 30 Sep — TK148 MP and EX003 INSP — and left fifteen-byte dummy
JPEGs (the test suite's own `ff d8 ff db 01..09 ff d9`) under the normal
overview names. `op:"delete"` matches `unit|date|type` and treats `~DEV` as part
of the round on purpose, so deleting that key would have removed the real
inspections too (8 files on TK148, 36 on EX003, counted by running the rule
against the live listing before anything was sent). `deleteRecord` now takes an
optional `dev`: only files carrying `~DEV` go — the rival's sidecar and its
photographs — and the primary sidecar, other devices' copies, the edit and
conflict markers and the signature never match. **It writes no `.deleted.json`**:
that marker is a tombstone for the whole key, read by every phone and desk as
"this round is gone", and it would have hidden the real round while its files
sat in the folder. What was removed is recorded under
`_meta/deletions/<at>_<stem>~<dev>.rival.json`, with who and why. `dry:true`
lists what would go and changes nothing — run it first. A desk that already
cached the rival keeps showing it until its cache is rebuilt: nothing tells a
desk about a deleted sidecar except the whole-key marker, which is exactly what
this must not write. Same gate as every delete (`ADMIN_SECRET`).
`docs/google-upload.gs` carries the identical operation, unreached by live
traffic. `tests/delrival.cjs` reproduces the live shape, fails 19 assertions
against the old function and passes against the new. **VM change — not live on
push.**

**THE SITE'S SCOPE OF 2026-10-04: THE TR60 LUBRICATION AUDIT AT 500 H, EVERY
CRANE ON THE GENERAL INSPECTION, AND AN OFFLINE-FILTRATION TICK (build 512).**
Asked as one sentence: "put in the scope Condition Monitoring schedule in TR60,
Filtration - every 500 hours, will use the Lubrication Audit ... include in the
Offline filtration, maybe beside Oil Sample, a tick as well. Also include in the
scope Inspection of all cranes." Three design questions were put to the
maintainer first and answered: TR60 only (not all HT), a new Crane class, and
the tick on every compartment.

*TR60 is a MODEL, so it is a model rule.* The 16 Terex TR60 share class HT with
30 KAMAZ (held off every round) and 5 IVECO nobody has given a figure for; a
class rule would have moved all of them. `EVERY.LUBE.byModel` (due.js) states
`TR60 -> 500 h`, matched on the model text the way `OFF` is (never `mk`: see
`offRound`). It sits between a machine's own figure and its class's in `spec()`
and only answers when the caller names the unit — every call that schedules a
machine already does. Membership follows the model too (`DUE.scoped`): a TR60 is
on the audit whether or not any HT truck was ever walked on it, which the
class-history rule could not say. Read in three places that turn a machine into
a list of rounds — the phone's `roundsOfUnit` (neverRows, heldOffUnits,
unclassedCount) and the office's `unitRoundsOf` (dueNeverRows), the same rule
twice, on both dashboards — and in the coverage panel (`ivDaysFor` now passes the
unit; `cutOf` is keyed on the interval, not the class, because two machines of
one class now run one round at two figures; `cvEvery` says "500 h TR60 · every
30 days (other machines)"). The 1C side: `gen_class_rounds.cjs` writes
`DUE.byModel` into `class_rounds.generated.json` as `models`, and
`ingest_work_orders.py` (`model_of`, `round_interval`) applies it, so a TR60's
500 h service resolves to the audit and an IVECO's does not; both
`resolve_cm_types` and `dedupe_within_visit` read it. **The hourly job
regenerates that file from due.js live, so nothing here needs committing by
hand and nothing waits on the VM** — the mapping reaches the phones with the
first hourly run after this build is on Pages. `reresolve_rounds.py` now re-reads
each machine's CLASS from the register as well: it claimed "every input is in the
file", and a class that changed since the file was built (the cranes) would have
been resolved against the one it used to be in.

*Cranes were GEN, and a catch-all cannot state a programme.* All 24 `CRANE,
MOBILE` machines (CN001-CN024) are class `CRN` now (`assets.js`, `points.js`,
`CAT2CLS`, both dashboards' `cls_CRN`), with exactly the capture lists GEN had
(a crane's screen is unchanged), and `INSP.onClass` names the class. 1,000 h is
still the only inspection figure. As GEN a round walked on one crane never put
the other twenty-three on a list (CATCHALL_MIN, above); as CRN it does, and a
crane's 1,000 h order resolves to the inspection in 1C (it resolved to nothing as
GEN). `docs/build-hme-data.py` keeps an existing machine's class on a rebuild
("merge, never replace"), so it does not undo this.

*The tick.* "Offline filtration done" (`#lubeFilt`) sits directly after "Oil
sample taken" on the audit screen, in the same group, on every compartment, and
takes the same journey the sample flag takes — position `filt`, record, wire
(`lubeFiltered`), reopen-to-edit, team round, the report block (`filt`, null when
the round never recorded it, which prints nothing rather than "not done"), the
printed audit's own column (`c_lube_filt`, a second ●/○ beside the oil sample) and
its detail row, `normalize.js`'s allow-list, `dashboard/report.js`, and both
dashboards' import and position drawer. Russian: "Автономная фильтрация
выполнена". NOT done, deliberately: the Lubrication tab's coverage tiles count
"sampled" (180 days) and have no filtration tile — nobody asked for one, and a
tile for a field no round has recorded yet would read 0 of everything.

`tests/lubescope.cjs` asks the app on all three surfaces (the TR60 and the
cranes by the register's own rows, never a copy of 500 or 1000; IVECO, KAMAZ and
every other HT truck proven untouched; the real screen ticked; Russian);
`tests/modelround.py` (wrapped by `modelround.cjs`) asks the ingester's own
functions, including a round map from before `models` existed;
`tests/lubekeep.cjs` carries the tick through save, wire, reopen and report.
Against the old code `lubescope` stops at its first assertion and `lubekeep` fails
five. One existing suite had encoded the old world: `tests/dashdue.cjs` picked the
lubrication round as "a round nobody has walked" to reach an empty list, and with
sixteen trucks on it that list is correctly not empty — it uses the thermal survey,
which is on no class and no model. **A test that reaches "nothing" through a
particular round is asserting that round has no scope; say so in the test.**

**THE DASHBOARD IS THE MASTER OF THE LUBRICATION PROGRAMME NOW, AND THE
WORKBOOK IS AN EXPORT (2026-10-04).** Asked as a Lead Lubrication Engineer
brief: the site's lube matrix workbook had grown to 319 columns, five sheets
disagreed with one another, and maintenance, procurement and the shops could
not tell which oil to use. Four decisions were put to the maintainer and taken
as recommended: the dashboard is the master (Excel export / re-import);
where the sheets disagree the import keeps every answer and flags it for the
engineer; the matrix codes are official, with aliases; one approved product
and one alternative per GRADE, approved in the dashboard.

*The import.* `docs/build-lube-data.py` reads the October 2026 workbook BY ITS
OWN HEADERS (role words in row 1, codes in row 2), never by column letter. A
compartment now carries `g`, its grade — the sheet's own "Actual oil" — and
`t` follows the grade where there is one. Each grade (`LUBE.grades`) carries
its primary and alternative product and the colour the site paints it; two
grades share a fill on the site's own sheet, so the code is printed on every
swatch. `rf` is the refill / tank figure from the per-machine forms or Using
table New, beside `cap`, the matrix's full system: both are real numbers for
different questions. `DECIDE` lists the 58 compartments where the matrix, the
form, Using table New and the sample log name different oils, with sources
(TR60 hydraulic 5W30 vs HVLP 32 is one; 10W40 in engine samples on many
models, specified nowhere, is another). The verdict is grade-aware: the
grade's own products conform; an answer on an OPEN decision is "under
decision" (`lube_v_pending`), never a finding; the same family in another
grade is `lube_v_grade` (watch); another family is wrong. Wire rope and open
gear keep no product: their sheet still says "VERIFY product".

*The master.* One document, `_meta/lube/master.json`, written and read through
the existing folder (`CMDrive.putDoc` / `getDoc`, `action=file`): no backend
change. `dashboard/lube-master.js` (`CMLube`, loaded by both office pages,
its own EN/RU words like reliability.js) draws four Lubrication sub-tabs —
Lube master, Needs decision, Oils, Sampling — and `LUBE.applyMaster` applies
the document to a pristine copy of the baseline every time, so taking an edit
back really restores the workbook's value, and typing the workbook's value
back leaves no edit behind. Every change carries a name (`cm_dash_who`), lands
in `hist` and writes a detail record under `_meta/lube/log/`. It REPLACED the
"Standards" and "Machine reference" panels, which each saved to one
browser's localStorage and reached nobody else; a browser still holding old
`cm_lube_ref` edits is offered a one-press move into the shared master. Two
rules carried over unchanged: every product offered states its cold rating
off its data sheet, and one DISQUALIFIED at the site's −40 cannot be chosen;
a figure traced to a manual page (Source: manual · page, with who and when
recorded, not typed) is a sourced figure, and the placeholder flag goes.

*Two desks, one document, no compare-and-swap.* A save re-reads the document,
applies its own change (a patch that reports only what it actually changed),
writes, then READS BACK and re-applies; if that still changes something,
another desk's write replaced ours in the same instant, and ours goes again
on top. The first version re-read before writing and nothing more, and
`tests/lubemaster.cjs` §4 lost one desk's edit the first time two saves
genuinely overlapped. The same field edited on two desks still ends with the
last one, which is the only answer there is.

*The phone.* `lubeMasterPull()` reads the same document with the ordinary
folder pull (at most every 15 minutes, never forced: the sync suites count
requests at the mock, and a manual pull is a question about rounds), applies it, and
keeps the last copy (`cm_lube_master`) so an audit in the pit is judged
against the office's last decision. Absent on the server means the baseline;
a failed read changes nothing. Ticking "Oil sample taken" fills the bottle's
number in the site's own form, DDMMYYYY-UNIT-CODE (`LUBE.sampleNo`, the
formula on their sample log), editable, carried as `lubeSampleNo` through
save, wire, reopen, team round, report and both office drawers.
`LUBE.sampleCode` resolves an older form's code (4E, 6C, 1.1) onto the matrix
code ONLY where that machine has it, and to nothing otherwise.

*The retired Apps Script backend* addresses a file by Drive id, not by path,
so the master cannot be read through it: the panels say "could not be read"
and saving stays off. It is retired; this is noted, not fixed.

Tests: `lubemaster.cjs` (both office pages against the real function: name
required, server, reload, the other page, two desks at once, a decision, a
grade approval, Excel out and back in with exactly the edited cells, sampling,
Russian), `lubesample.cjs` (the phone follows a decision, keeps it across a
restart, numbers a sample through every exit), `luberef.cjs` and
`lubestd.cjs` rewritten for the master and the grade board. `lube.cjs` and
`lubemtx.cjs` take the October figures (HM400 engine 500 h, was 250; 4AL 6 L,
was 7.8; TR60 15 compartments, was 10) — checked against the workbook's own
row before the tests were changed, not after.

**THE FOUR LUBE MASTER PANELS ARE TABLES, ONE LINE A ROW (build 516).** Asked
plainly: "fix the tables in lube master … make it table like, clean, it's all
too messy". The first version stacked two or three lines in a cell (approved
over alternative, "from form HM400-3MO" under the refill box, who traced a
manual page under its input), ran 12 columns past the panel so it scrolled
sideways, drew Needs decision as 58 cards, and gave the oils table text that
wrapped to three lines. Now every panel is a `table-layout:fixed` table with a
`colgroup`, one line a row, numbers right-aligned in tabular figures, and
anything that does not fit ends in an ellipsis with the full text in the
tooltip (the refill's source, the audited unit and date, who traced the page,
the approver). Lube master puts the model picker ABOVE the editor as a compact
grid, so the compartment table has the page's width; its header is grouped
(Capacity, L: System · Refill; Interval, h: Site · OEM); the grade picker is
its swatch (the native select lies over it, focus rings the swatch); flags sit
under the component name. Needs decision is a table grouped by model, the
options are swatch + source chips, the whole chip is the button. Oils splits
"used in" into Compartments and Models columns and keeps the volume as the row's
FIRST `td.num` (two suites read it there); every option still states its cold
rating in its own text (`lubestd.cjs`). Selectors and ids the suites use are
unchanged (`.lmx-mrow`, `.lmx-dec[data-lmxid]`, `.lmx-dnote`, `[data-lmxg]`,
`tr[data-lmxk]`, `tr[data-lmxgr]`, `#lmxSaveM` …). Dashboard only, one shared
file (`dashboard/lube-master.js`) for both office pages; nothing to deploy on
the VM.

**AND THE FLEET MATRIX AND THE SHOP POSTER, THE SAME WAY (build 517).** Asked
straight after: "fix the Fleet matrix and Shop materials tables too". Both are
drawn in each office page itself (`renderLubeMtx`, `renderLubePoster`), so the
change is made twice, identically; dashboard-next keeps its Detailed/Compact
switch (a recorded design difference). The matrix is `table-layout:fixed` with
a floor per column set from the column count (210 px + 138 px a compartment),
so a wide class scrolls inside its own box; the machine column is pinned while
the compartments scroll; every line in a cell is one line with an ellipsis and
the cell's tooltip carries the product, litres, hours and any finding (it
already did on dashboard-next); an absent compartment is blank rather than a
dot, its words kept for a screen reader; the class chips wrap instead of
running off the panel, and Export CSV sits beside the title. The poster takes
the matrix's own rule: a column where every machine on the sheet takes one
product names it ONCE, on a row of its own under the compartment names
(`tr.pprow`, so the swatches line up), and the cells carry the litres over the
hours in large type; a column with two products names each in its cell.
Nothing to deploy on the VM.

**AND RECOMMENDATIONS AND EXCEPTIONS (build 518).** "fix the Exceptions and
Recommendations tables too". Each of the five recommendation lists (told to
use it and nobody bought it; bought and recommended for nothing; summer vs
winter; the two matrices disagree; the supplier's caveats) was a stack of
bold-over-grey pairs (`.catrow`, now retired); each is a fixed-column table
(`table.grid.lctbl`) inside the same `details.cat` fold, one fact a column —
product, times named, where; model, compartment, summer, winter; model,
compartment, V3.1, audit — one line a row with the full text on hover, and
only the supplier's notes wrap, because they are prose. The two exception
lists keep their markup and paging; `#lgNoRef`/`#lgNoMach` are fixed-width,
one line a row, the full text on hover, so "Support equipment" or a long
model name no longer makes one row three times the next. Both office pages,
identically; dashboard-next keeps its column filters. Nothing to deploy on
the VM.

**AND PROGRAMME COVERAGE (build 519).** The scorecard's metric names (row
headers) sat lower than the bar and count beside them and did not carry the
row stripe, so a metric could not be followed across. `table.grid.scorecard`
is fixed-layout now (metric 26%, coverage the rest, result 170 px, source
150 px, gap 90 px) with every cell centred on the row's middle and the row
header striped and highlighted with its row. CSS only, both office pages;
nothing to deploy on the VM.

**AND THE MAINTENANCE ACTIONS REGISTER (build 520).** "fix the Maintenance
Actions tables too". The table ran 300 px past its panel at 1440 (the Status
cell carried the status word and two pills, the work order was off screen),
the component and finding were cut to a dozen letters while the owner and due
columns had room to spare, and on dashboard-next the status pills wrapped to a
second and third line so no two rows were the same height. Both pages:
`table.acttbl` is `table-layout:fixed` with a width per column whose content
has a known size (`AC_W` in `renderActions`, mirrored by `th.ac-<key>` in the
CSS — keep the two in step), the words columns share the rest, and the table
may not shrink below what those need (it scrolls inside its own box on a
narrow screen). Every cell is one line with an ellipsis; a row is 40 px. What
is still missing is warning-ink TEXT in this table, not a pill: a pill is one
unbreakable box, so in a one-line cell the ellipsis removed the whole pill
rather than cutting it. The Status cell names the FIRST missing item and "+n";
the chip's own title names them all (`needChips(…, 1)`, and dashboard-next's
`.stneed` second line is gone). The grade cell has the grade and stoppage
priority on its title, for the Russian names that do not fit. By machine:
`.wlr` cells clip, and the owner column is 168 px, so a long name ends in an
ellipsis instead of running under the due date. Selectors the suites read are
unchanged. Dashboard only; nothing to deploy on the VM.

**AND THE INSPECTION SCHEDULE (build 521).** "fix the Inspection Schedule
tables too". On the main page the action cell was `display:flex` — a table
cell taken out of its row — so "Defer inspection" ran past the panel on every
row and the buttons sat centred against text set at the top of a 49 px row; a
1C plan row's reason pushed the table to 1,616 px; the hours-a-day column
spent 184 px on "20*". Both pages: `table.ddtbl` is `table-layout:fixed` with
a `colgroup` written by `renderDueTab` (`DD_W`, per language — Russian dates
and day counts are longer — and with a 144 px action column on the 1C plan
tab, whose rows have Start and no Defer). One line a row, 40 px, compact
buttons in an ordinary cell; a cell the ellipsis cut gets its whole text as
its title, a cell that fits gets none; the long headers carry theirs. "Never
inspected" is warning-ink text here, as on the Actions register. The h/day
header may wrap to two lines; nothing else in the table does. Selectors the
suites read are unchanged. Dashboard only; nothing to deploy on the VM.

**AND PLAN VS ACTUAL (build 522).** "fix the Plan vs Actual tables too". The
main table on the main page wrapped every row onto two to six lines (the
service, and two status pills stacked), and on dashboard-next the service was
sliced off at its column's edge with no ellipsis, because the label sat in an
inline-flex span the ellipsis cannot reach. Both pages: `table.patbl` is
fixed with a colgroup from `renderPlanActualTab` (`PA_W`, per language), one
line a row, a cut cell's text on its title, headers on theirs; "Pre-PM check
due" is warning-ink text after the status pill rather than a second pill.
The fortnight grid on the MAIN page was 2,525 px in a 1,168 px panel —
every day as wide as its longest caption, which never wrapped. It is
`table.pawk`, fixed, fifteen equal day columns under a 64 px unit column:
pills may wrap to a second line, the order and the hours are one line each
with an ellipsis, and the pre-check sentence wraps inside its cell to at most
three lines with the whole of it on its title. dashboard-next's grid already
fitted by its own deliberate single-caption design and is untouched. Fits
without a sideways scroll at 1366 on both pages in English. Dashboard only;
nothing to deploy on the VM.

**AND DEFECTS RAISED (build 523).** "fix the Defects raised tables too". The
main page's register was 1,371 px in a 1,168 px panel with rows from 53 to
144 px, whatever height the longest sentence wanted; dashboard-next fitted
only by giving all eleven columns 102 px each and capping three of them at
three lines. Both pages: `table.cwtbl` is fixed with a colgroup from
`renderCmWoTab` (`CW_W`), 6 px side padding, 48 px rows. The short columns
(date, asset, number, type, priority, status, who) are one line with an
ellipsis and their text on the title where cut; 1C's four free-text columns
(system, defect type, description, cause) are at most two lines (`.cw2`),
always titled. 1C's values are still printed whole into the cell — the
ellipsis only hides their end on screen — so `tests/cmwo.cjs`'s rule that
this panel never reformats a field 1C owns still holds (priority is NOT cut
to its code). `.clamp3` and `.wrapcell` are retired with their last users.
The "{n} matching" line printed above the pager as well as in it; it stands
alone now only when there is no pager. Fits without a sideways scroll at
1366 on both pages. Dashboard only; nothing to deploy on the VM.

**A MODEL RULE STARTS ON ITS OWN DATE (build 524).** The TR60 audit rule in
`due.js` carries `since: '2026-10-04'`, and nothing read it: the ingester
applied the rule to every work order in the file, so TK156's 4,000 h service
of 13 September was made to owe a lubrication audit nobody had been asked to
do, and Plan vs Actual could score it missed (`tests/progchg.cjs` caught it
and had been red since build 512). `DUE.byModel` now returns `since`,
`gen_class_rounds.cjs` writes it into the round map, and
`round_interval(spec, cls, model, on)` takes the class's figure for an order
PLANNED before it; `resolve_cm_types` and `dedupe_within_visit` pass the plan
date. An order with no plan date is a future one and takes the rule; a rule
with no `since` applies to everything, as before. Run against the live file it
removed the audit from exactly 56 TR60 orders planned before 4 October and
changed nothing else. Live scheduling (the phone's due list, never-inspected,
coverage) asks about today and is unaffected.

The data fixes itself: the hourly job regenerates the round map from due.js
and re-ingests, so the first run after this is on the default branch writes
the corrected `work_orders.js` and `schedule_slim.json`. Nothing was
committed to `data/` by hand. `reresolve_rounds.py` also stopped dropping the
rest of `schedule_slim.json` when it rewrites it: it wrote `byUnit` alone,
which would have emptied every phone's 1C PM list (`rtwOpen`) until the next
hourly run. It now replaces `byUnit` and keeps the rest. No VM deploy.

**AND THE REPORTS TAB'S TABLES (build 525).** "fix the Reports tables too".
The reliability panel's two tables (by class; the machines with the most
failure downtime) were already one line a row, but every number sat
left-aligned in a column sized by its own table, so the MTBF of one table sat
under the downtime of the other and the digits never lined up; downtime was
"5917.8" beside an MTBF of "1 240". Both tables now share one colgroup
(`COLG` in `dashboard/reliability.js`, which injects its own `#relCss` so
both office pages carry the identical rule), numbers are right-aligned in
tabular figures, and downtime is grouped like MTBF on screen (`n1g`) — the
CSV keeps the plain number. The "+?" that marks downtime 1C does not have is
on a class row as well as a machine row now, in warning ink, with its meaning
on the title in the page's language. Dashboard only; nothing to deploy on the
VM.

**A ROUND PUT BACK AFTER IT WAS DELETED IS SHOWN AGAIN (build 526).** On
2026-10-04 a "dry run" sent to the old delete removed EX003's real General
Inspection of 30 Sep and TK148's real Magnetic Plug round of 30 Sep, and wrote
`.deleted.json` markers for both. The phone that took them (DRLDEJ) has since
deleted its own copies, there is no server backup, and bucket versioning is
unconfirmed. EX003 was restored on 2026-10-05 from a copy saved during the
investigation: the full record (8 findings) and the real overview photograph,
uploaded through the ordinary batch upload as DRLDEJ to
`INSP/EX003/2026-09-30/`. Its 32 finding photographs were not in the copy and
will read as missing. TK148 has no copy anywhere found so far.

Both office pages remember a deletion for good (`cm_dash_deleted`), on
purpose — a phone that missed the marker must not resurrect a round by
re-sending it — so restoring the files was not enough. A restored record now
carries `restoredAt` / `restoredBy` / `restoredWhy`, and `isDeleted()` lets a
record through only when `restoredAt` is LATER than the deletion's `at`. A
phone's own re-send has no stamp and stays hidden; a stamp older than the
deletion stays hidden too (`tests/restorewins.cjs`, both pages, fails against
the old code). The phones keep no tombstone list — `teamGone()` drops a round
once — but a full re-read re-delivers the marker, so the marker itself is
rewritten (admin `op:"rewrite"`, which backs the old one up under
`_meta/backup/`) to a document with no `key`, which `readRecords` ignores.
To restore another round the same way: upload the record with a `restoredAt`
later than the deletion, then neutralise its marker. No VM deploy.

A read-only console snippet that pulls a deleted round's record and any
cached photographs out of an office browser was given to the maintainer on
2026-10-05 (IndexedDB `cm_dash_idb` / `kv` / `cm_dash_drive`, Cache Storage
`cm-media-v1`); a desk hides a deleted round but keeps its own copy.

**AND DATA & SYNC (build 527).** "fix the Data & Sync tables too". Read off the
live folder: the attachment-status table printed one point name per missing
photograph — "CH.BUC, CH.BUC, CH.BUC, CH.BUC, HS.MP, …" for EX003's 32 — so the
cell never reached its second point; on the main page its Type column took
349 px and Points what was left, and on dashboard-next every column of both
tables was the same width, cutting the device table's "last round". Both
pages: `#syGapTbl` and `#syDevTbl` take `.sytbl` (fixed, a colgroup written
by `renderSync`, one line a row, a cut cell's text on its title) only while
they have rows, so an empty state is still one full-width cell. Points are
each named once with their count ("CH.BUC ×4 · HS.MP ×8"), the file names
still on the title. dashboard-next's per-row action buttons may wrap rather
than vanish under the ellipsis. The correction table keeps its multi-line
cells: a correction is read, not scanned. Dashboard only; nothing to deploy
on the VM.

**AND EQUIPMENT HISTORY (build 528).** The list view is one table per visit
(see "Equipment History has no column filter, on purpose"), and each one
sized its columns to its own content, so Grade, Defect and Action sat at a
different x in every visit down the page and a column could not be followed
from one round to the next. Every visit's table now carries the same
`colgroup` (`HCOLG` in `renderHistList`: Point 86, Component 190, Grade 128,
Direct cause 150, Photos 88 px; Defect, Action and Finding share the rest)
under `table.histtbl`, fixed layout, one line a row, the full text on hover.
The undercarriage wear table and the gallery view are unchanged. Both office
pages; dashboard only, nothing to deploy on the VM.

**AND WHAT WAS LEFT IN LUBRICATION, WHICH SHOWED IN RUSSIAN (build 529).**
The Lube master, Needs decision and Oils headings wrapped at any letter
(`overflow-wrap:anywhere`), so in Russian "Система" printed as "СИСТЕМ / А",
"Заправка" as "ЗАПРАВ / КА" and "Моделей" as "МОДЕЛ / ЕЙ"; on the shop poster
the workbook's own "Гидравлич.система" broke as "Гидравлич.си / стема" and
"Differential" as "DIFFERENTIA / L". A heading now wraps between words, after
an abbreviation's full stop (`lpoWbr`), or at a soft hyphen from ONE list in
`dashboard/lube-master.js` (`HY`, `CMLube.shy`, used by the three tables'
headings through `hd()` and by the poster on both pages) — "Compart-ments",
"Заправ-ка", "Dif-fer-en-tial". Only headings: tooltips, the CSV and the wall
chart keep the words whole. Column widths are set per language (`:lang(ru)`)
so every piece fits. In Lube master the "decide" / "OEM vs grade" flag sits
on the compartment's line, so every row is one height; in Needs decision a
compartment's answers stay on one line, the sources ending in an ellipsis with
the full list in the tooltip. `tests/lubehead.cjs` measures every heading
piece against its cell on both pages in both languages, the row heights, the
one-line answers and the poster's breaks, and fails 50-odd assertions on build
528.

**AND A REDRAW NO LONGER THROWS AWAY WHAT A DESK HAS TYPED.** Found running
the sweep for the above: `tests/lubemaster.cjs` failed about one run in three
on build 528 as well, at "a change lands on the server" — the save answered
"Nothing changed." with the typed 72 back at 70. Every lube-master panel is
drawn whole from the document, and the page redraws it by itself: the folder
refresh at boot, every three minutes (`AUTO_MS`) and on coming back to the
window re-reads the master, and `onApplied` redraws the tab. A capacity, a
grade, an approved product or a decision note typed and not yet saved went
back to the document's value in silence. `keepEdits` (lube-master.js) notes
every box whose value differs from what it was drawn with, draws, and puts
those values back on the same boxes, the one with the keyboard keeping it and
its caret; a product typed through "Other…" is re-added to its list. Discard,
"Back to the workbook" (`UI.drop`) and choosing another model still start
clean. `tests/lubehead.cjs` §5 types, redraws and reads back on both pages in
both languages (and fails with the keeping switched off); `lubemaster.cjs` then
passed eight runs out of eight. Dashboard only; nothing to deploy on the VM.

**AND THE OVERVIEW (build 530).** "Equipment requiring attention" stacked
three and four lines a row — the round, date and inspector under the defect,
the status under the action, the overdue/unassigned tag under the grade, long
inspector names wrapping. It is fixed columns now (`fleetColgroup`, `FLEET_W`,
`FLEET_W_RU` for the longer Russian headings), one line a row, the extra facts
riding on the same line in muted type and the whole text in each cell's
tooltip; the owner's initials are kept to a line's height so every row is one.
Two real defects went with it: the columns the 1500px rule hides (`.hide-m`,
Inspected and Findings) hid their headings but not their filter boxes, which
sat squeezed to "Fi" at the right edge — the filter cell carries `.hide-m` too,
the hidden column gets no `<col>`, and crossing 1500px redraws the table (a
`<col>` for a hidden column would push every width after it one column left);
and the count was said twice ("Showing the 10 highest-priority of 81
machines" and "Showing 10 of 81") — it is one line, `#fleetShown`, carrying
"View all", and on the full list the pager alone. On dashboard-next the Sync
cell said "Синхронизировано" cut with no tooltip; it has one and a Russian
width. Compliance on dashboard/ is one line a round (the interval beside the
name, the fraction beside the bar). On dashboard-next, where the panel is
405px, the six columns were an equal 67px each and the coverage bar ran into
its own fraction; they are sized now and each line ends in an ellipsis inside
its cell, keeping that page's tested "at most one line" worksheet contract.
`tests/ovtables.cjs` reads both tables on both pages in both languages, at 1366
and 1600, and fails 29 assertions on build 529. Dashboard only; nothing to
deploy on the VM.

**THE DATA SOURCES SHEET HAS NO TABLES; IT HAD ONE RAW BOX (build 532).**
Asked to clean its tables: it is three cards, not tables, on both office
pages. What was wrong in it was the Apps Script / server address field, a
`type="url"` input, which the sheet's shared input rule (`.sheet input[type=
text], …password, …date`) never named — so it was the one browser-default box
in the sheet, square and black-bordered beside its styled twin. `type=url` is
in the rule now on both pages. The two Reliability tables on Reports were
checked the same day and needed nothing: fixed shared columns since build 525,
one line a row, nothing cut at 1100–1920 in either language. Dashboard only;
nothing to deploy on the VM.

**A FACT ON A REPORT CARD IS NEVER ONE LETTER WIDE, AND NO TABLE RUNS OFF
THE PAGE (build 535).** Read off a real TK105 Magnetic Plug PDF: on a board
of four plug cards, 4CR's action, work order, owner, target date and status
ran down two and a half pages one letter to a line, and under the board the
line naming the plug nobody walked printed its own markup (`<span
class="alti">/ Также …</span>`). Both in `mobile/report-core.js`, so all
three surfaces had them:
- a card's facts (`.cel dl`) were a grid of `auto 1fr` with values allowed to
  break anywhere, so a value's narrowest is one character; in a quarter-width
  card in a bilingual report the label column grew to "RESPONSIBLE /
  ОТВЕТСТВЕННЫЙ" on one line and left the value 0 px. The label column is
  capped at `fit-content(42%)`, a label breaks between words, and on a board
  of three or four cards across (`.board.b3/.b4`, not `.wide`) the label sits
  above its value. The shared-facts band (`.common dl`) takes the same cap.
- `mpEvidence`'s "not inspected" line wrapped `T.I()` — already escaped HTML —
  in `esc()` again. It was the only such call in the engine.
- found by the scan written for the above: the findings table of the round
  and month (fleet) reports kept `planTag`'s owner/target/status sentence, a
  `div.code`, on one line, and pushed the table 160–490 px past the page edge
  — a cut-off column in the PDF. A `div.code` in a table cell wraps now, as it
  already did inside a card; inline `span.code` (ISO, WO, priority) keeps its
  nowrap.
`tests/rptoverflow.cjs` renders every round type (MP four/three/two across,
INSP, FC, TEMP, LUBE, RTW) and the unit, summary, round and month reports in
English, Russian and bilingual through the real engine, and fails on markup
printed as text, a fact under 48 px, text taller than eight times its width,
or anything past its card, its cell or the page — naming the element. On build
534 it fails the TK105 board and all six fleet renders. Not changed, though
seen: a narrow card's "Responsible" row repeats its own label inside the
sentence (`planTag`); that is wording, not overflow, and was not asked for.
Shared engine; nothing to deploy on the VM.

**AND THE LABEL IS SAID ONCE (build 536).** Asked for straight after: the
same TK105 cards printed "RESPONSIBLE / ОТВЕТСТВЕННЫЙ" and then a sentence
opening "Responsible: …· Target date: … · Status: …". Finding cards had already
moved to one fact a row; `cell()` kept `planTag`'s one-sentence form for every
other card (the magnetic plug board, Equipment History's older rounds). Every
card now prints owner, target date, operating status and the grade's reason
as rows of their own. `planTag` stays the sentence for the tables, where no
label sits above it. `tests/rptoverflow.cjs` §5 fails when a card's value
repeats its own label (it does on build 535). Shared engine; nothing to deploy
on the VM.

**LUBELINK IS THE ONE EDITOR OF THE LUBE MASTER; THE LUBRICATION TAB IS ITS
READ-ONLY VIEW (builds 537–538, PR #60).** LubeLink, the site's lubrication app
on Pechanka (`https://maintenance.vegadevelopment.com/lube/`, company network
only), keeps the same `_meta/lube/master.json` in step every minute
(`lube_cm_sync.py` on Pechanka, installed 2026-10-11). Two editors of one
document with no compare-and-swap is two desks racing on one field, so the
site chose a hand-over (2026-10-12): the Lubrication tab header carries a
primary "Open LubeLink ↗" button and one line saying the master is managed
there; in the four lube-master panels (Lube master, Needs decision, Oils,
Sampling) `lockEdits()` puts a bar on top ("Read-only here … Edit in LubeLink
↗"), disables every edit box, hides save / undo / revert / Excel import /
migrate / approve / reopen, and disables the decision options; `save()` itself
refuses with the same sentence. What only reads stays usable: model search and
fleet/all, choosing a model, the decision filter, the sampling unit and date,
printing, CSV and Excel export. Everything else on the tab (coverage, matrix,
recommendations, exceptions, posters) was read-only already. The phone is
untouched: it still reads the master and judges its audits against it.
`window.CM_LUBE_EDIT_HERE = true` turns editing back on (`handover()` in
`dashboard/lube-master.js`); the editor's own suites (`lubemaster`,
`lubehead`, `luberef`, `lubestd`, `lube-next`) set it, and
`tests/lubehandover.cjs` proves both sides on both pages in English and
Russian. Dashboard only; nothing to deploy on the VM.

**TWO FOLDERS OF ONE NAME ON GOOGLE, AND A LISTING THAT READ ONE OF THEM
(2026-10-23).** Read off the diagnostic traces: TK112's General Inspection of
19 Oct (phone DRGZCS, 26 files) stood at "13 of 26" on Google for four days
while the phone had logged it complete. Every file was on Drive. The Apps
Script's root is Pechanka's own folder (`CM_backup_Pechanka`) and Pechanka
writes into it: on 2026-10-20 01:32 it created a second `INSP/TK112` (and a
`2026-10-19` under it) beside the one the script made the day before — its
folders carry a Drive description equal to their name, the script's never do.
`getFoldersByName` returns same-named folders in no fixed order, so the
uploads that followed went half into each (record file and 13 photographs in
one, 13 photographs in the other), and `action=list` read the first folder
only. In `docs/google-upload.gs`: a write picks the OLDEST folder of a name
(`foldersNamed_`), so every later upload converges on one; a folder a request
just created gives way to an older one that appeared beside it, and is
trashed only if still empty (two of the script's own uploads arriving
together could make the same pair); `listFiles_` and the `_meta` readers read
every folder of a name (`folderPaths_`), and a read no longer creates a
folder. `tests/gsdupdir.cjs` builds the TK112 shape in a fake Drive that
returns the two in either order, and fails 11 assertions against the old
script. **This is the Apps Script and is not live until the maintainer
deploys a new version**; Pechanka creating folders the script already has is
Pechanka's to stop and is not in this repository. Folders already split stay
split on Drive (the reads now see both). Yandex has no folders (object keys)
and needs nothing.

**THE RELIABILITY PANEL SHOWS THE SITE'S FIGURES, NOT ITS OWN (2026-10-26,
build 539).** Decided by the site: "show the site figures". Reports →
"Reliability — MTBF, MTTR, availability" worked the three numbers out itself
from 1C's corrective work orders (`data/reliability.json`: calendar hours, P1
and P2 work orders as failures), and they disagreed with the reliability
site's official figures (1C Asset State, ISO 14224 episodes, standby = up,
MTBF = operating h ÷ failures, MTTR = P1 + P2 h ÷ failures). Two answers to
one question. `dashboard/reliability.js` now computes nothing: it reads
`/site_kpi.json` (same origin — PECHANKA serves both the site and
`/cm/dashboard/`), written by the site build right after its homepage
(`SITE_KPI_V1`, askpi-site kit `site_kpi_kit`, only when it equals the
homepage cards), and prints it as it stands: week availability / failures /
MTBF / MTTR as the homepage rounds them, week · month to date · year to date
for Primary and All, the Weekly report's fleets, data-as-of, and links to the
site and its Weekly report. A file that is missing, not JSON, or not marked
`SITE_KPI_V1` (Firebase and GitHub Pages have none; a host may answer with
its own page) gives ONE sentence saying where the figures are, and no
numbers — a number from somewhere else is what this replaced. The period /
class pickers are gone (the site's periods are its own); `relShow()` still
passes them and they are ignored. Nothing in either office page reads
`data/reliability.json` any more; the ingester still writes it
(`tests/relingest.py`). `tests/reliability.cjs` serves a made-up
`/site_kpi.json` to both pages and checks the figures, the 0-failure week,
the no-file / wrong-file / other-host cases, Russian and the CSV; against the
old panel it fails 52 assertions. Until the PECHANKA kit is installed the
office panel shows the sentence, not numbers.

**A READING ON THE WRONG SIDE OF "NEW" IS A QUESTION, NOT A PASS (build 542).**
EX002, 24 Oct 2026: both link heights read 180 mm, the office printed "-914 %"
and, under the table, "All N measured points inside limits". The ZX 1200's link
height in `docs/wear-limits.json` was 116 / 109 — the ZX 280's row. Hitachi's
page W155-03-07-001 (row A) gives 181 / 171; the row now carries `source`, which
`docs/build-wear-data.py` writes into `mobile/wear.js` as `doc`. 180 mm is 10 %
worn. The ZX 280 and ZX 330 still carry 116 / 109 and have not been checked
against a manual. Separately, `WEAR.outOfRange` (wear.js, the one rule, also used
by `implausible`) names a reading beyond "new" in the wrong direction, and
`WEAR.wear` answers null for it. Both office pages' `wearOf` mark it `odd` and
drop any percentage the record carried, and `ucBlock` names it ("outside the
reference — check the standard") and leaves it out of the "inside limits" count.
`report-core` marks it in `sane()`, counts it as a point to watch, and the verdict
and the register say so. On the phone the station chip is amber, and two team
paths that turned a null percentage into "0 %" with `Math.round(null)` now leave
it empty (`tests/ucodd.cjs`, which fails 38 assertions on build 541). No backend
change.

**THE SITE'S UNDERCARRIAGE SHEET, CONFIRMED (build 543).** The site sent its
reference sheet on 2026-10-26 and confirmed the figures. Now in
`docs/wear-limits.json`, each with a `source`:
- SD60 bushing: 98.5 / 92.5. It was 98 / 97.65, a 0.35 mm allowance that put
  almost every reading at the limit.
- SD90 link pitch (4 links 1271 / 1283, 1 link 317.8 / 320.8), link height
  (199 / 181), grouser (105 / 35) and track roller (300 / 246). The SD90 had no
  link or roller figures before, and its grouser was the SD32's 80 / 25.
- LiuGong 970E and 990F bushing: 87 / 82.9. There was no figure before.
- Still to settle: the SD90 bushing, carrier roller and idler are still the
  SD32's figures. The sheet repeats them, the SD90's bushings measure 114–116
  against that 79 mm "new", and they stay `borrowed` (no percentage). A row
  carrying `source` is never marked borrowed (`build-wear-data.py`).
- The LiuGong 990F has nine rollers a side (build 544): `ROLLERS` in
  `docs/build-wear-data.py` gives it its own count. Every model not listed
  keeps the default of eight. The walk, the map's groups and the reports all
  read `model.rollers`. `tests/wear.cjs` holds every figure, and
  `tests/ucmap.cjs` checks the nine on the phone.

**THE OFFICE SETS THE MEASUREMENT LIMITS (build 545, WEAR_LIMITS_V1).** Asked
for on 2026-10-26: undercarriage new / wear limit editable on the CM dashboard
(not LubeLink, which is for lubrication only), with the choice of applying a
change from a date or re-grading all history. `dashboard/wear-limits.js`
(`CMWearLimits`, loaded by both office pages) draws "Measurement limits —
undercarriage" at the foot of Data & Sync. Each change is held in ONE document,
`_meta/wear/limits.json` (`cm-wear-limits`), with a detail record under
`_meta/wear/log/` (`cm-wear-change`). A change records model, point, new, limit,
the date it applies FROM, who and why. "Re-grade all history" is the same change
dated `0000-01-01`. A change taken back is voided, not deleted. `WEAR.setLimits` /
`WEAR.limitFor` (`mobile/wear.js`, written by `build-wear-data.py`) apply it in
`refFor`. The latest change in force on the reading's date replaces the catalogue
figure, borrowed or not (`src: 'limit'`), and a unit's own baseline still sits on
top. The form shows how many readings each choice re-grades before saving. It
refuses a limit on the wrong side of new, equal figures, no source or no name.
Saving follows the lube master's write-then-read-back rule. The page is re-scored
only when the document's revision moves. The phone pulls it with the folder
(`wearLimitsPull`, every 15 min at most, kept as `cm_wear_limits`).
**`docs/google-upload.gs` changed** (`_meta/wear/` allowed, desk-gated like the
lube master, and `wearLimits:1` in the `GET /exec` health answer). It needs a
redeploy (F6) before a desk can save. Until then a save is refused by Google with
"Uploads into _meta/ are refused …", and nothing is lost. GET, TB tray and TEMP
limits are not in the panel yet (`tests/wearlimits.cjs`, `tests/gassafety.cjs`).

**AND A WARNING BETWEEN NEW AND THE LIMIT: FIXED SQC LIMITS (same PR).** Asked
straight after, as "SQC, like new limit then warning or critical"; fixed
limits chosen over statistical ones. A change may carry `w`, a warning in mm
strictly between new and the wear limit, and the wear limit is the critical
line. `WEAR.warnPct(ref)` states the warning as percent worn, and
`GRADE.fromWorn(pct, warnPct)` grades by it: at or past the limit Critical
(5), at or past the warning Severe (4), and the way to the warning split in
thirds — Normal, Incipient, Degraded. With no warning the fixed remaining-life
scale stands unchanged, so nothing moves until the office sets one. The band
("watch") starts at the warning instead of 80 %. `warnPct` travels beside
`wearPct`: on the phone's export, in `normalize.js`'s list, in both office
pages' `wearOf`, in `report.js`, and in report-core's two `fromWorn` calls.
`teamLife` returns `{pct, warn}`, which `GRADE.roundGrade` reads.

**AND GET, THE TRAY AND TEMPERATURE IN THE SAME PANEL (build 547).** Asked
for once the undercarriage panel was live. A "Round" choice above the model
picker: Undercarriage, Ground engaging tools, Dump body tray, Temperature.
Still ONE document (`_meta/wear/limits.json`). Each change carries a `kind`:
none or `uc` is the undercarriage, `get` is keyed on the TOOL (bucket / blade)
and point, `tb` on the tray model and ZONE, and `temp` on a temperature row
key with `warn` / `alarm` instead of `n` / `c`. Each engine reads only its own
kind: `WEAR.setLimits`, `GET.setLimits` (mobile/get.js), `BODY.setLimits`
(mobile/body-points.js) and `tempSetLimits` (mobile/temp-limits.js). The
phone's `wearLimApply` and the panel's `engines()` call all four. A build-546
phone ignores the new kinds: `temp` has no `n`/`c`, and a `get`/`tb` model
never matches an undercarriage model. GET and the tray work like the
undercarriage: from a date or re-grade all history, an optional warning, a
limit that must be thinner than new. A tray zone the table leaves ungraded
(the side skins, the front wall) is graded once the office states a figure,
and only from its date. `GET.refFor(…, at)`, `BODY.limitFor/wear/band(…, at)`
and `tempLimit(ctx, at)` take the reading's date. Every call site that has a
record passes `rec.date`; live capture passes none, which means the latest
change. The tray's warning goes out on the reading (`warnPct`) like the
undercarriage's. A temperature row's rows carry stable keys (4th element of
`TEMP_LIMITS`, names in `TEMP_LIMIT_NAMES`); never rename one. A temperature
grade is the inspector's, proposed at the reading, so a temperature change
applies from today and has no re-grade choice. Its preview counts how many
readings on record would have been proposed a different grade, and says
grades already given stay. No backend change (`tests/limitsall.cjs`).

**A CUT INDEX REPLY IS MORE TO COME (build 548, audit 26.10 C3).** Google's
`readIndex_` stops once the month files it has read pass `INDEX_SLIM_BYTES`
and says `truncated` with a `cursor`; it never says `pending`, which only the
records path sends. `histDrain` asked `pending` alone, so the first cut page of
a new phone's full read counted as the whole folder and `histTrueUp` stripped
the "from the system" stamp from every machine not on it, which are the most
recently inspected. `teamPull` now sets `teamPending = 1` when a reply is
`truncated` and carries no `pending`, so the drain asks again from the cursor;
a cut reply whose cursor never moves makes the drain return false, never true
up. Phone only, no backend change (`tests/draincut.cjs`, its own backend; fails
four assertions against build 547).

**THE GOOGLE INDEX IS NEVER WRITTEN WITHOUT ITS LOCK, AND A FILE IS WRITTEN
BEFORE THE OLD ONE IS TRASHED (`GAS_INDEX_SAFETY_V1`, audit 26.10 C1, C2, C6,
C10, N2).** In `docs/google-upload.gs`:
- `indexPut_` / `indexDrop_` run under `withIndexLock_`: a lock not free within
  20 s returns `busy`, where they used to carry on with `lock = null`, so two
  uploads at shift end each dropped the other's round from the index. An upload
  whose index write was refused reports `ok:false` (the file is on Drive), so
  the phone sends it again and the retry indexes it. A delete still stands; its
  reply says `indexed:false`.
- `shardRead_` throws on a month it cannot read, so nothing is written over it.
  It used to return an empty month, and the next upload wrote the month back
  with one round. The rebuild treats an unreadable month as empty only on a
  pass from the start, and otherwise names it (`unreadable`) and does not mark
  itself built.
- `shardWrite_` and `saveOne_` create the new file first and trash the old after,
  so a failed create leaves the old file. Readers take the newest live file of a
  name (`newestByName_`, and `readIndex_` reads each month once).
- `saveOne_` checks again after writing, Yandex's `toctou` rule: another
  device's file of the same name created before ours means ours moves to its
  `~DEV` name with a conflict marker; exactly one of the two yields (creation
  time, then id). Only our own old copies are trashed.
- `SCRIPT_VERSION` is in `op:ping` and `GET /exec`; `function.js` has its own in
  the ping. Change it with every change to the file.

**Not live until the maintainer redeploys the Apps Script (F6).** One edge is
left: if the network loses the reply after a refused index write, the phone's
`landedAnyway` can take the file for landed. The round is then on Drive but not
in the index until the next upload or a rebuild (N3, Pechanka's reconcile,
covers it). `tests/gsindex.cjs` runs the real script over an in-memory Drive and
fails 13 assertions against the previous version.

**AND WHAT THE DEEP SCAN OF 2026-10-27 FOUND IN IT (`GAS_SCAN_FIXES_V1`).** In
`docs/google-upload.gs`; the phone and desk half is the build 566 entry.
- **Deferrals:** the readers (`metaSince_`, `readRecords_`, and `function.js`'s,
  for agreement) hand on `cleared`, so the office's "Cancel the deferral"
  arrives as a cancel. Saving one moves the index clock (`saveOne_`), so an
  incremental pull delivers it instead of answering `upToDate` until some
  unrelated upload. An upload into `_meta/` is no device's copy: a second phone
  re-deferring a round another phone deferred was renamed
  `X.defer~DEV.json`, a name no reader looks for. Markers are not rounds
  (`isSidecar_`).
- **A month index that cannot be read is not read past.** `readIndex_` retries
  once, then stops `truncated` with the cursor on the last month it did read
  and names the month (`unreadable`). It used to skip the month, move the
  cursor over it and call the reply complete, and a phone's full read rebuilt
  its history without it.
- **Corrections and conflict decisions are written before the old marker is
  trashed** (`replaceFile_`), as `saveOne_` and `shardWrite_` already were; a
  failed create used to leave no marker (a void gone, a decision and its clash
  gone). The clock moves after the marker is on Drive, not before.
- **Deleting one device's rival copy takes that device's row out of the index**
  (`indexDropDev_`), or every phone went on showing the deleted copy.
`tests/gsscan.cjs` (over `tests/gsfake.cjs`, gsindex's Drive as a module) fails
15 assertions against `GAS_INDEX_SAFETY_V1`. **Not live until the maintainer
redeploys the Apps Script (F6).**

**TEXT THAT READS IN BOTH THEMES (build 551, audit 26.10 M4, M5, M6, D7).**
Measured on screen, not read off a class. Phone: `.posnav button.on` (the
plain position chips) also matches the undercarriage and tray chips and
filled the selected one with ink, so its number badge was light on light
(1.06:1); `.ucgroups`/`.ucmembers button.on` now set their own surface and
ink. White on the copper accent (the Saved count, the tab badge, LEFT/RIGHT,
`.tag`) takes `--accent-ink` (3.0:1 in dark before). The readiness badge
takes the grade ramp's ink, never a fixed white ("Ready with warning" was
2.2:1 in dark). Both office pages: their dark theme never redefines `--good`
and `--critical`, so text coloured with them was 3.4-3.7:1; every text rule
uses `--good-ink` / `--crit-ink` now, and fills keep the fill tokens.
`tests/uicontrast.cjs` measures each in both themes and fails seven
assertions against build 550.

**EVERY CONTROL ON THE PHONE'S SHORT SCREENS IS 44 PX (build 552, audit 26.10
M3).** Measured, not read off the CSS: the Due tab switch was 38 px, the
1C PM sheet's and RTW checklist's back chevron 15x26, RTW's evidence toggle
21, its photo and voice buttons 32, its release fields 38, its comment box 34
and the signature's Clear 14; Settings' backend rows 26; the Saved tab's
upload-details summary 18 and report-language select 42. All take `--tap`
(44 px; the release fields 48). The chevron keeps its glyph where it was and
gains the box. The Result / Date / Time row squeezed Result to "R" and ran
the Time box 23-45 px off the card at 360-390 px: Result has its own line and
the fields shrink with their row (`min-width:0`). `tests/phonetap.cjs` walks
the screens at 360 and 390 in English and Russian, names any control under
44 px and any running off the screen, and fails on build 551.

**THE OFFICE PAGES HOLD THEIR SHAPE FROM TAB TO TAB (builds 553–554, audit 26.10
D1, D2, D3).** Measured on both pages, English and Russian, 1366 and 1920.
The title moved between y 52 and 139 on dashboard/, because the shared filter
bar sat above it and is put away on some tabs. `showTab` now moves the bar,
its "more" row and the chips to sit after the active tab's `.pagehd`, which
dashboard-next already did. Find the bar by `#filterBar`, never as
`main > .controls`; six suites were changed to match. `.pagehd` is
top-aligned on both pages, so a tall control (LubeLink, Definitions) no
longer moves the title. In a strip of tiles every label has two lines of
room and no more, so the numbers start at one height (they were 13–34 px
apart). A label cut to two lines gets its full text as a title on hover. On
dashboard-next the tag beside the label had squeezed it to 42 px, so the
label now spans the tile and the tag sits at the end of the number's line
(CSS grid, `.hd` as `display:contents`; no markup change). `.grid12` rows
stretch, so cards in one row end together; on dashboard-next's Overview the
right-hand column (`.stackcol`) gives the last card what is left. Reports'
"Recent reports" card is a full row under the form (`.g12`), asked for
rather than a tall empty card beside it (build 554). `tests/dashlayout.cjs` measures all of it and fails 33
assertions on build 552.


**ONE GAP, ONE READ-ONLY LOOK, ONE GRADE (build 555, audit 26.10 D4, D5,
D6).**
- D4: the cards of dashboard-next's Overview are 16 px apart everywhere. The
  `.stackcol` column was 12 px inside, and had overlapped by 1 px before
  build 554.
- D5: a Lube master box disabled by the LubeLink hand-over
  (`lockEdits`) reads as text: no fill, no border, no dropdown arrow beside
  the grade swatch, and the full value on hover. Before, it was a white box
  that looked editable.
- D6: a grade is drawn ONE way on both office pages: `gradeTag(n)` — a round
  dot in the grade's colour and "n – Name", with coloured text only for a 5.
  It replaced filled `.pill`s (Failure Analysis, the action drawer, history
  heads, Data & Sync), the square-dot `.sevcell` (Actions register, history
  list) and the plain bold `.sevtxt` (Overview table, which keeps `.sevtxt`
  as a second class). The Grade mix legend, the Overview table's legend and
  dashboard-next's Severity mix buttons use the same round dot.
  Never write `<span class="pill ${SEV[n].c}">` again; call `gradeTag(n)`.
  `tests/dashlayout.cjs` fails 9 assertions on build 554.

**RESPONSIBLE AND TARGET DATE STACK ON A PHONE; THE GRADE MIX LEGEND STAYS IN
ITS COLUMNS (build 556, audit 26.10 M7).** On a grade of 3–5 the plan box put
"Responsible person / team" beside "Target date". The longer label wrapped, so
its box sat 15 px lower, and the default role ("Maintenance Superintendent") was
cut off in half a phone's width. Under 520 px the two fields stack at full width.
Wider, they line up at the bottom (`#gradeReq .row`). `tests/phonetap.cjs`
checks it at 360 and 390 px, in English and Russian. On dashboard/, each entry
of the Overview's Grade mix legend was a no-wrap button sized to its words, so
in Russian "3 – Ухудшенное 14" ran under its neighbour. Each entry now fills its
own column; the name (`.ln`) ends in an ellipsis and the button's title says it
in full. A wider tile was tried and dropped: it squeezed the seven headline
tiles until "БЕЗ ОТВЕТСТВЕННОГО" was cut. Also tried and dropped: sizing the
global filter selects to their own text (`field-sizing:content`). That put the
Russian bar on two rows at 1280–1366, so "All clas…" stays for now.

**ONE RULE PER COMPONENT FOR THE TABLE HEADER AND THE PILL (build 557, audit
26.10 D8).** `table.grid th` was stated three times on dashboard/ and four
on dashboard-next, and `.pill` three times on dashboard/ with radii of 999,
3 and 5 px, each layer overriding the one before. Each is now ONE rule
holding the values that won, placed where the last layer sat. Nothing on
screen changed, and that was measured, not assumed: the computed style of
every visible element on every tab, on both pages, in light and dark, English
and Russian, came out identical to build 556. The same comparison, with a
1 px radius change planted, reported 440 differences, so it can see a change.
Add to the one rule; never restate the selector further down.

**AN EMPTY FILTER SHOWS ITS OWN NAME (build 558).** Under 1500 px the global
filter dropdowns are capped at 100 px (92 px under 1330) so the search box
keeps its room, and "All classes", "All grades", "All statuses" and Russian
"За всё время" were cut to "All clas…". Asked for with a screenshot: with
nothing chosen, each dropdown's first option is now its own short label
(`f_type_s`, `f_class_s`, `f_grade_s`, `f_period`, `f_status_s`: Type, Class,
Grade, Period, Status), on both office pages. A choice still shows itself. The
`f_all*` words are no longer used by either page. `tests/truncate.cjs` measures
each empty dropdown against the width its chosen option needs alone (a select
is as wide as its WIDEST option, so an uncapped clone measures the wrong
thing). `tests/dashlayout.cjs` checks that the first option equals the label.

**MEDIUM AUDIT ITEMS, BATCH A (build 559, audit 26.10 M3 M5 M7 M9 M12 M14 M16
M17).** Both office pages. M5: a pager already says "N matching · showing
a–b", so the line under it no longer repeats the count (Actions, Failure →
Affected equipment, Wear, Inspection Schedule's "Showing 25 of 54"); it keeps
the count only where there is no pager, and a pager inside a `.shown` line
spans the line (`.shown>.pager`). M7: the Actions progress strip had an
inline `margin:2px 0 16px` that cancelled the card's 20 px side margin. M12:
`#trendChart` was exempted from the card's side margin, so the bars ran to the
border. M14: `#wlPanel` is a `.section` card; `wear-limits.js` uses
`--good-ink` and the page's `--accent`, not a blue fallback. M16: `.fld.chk`
puts a tick box beside its label in sentence case. M3: only the sticky filter
bar (`#filterBar`, `#fMoreRow`) runs edge to edge; the Equipment History
picker keeps the page column. M17: "Edit in LubeLink" in the lock bar is a
plain button; "Open LubeLink" in the header stays the one primary. M9
(dashboard-next): the source chip ends in an ellipsis and Data sources stays on
one line. `tests/dashlayout.cjs` checks each, and fails 58 assertions on build
558.

**MEDIUM AUDIT ITEMS, BATCH B (build 560, audit 26.10 M1 M2 M4 M6 M13 M15).**
Both office pages. M1: Failure Analysis's second row of cards is 7/5 like its
first (it was 6/6, so the column edge jumped 96 px). M2: a card inside a
`.grid12` kept its own 16 px bottom margin on top of the grid's 16 px gap, so
rows were 32 px apart; the grid now takes the margin (`.grid12>.section,
.grid12>.stackcol{margin-bottom:0}`, `.grid12{margin-bottom:16px}`). The 60 px on
Data & Sync is the collapsed Admin diagnostics row, not a gap. M4: Equipment
History's title sat outside `.secthd` and took the browser's 21 px heading;
`.hhd h2` is the 15 px card title. M13: the P–F empty state sits inside the card
padding. M15: the Inspection Schedule's views have their own row, and under them
one toolbar: Unit search, Round, then Export at the far end (`.ddbreak`). M6
(dashboard-next): `#actProgressPanel` is the mock-up's one number, so the state
bar under it no longer repeats "N of M closed out". NOT changed, on purpose: M8
(dashboard-next's 44 px column-filter boxes). They were set to 44 px as a
deliberate touch-target decision (see the comment above `table.grid th.cwfh`);
the maintainer confirmed on 2026-10-27 that they stay at 44 px. Do not shrink
them.
`tests/dashlayout.cjs` checks the rest and fails 44 assertions on build 559.

**THE PHONE'S MEDIUM AUDIT ITEMS, BATCH A (build 561, audit 26.10 F11 F15 F16
F18 F19 F20).** F11: nothing a person reads is under 11 px (the Due badge's
label was 8.6 px, the tab badge, tab labels at 360 px, the RTW badge, the 1C PM
info labels, `.tag`, the round badge and the RTW evidence line 10–10.5 px). The
tray's station codes on the SVG drawing are exempt. F15: on the Saved list,
Delete is the same plain 44 px button as Report and Edit, in `--crit-ink`, with
no box of its own. F16: the stale-data line on Due (`#dueStrayNote.warn`) is a
warning-tinted notice in `--warn-ink`, regular weight, two lines with the rest a
tap away, and its whole text is its title. The class stays `warn` for every test
that reads it. Grade-5 red is not for it. F18: the header pill says the state
(`net_off_short`, `TERMS.offline`: "Offline" / "Нет связи") for both no-network
states, and its title says the sentence. F19: at 430 px and under, in Russian,
the RTW item's status badge sits under the title. F20: the RTW item number and
the badges use `--ink-2` / the grade inks, Settings' active destination uses
`--ink-2`, and a selected grade card's number is a ring, not a 28 % white fill.
`tests/phonepolish.cjs` checks each at 360 and 390 px, in English and Russian,
light and dark, and fails 48 assertions on build 560. Its colour reader handles
`color(srgb …)`, which is what a `color-mix()` background resolves to. Without
that, text on a tinted box was measured against the page behind it and passed.

**THE PHONE'S MEDIUM AUDIT ITEMS, BATCH B (build 562, audit 26.10 F9 F10 F12
F14 F17).** F9: back and forward in `.stepnav` are one pair. They stretch to the
same height when a label wraps, and are 52 px. F10: the measured millimetres on
the undercarriage sheet (`.mrow` input) are 48 px tall, 22 px tabular figures.
The tray keeps the ordinary field (`body:not(.tbreading)`). In reading mode the
tray drawing and its sheet share a 412x915 screen with nothing to spare: 4 px
more put the drawing off the top (`tests/tray.cjs`), and taking the room from
the drawing put its side zones under 44 px. F12: there are two selected states. Choosing one of several is the
accent fill with `--accent-ink`: the position chips (were black), "Tap the
machine / Work down a list" (was a tint) and the 1C PM / CM / RTW switch (was a
raised white button). Switching a filter on is the accent tint with an accent
border: `.chips` (was amber). Colour that means something stays as it is:
grades, RTW marks, overdue filters. F14: overlays use the app's 12 px gutter
(was 14). The undercarriage maps still break out of the card for their tap
size, but only to the card's padding (`--cpad`), not over its coloured rail.
F17: a `div.fld` label ("Condition grade") wears the field-label style, as
`label.fld` does. It was plain 16 px text. Settings' labels carry examples, so
they are sentence case, and two fields in a Settings row line up at the
bottom. `tests/phonepolish.cjs` checks these too and fails 28 more assertions
on build 561.

**LOW AUDIT ITEMS ON BOTH OFFICE PAGES (build 563, audit 26.10 L1-L6).** L1:
`button,input,select,textarea{font-family:inherit}`, so no control falls back to
the browser's Arial. L2: a plain link (`a:not([class])`) is the accent, not the
browser's blue. L3: dashboard/ loads IBM Plex Mono, and every monospace stack on
it starts with it. dashboard-next already did this, so a number on either page
is set in the same face, not whatever the OS has. L4: a menu label may take two
lines rather than be cut ("Maintenance A…"), and the status under the title
stops at two. L5: the Inspection Schedule's Due column is left-aligned like
Last done, in tabular figures. L6: `.minibtn` has 7 px corners, not a 99 px
pill. Changed in its one rule, per D8. `tests/dashlayout.cjs` checks each and
fails 38 assertions on build 562.

**THE PHONE'S LOW AUDIT ITEMS (build 564, audit 26.10 F22-F25).** F22: in dark,
the white-plated machine photograph under the undercarriage map
(`#posnav .um-photo`) is dimmed to 82 %. Only on the capture screen; the report
draws its own copy. F23: a step is focused when it opens (`goStep`), and that
drew the browser's focus frame round the whole step after keyboard use.
`section.view:focus{outline:none}`; controls keep their rings. F24: the 1C PM
list and the sheet it opens say a date one way, `pmLongDate()` ("Sun 18 Oct
2026"). The sheet said "18.10". F25, scoped: white text on the red and green
fills (Delete in a dialog, the missed-round tab badge, the recording mic, the
overdue filter, the undercarriage group counts) takes `--g5-ink` / `--g1-ink`,
which read in both themes. The broader token clean-up the audit lists (52 hex
literals, the round tint table written three times) is not done; it changes
nothing on screen. `tests/phonepolish.cjs` checks F22-F25 and fails 24 more
assertions on build 563. Its F23 check presses a key first, because Chromium
draws a focus ring only after keyboard use; without that it passed on the old
code.

**THE NUMBERS ON THE UNDERCARRIAGE AND GET MAPS ARE 44 PX, AND THE NEAREST ONE
TAKES THE TAP (build 565, audit 26.10 F21, F13).** The numbered map
(`WEAR.mapPhoto`) gave each number a hit circle of radius 28 in a 460-wide
viewBox, sized on a 412 px phone: 40 px on a 360 one, 35 on a 320. It is 36
now, 44 px at 320. Neighbours can sit 28 units apart (`spread`), so hit
circles overlap, and in an overlap the number drawn LAST got the tap: at 320 px
a tap 17 px from number 9 picked 10. `wireNums` now gives a click to the number
whose centre is nearest the finger; Enter on a focused number, and a click with
no position, keep their own. `tests/puckhit.cjs` measures every hit area at
320, 360 and 390 on a UC and a GET round and taps between the closest pair; it
fails all 12 on build 564. F21's other rows (the upload summary, Settings rows,
the report-language select) were done in build 552. F13: the Due switch has
been 44 px since 552; its 7 px button corners sit in a 10 px frame with 4 px
padding, which is the right nested radius, so it is left as it is.

**WHAT THE DEEP SCAN OF 2026-10-27 FOUND ON THE PHONE AND THE DESKS (build 566).**
A five-dimension scan of the Google path, each finding checked by a second
agent trying to refute it. Three are fixed in the pages; the rest are in
`docs/google-upload.gs` (next entry).
- **A listing's `updated` is epoch milliseconds, and `Date.parse` of a number
  is NaN.** `landedAnyway` (the lost-reply recovery) and `serverListedAsCurrent`
  both meant to refuse a same-name, same-length file written BEFORE this send,
  and both skipped the check on every real listing (Google sends a number, and
  Yandex did too). An edited round whose sidecar POST failed in the pit was
  taken as landed on last week's copy, marked sent, and read back as Confirmed,
  with the edit never on Drive. `listedAt()` reads a number, a numeric string or
  a date. `tests/upload-recovery-edge.cjs` had only ever fed ISO strings; it now
  carries the epoch-ms shape and a direct `landedAnyway` case (§5).
- **"Cancel the deferral" took the machine OFF every list.** The office writes
  `{until:null, why:"", cleared:1}`; both backends pass on only
  u/t/until/why/whyKey/by/at, so every other reader stored "put off, no end
  date" ('off'). No real deferral has no date and no reason (the office and
  the phone refuse one without a reason), so `deferCleared()` (phone
  `teamDefer`) and both desks' `setDeferrals` read that shape as a cancellation,
  newer-wins as before. Works before the script is redeployed
  (`tests/defercancel.cjs`).
- **A closed Android app was never woken any more.** Periodic Background Sync
  (`cm-upkeep`) was registered at the END of `pushSetupNow`, after the step that
  returns `nobackend` when the backend has no VAPID key, and Google never has
  one. `upkeepRegister()` now runs first, on its own (`tests/upkeepreg.cjs`).
  The push half is gone for good: nothing sends Web Push since the VM was
  deleted, so the "the app is CLOSED" row of the update table above describes
  a mechanism that no longer runs. Android's periodic wake is what is left.
Each new test fails on build 565 (11 assertions between them).
**ONLY A MONTH SHARD IS A SHARD (`GAS_SCAN_FIXES_V2`, 2026-10-27).** Read
off the live `/exec` minutes after V1 was deployed: `action=index` answered 0
rows, `truncated`, `unreadable:"at.json"`. Pechanka mirrors the Yandex bucket
into the Drive folder, and Yandex keeps its index clock as `_meta/index/at.json`
(no `records`). `readIndex_` took every `.json` in `_meta/index` as a month;
before V1 an unreadable one was skipped, and V1's "never read past an
unreadable month" stopped every reply on it. Phones on build 566 refused the
cut reply (`draincut`), so no history was lost, but none arrived either.
`readIndex_` now reads only names `shardOf_` can produce (`SHARD_NAME_`,
`YYYY-MM.json` / `undated.json`). `tests/gsscan.cjs` §4b plants `at.json` and
fails on V1. **Not live until the Apps Script is redeployed.** Trashing
`_meta/index/at.json` on Drive cures the live folder at once.

**THE OFFICE PAGES WEAR THE SITE'S MENU, BAND AND FOOTER ON THE SITE ONLY
(build 570, CM_SITE_STD_V1).** Rickie 02.11, after the mock-up: "Proceed".
When an office page is served from the site, under `/cm/`, a script at the end
of both pages loads `/site/std.js` and `/site/std.css` (SITE_STD_V1, the site
kit on PECHANKA, not in this repository) and calls `SiteStd.init({page:"cm"})`:
the site's nine-button menu on top, the navy title band, the site footer. The
page keeps its own side menu (moved under the site menu, `--std-top`), its
search and its source chip and Data sources button (moved into the band). Its
EN/RU buttons move into the band and follow the site's one language setting,
`askpi_lang` (the page's `cm_dash_lang` follows it); its theme button gives way
to the band's Light / Auto / Dark. Anywhere else (Firebase, GitHub Pages, every
test server) the path does not start with `/cm/`, nothing is requested and the
page is exactly as before; if std.js does not load, nothing runs.
`tests/sitestd.cjs` serves the pages under `/cm/` with a stand-in std.js and
fails 8 assertions on build 569. Still to do: tables that scroll sideways
inside the page (the site rule is none, anywhere) become cards on a phone.

**NO TABLE SCROLLS SIDEWAYS INSIDE THE PAGE; ONE THAT DOES NOT FIT BECOMES
CARDS (build 571, CM_CARDS_V1).** The site rule (SITE_STD_V1 9.1, Rickie 28.10:
"no horizontal bar, anywhere") reached the office pages: 40-50 inner sideways
scroll bars per page at 390 px, and the schedule, Plan vs Actual, action
register and Defects raised tables at 1280. `cmCardify()` (end of both pages)
runs after every redraw (a childList observer on `main`; it only sets
attributes and classes, so it never wakes itself), on resize, and when `main`
changes width (a ResizeObserver: the page's own scroll bar appearing narrows
every box without a redraw). For each visible `main table.grid` it labels
every cell with its column's header text (`data-label`; a full-width cell is
`nolab`), then: if the table and its box fit, nothing; on a desk (over 900 px)
a table a little too wide is FITTED first — fixed `<col>` widths shrink in
proportion, a column holding a button keeps its width (a button is never cut),
every words column keeps 120 px; a table whose widths sit on its header cells
shrinks them together by at most 20 % — and only what still does not fit, or
anything on a phone, becomes cards (`table.ascards`: one bordered card per row,
each value under its column's name, the header and filter row hidden). A desk
table therefore stays a table at 1280 in both languages. Also: a segment row
wraps inside its card, `header.app .lang` may not be squeezed, a long host name
in a hint wraps, the side menu is a swipe strip on a phone. Not done: on a card
table the column filters and the sort live in the hidden header — the global
search still works. `tests/cards.cjs` (both pages, EN/RU, 1440/1280/390) fails
15 assertions on build 570.

**AND A CARD TABLE KEEPS ITS COLUMN FILTERS (build 572, CM_CARDS_V2).** In card mode the header row is
hidden, and build 571 hid the filter row with it, so the Lubrication matrix at 1440 (all classes, too wide)
lost the per-column boxes (`tests/lubemtx.cjs` timed out clicking one). The filter row now stays, as a row of
named boxes above the cards (`tr:has(th.cwfh)`, each box under its column's name from `data-label`). It is
matched by selector, not by a class cmCardify adds, because a redraw replaces the rows while the table keeps
`ascards`: a class-only rule hid the new filter row for one frame, and the focus restore landed on a hidden box.
The sort still lives in the hidden header.


**ONE TEMPLATE ON EVERY TAB, AND THE SITE'S FILTER BAR UNDER /cm/ (build 573, CM_TPL_V1 + CM_SITEFB_V1).**
Rickie 03.11 09:05 site: "Its messy. Every tabs is different"; mock-up approved 09:37. Measured first, per
component per tab: titles, card headings, tile labels and table headers already agreed; what differed was the
header (a purpose line on some tabs, a button mid-header on others), where Definitions sat (page header on some
tabs, inside a card on Actions, Schedule and Wear), six control heights (32-40 px), each table's own cell
padding (rows 40-122 px), Lubrication's underlined sub-tabs against the filled switch everywhere else, and plain
counts coloured like warnings. `#cmTplCss` / `#cmTplJs` (both office pages, identical): title · (i) tip with the
tab's purpose sentence (the hidden `.pgsub[data-i18n]` stays the source, so the language switch and every test
reading it keep working; data lines such as `#kpiInsp`, `#cwSub`, `#paAsOf` stay lines) · `.cmHdR` at the right
end with the tab's own actions and its one Definitions; desk controls 32 px (the phone keeps 44); 8 px above and
below every table cell (checkbox, button and empty-state cells, the fortnight grid, card tables and the Overview
compliance bars #covTbl keep their own); `.subtabs` drawn as the segmented switch; `.kpi.info` neutral (a tile coloured by its own id keeps it).
`#lubeHoNote` stays a visible line on purpose: it is the hand-over instruction (LubeLink is the editor). Phone:
the global search box holds its 44 px field. Under /cm/ only, `cmSiteFb()` turns the page's filter bar into the
site's (Scope with /site/dims.json, Period, Group/Class, Asset range/Category, Manufacturer, Model, More, search,
link, count) on ONE line that wraps only when it must; the page's own selects live in More with their ids, so
every filter, drill and report works as before (`window.cmUnitOK` in `filtered()`). `tests/cmtpl.cjs` (fails
7 checks a page on build 572), `tests/sitefb.cjs` (needs `tests/site_std_copy/`, a copy of the site kit's
std.js/std.css v1.7 - refresh it when the site kit changes). Live numbers: askpi-site cm_audit_kit (CM_AUDIT_V1): on build
572, 03.11 10:04 site, every tab of both pages was 0 on every pass mark except 3 English-in-RU and 1 Russian-in-EN, fixed here:
the 1C type name in the Plan vs Actual definition is now a RU / EN pair, GET in Russian prose is "коронки и ножи", the Russian
edit hint names the keys in Russian, and the report language option "Русский" carries lang="ru" data-1c as "English" already did.

**THE OFFICE PAGES TAKE WORK ORDER MANAGER'S LAYOUT UNDER /cm/ (builds 592–593, CM_WOMLOOK_V1, Rickie 05.11 21:10 "look more of WO
Manager or Action Tracker", mock-up "Go" 22:31).** Measured against both: the navy band started right of the side menu, a strip
with a second search box, "392 new from Drive" and v591 sat between the band and the page, the filter bar was a card inside the
page under a 24 px page title, the KPI tiles cut their labels and lines ("OPEN MAINTENANCE…", "stop or repair…"), card titles
had a copper bar and the menu counts were red / amber pills. `<style id="cmWomLook">` + `cmWomLookJs` at the end of both pages
(identical), desk widths only (821 px up; the phone is unchanged): the band runs the full width and the side menu (232 px from
1101 px) sits under it (`--cmRailTop`, kept on the band's bottom by scroll / resize / ResizeObserver) with a navy title block
(the page's own `.t1` / `#sub`); `header.app` is put away: its search (`.gsearch`, the jump search) is MOVED into the filter
bar in front of `#fQ`, which is visually hidden and gets the same text (`input` mirrored both ways), so one box jumps AND
narrows; `#dashVer` and `#syncFlash` move into the footer. Below 821 px everything moves back. The filter bar host is the
section's first row (`order:-1`), full width, pinned (`position:sticky`); the "Scope" label and the bar's count are hidden
and the count is shown on the tab heading (`.cmwCount`, a copy of `#cmFbN`; hidden on the 1C tabs as the count is). Tab
heading 17 px; `#kpiInsp` hidden (the band chip says the same). KPI tiles are cards (12 px corners, no top bar), labels and
lines not clamped, the Overview's 8 four a row (eight from 1700 px). Card titles plain, `.nb.warn` grey (red stays for late
work). Defects raised: Raised, Asset and Defect no columns 100 / 72 / 100 px and marked `data-keep`, which the desk fit in
`cmCardify` now treats like a button column (never shrunk): with the 232 px menu the fit shrank them 14 % and cut the date. A
strip of six cards (dashboard-next's Overview) is two rows of three (six from 1700 px), so the tag beside a number
("all owners", "no owner") is never cut. Tests: new
`tests/cmwomlook.cjs` (both pages, EN / RU, 1440 / 1920 / 390); `tests/sitestd.cjs` now expects the menu under the band,
`tests/cmfluid.cjs` measures the cards without the full-width bar row. A desk-to-phone resize leaves 4 px of sideways scroll
on build 591 too; not changed here.


**DASHBOARD-NEXT TAKES THE MOCK-UP'S LOOK TOO (build 594, CM_NEXTLOOK_V1, Rickie 06.11 10:00 "your mock up is not the same as the
actual").** The site's Condition monitoring button opens `/cm/dashboard-next/`; the CM_WOMLOOK_V1 mock-up was drawn on `dashboard/`.
`<style id="cmNextLook">` (dashboard-next only, under /cm/, 821 px up): the side menu shows its icons, the KPI strip is three cards a
row at every desk width with a 30 px number and no tag beside it, the trend key shows its colour swatches (`#trendKey i` had no
style outside `.secthd`, so the key was words with no colours), the severity mix is a compact ruled list, and Defects raised shows
one card per person (`cw_k_tap`) beside the total. `cwWidths` keeps 400 px for the description (was 520) and, past every column's
maximum, gives a wide screen's rest to equipment type, system component, defect type and cause, the description stopping at
~700 px; `fleetColgroup` widens Inspected, Owner and Required action 1.6x from 1700 px. dashboard-next keeps its own features
(Generate report, Monthly / Weekly, Severity mix, Columns).


**PERIOD BY WEEK (build 603, CM_WEEK_V1, Rickie 08.11 11:19 "lets do it, implement to all", mock-up approved).** dashboard-next's
Period list (`#fRange`) has `week`: Monday to Sunday, site days (`DUE.today()`), ISO numbers as the Weekly report (W42 = 12-18.10).
`#fWeek` holds the chosen week (`2026-W44`, `wk=` in the address; empty = this week, which ends today); `cmWeek()` is the one rule
and `periodRange()` / `periodLabel()` read it, so every count follows as for Custom. A stepper `#cmWk` (‹ W44 ›) sits beside the
Period control (the site bar's picker under /cm/, the select elsewhere) with the last 12 weeks and a year / week box; choosing any
other period clears the week. The site's other pages get the same through askpi-site `week_per_kit` (WEEK_PER_V1, `/wkper_v1.js`).
The retired classic `dashboard/` keeps its day-count periods. `tests/cmweek.cjs`.
**DEFECTS RAISED SHOWS 1C'S DESCRIPTION AND CAUSE IN ENGLISH ON THE ENGLISH PAGE (build 610, TR_WO_V1, Rickie 11.11 08:22
"the defect raised came from work order manager").** The texts are the same WO.xlsx cells the Work Order Manager shows;
PECHANKA's site translation library (askpi-site `tr_wo_kit`: approved phrases, glossary, offline engine) writes their English
to `/tr/wo_en.json` every 15 min, and both office pages read that list (`cwEnLoad` / `cwEn` / `cwShow`, beside `cwColVal`). This
app translates nothing itself. Only when served by PECHANKA (`/cm/...`); anywhere else the list is never asked for and the
panel is exactly as before. On the English page Description and Cause show the English, 1C's Russian on the cell's title; a
text with no English yet stays Russian, never blank. Sort and the column filter read what the cell shows (`cwColVal`); the
search box and the filter bar find a row by the English AND the Russian. The data, the CSV, the counts and the Russian page keep
1C's own text. `tests/cwen.cjs` (both pages; fails 10 on build 609).

**FIR IN THE PHONE APP (build 611, CM_FIR_V1, Rickie 11.11 "1C defect, create FIR, create RCA").** The inspection type
list ends with "FIR · Failure investigation (FIR)". It is not a round (not in `TYPE_ORDER`, `TYPE_META.FIR.fir`):
choosing it opens `#firOv` and the list goes back to the round type it had. The sheet asks for the 1C defect first —
`SCHED.firDefects`, written into `data/schedule_slim.json` by `build_fir_defects()` (ingest: every defect of the last
60 days, the CM team's and everyone else's, one row per DD number, P1/P2 first; keys d/u/s/p/r/x). A DD number typed
by hand that is not in the list yet is accepted with its unit. Then up to `FIR_MAX` (6) photographs with a caption
each, a note and a name. Save writes a record of type FIR (`firDefect`, `firSystem`, `firPriority`, `firNote` in the
record and the sidecar) through the same Save tail as RTW; each photograph is its own position `F1`, `F2` … given once
(`firNextKey`), so removing one never renames the others; files are `<unit>_F<n>_<date>_FIR.jpg`. One FIR per machine
per day per phone (the sidecar is `<unit>_<date>_FIR.json`): a second is refused with the reason. Edit in Saved reopens
the FIR sheet (the defect is fixed); the phone's report button is hidden for FIR — the FIR document is made on the
office FIR page (Pechanka `/rca/`, askpi-site `fir_rca_kit`), whose importer takes the photographs straight into the
FIR of that defect. The 1C PM sheet shows "Start FIR" on a defect work order. FIR is kept off every programme and grade
count like RTW (phone history, both dashboards). `tests/firround.cjs`, `tests/firdefects.py`.

**ONE MACHINE, ONE INSPECTION TYPE, A DATE RANGE (build 612, CM_UREP_V1, Rickie 11.11 "generate report for 1 equipment
for one type of inspection on date range").** Reports → "Equipment — one machine + trend" has Inspection type (All
types, or the types that machine has) and From / To under the machine picker, on both office pages (`#rUnitFilt`,
`rUnitFiltSync`, `rTargetFull`). The choice travels in the target as `UNIT|TYPE|FROM|TO` (`dashboard/report.js`
`unitTarget` / `unitTargetJoin` / `unitTargetLabel`; both dates included, an empty part means "any"), so the preview,
the estimate, the photo fetch, the PDF, its file name and "Make again" all read the same records. A plain `UNIT`
(Equipment History's own report button, an older recent report) is the whole history, unchanged. The document says
what it covers under its masthead (`ctx.unitScope`, "Report covers: Magnetic Plug · 01.10.2026 – 31.10.2026",
`r_u_covers`) and, when a type is chosen, does not list the other types as never inspected (`ctx.unitScopeType`). No
match is said in the preview and Generate makes no PDF (`r_u_none`). Shared engine change in `report-core.js`; the
phone never sets either field. `tests/unitrange.cjs`.

**A RECORD IS WRITTEN WITH BYTES THE PAGE HOLDS, NEVER WITH THE STORE'S OWN POINTER (build 613, CM_OWNBYTES_V1).**
"Not saved — Error preparing Blob/File data to be stored in object store": TK154 on 12.11 (DCMT4U), TK158 on 06.11
(DRGZCS), and every `writeback-fail` / `confirm-writeback-fail` in the iPhone traces. A Blob read out of IndexedDB is a
pointer to a file the store owns; WebKit deletes that file when the record is rewritten and refuses to put such a
pointer back. Edit was fixed on 04.10 (`openEdit`); three doors still handed the store its own pointers: the draft
restored by `offerDraft` after the app reloads itself for an update (nearly daily builds), the upload bookkeeping that
reads a round and writes it back, and any future writer. `dbPut` now runs `detachRec` first: every Blob in the record
that the page did not make from bytes (`OWN_BLOBS`, marked by `ownMark` in `ownBytes`, `attWrap`, `reArmForSave`,
`recoverKept`, `signBlob`, `blobFromB64`) is read and replaced by a copy in memory; the page's own copies pass free,
so an autosave reads nothing. `offerDraft` detaches the restored draft at once. A file that cannot be read is logged
(`db-detach-left`) and the put is still tried. `save-write-fail` now carries `kept` (photographs unreadable at Save).
`dbPutRaw` is the bare write. `tests/ownstore.cjs` makes every store read a pointer and has `put` refuse one, as WebKit
does; it fails 6 assertions on build 612.

**THE SWEEP OF 12.11.2026 (build 614, CM_SWEEP614_V1).** Full sweep on 613 (9 red), three code reviews, the 36 real
reports of 10-12.11 read as an editor. `tests/sweep614.cjs` holds the new rules.
- **Wear scale (site decision 12.11): above 80 % worn is Severe (plan into the next shutdown); Critical only at or past
  the limit.** `GRADE.fromRemaining`: below 40 % remaining is 4, at or below 0 is 5 (was 5 below 20 %). UC, GET and
  the tray share it; an office warning (`fromWorn(pct, warnPct)`) still decides where one is set. History re-grades on
  screen.
- **Upload clock on Google (asked for, CM_UPCLOCK_V1).** `postT` to script.google.com had only `UP_CLOCKS.max` (15 min)
  whatever the size. The limit is `upSimpleMax(bytes)`: 120 s + the body at 15 KB/s, never over the old one. A Sync
  press during a run ends a request that has outlived 60 s + its size at 30 KB/s (`upAbortStuck`, `UP_LIVE`).
- **Sync and the store.** `syncNow` copies a round to memory (`detachRec`) BEFORE building its payload: the names
  write rewrote the record and the payload's store pointers died ("could not be read (NotFoundError)" on a first
  attempt). The write-back reuses those copies (`graftOwned`), `justDone` keeps no photographs, and a round's copies
  are let go when its turn ends.
- **`verifySavedRec`** reads once, hashes what it read, tries three times and logs why (`verify-fail.why`); a hash it
  could not take no longer counts as a mismatch.
- **Phone, smaller:** an edit keeps the round's signature unless Clear is pressed (`signKeep`); a tap on a Saved row
  asks before replacing a round in progress (`lose_t`); `offerDraft` does not count a position that holds only its 1C
  work-order stamp, and copies the draft before the form goes live; `editRecord` restores `respAuto`; the `online`
  listener no longer passes its Event to `teamPull` as `pre`; a retry tick during a run is not a failed attempt; an
  unfinished full read is always marked short, and an automatic one runs at most every 10 min (`AUTO_DRAIN_GAP`); a
  merged-in round drops `sent` / `conf`; "no push key" is remembered for an hour; the schedule fetch and `reg.update()`
  are bounded; a refused ping is not remembered as "no batching"; a full machine-photo list says so; FIR cards have the
  phone's corner.
- **Reports (`report-core.js`):** FIR has its own sheet (1C defect, system, priority, recorded by, note, photographs;
  no rating bar, scale, action block or three-role sign-off; `dashboard/report.js` carries `fir*`). On MP / FC / INSP /
  TEMP the Maintenance action block is not printed when there are finding cards (the cards carry action, owner, WO and
  date); a clean round keeps its one sentence; wear rounds, LUBE and GET keep the block. "Direct cause" is the cause,
  never the defect. UC: "N points need action" counts `isAct` only, a point counted "not measured" is a row of the
  table, the decision is not repeated in the summary strip. Bilingual: rating labels, UC summary labels and the
  sign-off table use `T.I`. RU "Техник МС".
- **Dashboards:** a long round name wraps inside its card on a phone (`table.grid.ascards td .tag`).
- **Stale tests corrected, not app defects:** `design` (the office pages take the site standard's 12-14 px corners),
  `skin2` (the chosen chip is navy since 588), `rptest` (a quote at its floor has settled), `field` (FIR is not a round),
  `cards` / `tablekit-next` / `equipment-panel-next` (dashboard-next's 90-day default against a fixture with fixed
  dates: they set `cm_dash_window` to 0).
- **The three left open, fixed in build 615.** (1) A machine-photograph slot holds ONE photograph: Retake replaces it
  (`takeMachinePhoto`); "Additional" (`EXTRA`) is the one list, each photograph on its own row with its ✕ and an
  "Add another" button (`ph_add`). (2) A round in progress is not discarded by one tap: changing the round type, the
  class or the machine (lists, a CM Due row, a scanned label) and opening a Saved row all ask first (`roundInHand`,
  `leaveRoundOk`, `lose_*`; `leaveAsked` while a confirmed switch is applied). `selectEquip`, `selectCat` and the
  type list's change stay synchronous when nothing is in hand. **A test that switches type as SETUP with data left
  from an earlier step starts a new round first (`draft = { positions: {} }`)**, as `cam`, `uc`, `getfig`, `lubecap`
  and `rate` now do. (3) An RTW edit carries `att` in and out (`rtwOpenForEdit`, `rtwSave`), so files keep their
  numbers.


**EVERY TABLE SCROLLED PAST KEEPS ITS HEADING UNDER THE PINNED BARS, IN THE SITE'S NAVY (build 615, CM_TBL_V1, Rickie 13.11.2026
13:40 "ensure that this bug is not happening in other tables. keep it as a check and rule", 13:44 "fast track the Table
standardization").** On Assets Down the register heading stopped too low under the page's own pinned bar; checked here with the
site template's held-header audit, every long table on both office pages under /cm/ was worse: the headings are `position:sticky`
inside a box that scrolls sideways, where sticky cannot work, so they scrolled away under the filter bar (Actions, Inspection
Schedule, Plan vs Actual, Defects raised, Failure Analysis), and where sticky did work it stuck at 0, under the 63 px bar.
`#cmTblJs` (end of both pages, identical, only under `html.cmStd`): a table with no scrolling box around it gets its sticky `top` at
the bottom of the pinned bars; a table inside one has its heading moved down by the distance it was scrolled past (the site
template's v2.7 method, `cmHeld`); a card table (`ascards`) is left alone. `#cmTblCss`: headings navy `#2B4C7E` with white text, the
column-filter row white, both solid. Off the site nothing changes. `tests/cmheld.cjs` runs the template's own audit
(`tests/site_std_copy/held_audit.js`, site_std v2.7: every table scrolled past must have its heading directly under the pinned bars,
not under them, not scrolled away, not lower, and solid) on every tab of both pages, and proves it can see by planting a see-through
heading; on build 614 every long table on both pages fails it (grey heading, scrolled away or under the bar).

**A HELD HEADING FOLLOWS ITS TABLE WHEN THE PAGE MOVES IT WITHOUT A SCROLL (build 617, Rickie 13.11.2026 16:12 "its floating").**
Seen on Assets Down: the register heading sat about 280 px down, inside the rows. A heading moved down by `cmHeld` (and by the site
template, `hold()` in std.js) was only repositioned on a scroll, a window resize or, here, a new element in `main`. When something
above the table grew after the last scroll (a style or size change, not a new element), the table moved down and its heading kept
the old offset. `#cmTblJs` now also runs on a size change of the page (`ResizeObserver` on the document) and once a second while a
table is `cmHeld`. site_std v2.7.2 (askpi-site) makes the same change in the template. `tests/cmheld.cjs` moves a held table 300 px
down with a margin (no scroll, no new element) and requires the heading to stay at the bars; on build 616 the heading sits 300 px
below them. `tests/site_std_copy/held_audit.js` is v2.7.2: a heading painted with an opaque gradient counts as solid.

**THE PINNED BARS ARE FOUND THE WAY THE HELD-HEADING CHECK FINDS THEM (build 620, live audit 13.11.2026 19:24).** `#cmTblJs`'s
`pinB()` asked only what lies under the middle of the window, one element at a time, and stopped at the first one that did not fit:
on a 2560 screen the Overview's compliance heading sat 14 px under the bar, and a pinned panel across the middle hid the bar altogether
(heading at 0). It now takes every fixed / sticky element outside a table that is wide (over 30 % of the window), not tall (under half)
and chained from the top of the window, the template's v2.7.4 rule and the audit's own; the list is kept until the page adds or removes
elements (at most 2 s). The day summary's findings table on Reports (`table[data-ds=find]`) is held like `main table.grid`.
`tests/cmheld.cjs` runs at 1440 and 2560 and plants both cases; on build 619 the panel puts the heading at 0 against a 63 px bar and the
findings table's heading scrolls away (-398). `tests/site_std_copy/held_audit.js` carries v2.7.4's card-layout rule.

**NCR FROM THE PHONE (build 616, CM_NCR_V1, Rickie 13.11.2026 "lets build").** The inspection type list ends with
"NCR · Non-conformance (NCR)", after FIR. Like FIR it is not a round (`TYPE_META.NCR.ncr`): choosing it opens `#ncrOv`
and the list goes back. Two ways in: an NCR already in PECHANKA's NCR register (`SCHED.ncrList`, written into
`data/schedule_slim.json` by `build_ncr_list()` from ncr_kit's `/opt/askpi-auto/ncr/data/phone.json`, env `NCR_PHONE`;
Draft and Open NCRs only, keys n r u m p x s d dd, no PO, contractor or prices; off PECHANKA the list is empty and the
sheet opens on New NCR), or New NCR: the part number (typed, or "Scan label": one photograph read with
`BarcodeDetector` where the phone has it; the label photo is kept either way), the unit or "no unit (part from the
store)", the 1C defect or open work order of that unit (`firDefects` + `rtwOpen`, completed ones left out), the
defective quantity. Then up to `NCR_MAX` (12) photographs with a caption each (the register prints the first 6), a
note and a name. Anyone can start one. Saved through the same Save tail as FIR as type NCR (`ncrSite`, `ncrRef`,
`ncrPart`, `ncrUnit`, `ncrDefect`, `ncrWo`, `ncrQty`, `ncrNote` in the record and sidecar); positions `N1`, `N2` ...
given once. Filed under the unit, or `STORE-<part number>` with no unit; one NCR per filing name per day per phone.
PECHANKA's `ncr_field.py` (ncr_kit, every 5 min) puts the photographs into that NCR or starts a Draft NCR; the NCR
document is made there, so the phone's report button is hidden. NCR is kept off every programme, due and grade count
like FIR; both dashboards name it (`type_NCR`) and report-core has a short NCR sheet. `tests/ncrround.cjs`,
`tests/ncrlist.py`.


**AN OFFICE PAGE RELOADS ONCE FOR A NEWER BUILD, NOT FOR EVER (build 625, CM_RELOADLOOP_V1, Rickie 15.11.2026
"keeps reloading and putting 12345 in the search").** Both office pages fetch `../mobile/sw.js` and reload when its
BUILD is newer than their own `?v=` tag. The office copy of a dashboard and `mobile/sw.js` are copied apart, and a
build is often bumped twice in an hour, so the reload could bring back the same older page, which saw the same newer
sw.js four seconds later and reloaded again, for ever, carrying the address (`#overview?q=12345`) with it. A tab now
reloads at most once per newer build per 15 minutes (`cm_dash_reload` in sessionStorage); after that the badge says
"vN → vM" and the page stays. The `?b=` the reload adds is removed from the address at boot. `tests/dashupd.cjs` §1a
serves a page that stays old against a newer sw.js; on build 624 it reloads three more times in 15 s.


**THE OVERVIEW IS THREE FLOW ROWS, AND EVERY TABLE OPENS WITH ALL ITS ROWS (build 626, CM_FLOW_V1, Rickie 15.11.2026
"the KPI cards are overwhelming ... look like WO manager, clean with flow"; decisions 16:55: 1 overdue = 1C PM work order,
2 compliance against the 1C plan date, 3 findings linked to the 1C defect raised; 17:03 "build it, all tables default show
all").** `dashboard/cm-flow.js` (`CMFlow`, loaded by both office pages) draws `#kpis` as three rows in the Work Order
Manager's ribbon style - numbered steps, one count each, a press opens the list behind it:
- **Fleet condition**: machines by the worst grade of their latest round (one bar + a key; a grade filters the attention
  table, `setDrill`). Replaces the Critical / Severe / Degraded tiles and dashboard-next's Severity mix panel (hidden).
- **CM rounds - 1C PM work orders**: planned later than 7 days · due in 7 days · **Overdue** (plan date passed, no CM round
  within `PA_WINDOW_DAYS`/`PA_ON_TIME_DAYS` of it, order still open) · done this week. Read off `paRows()` - Plan vs
  Actual's own scoring - so the two can never disagree; held-off rounds and orders with no CM round are out. The steps
  open Plan vs Actual (`kpiGo('pa_over'|'pa_week'|'pa_later'|'pa_done')`). The menu badge `#nbDue` is this Overdue.
- **Findings -> 1C defects**: findings graded 3-5 that the register lists (actionState not "none"), by the 1C defect
  raised for them (`CMFlow.defectOf`: same machine, raised on the inspection day or up to 14 days after, same system
  code, else a lone defect in the window; each defect used once). Not raised in 1C · Registered · In progress · Completed
  (`cwStage`) - a partition of the first step. The steps open Maintenance Actions on `af=f_all|f_none|f_reg|f_prog|f_done`.
`complianceNow()` is `CMFlow.comp()` (1C orders of the last 30 days whose CM round was walked within `PA_ON_TIME_DAYS`
of the plan date); the interval rule is `complianceCM()`. Data & Sync shows old rule beside new rule (`#cfCompare`) until
23.11.2026. "Grade review required" stays: dashboard-next's `#sevReviewLink`, dashboard/'s line under the rows. Stable ids:
`kpiCrit/kpiSev/kpiDeg/kpiInc/kpiNorm` (key), `kpiPlan/kpiWeek/kpiOver/kpiDone`, `kpiFind/kpiNodef/kpiDreg/kpiDprog/kpiDdone`.
**Tables**: `PAGE_SIZE_DEFAULT`, `PAGE_SIZE_ACT`, `PAGE_SIZE_WEAR` and the lube exception lists are `PAGE_ALL`; the pager
offers 25 / 50 / 100 / All; the Overview attention table lists every machine (`fleetAll` true). Suites that asserted
"one page of 25" or "at most N screens" now assert every row. `tests/cmflow.cjs` plants a 1C file (dates relative to
today) and checks every count, both doors, compliance, the badge, the card and Russian on both pages.


**THE INSPECTION SCHEDULE FOLLOWS THE 1C PM WORK ORDERS, AND A FINDING NOBODY NAMED TAKES ITS 1C DEFECT'S
RESPONSIBLE PERSON (build 627, CM_SCHED1C_V1, Rickie 15.11 "proceed with not done yet").** Both office pages. The
schedule's tabs are Overdue in 1C · Due in 7 days · Planned later · Done this week (one row per 1C order, by
`CMFlow.plan()`, the Overview's own rule, so the tab and the Overview are one number), then Deferred, Never inspected
and **CM interval**, which keeps the old hour-based over / soon rows (`dueTabRows`). The scope keys `over`, `soon`,
`done`, `put`, `never`, `all` are kept with the new meaning; `later` and `cmint` are new; `plan` and `cmp` still open
from an address. The tile strip above the tabs is gone (the tabs carry the counts). A deferral takes a 1C order off
Overdue / Due when it covers every round of the order (`CMFlow.deferOn`: made after the last round walked, its date
still ahead, the order planned before the deferral's `pm`); the Overview's numbers follow. Maintenance Actions:
`ownerOf(r,i)` = the record's owner, else the Responsible person (`by`) of the 1C defect linked to the finding
(`CMFlow.owner1C`, read from the link map only, never building it, because building it calls `actionState`); the
register shows it with "· 1C", and it counts as an owner in triage and the "no owner" filter. Never write it into
the record. `tests/sched1c.cjs`.


**TABLES SHOW ALL UP TO 500 ROWS; MAINTENANCE ACTIONS OPENS WITH THE FINDINGS → 1C DEFECTS ROW (build 628, CM_SHOWALL_CAP_V1 +
CM_ACTFLOW_V1, Rickie 15.11 "go").** `paged()` opens a table whole up to `SHOW_ALL_MAX` (500) and a longer one at 500 with "All"
one press away (500 is one of `PAGE_SIZES`); a size somebody chose is kept. At a year's volume every row of every table at
once is what crashes the office page (`tests/tablekit-scale-next.cjs` crashed on build 625 too). Maintenance Actions, both
pages: the six cards, the closed-out bar (dashboard-next) and the state ribbon give way to `CMFlow.renderFind` in `#actFlow`
(the Overview's findings row with its own ids `actFind`/`actNodef`/`actDreg`/`actDprog`/`actDdone`, each a filter
`f_*`, plus "past the due date" `over` and "no owner (in CM or in 1C)" `noown`); the tabs are Open · Not raised in 1C
(`f_none`) · In 1C (`f_in` = registered or in progress, `CMFlow.inOneC`) · Completed in 1C (`f_done`) · Critical; any other
filter (from the row or the address) shows as a chip back to Open. A "1C defect" column (`def`, `actDef`/`actDefText`/`actDefCell`)
shows the linked DD number and its stage, "Not raised in 1C" in red, the work order on the title; it is turned on once for a desk
that saved a column choice before it existed (`cm_dash_actcols_def`). dashboard-next's bulk bar now appears only when rows are
ticked, as dashboard/'s always did - a change to a recorded design difference, asked for on the mock-up. `#actKpis` stays in the
page, empty and hidden.

**FAILURE ANALYSIS, EQUIPMENT HISTORY AND DATA & SYNC IN THE STANDARD SHAPE; NO CM INTERVAL TAB (build 629, CM_TABS2_V1,
Rickie 15.11 "go" on the mock-ups, 20:59 "remove the CM interval, we are basing all in 1C").** Both office pages.
`dashboard/cm-flow.js` draws three things in the page's own `.kpi` card shape (label + (i), number, one line):
- Failure Analysis `#failFlow`: Findings 3–5 · Machines · Repeat points (the same unit and point graded 3+ on two or more
  rounds) · Top failure mode (share of coded findings) · Not raised in 1C (press = Maintenance Actions on that tab).
  The card notes (Pareto, causes, ISO) go into the heading's (i) (`data-fold`, CM_PLAIN2_V1 folds them whatever their
  length). An empty P–F chart and an empty ISO 14224 chart are one line each (`pf_none1`, `iso_none1`); dashboard-next's
  Affected equipment lists the worst grade first until a heading is pressed.
- Equipment History `#eqCards`: Machine · Last inspected · Open findings (graded 3–5, action not closed) · 1C defects open
  (press = Defects raised, search set to the unit) · Next 1C PM (earliest open PM order, red when its plan date passed).
  History dates read dd.mm.yyyy; the ISO date stays on the element as `data-d` (tests read it).
- Data & Sync `#syChecks`: one Checks card (grades, records, attachments). A list section shows only while its check
  finds something; "Open the list ↓" scrolls to it. The four tiles lost the tag that repeated their line.
The Inspection Schedule has no "CM interval" tab: every view is the 1C PM work orders; Deferred still counts a deferral
made on an hour-interval round. The hour rule (`dueTabRows`) is still computed and the address scope `cmint` still
opens it, for the phone and for the checks that read it. CM_PLAIN2_V1 also puts a heading's (i) back when the language
switch rewrites the heading (`data-i18n` sets textContent, which took the button with it).

**FINDINGS FOLLOW 1C, ONE TABLE STANDARD, AND WHY PLANNED ROUNDS WERE NOT DONE (build 630, CM_FIND1C_V1 + CM_TBLSTD_V1 +
CM_MISS_V1, Rickie 15.11 20:56-21:10).** Both office pages.
- **Findings follow their point and their 1C defect** (21:02 "when they found something they create a defect ... 1000+
  findings without actions is bad monitoring. Owner of that is always maintenance"; 21:03 "go"). `actionState` is now a
  wrapper: an office decision on the finding (No action needed / Done / Verified) still wins; otherwise `CMFlow.find1C`
  decides for a finding graded 3-5: a NEWER reading of the same machine and point graded 1-2 closes it ("cleared",
  why:"cleared"), graded 3-5 carries it (this one is k:"none", why:"later" - one finding per point); then the 1C defect
  matched to it (the links rule): Completed = closed, Registered / In progress = open, none = triage with the one missing
  item `c1` ("1C defect required"). CM asks for no priority or due date once 1C decides (the Due cell shows "—").
  `ownerOf`: the finding's own owner, else the 1C defect's responsible person, else "Maintenance" (`own_maint`) for any
  finding graded 3-5 or carrying an action. The rule before is `actionStateOld`, kept for the old-rule / new-rule card on
  Data & Sync (two new rows: findings needing action, cleared or carried). The Checks card has a fifth line: 1C defects
  still open on a point that now reads 1-2 (`CMFlow.staleDefects`). `finds()` no longer calls actionState to match 1C
  defects (`base()`), so the link map cannot recurse.
- **The table standard** (20:56 "Freeze pane, columns, horizontal bar, put all columns by default"; KB UI_STANDARD §22-23):
  `#cmTblStdCss` / `#cmTblStdJs` run after `cmCardify` on every redraw. On a desk a table no longer becomes cards: it may
  shrink a little (to 85 %, was 60 %), a words column is never squeezed under 140 px, and what still does not fit
  SLIDES in its own box (`table.cmslide`, box `.cmslidebox`). Any table whose box slides gets frozen columns (`cmfrz`,
  `.cmfz` sticky, navy edge `.cmfzE`): the tick column and through the unit / asset column when it is among the first
  four, never more than 55 % of the box; and the held slider `.cmhs` (◀ track ▶) at the bottom of the window while the
  box's own bar is out of view. Every long table (5+ named columns, 3+ rows) that has no Columns control of its own gets
  ⚙ Columns (`.cmcolbar`, on the table's own toolbar next to Export CSV when it has one), all on by default, kept per
  browser (`cm_tblcols_<tab>_<table>`). Every column by default: Maintenance Actions shows all ten once
  (`cm_dash_actcols_all`), the fleet table hides Inspected / Findings only on a phone (`.hide-m` and FLEET_MQ at 900 px,
  was 1500). A phone keeps its cards.
- **Why scheduled rounds were not done** (21:10 "we need also reason why the scheduled was not performed, statistics"):
  Plan vs Actual `#paMiss` (`CMFlow.renderMiss`): of the 1C PM orders with a CM round whose plan date fell in the last 30
  days - planned · done on time · done late · not done, and the not-done ones by the reason recorded for that machine and
  round (the deferral's `whyKey` through `TERMS.whyText`, else the words typed, else "No reason recorded" in red), with
  counts, share and the machines.

**THE PAGE'S 3-5 FINDINGS ARE WORKED OUT ONCE A TASK, NOT ONCE A ROW (build 631, CM_FIND1C_V2).** Found by the full sweep on
630: `tests/bigday.cjs` (1,000 inspections) timed out and `scale` / `scaleload` failed. `CMFlow.defectOf()` asked `base(RECS)` -
every finding of every record, each one graded through `sevOf` - for EVERY row it was asked about (`ownerOf`, `actionState`,
the KPI strip), so a 1,000-round folder did ~10^7 grade reads: the office page took 166 s to load and then froze in
`renderAll`. `baseAll()` keeps the answer for the rest of the task (keyed on `RECS` and its length, cleared by `setTimeout 0`,
as `latest()` already was, and by `CMFlow.fresh()`); `defectOf`, `flow`, `warm` and `find1C` read it. Measured on the bigday
fixture: load 166 s -> 8 s, renderAll -> 2.4 s. Also: the fleet table's owner button (`#fleetTbl .xf.who`) no longer takes
the 32 px desk-control floor, so a row with an owner (every 3-5 finding has one since 630) is the same height as the rest;
`tests/schedparity.cjs` counts the CM interval scope by its address (`ddScope=cmint`, no tab since 629); `tests/overview2.cjs`
and `tests/ovtables.cjs` assert the build-630 rule (all columns at 1366, a table that does not fit slides in its box with the
machine frozen) instead of "never scrolls sideways" / "Inspected and Findings off at 1366".

**THE SWEEP OF 16.11 ON 628-631 (build 632).** A full sweep of the unreleased builds 628-631 left 27 suites red. Re-run alone,
and against the live branch for comparison, five were already red on the live branch (`cmraised` before noon site, `batch`,
`data-window-next`, `failure-next`, `tablekit-scale-next`) and left as found. Four were real defects, fixed:
- the owner button keeps the 32 px desk floor (`phase6`); it reaches into the cell padding (`margin:-8px`, `vertical-align:
  middle`), and on dashboard-next its cell takes the 8 px row padding the button exemption left it without (13 px made owned
  rows 43 px against 33);
- the held slider's arrows say what they do in the page's language (`lint`);
- Lube master's typed values survive a redraw again: `keepEdits`' `boxKey` read the table's class names, and the table
  standard adds `cmslide` / `cmfrz` after drawing, so a typed box never matched its redrawn self (`lubehead`);
- a scorecard (`table.scorecard`, the Lubrication programme coverage) gets no Columns bar (`layout`).
The rest checked rules builds 628-630 changed on request, and now check the new ones: the frozen slide box is not a sideways
scroller (`cards` and five dashboard-next suites); Maintenance Actions compares the findings -> 1C row, not six tiles
(`actions-next`); six schedule views, no CM interval (`sched1c`, `due-next`); a 3-5 finding has an owner (`follow`) and waits
for its 1C defect, the CM-field rule being `actionStateOld` (`actdef`); history dates are dd.mm.yyyy (`edgrade`); the
register count is the page's own after carry / clear (`scale`); five rows on the old/new card (`cmflow`); a toolbar between
two cards is not a gap (`dashlayout`); Data & Sync may be 2.2 screens until the compare card goes on 23.11 (`phase5`).

**EVERY CM LIST TABLE IS ON THE SITE'S OWN TABLE COMPONENT UNDER /cm/ (build 636, CM_SITETBL_V1, Rickie 16.11.2026 06:31 "the table
in cm are not standard UI still. and i want the all pages to match"; mock-up "Go, all tables", "32 px like the site").** The CM
pages had their own look-alike kit (text box per column, 44 px on dashboard-next, their own Columns, freeze and slider); every
other site page uses `SiteStd.table` (site_std v2.11+, KB UI_STANDARD §22-24). `#cmSiteTblJs` (end of both pages, identical) hands
seven tables to it when `/site/std.js` is there: `#fleetTbl`, `table.acttbl`, `table.ddtbl`, `table.patbl`, `table.cwtbl`,
`table.histtbl`, `#failAffTbl` (`CFG` in the block). Each gets the template's filter row (tick list for a short list of values,
32 px), "N of M lines" + Clear filters, drag widths, ⚙ Columns (show / hide, arrange, row height, freeze), the frozen identifier
column and held slider, and the status colour on the row (Actions, Plan vs Actual, Defects raised). The page keeps its own sort
(`sf:{sort:false}`); the block marks the sorted heading `aria-sort` and only that heading shows its arrow. What stands down for
these tables (class `cmSiteTbl`): the page's own filter row (`th.cwfh`, removed after every redraw), its Columns pickers
(`#actCols`, the fleet `.colsmenu`; every column is drawn and shown by default, Rickie 16.11 07:42 "select everything as
standard": the fleet table then slides with Unit frozen and the held slider),
`cmTblStd`'s Columns bar, freeze and slider, `cmHeld` (the template holds them, `std-hold`). Their lists draw every line
(`paged()` gives `PAGE_ALL` to `cmSiteTblKeys`), so a filter counts the whole list. One config per table for the page's life
(`CFGS`): a redraw or a replaced table keeps its filters, widths and order. Off the site nothing runs. `tests/site_std_copy` is
the live template now (v2.14, from askpi-site main). `tests/sitetbl.cjs` checks both pages, every table, EN and RU, and that off
the site the page keeps its own row.

**THE OFFICE PAGES SHOW "LOADING…" UNTIL THEY ARE DRESSED, NEVER THE BARE OLD SHELL (build 636, CM_BOOT_V1, Rickie 16.11.2026
08:44 "when loaded it has old legacy that's loading before the new one").** Each office page is 1.3-1.5 MB and its site look
(site menu and band, colours, the words of the menu) is applied by layers at its END and by `/site/std.js`, so while it loaded the
browser painted the bare shell underneath: the dark menu, "Due & missed", "Sync operations", cream cards, "No data yet" (live 633:
7-10 frames on a fast load, ~450 on a slow link). `#cmBootJs` / `#cmBootCss`, first thing after `<meta charset>` on both pages,
hide the body behind one "Loading…" / "Загрузка…" line: under /cm/ until `html.cmStd`, elsewhere until DOMContentLoaded; at most
8 s after that, 20 s in all, so a page whose template never arrives is still shown. `tests/cmboot.cjs` samples every frame, fast
and on a throttled link, and fails 10 on build 633.

**A FILTER IS SAID ONCE: THE SITE BAR'S CHIPS (build 636, CM_ONECHIP_V1, Rickie 16.11.2026 09:26 "also showing the search again").**
Under /cm/ the site filter bar (`#cmFbC`) and the page's own chip row (`#chips`, under the tab title) both listed the search, type,
class, period, status, grade and data quality. `renderChips` keeps only the drill chips (unit, owner, month, defect, cause) when
`#cmFb` exists; the reset count (`nAll`) still counts every filter, so the bar's Clear filters (which presses `#fReset`) works.
A search stays in the address (`#overview?q=…`) by design: a link shows the same view; × removes it. `#fQ` is
`autocomplete="off"` so the browser does not put an old search back on its own. `tests/sitetbl.cjs` checks both.

---

## Secrets

`ADMIN_SECRET` lives in `/opt/cm/cm.env` on the VM and **nowhere else**. It must
never appear in the app, in `upload-defaults.js`, or anywhere in this repo.

`upload-defaults.js` is served to anyone who opens the app, so every URL in it is
public by design — that trade was made deliberately to stop inspectors having to
configure phones. Do not add anything to it that is not already public.

---

## Branch and deployment

`claude/magnetic-plug-dashboard-llv4wc` **is the default branch and the only
published one.** Pechanka copies it to Firebase (phones) and to
maintenance.vegadevelopment.com (office) within 15 min of a push; GitHub Pages
also publishes it but is blocked at site. **Work on a side branch reaches
nobody until it is merged into this one.**

---

## Rounds and intervals

Round types: `MP, FC, INSP, TEMP, UC, GET, TB, LUBE`.
Classes: `HT, AT, EXC, DOZ, LDR, GRD, DRB, DRE, HRB, CRJ, CRC, SCR, GEN`.

Intervals live in **`mobile/due.js` and nowhere else**. They are in HOURS,
rendered to a calendar at 20 h/day, and several are **per class**:

| Round | Interval |
|---|---|
| MP | 250 h — confirmed for the Terex TR60 haul trucks · **on HT + AT** |
| FC | 500 h engine filter, 1000 h the rest |
| INSP | **1000 h** — was 500 h until 2026-09-13, when the site asked for the general inspection to go with "only every 1000, 2000, 3000, 4000 …" service; stated as an interval and not as a list of tiers, for the same reason TB is (Plan vs Actual divides the 1C service's hour figure by this number, so a list in the office page would draw the thousands while the phone went on proposing every 500 h) |
| UC | **1000 h dozers · 4000 h excavators** |
| TB | **2000 h on HT + AT** — was 4000 h until 2026-09-12, when the site asked for the liner to go with the 3,000 h and 6,000 h services too; stated as an interval rather than a list of services so the Due list and the plan grid cannot disagree |
| TEMP, LUBE | 30 days, carried forward — no hour figure stated |

**`onClass` says WHO IS ON the round; `byClass` says WHAT THE INTERVAL IS**
where a class differs from the round's own figure. They were one field, and the
overload hid this fleet's most confirmed round from its own programme: a class
reached a round only through `byClass`, `byClass` exists to state a *different*
number, and 250 h is the same for every truck — so no class was ever written
down as being on the plug round, and a haul truck was proposed one only because
somebody happened to have already walked one on a truck of its kind. `onClass`
carries no number and so can never become a second interval table.

An interval is a property of the round **and the machine**. Always pass `cls`
to `DUE.next` / `DUE.hours` / `DUE.spec`. Omitting it schedules every excavator
on the dozer's number — which is exactly what shipped, and walked 21 machines
four times more often than anyone asked for.

**Never write a second interval table.** One did exist in the dashboard, saying
90 days for a 250 h round, and coverage was measured against a window seven
times too wide. `tests/interval.cjs` fails if one comes back.

---

## Grades are 1 to 5, and the table is `mobile/grade.js`

**1 Normal · 2 Incipient · 3 Degraded · 4 Severe · 5 Critical.** The grade is the
inspector's assessment and the ONLY condition field a record carries; there is
no severity control anywhere. Name, colour, the ISO 14224 class it exports as
(`GRADE.iso`: 1 NOF, 2 INC, 3 DEG, 4 DEG, 5 CRI), the meaning per round type
and what each grade requires before Save (`GRADE.requires`) all come off the
integer, from that one file, which both surfaces and `report-core.js` load.

It replaced A/B/C/X. **Never write a letter again, and never compare against
one.** Every ingest path reads a value through `GRADE.num()` (A→1, B→2, C→3,
D→4, X→5, numbers as themselves, anything else null), because letters still
exist in sidecars written before the change, in old team-cache rows and in
fixtures. The migration of the folder itself is `docs/yandex/migrate-grades.js`
(backs up every document locally and under `_meta/backup/`, idempotent,
reconciles counts before and after); it needs a backend that offers
`op:rewrite`, i.e. `function.js` deployed after this change.

**A round carries its own grade, `g`**, since build 254: `GRADE.roundGrade(items)`
— the worst of its positions, a measured station scored from its remaining life,
the machine's own photographs skipped, null when nothing is recorded. The phone
writes it at Save (`recToExport`), the history row reads it (`teamRow`), and
`migrate-grades.js --derive` writes it onto the rounds already in the folder by
the same function. A round with neither a grade nor a reading is left without
one and listed under "Grade review required" — never invent a 1. Save refuses a
position that has evidence and no grade on a graded round type (`gradeAppliesTo`).

The dashboard's `sevOf()` returns the grade NUMBER (a measured point's from its
remaining life via `GRADE.fromWorn`), and `SEV[n]` is keyed by it — attention
is `>= 3`, critical is `=== 5`. A URL `?sev=CRI` still opens: `sevKey()` maps
the old codes.

Machine-level photographs (overview, left, right, tray, GET assembly) live on
the pseudo-position `__general` on the phone; the dashboard keys that item
`MACHINE` and marks it `general`, and nothing may count it as a point.

## The defect class this project keeps producing

Almost every real defect found here has one shape: **a real value rendered as
nothing, or a real action that does nothing.** Nothing throws, no warning
appears, the screen looks finished — and it is found months later by somebody in
the field noticing a number is wrong. Its mirror is just as bad: **a panel
claiming to know something it does not.** A false alarm and a false reassurance
are the same failure.

Habits that follow from that, all of them learned the hard way:

- **Say only what can be verified.** `up:1` means "the endpoint accepted every
  file", which is a fact about a conversation. "Confirmed" is reserved for the
  read-after-write that asks the server what it actually holds.
- **Silence is not a verdict.** A server that does not answer produces no
  finding, because a guard that cries wolf is the noise a real failure hides in.
- **Read cells by what they ARE, never by column index.** Three suites learned
  this separately.
- **One source of truth per fact.** Two tables for one interval, two copies of
  one label — that is how surfaces come to disagree.
- **Normalise on the way IN, and read every marker key by the same rules.**
  The folder is written by more than one thing. The unit was upper-cased on
  ingest and the round type was not, so a sidecar written `insp` keyed as a
  round that does not exist and `dueRows` dropped it in silence — the machine
  simply left the due screen. Dates are the same: `DUE.next` parses ISO and
  returns null on anything else, and `31.07.2026` is how this folder's own
  filenames are written. `teamType()` and `teamDate()` are the two rules, and
  **every place that parses a `unit|date|type` key off the wire — a void, a
  delete, a deferral — must apply them too**, or the marker stops matching the
  round it is about. Ambiguity is never guessed at: `07/02/2026` is left as it
  arrived and counted, because a wrong date is worse than an unreadable one.
- **A number the backend sends about itself has to be read.** `action=records`
  has always returned `failed: n` — sidecars it opened and could not parse. It
  skips them, moves its cursor past them, and nothing in the app looked. Those
  inspections exist in the folder, so a migration counts them as "already
  there" and a backup preserves them, and they reach no client, ever, with no
  gap visible anywhere. `badGet()` holds the figure and the Due screen says it.
- **Tests must ask the app, not keep their own copy.** Four suites failed on
  working code because each held a duplicate of something the app owns. Take
  labels from `I18N`, intervals from `due.js`, limits from the running page.

---

## Tests

Full sweep: `bash tests/runall.sh` — ~150 suites, ~4,000 assertions, and it
brings up its own helper servers on 8085/8092/8093/8094/8096/8097/8098/8099/8101/8102.
Register every new suite in the list at the top of that file.

Three traps that have each cost an hour:

- `tests/pw.cjs` exports a **module name string** — use `require(require("./pw.cjs"))`.
- **`pkill -f runall` matches its own wrapper shell** and kills the sweep you
  just started. Never put the pattern and the launch in one command line; use a
  pattern that cannot match itself, e.g. `pkill -f 'run[a]ll.sh'`.
- **`page.waitForFunction` does not await a Promise.** A predicate like
  `() => dbAll().then(a => a.every(r => r.up))`, or any `async () => …`,
  returns a Promise, which is truthy, so the wait ends on the first poll
  whatever the answer is (measured: a predicate resolving to `false`
  "succeeded" in 51 ms). Seven suites waited for "every round is up" this way
  and passed only while the upload happened to finish inside the next fixed
  sleep; `field.cjs` went red on 2026-10-19 when it did not. Use
  `require('./until.cjs')(page, fn, arg, {timeout})`, which awaits the
  predicate and polls, and rejects on timeout the way `waitForFunction` does.

Three dashboard conventions a suite has to respect since build 271:

- **The large pickers are comboboxes** (`cmbAttach`): `#equipSel`, `#rTarget`,
  `#pfSel`, `#lrModel`, `#lpoModel` are still the value the page reads, but
  they are out of sight (0×0). Choose with `cmbSet("equipSel","TK146")`, never
  `page.selectOption` on the hidden select; type into `#equipQ` / `#rTargetQ`
  to search. A typed query counts only while typing — at rest the box shows
  the chosen item.
- **Every table pages at 25 and offers 50 and 100; there is no "show all".**
  A suite that needs the whole list presses `[data-pg="<key>:size:100"]` and
  walks `:next`. The pager says `N matching · showing a–b`; parse the count
  off `(\d[\d,]*)\s*matching`, not off "of".
- **The action register's rows are read-outs.** Owner, due, WO, priority,
  plan and status are edited in the drawer a row opens (`openFollow`,
  `#follOv`), and "No action required" chosen there opens the disposition
  dialog exactly as the inline list used to.
  Since Phase 4 the owner, due, status and work-order cells ALSO edit in
  place on a click (`cellEdit`): one editor at a time, built on the click and
  gone on Enter/Escape/blur, committed through `patchItems` like everything
  else — so a suite may assert that no `input`/`select` lives in the rows at
  rest, and must click a `td.ed` cell (not the row) to get one.
- **Overview ranks attention in ONE stated order** (`attentionOf`: Critical,
  Severe, overdue action, unassigned action, Degraded, Incipient) and the
  grade pill lives INSIDE that Priority column (`th[data-sort="prio"]`) —
  there is no separate grade column, because as two columns the Russian
  table ran 180 px past a 1366 screen. Read the grade off `.pill`, the rank
  off `.attn`.
- **The schedule has seven tabs** — Overdue · Due soon · Never inspected ·
  1C plan · Deferred · Completed · All — and **five** of them add up to All.
  Never-inspected rows come from `dueNeverRows()` (the phone's `neverRows`
  rule: a machine whose class is on a round with nothing recorded for it),
  carry no last date and no clock, and are excluded from `dueTabRows()`, whose
  every reader does arithmetic on both. **1C plan** (`duePlanRows`, the office's
  copy of the phone's `planRows`) is somebody else's schedule and is outside the
  sum: a work order planned inside `DUE.inAgenda`, resolved to CM rounds by
  `paHourInfo`, held-off rounds dropped, already-walked rounds dropped, one row
  per unit and round dated by the earlier work order. Folding it into Overdue
  or All would leave two questions answered by one number and neither of them
  trustworthy. Read tab counts by `data-dd` key, never by position.
- **Equipment History has no column filter, on purpose** (see "Equipment
  History was investigated and deliberately left out" above) — its list view
  is one `<table class="grid">` PER VISIT, not one flat table, so the
  `cwColQ`/`cwWordMatch`/`.cwfh`/`.cwcf` pattern the other five tables share
  cannot be dropped in unchanged. If this is ever asked for, the filter has
  to narrow across ALL of a machine's visit-tables at once, not just the
  currently-open one — `renderHistList()` builds every visit's `<table>` in a
  single call, so a naive per-table filter row would need its own `cwColQ`
  keyed by visit, which is the wrong shape; the right one filters the
  POSITIONS feeding every table before any of them are built, the same
  place `histShown()` already narrows the gallery view. A suite for it must
  render a machine with at least two visits and prove a query narrows rows
  in BOTH tables, not only the first one built — a suite that opens a
  fixture with a single visit cannot tell "filters every table" from
  "filters the one table that happens to exist."
- **Reports are made in ONE language or both** (`#rLang` / `cm_dash_rlang`
  on the dashboard, `#repLang` / `cm_rep_lang` on the phone). The bilingual
  switch is `ctx.bi`; `report.js` swaps the screen's `lang` for the report's
  only while the sections are built (`withReport`) and puts it back, so a
  suite can assert the screen language is untouched afterwards.
  `CMReport.sectionsFor` returns the document without a PDF and
  `CMReport.estimate` its page count from a real layout — use those, never a
  rasterised PDF, to test wording.
- **The report estimate's time is MEASURED, and the panel learns it.** Twenty-
  two seconds a page is what the matrix harness timed (one page 26 s, two 65 s,
  nine 207 s), and it is the same at every quality because the cost is
  html2canvas laying the page out, not the resolution — so quality is in the
  size (~200 kB a page × the 1.5 power of the scale ratio) and not in the time.
  `generate` times itself and folds the result into `cm_rpt_secpp`, so the
  figure a planner is quoted is their own machine's. It was 1.6 s a page and
  promised fourteen seconds for a report that takes three and a half minutes;
  `tests/rptest.cjs` makes a real PDF and holds the estimate against it.
- **The lubrication fleet matrix pages at 25 like every other table.** Rows
  page; the columns and the legend come from the whole filtered list, so the
  sheet's shape does not change as you turn the page, and a page that opens
  mid-class repeats the class heading. A suite that wants a particular model
  narrows with the class chip or presses `[data-pg="lubeMtx:size:100"]`.
- **A photograph can be marked, and a mark is part of the recipe.** `marks` in
  the `px` recipe — rings and arrows in fractions of the rotated, straightened
  frame, drawn onto the canvas BEFORE the crop so a crop clips them. The
  original is still never written to. `pxVisual` and `pxTouched` both count
  them, so a marked frame gets a derivative and a bare drag of nothing does
  not (`tests/pxmark.cjs`).
- **A unit report has a stated shape, and page one is fitted to hold it.**
  Page 1 the machine, the verdict, the drawings and the key; page 2 what was
  measured on this visit; then the history, which always starts a page of its
  own (`nb` on the first of each). A section marked `fit` is measured against
  the room a page has and its drawing narrowed 5% at a time — never cropped,
  never past `CMR.FIT_MIN` (0.6), because a puck is only readable if the frame
  separates the pucks. `atomBands` is the list of things a fold may not fall
  inside and it reads `> *`, not `> div`: the numbers key is SPANs, and while
  it said "div" a fold went through a key row and put two Russian sub-labels
  alone on a page (`tests/rptfit.cjs`).
- **Every tablist obeys four rules and a suite finds them for itself**
  (`tests/tabsa11y.cjs`): one tab selected, the selected tab matching the panel
  shown, each tab controlling one LABELLED panel, one stop in the keyboard
  order. Two things are navs and must NOT become tablists — the office page
  navigation and the phone's destination bar — and both say where you are with
  `aria-current="page"`, because a CSS class is not read to anybody.
- **Scale is measured on BOTH surfaces, at the size the folder reaches**
  (`tests/bigday.cjs`): 1,000 inspections over 10,000 findings, and the phone
  as well as the office. `scaleload.cjs` proves the office survives it and
  `perf.cjs` times 80 and 400 rounds; this times what a person does at the
  full size. The slowest thing on either surface is choosing a machine on the
  phone.
- **Russian on a tablet is its own acceptance** (`tests/tabletru.cjs`): 768 and
  1024, every page, in Russian, because Russian is longer and a tablet is
  narrower and the two together are what put the overview table 180 px past a
  screen. Its scan asks the LAYOUT whether an ancestor scrolls rather than
  naming containers, ignores one-pixel screen-reader labels, and proves it can
  still see by planting two faults and finding them.

**`TERMS` must never be a hard dependency of boot.** Both pages carry a shim
right after the `terms.js` script tag: if the file did not arrive, every key
answers with its own name so the page still boots and registers the worker.
Build 273 shipped without it, the language table read `TERMS.en` at load, and
a phone whose first load got `index.html` and nothing else had no worker and
no offline page (`tests/swfail.cjs`).

**A DEEP-SCAN AUDIT OF THE MOBILE CODE, NOT PROMPTED BY A FIELD REPORT.** Asked
plainly to "find bugs, error, possible error/bugs" in `mobile/`, seven parallel
readers each covering one subsystem. Eight held up under verification:

- **`hasData()` could answer `undefined`, and one caller trusted it as a
  boolean.** Every operand in its `||` chain is `undefined` for a genuinely
  empty position, and `||` on an all-falsy chain returns the LAST operand's
  actual value — so `hasData({})` was `undefined`, not `false`.
  `refreshChips()`'s two direct `classList.toggle("has", posCaptured(...))`
  calls passed that straight through as the `force` argument, and per the DOM
  spec an `undefined` force means "no force given" (plain toggle) rather than
  "remove" — so a blank chip, starting with no class at all, had `"has"`
  ADDED to it the instant it first painted. Every ternary/`filter(Boolean)`
  caller was already immune; `hasData()` now wraps its whole return in `!!(...)`
  so no caller, present or future, can be caught by this again. `p.detect`
  was missing from the OR-chain entirely (a defect's detection method alone
  did not count as "captured"), added the same pass.
- **A mis-tapped grade card left `{gradeMan:1}` behind on an otherwise blank
  position.** Every other single-field setter in that fold (reason, detect,
  priority, action, defect/cause) cleans up an entry that is now empty on
  deselection; the grade segment's own click handler never did, so deselecting
  a grade nobody meant to set left a stray entry that `posCaptured()` then
  read as a real capture. Given the same `if(!hasData(p) && !p.wo) delete
  draft.positions[curItem];` guard every sibling handler already carries.
- **`planRows()` — the "1C plan" scope — was the THIRD reader of the schedule
  with no defer check.** `dueRows()` and `dueWeekRows()` both ask
  `deferOf()`/`deferState()` before listing a round as outstanding;
  `planRows()` never did, so a round an inspector told the app "not now" on
  went on appearing as 1C's own open plan the moment its work order came due —
  the identical shape the KAMAZ hold-off exclusion was already written for,
  one function over. `deferState()` is hoisted out of `dueWeekRows()`'s own
  local closure to a shared top-level function so both readers (and now a
  third) apply the identical rule (`tests/dueplan.cjs` §6).
- **A TEMP reading that proposed a grade had no mirror for taking it away.**
  `syncTempSev()` wrote `p.grade`/`p.gradeAuto` the moment a reading crossed a
  limit — the only thing that ever proposes a grade on a measured round — but
  clearing the reading, or correcting a mistyped value back inside the limit,
  left the stale grade, its defect, action and target date all standing with
  nothing behind them. A reading that stops proposing a grade now clears it,
  unless an inspector has confirmed it by hand (`gradeMan`) (`tests/tempgrade.cjs`).
- **RTW's own approval row was labelled "Maintenance Supervisor," never
  "Senior Mechanic."** `approvalBlock`'s `onlySup` branch — the one row RTW's
  release checklist actually needs — called `T("ap_sup")` instead of the
  label already sitting in the language table for exactly this role,
  `T("rtw_senior")`. The existing test had encoded the wrong label as
  correct; both are fixed together (`tests/rtw.cjs` §11).
- **RTW's own photo cap failed in silence.** `addPicked`'s cap (`MAX_PHOTOS`)
  shows the "not everything fitted" dialog the instant a file is left out;
  `rtwIntakeFiles` — the checklist's own photo intake, a separate function —
  simply `break`s out of the same cap with nothing said, so a checklist item
  or the general-evidence photo taken past ten just had fewer photographs
  than the inspector took (`tests/rtw.cjs` §5b).
- **`addPicked()`/`acceptVideo()` attached evidence to whatever position was
  open when the slow part finished, not the one the picker was opened for —
  and, one level deeper, could lose it outright.** `ownBytes` securing a
  multi-file gallery batch (build 372's own fix) is genuinely slow, and the
  phone is fully interactive again the instant the OS picker returns control
  — long enough for an inspector to tap a different position before the batch
  finishes. `addPicked` read `curP()` only AFTER that wait, so every
  photograph (and the clip, through `acceptVideo`) landed on whatever
  position curItem had drifted to. Capturing the object early is not enough
  by itself: `saveCur()` DELETES an empty position's own entry the instant
  the inspector taps away from it, including the very one this batch belongs
  to, mid-securing — and an object captured before that delete survives in
  memory under no key the round can ever read from again, decoded and
  orphaned. The fix captures the KEY (`curItem`, a string) before the slow
  part and derives `draft.positions[key] ||= {}` again afterward — the
  misattribution is fixed because the key is frozen before anything can move
  it, and the orphaning self-heals because a missing key is simply recreated
  (and one the inspector has meanwhile typed something real into is found and
  added to, never clobbered). `acceptVideo(f, posKey)` carries the same key
  through its own async gap (loading the clip's metadata) the same way,
  re-deriving at the moment of actual use rather than holding an object
  across it (`tests/curitemrace.cjs`).
- **A video clip was one of the six paths that returned the picker's own File
  to storage, and it was never actually closed.** `ownbytes.cjs`'s own
  history names it directly among the six; the other five were closed by
  making `ownBytes`/`intakeNoted`'s read unconditional at intake, but
  `acceptVideo()` never called either — a clip went straight from the picker
  into `p.video` with nothing between it and storage, on the exact platform
  this project has twice confirmed reclaims a picker's backing file on its
  own schedule. `reArmForSave()` does re-read every video's bytes, but only
  at SAVE, the safety net at the end of a round — not the earliest possible
  detection every photograph gets at intake, with the button disabled and the
  inspector still at the machine; a `reArmForSave` failure is also swallowed
  silently (`catch(e){}`), leaving a stale unreadable original in the record
  with nobody told. `acceptVideo` now reads the clip the same way a
  photograph is read at intake, replacing it with a File made from the page's
  own read bytes; a read that fails KEEPS the original (never discard
  evidence) and says so now, in the clip's own wording (`video_odd_own`, not
  the photograph one), while the inspector can still record it again
  (`tests/videoown.cjs`). The same investigation found `extOf()` — the
  function `attWrap()` uses to name a clip's own internal identity file —
  had no video branch at all and fell through to `"jpg"` for every clip,
  the identical "a wrong [type] is a lie the next reader believes" shape this
  function's own comment already warns against for a photograph, one call
  away.

**"MACHINE OVERVIEW AND ADDITIONAL PHOTOS" NEVER GOT THE RULE ALREADY SETTLED
FOR A COMPONENT'S OWN GALLERY.** Read off a real TK500 report, both pages
circled: "Chec photos from Machine overview and additional photos. Apply the
rule we have on photos with the components." A finding's own photo gallery
(`tiledRow`/`tileSize`, see the note above `capTile`/`capGallery`) has been
the standard, square, COVER-fit tile for a while — every photograph the same
size, filling a line edge to edge, cropped rather than padded. General
evidence — the machine's overview, plate and additional photographs — never
got it: `.shots`/`.genrow`, the older fit-inside-a-box (CONTAIN) technique,
sized each figure to whatever its own aspect ratio happened to leave it.
Eleven photographs on the real report printed at eleven different sizes,
none of them filling a line.

Four call sites carried the old shape, not one: `generalBlock()` (the
single-round report's own "General evidence"), `evidenceSections()`'s
`keepGeneral` branch (a wear round's trailing machine photographs), the
fleet/management summary's "selected evidence" card (up to four flagged
findings' lead photos), and the technical appendix's per-round
"photographs" and "general evidence" boards — the same "one fact fixed in
one place, not everywhere the shape recurs" gap this file has hit before.

`capTile()`/`capGallery()` are `tiledRow`'s own square, cover-fit math, with
the one thing a finding's own gallery never needed added back: a caption
UNDER each tile, because here every photograph is its own distinct fact
("Equipment overview", a component's own name) rather than four angles of
one finding sharing a single caption above the row. `genShot()` — which
returned a finished `<figure>` string — became `genShotItem()`, returning
`{u, capHtml}` instead, the bytes and the caption's own markup, so the tile
itself is drawn by `capTile()` at the sheet's standard size like everything
else on the page. All four call sites now build their board through
`capGallery()`; the retired `.shots`/`.genrow` CSS is gone, replaced by one
rule for the new `figcaption`.

Fixing the closing call sites cost the exact div-count mistake this file's
own rules warn against making twice: `.shots`/`.genrow` opened their own
wrapper div that `capGallery()`'s self-contained markup no longer needs, and
the two appendix call sites' surrounding `cont` string was written assuming
that wrapper existed — the first pass left one `</div>` short at both,
caught by counting the open tags in `cont` by hand rather than trusting the
old close count to still be right.

`tests/rptmirror.cjs`'s own "ONE PHOTOGRAPH CELL, ON EVERY CONTAINER" section
had encoded the OLD `.shots`/`.genrow` CSS-grid rules as part of its own
contract — asserting a `display:grid` rule that no longer exists is not a
passing test, it is a test that stopped testing anything the moment the
selectors it read went away silently. Rewritten to measure the real rendered
geometry instead of a CSS string: `.capgal-row` lays out as flex, and every
tile in it is the same fixed square, clipped (cover-fit), matching the
finding gallery's own tile size — built from a record `sectionsFor`'s
temporary host had already discarded by the time this section runs, so the
check now builds its own record and its own host rather than reading a DOM
node a prior section had already removed. `tests/unitgenphoto.cjs`'s
`hasGenRowClass` check (`/genrow/.test(html)`) is the same shape one call
site over, updated to check for `class="capgal"` instead. New
`tests/genevtile.cjs` proves the two call sites neither of those suites
reached — the fleet path's "selected evidence" card and the technical
appendix's own photo boards — render through the same function, at the
same tile size, each tile with its own distinct caption, and that no board
anywhere in the document still uses the retired markup.

**"THE LIST OF SCHEDULE INCLUDES ALL THE SCHEDULE IN 1C... WE SHOULD BE ONLY
PUTTING IN THE LIST THE COVERAGE OF CONDITION MONITORING."** Plan vs Actual's
main table (`renderPlanActualTab`/`paRows`) always listed every 1C work
order in one table — a tyre change or an engine overhaul sat in the same
rows, scored by the identical columns, as a Magnetic Plug round, with
nothing on the page saying which was which. Three design options were put to
the maintainer as a mockup (colour every row; hide the ones CM doesn't
track; both together) and the third was chosen.

`paCovered(r)` is the one new question — `info.types` truthy and non-empty —
and it says two different "no"s apart for the first time: a 1C maintenance
type nothing in `due.js` resolves to at all (`types: null`, a tyre or an
engine overhaul), and one that WOULD resolve but every round it named has
been taken off this machine by the site (`types: []`, `paHeldOff`'s own
shape) are both "not covered today", for different reasons, and neither was
ever a row CM was watching. `#paCmOnly` (persisted as `cm_pa_cmonly`, on by
default) filters the main table and its KPI tiles to covered rows only;
`#paCoverage` states the percentage from the SAME search/type/window-filtered
set the KPI tiles read, and — deliberately — does not move when the toggle
is flipped, because "how much of 1C's plan is CM's job" is a fact about the
plan, not about what happens to be on screen. Every row's own Service cell
carries a small coloured dot regardless of the toggle, so turning it off to
check the rest of 1C's plan never leaves a row ambiguous. `paCsv()` was
never filtered by scope in the first place and still isn't — the toggle is a
screen preference, not a data policy, so hiding a row from the table must
never also hide it from the export; a new `cm_covered` column says the same
fact there. `paWeekData` (the "Two weeks" grid) already excluded an
unmatched work order on its own, for its own stated reason — nothing about
it needed to change; only the main table and its KPI tiles had ever mixed
the two questions.

**AND THE PHONE WAS NEVER PART OF THIS DEFECT, WHICH IS ITS OWN THING WORTH
SAYING PLAINLY.** The natural next question — "this in mobile app also
right?" — has a real answer that isn't "yes, copy the toggle over":
`ingest_work_orders.py` cuts `data/schedule_slim.json` to open, CM-matched
work orders AT INGEST TIME (`if not w["cmTypes"]: continue` — 116 of 2,535
rows on the live fleet, by the ingester's own count), specifically so every
phone in the fleet isn't pulling the ~2,400 rows CM was never going to have
an opinion on, hourly, over what is often a poor signal. The phone's List
and Two Weeks views are therefore ALREADY, structurally, Condition
Monitoring's own list — there is no non-CM row on the phone to hide, so a
toggle there would always read 100% and do nothing. Read that way, "the
phone is what's confusing, the toggle is... in a different place" pointed at
a real but different gap: the phone's own "Show 1C schedule" checkbox
(`dueSchedOn`) is a genuinely smaller feature (it annotates a round already
in the list with 1C's plan date; it does not and cannot add rows), and nothing
on either the List or Two Weeks screen ever SAID that this list already is
CM's own coverage. A plain, static line (`due_cm_note`, "This is Condition
Monitoring's own list — 1C's other maintenance work is not shown here.")
now sits above both, echoing the dashboard's wording without sending a
single extra byte to a handset. `tests/pacover.cjs` proves the toggle
default, the standing percentage, the per-row dot in both toggle states,
that `paCsv()` is untouched by the toggle and carries `cm_covered`, that the
setting survives a reload, and that both phone views carry the identical
note.

**A CATCH-ALL CLASS IS NOT A FLEET, AND ONE ROUND ON IT IS NOT THE FLEET
SAYING SO.** Read plainly, with two screenshots: CN018 (a mobile crane),
GE100 (a generator), CD007/CD008 (compactors) and BL001 (a manlift) all
carrying a General Inspection / Filter Cut badge on 1C's own plan, on
handsets that have never walked a round of either kind. All five are class
GEN — the fleet's explicit "nobody has assigned this a programme" bucket
(`mobile/assets.js`'s own comment: "940 of the 1,128 machines here carry no
class at all"). Traced to `roundsOnClass()`'s own "done" rule, working
exactly as designed and exactly as it was fixed for the CD001/LD003 case
(see that entry, above): "a round walked on any machine of a class is that
class demonstrating the pairing." That is sound for a NAMED class — due.js
already states who is on HT or DOZ, so a genuinely homogeneous fleet's first
walked round is real evidence for the rest — and it is not sound for GEN,
which is two hundred unrelated machines wearing one label for no reason
beyond having nowhere else to go. One General Inspection walked on CN002 (a
crane, 2026-09-24) put the entire GEN bucket on a General Inspection
programme nobody had ever stated.

"More than one machine" was tried first and was not enough: the live folder
already held a SECOND real GEN round, on TK500 (a water truck), on the
SAME day — two genuinely different equipment types, but two, on the one
day GEN has ever had any history at all, is still coincidence-shaped
evidence for a bucket this size, not "the fleet's own practice."
`CATCHALL_MIN` (3) is the number of distinct machines a catch-all class
(GEN and its dropdown alias ALL) needs before `roundsOnClass()`'s "done"
rule treats a round as real, fleet-wide practice rather than a handful of
one-offs; a named class keeps the original single-round rule, unchanged,
because due.js's own onClass/byClass tables already say who is on it. The
fix lives at the one place this rule is actually evaluated for real —
`roundsOnClass()` in `mobile/index.html`, which `ingest/gen_class_rounds.cjs`
calls live (never a hand-copied table) to write
`ingest/class_rounds.generated.json`, which `ingest_work_orders.py` reads to
resolve every work order's `cmTypes` — the exact chain that painted the
badges CN018/GE100/CD007/CD008/BL001 carried. The dashboard's own
`dueNeverRows()` carries an inline reimplementation of the identical
"stated + done" rule (its own comment already says so) and got the same
`CATCHALL_MIN` bar, so the two screens cannot drift back apart, even though
that particular branch is presently masked by dueNeverRows()'s own
pre-existing, separate rule that a GEN/ALL machine is never proposed as
"never inspected" at all — a different, older rule, reasserted rather than
touched.

**NOTHING IN THE OVERDUE LIST IS NOT THE SAME DEFECT.** Asked in the same
report — Overdue is `dueRows()`, the phone's own interval math against ITS
OWN locally-held history, structurally unrelated to 1C's plan or to the GEN
fix above. Run against the fleet's real synced history it is not empty:
nine machines are genuinely overdue right now (seven Magnetic Plug rounds
including two forty-five days over, one Undercarriage round twenty days
over, one General Inspection). A phone that shows zero there most likely
has a stale local pull of the shared history, not a broken interval — this
was reported for a different phone than the one carrying the GEN badges and
was not chased further here.

`tests/gencatchall.cjs` proves the bar directly against `roundsOnClass()`:
no history at all puts GEN on nothing; one machine (the CN002 shape) is not
enough; two machines (the CN002+TK500 shape, same day) is still not enough;
a third distinct machine crosses the bar; the same machine recorded once is
still one machine, not three; a named class keeps the original single-round
rule; and the pre-existing GEN exclusion from "never inspected" is
unaffected either way — proven so a future change to the catch-all bar is
never confused with that separate, older rule.

**"CAN WE USE 1C LIST FOR THE MEANTIME... OR WE HAVE A COMPARISON."** Asked
plainly after the GEN fix above: is the schedule the established interval
table (`due.js`) or 1C, and could 1C simply replace it. Both are real, and
neither should replace the other for now — the established schedule covers
350 machine/round pairs on a live phone where 1C's own plan covers 25, and
1C only ever has an opinion once it has actually raised a work order, which
this project's own "1C plan" tab entry (above) already explains is usually
slower than CM's own cadence. What the site actually asked for, once that
tradeoff was on the table, was a way to SEE whether the two agree rather
than pick one.

`scheduleCompareRows()` (mobile/index.html, and the office's own mirror in
dashboard/index.html) answers that, deliberately scoped to the
INTERSECTION — the same shape `duePlanRows()`/`planRows()` already use for
"1C plan" as a scope of its own rather than a filter on Overdue/Due soon: a
row needs BOTH a CM-computed due date (this app has walked the round on
this machine before) AND 1C's own nearest planned date for the SAME machine
and round, searched across 1C's WHOLE plan rather than the agenda's
one-week-back-to-one-week-ahead window, because a plan two months out still
answers "does 1C agree with us." `CMP_AGREE_DAYS` (7) is the bar between
"the two schedules agree" and "they diverge," on both surfaces identically.
A new "Compare" scope sits beside Overdue / Due soon /
Never inspected / 1C plan / Deferred / (Completed) / All, adding to none of
them, for the identical reason 1C plan does not: two questions answered by
one number trust neither. Each row states both dates and the gap in words —
"Ours 04.10 · 1C 26.10 · 1C 22 d later" — because the point is to let a
reader judge for themselves, not to hand down a verdict.

**AND BUILDING IT FOUND A TAB THAT HAD NEVER ACTUALLY WORKED.** The office's
Inspection Schedule reads its scope off `#ddScope`, a visually-hidden
`<select>` the segmented tab row writes to (`$("ddScope").value =
b.dataset.dd`) — and that `<select>` had `<option>` elements for over, soon,
due, never, put, done and all, but **never for `plan`**. Assigning a
`<select>`'s `.value` to a string with no matching `<option>` is not an
error and not a no-op: the DOM silently resets it to `""`, so every click on
"1C plan" set `scope` to nothing, `renderDueTab()` fell back to its own
`||"over"` default, and the segmented control repainted itself showing
*Overdue* highlighted — the tab looked like it worked and always showed
overdue rows instead. `duePlanRows()` itself was never wrong, and every test
of it (`progchg.cjs`, and the phone's own `dueplan.cjs`) called the function
directly rather than clicking the real control, which is exactly why this
survived as long as it did — found here only because adding "Compare" meant
adding its own `<option>` and asking why "plan"'s wasn't already there.
Fixed the same way: `<option value="plan">`/`<option value="cmp">` added
to `#ddScope`. `tests/schedcompare.cjs` proves both tabs by clicking the
real segmented buttons, not by calling the render function, which is the
one thing that would have caught this the first time.

**THE CORRECTION PANEL'S "COMPONENT (POINT)" SELECT HAD NOWHERE TO GO ON A
REGISTER ROUND.** Read off a real INSP finding, circled: "cannot change the
Component. we should be able to edit. And ensure that the photos inside will
move or rename also, right?" `pointOptions()`/`orphanPointOptions()` built
the select from `points.js`'s `PTS.CLASSES` catalogue alone — which has
never carried INSP or TEMP's own vocabulary (`compNameOf`'s own comment
already states it: "INSP and TEMP only... the rounds that address register
components are these two"), only MP/FC's plug positions. So on any INSP/TEMP
finding the picker had nothing to offer beyond whatever handful of points
already happened to be on THIS round — the exact "component (point) cannot
be selected" shape build 257 already fixed once for MP's own vocabulary
(`tests/edswap.cjs`), recurring one layer over for the register's, because
the fix was written at the older catalogue and never extended to the newer
ISO 14224 one `mobile/hme.js` carries.

The select now also offers the machine's own real components:
`componentsForUnit(unit)` (dashboard/index.html) mirrors the identical
lookup the phone's own capture-time picker already uses to build its own
walk — `ASSET_BY[unit]` → `CLASS_BY[a.cat]` (or its class fallback via
`HME.prefixClass`) → a model-specific `HME.models[a.mk]` list where one
exists, else the class's own `.components` — so a technician correcting a
finding chooses from the same catalogue an inspector would have picked from
at the machine, not a hand-rolled subset. `orphanPointOptions()` is the one
function both the Edit panel's Component select and the orphan-photo
assignment picker (`openOrphan`) already share, so both screens gained the
fix from one change rather than two.

**AND A COMPONENT CORRECTION HAD NO MIRROR OF THE ROUND-LEVEL PROTECTION A
RE-FILED ROUND ALREADY HAD.** `photoBases()`'s existing `_wasKey`/`_moved`
mechanism generates filename candidates under BOTH a re-filed round's new
AND old equip/date/type — so moving a WHOLE round never orphans its
photographs. Moving one FINDING's own component never got the same
treatment: `CMEdits.apply()` already marks a corrected item with `_from`,
the key it moved away from (this is how the correction stays reversible and
traceable at all), but `photoBasesFor()` — the legacy filename-PREDICTION
fallback `mediaOf()` falls back to for any round with no attachment
manifest — only ever built candidates under the item's CURRENT key. A
Component correction on a pre-manifest round would have silently orphaned
its own photograph, the exact loss the maintainer's own question was asking
whether this project had already prevented. It had not. `photoBasesFor()`
now also tries `_from` when it differs from the current key, appending
those candidate names rather than replacing the current ones — a modern,
manifest-carrying round (`attOf()`) was never at risk in the first place,
since its filenames are explicit and were never derived from the key at
all. `tests/edcomp.cjs` proves both halves against a real register round
with no manifest: the select offers a real, distinct, unused component;
saving moves the finding and marks `_from`; and the photograph is still
found under its old name afterward.

**A DEEP AUDIT OF THE MOBILE CODEBASE, NOT PROMPTED BY A FIELD REPORT.** Asked
plainly to keep checking the app for bugs until none were left, six parallel
readers each covered one subsystem of `mobile/index.html`, cross-checked
against this file's own defect history so nothing already fixed was
re-reported. One reader (bootstrap/state/asset code) found nothing solid
after a careful pass, confirmed against real fleet data rather than
inspection alone. The other five surfaced real, previously-unfixed defects,
verified against the running code before anything was changed:

**A QUEUE THIS PHONE CANNOT READ WAS REPORTED AS "READY."** `yardVerdict()`
— the readiness card's own verdict — names every key it checks
(`storage`/`offline`/`dest`/`refs`/`queue_recover`/`queue_stalled`/
`storage_nowrite`/`queue`/`build`/`bg`/`camera`) and falls through to a
generic `has("warn")` catch-all ("Ready — some data is old") for anything
it does not name. `yardCheck()`'s own queue step already adds a row keyed
`"queue_unknown"` when `dbAll()` fails — the exact "a queue that cannot be
read is not an empty queue" case this file's own rules already state for
the header pill (`net_qbad`, `netState()`'s own comment: "before failing,
long before all sent... the one state in which no other verdict is
available") — but `yardVerdict()` never named that key, so a phone whose
IndexedDB queue read failed was told "Ready" on the one card built
specifically to say when it is not. `yardVerdict()` now names it
(`rdy_v_qerr`, ranked with the other queue verdicts, above the milder
catch-all), matching the severity `netState()` already gives the identical
fact one screen over.

**A ONE-OFF SLOW ANSWER READ AS THE SAME "SETUP NEEDED" AS A PHONE NEVER
INSTALLED AT ALL.** `yardVerdict()`'s `hasKey()` folds EVERY non-ok row
under one key into that key's own fixed verdict, regardless of the row's
own severity — so `swAsk()`'s 4-second health-probe timeout (a "warn" row,
worded "Try again in a moment") shared the `"offline"` key with the
genuinely bad case ("this phone was never installed for offline use"), and
both produced the identical `rdy_v_setup` ("Setup needed before you go")
headline and push notification. A slow reply under load — plausible, and
explicitly anticipated by the row's own wording — read as a setup failure
needing action before leaving, at the same urgency as one that actually
does. The timeout case now gets its own key (`offline_slow`) and its own,
milder verdict (`rdy_v_recheck`, "Ready — recheck in a moment"), which is
not in `YARD_LOUD` and so never fires a notification either.

**THE STALLED-QUEUE DETECTOR ASKED THE WRONG HOST WHETHER THE SERVER WAS
REACHABLE.** `yardCheck()`'s `reach` (whether the queue's own "stalled, not
merely waiting" verdict may fire) read `U.okAt` — stamped only when the
BUILD check reaches GitHub Pages (`checkForNewBuild`) — instead of
`netOkAt`, stamped only by a real reply from the upload backend. This file
already states, at length, that Pages and the upload backend "fail
independently" and a phone must never read one as evidence about the other
(`UPD.dataOk`'s own comment, a few hundred lines further down the same
file) — and the stalled-queue check did exactly that: Pages reachable while
the upload backend had been down for hours could mislabel a merely-waiting
queue as "stalled, needs assistance," and the reverse (Pages briefly
unreachable, backend fine) could hide a genuinely stalled one. Reads
`netOkAt` now, the same evidence `UPD.dataOk` already trusts for the
identical distinction.

**A DEFERRAL AND A COMPLETION ON THE SAME DAY COULD NEVER ANSWER ONE
ANOTHER, IN EITHER ORDER.** `deferState()` compares `d.at` (the deferral's
full ISO timestamp, stamped to the second on purpose — see its own history
above) against `last.d` (a walked round's date, bare `YYYY-MM-DD`, no time
of day) with a plain string `>=`. A longer string that shares a shorter
one's own prefix always sorts as `>=` it, so on any SAME calendar day
`"2026-09-20T09:00:00.000Z" >= "2026-09-20"` is true regardless of whether
the round was actually walked before or after the deferral that morning —
an inspector's own-shift deferral and a colleague's completion later the
same day, in either order, left the round reading "put off" until a LATER
date's round eventually superseded it, potentially for good if none came.
Since `last.d` carries no time of day, the comparison can only ever be
honest at day granularity: it now compares `last.d` against the DATE
portion of `d.at`, so a round walked on or after the deferral's own day —
same day included — answers it.

**A STALE SEARCH RESULT FROM ONE TAB SURVIVED INTO ANOTHER.** `#dueFindMsg`
is shared by the 1C PM and CM tabs, each writing it only `if(dueView===
"pm"/"cm")` — and the RTW tab never touches it at all. Switching to RTW
after searching on PM or CM left that tab's own "N found" / "nothing found
matching X" sentence on screen, above a list it no longer describes.
`renderDue()` now clears it before repainting all three tabs; the PM/CM
branches still repopulate it a line later when they are the active view.

**A TEAM ROUND'S FINDINGS PRINTED IN ENGLISH REGARDLESS OF THE REPORT'S OWN
LANGUAGE.** `recToExport0` (the uploader) freezes a position's defect,
cause, action and detection-method text to English at capture time,
ALONGSIDE the raw code every other reader of a LOCAL round resolves fresh
through `defectLabel()`/`causeLabel()`/`actionLabel()`/`detectLabel()` at
report-build time, in whichever language the report is being made in
(`rptRecords`, this phone's own PDF). `teamRecToReport` — the reader for a
round SYNCED FROM ANOTHER PHONE — read the pre-baked English fields
directly instead of the raw codes sitting right beside them
(`defectCode`/`causeCode`/`action`/`detection`), so opening a colleague's
round for a Russian or bilingual PDF printed every finding's defect, cause,
action and detection method in English, while an identical finding on a
LOCALLY-captured round on the same document read correctly. Now resolved
fresh from the code, exactly like `rptRecords`, falling back to the baked
English text only for a team round old enough to carry no code at all;
`actionAlt` — which the Action cell's bilingual print depends on
(`T.both`) and which `teamRecToReport` never set at all — is set the same
way `rptRecords` sets it. `prioLabel` had the identical gap and got the
identical fix.

**THE ONE SENTENCE WARNING A TEAM REPORT IS INCOMPLETE COULD BE IN THE
WRONG LANGUAGE.** Every string on a team round's PDF is built inside
`withRepLang(fn)`, which swaps `lang` to the report's OWN chosen language
only for the duration of that one call. The three `addNote(...,
"rep_nophoto_part"/"rep_nophoto_net"/"rep_nophoto_off"/"rep_nophoto_nodrive"
, ...)` calls in `$("roundRpt").onclick` ran as plain statements AFTER the
preceding `withRepLang` calls had already restored `lang` to the phone's
live UI language — so a Russian-UI phone building an English-only report
for an English-speaking engineer wrote the one sentence warning the sheet
might be missing photographs in Russian, the rest of the document in
English. All three calls are now wrapped in `withRepLang`.

**A REJECTED GALLERY PICK LEFT A PHANTOM POSITION BEHIND, AND SO DID A
TOGGLED-OFF LUBRICATION CHIP.** Every position-mutating handler in this
file cleans up an entry that ends up empty (`if(!hasData(p) && !p.wo)
delete draft.positions[key]`) — except two. `addPicked()` pre-creates
`draft.positions[posKey]` unconditionally before any file is processed;
when the only thing picked is a video clip `acceptVideo()` then rejects
(too long) and nothing else lands, the position is left as an empty `{}`
with no cleanup. The `#lubeEvid` click handler has the same gap: `curP()`
also creates the entry unconditionally, and toggling an evidence chip on
then off again (a fitter correcting an accidental tap) left the same
phantom behind. Neither is cosmetic: Save's own "nothing to record" gate
(`if(!Object.keys(draft.positions).length)`) counts raw keys, not
`hasData()`-filtered ones, so a round consisting solely of a rejected video
attempt, or a toggled-then-untoggled evidence chip, saved and queued for
upload as a real round instead of being refused. Both handlers now carry
the same cleanup guard every other one already has.

**A RECEIPT FROM A WRITE-ONLY MIRROR COULD OVERWRITE THE ONE FROM THE
BACKEND EVERYTHING ELSE READS.** `RCPT`/`STORED` are reset once per RECORD
and shared across every destination in that record's upload loop —
`gas` AND `mirror` can both be active for a month at a time during a
backend changeover (see `upload-defaults.js`'s swap/retire mechanism) — and
`putOne`/`putBatch` wrote a destination's receipt into these shared maps
keyed only by filename, with no destination of its own. Whichever
destination finished LAST for a given file silently overwrote the other's
entry, even though `gas` is, by this project's own stated design ("This is
the ONLY destination the app reads from," the settings help text for that
slot), the sole backend `attReceipt()`/`serverHolds()`/the dashboard/every
report ever reads from. A mirror-only receipt — successful or a genuine
verification failure — could therefore silently replace `gas`'s own true
receipt for the identical file, corrupting the evidence `serverHolds()`
uses to decide whether a now-locally-unreadable photograph can safely be
skipped. Both write sites are now gated on `UP.id==="gas"` — a write-only
mirror destination no longer touches either map.

**TWO CONFIGURABLE DESTINATIONS NEVER GOT THE FIX FOR "PRESS SYNC FOUR
TIMES."** This file documents at length that a flat `fetch()` timeout kills
a real-size upload on a slow link before it finishes, and that `postT`
(XMLHttpRequest, with separate idle/reply/max clocks) was built specifically
to fix it — but only `putOne`'s `gas`/`mirror` branch ever calls `postT`.
The `pa` (SharePoint/Power Automate) and generic `post` destinations — both
real, user-configurable options in Settings, and neither ever batches, so
every photograph to either goes through this single-file path — still call
`fetchT` with no timeout argument, defaulting to the flat 90-second
`UP_TIMEOUT`. A real-size photo or clip on a slow link reproduces the exact
documented failure for either destination. `fetchT`'s single abort timer
cannot be given `postT`'s finer idle-vs-reply distinction without changing
these destinations' own request shape (their JSON body and headers, which a
live Power Automate flow may already depend on) — so both now pass
`UP_CLOCKS.max` (15 minutes) as their deadline instead, the same ceiling
this project has already established as the correct one for how long a
photo upload may reasonably take, without touching either request's shape.

Targeted regression run (dbnullerr, curitemrace, gallerybatch, videoown,
needgrade, tempgrade, duecm, duepm, thawkey, deferwhy, dueplan,
schedcompare, onevisit, recovery, upload-recovery-edge, upload-chunk-merge,
sync-writeback-race, teamedit, teamphoto, teamheal, teamtray, rtw, updretry,
upidle, confirm, edcomp, orphan, orphanphoto, machphoto, refile, refile2,
photomove, lint, static, audit-scan, crawl, norej, phase6, fe, tabsa11y,
falang, terms, rtwoffice, schedstrip) passed clean.

**DASHBOARD REDESIGN, PHASE 4 CONTINUED: THE COLUMN FILTER REACHES FOUR MORE
TABLES.** Defects Raised and the Maintenance Actions register got the
per-column filter row (`cwColQ`/`cwWordMatch`/`.cwfh`/`.cwcf`, see those
entries above) first; asked to "start the column filters for the remaining
tables," the same pattern is extended to Fleet/Overview, Plan vs Actual, the
Lubrication fleet matrix and the Inspection Schedule (Due) tab — every table
on the dashboard wide enough to need one now has the identical row: a second
header `<tr>` under the sortable one, one plain-text input per column,
focus/caret capture-and-restore around the wholesale rebuild, an
`aria-label` built from `cw_colfilter_aria` (no new i18n key needed — the
same label works for every column on every table), and an `e_nofilter` empty
row when a query matches nothing rather than replacing the whole panel.

**Equipment History was investigated and deliberately left out.** Its list
view is not one flat table — `renderHistList` builds a SEPARATE `<table
class="grid">` per visit (one round, its own positions as rows), stacked
under a heading with the date, inspector and signature for THAT round. A
column filter answers "narrow this one big list to rows matching X"; this
page already answers a different question ("show me one machine's own
history"), through the equipment combobox and the existing global filter
bar (type/class/grade/period/status/search), which already narrows the
rounds and positions shown. Forcing a filter row onto every one of a
machine's dozen small per-visit tables would repeat the same six inputs a
dozen times down the page for no reader benefit — the wrong shape for the
question this screen answers, not an oversight.

**FLEET/OVERVIEW'S FILTER ROW MOVED THE PAGE PAST ITS OWN HEIGHT BUDGET, AND
THE BUDGET WAS WRONG TO KEEP.** `tests/overview2.cjs` asserts the whole
Overview tab stays under 2.3 "screens" at 1366×768 with 600 inspections
loaded, specifically because nothing on the page may draw the whole
dataset — the Fleet table itself was always meant to stay at ten rows
regardless of scale, which the same assertion still proves. Adding the
`.cwfh` filter row (one FIXED row of chrome, not one per data row) pushed
the real number to 2.33: a small, foreseeable, one-time cost from a
deliberately-requested feature, not a regression in the thing the test
actually guards against. The budget moved to 2.4, with a comment recording
what changed it and why — the same "ask the app, don't keep a stale copy of
its own arithmetic" reasoning `tests/rptfit.cjs` and `tests/progchg.cjs`
already carry for the identical situation (a real, asked-for change that
legitimately moves a number a test had pinned).

**KEY[u]'S SORT VALUES AND ITS DISPLAY TEXT WERE NEVER THE SAME THING, AND
FILTERING NEEDED THE SECOND ONE.** `renderFleet`'s existing `KEY[u]` object
holds SORT keys — a numeric attention rank, a day-count, a sentinel string
like `"￿"` for "nothing here" — chosen so `Array.prototype.sort` orders
rows correctly, never meant to be read by a person. Filtering by column text
needed the actual rendered words ("Priority required", an owner's name, a
due date), so `KEY[u]` gained a `disp` sub-object, computed once per machine
alongside the sort keys from the exact same source values (`ownersOf`,
`actDueOf`, `topFinding`, `TYPE_LABEL`) rather than re-derived a second,
possibly-disagreeing way — this project's own "read cells by what they ARE"
rule, applied to a table that had never needed a second reading of itself
before. The `OVERVIEW_TOP`-truncation-to-ten and the "N of M" text both
now read the FILTERED set (`shown`), matching how the existing "Show all"
button already treats the class/type/grade/search bar's own filtering.

**PLAN VS ACTUAL'S THREE ROW SHAPES EACH NEEDED THEIR OWN COLUMN TEXT.**
`paColVal(r,k)` mirrors the same fields `stChip`/`svcCell`/`deltaTxt` already
render, in plain text rather than marked-up HTML — an ordinary CM row, a "no
CM round anywhere near this" row, and (on the Compare scope) a row carrying
1C's own nearest date all answer the six columns differently, and the filter
reads whichever shape the row actually is rather than assuming one.

**THE LUBRICATION MATRIX HAS NO FIXED COLUMN LIST, SO THE FILTER ROW ISN'T
ONE EITHER.** Every other table's columns are a static array; this one's are
whichever compartments the class-filtered machines actually carry
(`colSet`), so the filter row is built from that same `colSet` — one input
for "Machine" (`mdl`, the one column every class shares) plus one per
compartment actually on screen. `lubeColVal(r,k)` reads the identical
product text the cell already shows (what is recorded, or failing that what
the standard wants), so typing a product name into a compartment's own
column finds every model carrying it, on standard or not. **A pre-existing
label was reused into a lie and caught before shipping**: the "N hidden"
line under the sheet said "hidden by the class filter" — true when the
class chip was the only thing that could ever narrow the count, false the
moment the new column filters can narrow it too. Fixed by widening the
wording ("hidden by the filters") rather than leaving a label that names
only one of two possible causes.

**THE DUE TAB'S THREE ROW SHAPES (1C PLAN, NEVER-INSPECTED, ORDINARY) EACH
GOT A TEXT READING TOO, AND ONE BUG SURFACED WRITING THE TEST FOR IT.**
`ddColVal(r,k)` reads whichever of the tab's three row shapes `r` actually
is for each of six columns (unit, round, last, due, rate, why) — the "why"
column in particular carries a work order's plan-vs-actual note, a
deferral's own reason, 1C's compare note, or a wear-round hint depending on
shape, and the filter reads all four rather than only the ordinary case. The
action column (Start/Defer buttons) carries no text of its own and was
correctly left out. Writing `tests/dashdue.cjs`'s own assertion for this
caught a TEST bug, not an app one: a `document.querySelectorAll('...td b')`
selector meant to read the Unit column's bold text also matched the Due
column's own `<b>` (used for styling an overdue date red), so a one-row
result read back as two — `td:first-child` narrows the query to the column
actually being asserted about, the same "read the cell you mean, not every
bold tag on the row" lesson this file already states for the app's own code
applied to a test reading the DOM back.

Extended `tests/overview2.cjs`, `tests/pacover.cjs`, `tests/lubemtx.cjs` and
`tests/dashdue.cjs` (each screen's own existing suite, not four new files)
with a section proving: the filter row exists with one input per column,
each is `aria-label`led for a screen reader, typing an exact value into its
own column narrows to only matching rows, focus and caret survive the
wholesale table rebuild on every keystroke, and a query matching nothing
shows the `e_nofilter` empty row rather than breaking the table. All four
suites, plus `phase4`, `phase6`, `dashui`, `lint`, `static`, `tabsa11y`,
`schedcompare`, `dueplan`, `progchg`, `gencatchall`, `lube`, `lubegap`,
`lubeovr`, `lubecap`, `lubesync`, `lubetab`, `luberef`, `lubestd`, `lubrpt`
and `lubekeep`, passed clean.

**AND THE FULL SWEEP FOUND THE ONE THING THE TARGETED RUN NEVER LOOKED
AT: "THE OVERVIEW ANSWERS BEFORE IT SCROLLS."** `tests/layout.cjs` — not
one of the suites re-run above, because nothing about the column filters
looked like it would touch layout at a glance — asserts the Fleet table's
FIRST DATA ROW sits above 768px with no scrolling at 1366×768, a stricter,
more literal promise than `overview2.cjs`'s own "stays near two screens"
scroll-height budget (which that suite's own budget move already covered).
The new `.cwfh` row pushed it to 771 of 768 — three pixels of scroll a
reader would need to do that this table has never asked for before. Fixed
at the row's own CSS, not the test: `th.cwfh`/`input.cwcf`'s padding
dropped to 1px and the input's font to 11px with an explicit 1.3 line
height, shaving the row to where the first data row lands at 763 of 768 —
comfortable margin, not a hairline pass. This is shared CSS, so the same
saving applies to all four tables that carry the row, not only Fleet.
`layout.cjs` passed clean afterward; the full sweep was restarted from a
clean state rather than trusted with one already-known failure sitting in
its log, so the final result is an honest all-pass, not a pass with an
asterisk.

**"CONDITION TREND" WAS A CHART OF HOW MANY ROUNDS WERE WALKED, WEARING A
CHART OF CONDITION'S CLOTHES.** Asked plainly, with a screenshot: "the
Condition trend is so not good to the eyes, not clear. Maybe change to
condition by no of inspection." The panel's own three real months told the
story on its own — July: 60 findings from 3 rounds; August: 384 from 15;
September: 311 from 27 — and the note above it read September as "40% above
the previous three months," a real number computed correctly off raw counts.
It was still the wrong answer to the question a reliability manager actually
asks. Findings per inspection — the honest rate — FELL over the same three
months: 20.0, 25.6, then 11.5. September looked like the worst month on the
chart and was, findings-per-round, the best of the three: the raw-count
trend was almost entirely a chart of inspection VOLUME (3 → 15 → 27 rounds a
month) wearing condition's clothes, the identical shape this file's own
"Defects raised" and "1C plan" entries already name for a different pair of
columns — one number answering a different question than the one printed
above it.

`renderTrend()` (dashboard/index.html) now stacks by RATE — `findings ÷
rounds`, per severity, per month — never by raw count. Stacking order and
"worst on top" are unchanged; only the denominator is. The bold number over
each bar is the rate to one decimal (`fmt1`, new — a rate is never a whole
number, and rounding 11.5 to 12 next to 25.6 rounded to 26 throws away the
only thing worth showing); the inspection count that used to sit under the
number as its only context is unchanged in place, now doubling as the
rate's own denominator. The trailing-3-month comparison the sentence below
the chart states in words is now the same rate, not the same raw count, and
is ALSO drawn as a thin dashed reference line inside every bar's own track
(`.tref`, CSS `.tstack{position:relative}` + an absolutely-positioned
`border-top`) — so a bar sitting above or below the recent baseline reads
at a glance, the same figure the sentence names, without requiring the
sentence to be read first. The guard against calling a direction off too
little data is unchanged in its basis (raw finding counts, because a rate
built from three findings is exactly as noisy as three findings are) —
only its wording moved from "too few a month" to naming the inspection
count directly, since that is now the number the reader needs to judge
the rate by.

**THE FIRST DRAFT PUT THE DASHED LINE'S OWN LEGEND WHERE THE TREND KEY
LIVES, AND REPRODUCED THE EXACT REGRESSION THIS FILE'S OWN COMMENT ALREADY
WARNED ABOUT ON THE LINE ABOVE IT.** `renderTrend()`'s own comment already
states the reason the severity key rides on the panel's title line rather
than as a chart legend: "A legend of its own cost a row of the panel and
pushed the columns into a shorter box." Adding a sixth entry ("trailing
3-month average") to that five-entry row did precisely that: `#trendKey`
wrapped onto a second line at the trend panel's own (narrower, `g5`) width,
pushing `#trendChart` a full row below where `#covTbl` sits in the
matching, wider (`g7`) panel beside it — `tests/overview2.cjs`'s own
"compliance and trend sit on one row" check, which asserts the two panels'
tables start within 60px of each other, caught it immediately (771 vs 339,
well past the tolerance). The explanation moved to where it costs nothing:
the panel's `tr_sub` text (read from the Definitions control) states the
dashed line's meaning once, and the line itself now carries a native
`title` tooltip with its own value — real information, delivered on
hover, with no row of chart height spent explaining it. `overview2.cjs`,
`cover.cjs` and `queue.cjs` — the three suites that read `#trendChart` at
all — pass clean against the corrected version.

**A LINE INSERTED BEFORE THE BARS IT SITS BEHIND WOULD HAVE STOLEN THE
ROUNDED TOP CORNER FROM THE WRONG ELEMENT.** `.tstack i:first-child{
border-radius:5px 5px 0 0}` rounds whichever element is the stack's first
DOM child — ordinarily the critical (`s-cri`) segment, always rendered even
at zero height, always first. The reference line was first drafted as the
FIRST child of `.tstack`, ahead of the four severity segments — harmless to
layout, since it is `position:absolute` and out of flow, but `:first-child`
counts DOM order, not paint order, so it would have handed the rounded
corner to an invisible dashed line instead of the visible top segment on
every bar. Moved after the four severity `<i>` elements in source order;
paints identically either way since it is positioned absolutely, and the
real first child stays the real first child.

**THE METRIC WAS FIXED AND THE PANEL LOOKED THE SAME, WHICH READ AS "NOTHING
CHANGED."** Read plainly, after the rate-based redesign above shipped:
"thats it you did not even change visual?" — a fair reading of the screen.
The fix corrected the number the chart was built from; it left the chart
LOOKING like the same five stacked bars in the same five colours, because
the direction the maintainer was actually asking about — better or worse —
had never had a shape on screen of its own. A reader had to read the
sentence under the chart to get it, every time, and a paragraph is not a
glance. `#trendDelta` (`.tdelta`, next to the "Condition trend" title, same
row) is that shape: a small coloured pill — green "▼ 48%", red "▲ 63%", or
a neutral "≈ steady" — carrying the identical verdict `tr_worse`/
`tr_better`/`tr_flat` already compute, read the way this page already
teaches a reader to read a verdict (the grade mix strip, the compliance
figure) rather than a new convention invented for one panel. It is empty,
not present-but-blank, in every state that already withholds a direction
(`tr_none`, `tr_short`, `tr_thin`) — a pill with nothing in it would be a
verdict about data too thin to have one. The sentence stays underneath,
unchanged: the pill is the one-glance answer, the sentence is where the
numbers a pill cannot hold still live, the same "hero figure plus its own
description" pairing the Compliance panel's own `cpv`/description pairing
beside it already uses — reused, not invented twice.

**THE PILL'S OWN CSS CLASS COULD NOT LIVE WHERE THE FIRST DRAFT PUT IT.**
`.tdelta.worse`/`.tdelta.better`/`.tdelta.flat` are compound selectors — both
classes on the SAME element — and the first draft built the coloured state
as a nested `<span class="worse">` inside the `#trendDelta` container that
already carries `class="tdelta"`, which needed a descendant selector
(`.tdelta .worse`) to ever match anything. Caught before it shipped by
reading the rendered `className`/computed colour rather than trusting the
markup looked right: the fix sets the state class directly on `#trendDelta`
itself (`tdEl.className = "tdelta " + cls`) — one element, one class list,
the compound selector it was written for.

**THE PILL ADDS TO THE HEADER ROW THE FIVE-ENTRY LEGEND ALREADY FILLS, AND
GOT THE SAME REGRESSION CHECK BEFORE SHIPPING RATHER THAN AFTER.** The
identical trap the dashed-line legend entry hit two entries above this one
— `.secthd{flex-wrap:wrap}`, and a wrap here pushes `#trendChart` a row
below `#covTbl`, tripping `tests/overview2.cjs`'s "compliance and trend sit
on one row" check. Run deliberately before calling this done, not
discovered by it: a short pill ("▼ 48%", "▲ 63%") is narrow enough that the
row stays at one line (measured -392 vs -352, both suites' own tolerance is
60px) where the sixth legend entry was not. `overview2.cjs`, `cover.cjs`,
`queue.cjs` and `layout.cjs`'s own first-row-in-view check all pass clean
against the pill in place.

**A TRANSACTION CAN FIRE BOTH `error` AND `abort` FOR ONE FAILURE, AND
`dbPut`/`dbDel`'S `fail()` HAD NO GUARD AGAINST RUNNING TWICE.** Found
running the full sweep after the trend-pill build above, not from a field
trace — the routine, targeted regression pass around it had already gone
clean. `tests/sync-writeback-race.cjs` §7 (three forced write failures
must cross `DB_RECONNECT_AT` and land `dbFailStreak` back at exactly 0,
"evidence a reconnect fired") started failing intermittently, at streak 1
instead of 0, on code this session had not touched — `git diff` on
`mobile/index.html` across both commits showed nothing but the `?v=` bump.
Reproduced 2 of 3 runs even standalone, ruling out sweep-only system load
as the cause.

Instrumented directly rather than guessed at: logging every
`IDBObjectStore.put()` call and its transaction's terminal event showed
exactly the three calls the test makes, three explicit aborts — and the
THIRD transaction's `onabort` AND `onerror` both fired for the identical
failure. `dbPut`'s `fail(phase, fallbackMsg)` calls `dbWriteFail(...)`
unconditionally on every invocation, with no guard against being called
twice for one transaction — a `Promise` only ever settles once, so the
REJECTION looked idempotent from outside, but `dbWriteFail()` runs
synchronously inside `fail()`, BEFORE the (harmlessly idempotent) `rej(e)`
call, so its side effect — `dbFailStreak++`, and past `DB_RECONNECT_AT`,
`dbReconnect()` — fired twice for a write that failed once: the first
event crossed the threshold and reset the streak to 0, the second
incremented it straight back to 1, before the test (or a real caller) ever
saw either.

This is not only a test artifact. An explicitly-aborted transaction with a
request already in flight firing both the request's bubbled `error` and
the transaction's own `abort` for the same underlying failure is ordinary
IndexedDB behaviour, not a browser bug or a Playwright quirk — a real
device hitting one genuine write failure could double-count it, reaching
`DB_RECONNECT_AT` (3) after only two actual failures, or reconnecting the
live connection this project already ships specifically because D1ZMK6
kept failing the same write 19 times in a row on one connection (see the
watching-build-420 entry above) sooner and more often than the threshold
was ever meant to fire it. `done` (a one-shot flag, set on the FIRST
terminal event — `complete`, `error`, or `abort`, whichever the browser
reports first — and checked before `fail()` or the success path do
anything) makes both `dbPut` and `dbDel` act on exactly one outcome per
transaction, matching what every caller of `dbFailStreak`/`dbWriteFail`
has always assumed was already true. `dbnullerr.cjs`, `recovery.cjs`,
`confirm.cjs`, `redraft.cjs`, `upload-recovery-edge.cjs`,
`upload-chunk-merge.cjs`, `postsave.cjs`, `wakehold.cjs`,
`curitemrace.cjs`, `videoown.cjs`, `static.cjs`, `lint.cjs`,
`audit-scan.cjs`, `crawl.cjs` and `norej.cjs` — every suite exercising
`dbPut`/`dbDel` in any way — pass clean against the fix; `sync-writeback-
race.cjs` §7 itself passed four consecutive runs after it, having failed
two of three before.

**DAY SUMMARY, DEFECT STAGES, AND WHAT 2.4 MEANS (build 578, CM_DAYSUM_V1 + CM_PLAIN_V1, Rickie 04.11.2026).**
Reports carries "Day summary for the e-mail" (`dashboard/day-summary.js`, both office pages, EN/RU): pick a
day (and an inspector), tick rounds, and it builds one row per recorded position — date, unit, component, type
of defect, description, defect/WO no., priority, severity. A Normal position carries the severity only; a
position nothing was recorded on is left out; a round with more than 12 points lists the non-Normal ones and
one line for the rest. "Copy table for e-mail" puts inline-styled HTML (mail programs keep nothing else) and a
tab-separated copy on the clipboard; CSV too. It only reads RECS through the page's own `sevOf` / `prioName`.
Defects raised: stage chips All / Registered / In progress / Completed (`cwStage`: 1C's status text, and a WO
number means in progress), a Work order column, "WO missing" in red on an in-progress defect with no number,
and "Raised by" shows 1C's "Initiator WR" (new `raisedBy` in the ingester) with the CM name on its tooltip and
as the fallback; the Status cell still prints 1C's own text, coloured by stage. The Condition trend says under
the chart what its two numbers are (findings per inspection; inspections that month). `tests/daysum.cjs`.
`tests/cmraised.cjs` fails between 00:00 and 12:00 site on the live branch too (it compares 1C dates with the
UTC day) — not caused by this build.

**NOTES INTO (i), POINT TO READ, SHORT CARD LINES (build 580, CM_PLAIN2_V1, Rickie 04.11.2026 "Build it next").**
`#cmPlain2Js` (both office pages, identical): an explanation of 90+ characters in a card (`.sub`, `.hint`,
`p.lede`) is not printed; it goes into an (i) beside the card's heading, or in its place when the card has
none. The text stays in the page (`.cmp2fold`, a screen-reader clip), so every suite that reads its
`textContent` / `innerText` still finds it. Kept on screen: warnings (`.warn`, `.bad`, `.note` boxes), data lines,
`#lubeHoNote`, `#dueStrayNote`, anything in a table, dialog, drawer or the day-summary preview, and anything with
a link, button or bold word in it. Pointing at any cut text in `main` sets its full text as the title. Four card
lines were cut to plain words (`sy_notlinked`, `pa_k_preinsp_s`, `lube_kt_gap_note`); the measurement-limits
panel says "no connection to the server" instead of the browser's "Failed to fetch" (`errWords`).
`tests/plainwords.cjs`.

**THE DAY SUMMARY NAMES THE DEFECT RAISED IN 1C, AND A MEASURED ROUND IS ONE LINE (builds 581, 583, Rickie 04.11).**
The number column of Reports -> Day summary is the defect raised in 1C (DD-...), never the work order the
round was walked against (every position carries that). A finding is matched in `CM_WO_DATA.cmWorkOrders`:
same unit, raised on the inspection day or up to 7 days after, the same system code (EX007.HS.MP <-> HS.MP);
a lone leftover finding pairs with a lone leftover defect; each defect is used once. A Degraded or worse
finding with none says "Not raised in 1C". A Dump body liner or Undercarriage round (`WEAR_SYS` in
`dashboard/day-summary.js`: CH.BY / CH.BED, CH.UC / CH.ROL / TRK / IDL / SPR) is never listed station by
station: one row per defect raised against that system at the round's worst severity, or, with none, one
line - points measured and the worst stations (`tests/daysum.cjs`).

**ONE WORKFLOW, ONE FILTER BAR, ONE TEMPLATE ON EVERY TAB (build 584, CM_FLOW_V1, Rickie 04.11 "Go").** A fresh
audit of both office pages under /cm/ (every tab, EN/RU, 1440/1280/390) found the menu in no order, the filter bar
shown on five tabs and missing on six, each 1C tab with its own search in its own place, two status filters on
Defects raised, headers without an (i), a "99+" badge on Plan vs Actual and English left in Russian. Now, on BOTH
pages: the menu is grouped by the day's work (`navgrp`: Today · Plan the rounds · Follow up findings · Analyse ·
Report · Settings), ids and routes unchanged. The bar shows on every tab that lists machines: on the three 1C tabs
(`UNIT_TABS`: due, planact, cmwo) `body.fbUnit` puts away Period, Grade, Status, data-quality, void and the count,
and their chips, because those are about inspections; Class, the site's Category/Manufacturer/Model (`cmUnitOK`),
Type (not on Defects raised, `fbNoType`) and the search apply through `barUnitOK()` / `barQ()`. Each tab's own
search and Round boxes (`ddQ`, `ddType`, `paQ`, `paType`, `cwQ`, `cwStatus`) are visually hidden (`.vh`), still in
the DOM and still applied, so scripts and tests that drive them keep working. Every header has its (i): purpose
sentences `ov_purpose`, `fa_purpose`, `cw_purpose`, `sy_purpose`, `lu_purpose`; a JS-written note folds too
(`.pgsub[data-tip]`, cwSub). Defects raised has one Definitions (`cwDefs`). Reports shows one view at a time (Day
summary first · PDF report · Reliability, `cm_rpt_view`) and Data & Sync two (Sync · Measurement limits,
`cm_sync_view`); `window.cmViews(tab)`, views not chosen get `.cmvHide`. A test that clicks the PDF form or the
limits panel sets the view first. The Plan vs Actual badge is gone; badges are for late work only.


**DEFECTS RAISED SHOWS WHO IS RESPONSIBLE; THE ISO PANEL NAMES EVERY CODE (build 586, Rickie 04.11).** The "Raised by"
column read 1C's "Initiator WR", which holds the organisation ("ГДК Баимская") on every one of 195 defects. It is
"Responsible" now and reads `by` — 1C's "Responsible person", matched to the CM team (cell, column filter, sort,
CSV `responsible`, Definitions). `raisedBy` stays in the data, unused. Failure Analysis → ISO 14224 printed "2.4"
with no name: the magnetic-plug / filter-cut defects (mp-fc.js, DT14/DT15) are coded by failure MECHANISM (Table
B.2: 2.4 Wear, 2.5 Breakage, 5.1 Blockage, 5.2 Contamination) while the rest carry failure-MODE codes; `ISO_MECH`
names Table B.2 and the panel looks there when the mode table has no entry.

**THE DAY SUMMARY IS AN E-MAIL NOW, OVER ANY RANGE OF DAYS (build 587, CM_DAYMAIL_V1, Rickie 04.11 15:41 "Proceed").**
Reports → Day summary (`dashboard/day-summary.js`, both office pages): From / To (and Today, Yesterday, Last 3
days, This week), Inspector, and an e-mail language switch EN + RU (default), EN or RU (`cm_daymail_lang`; it is
the e-mail's language, not the page's). "Copy for e-mail" puts on the clipboard: a greeting, a navy title band
with the range, five count tiles by grade, an ACTION REQUIRED box for every Critical point (unit, finding, the
grade's own action, the 1C defect), the findings WORST FIRST with a coloured grade badge, Critical and Severe
rows tinted, headings in both languages, the 1C defect number and priority ("Not raised in 1C" when there is
none), the grade's action, and "↻ Repeat" when the same unit and point had a finding graded 2+ (CM history) or a
1C defect on the same system in the last 180 days (`REPEAT_DAYS`; magnetic-plug points match on the history
only, 1C's codes are systems). Normal points are ONE line per round under "Inspected — no findings", in the
round type's own sentence (`ok_MP` …); "List every Normal point" (`cm_daymail_every`) brings back one row each.
Every unit number links to its Equipment History on dashboard-next, and a box links to the dashboard (company
network or VPN). "Copy subject" gives e.g. "CM daily report 01–02.11.2026 — 1 Critical, 1 Severe · Отчёт МС …".
Tables and inline styles only — Outlook keeps nothing else. `tests/daysum.cjs`.

**THE CONTENT WEARS THE SITE STANDARD (build 588, CM_STDLOOK_V1, Rickie 04.11 15:07 "the theme and layout still
different from the standard", mock-up "Go" 15:53).** Measured against Assets Down and WO Manager, both office pages
differed in nine places. One block, `<style id="cmStdLook">` at the end of both pages (identical), sets: in the
LIGHT theme the standard neutrals as the pages' own tokens (`--page` #eef0f1, `--surface` white, `--surface-2`
#f6f7f8, `--border` #dde2e6, `--ink` #16212a, `--muted` #5b6670, `--accent` navy #16304F) — which also turns
dashboard-next's warm cream into the same greys — and a light side menu like WO Manager's (`--rail` #f5f5f3, dark
ink); in both themes: cards with 14 px corners, a border and the soft shadow; a KPI strip as separate cards with
the colour on the number only (no bar on top); KPI labels 11 px grey uppercase; a copper bar before every card
title (`.secthd>h2`, `.section>h2`); table headings 11 px grey uppercase on light grey; a chosen tab of a switch
and the main button navy (`--cmsl-on`, #3b6290 in dark so white text still reads); "Data sources" in the site
band an outline pill. Dark keeps its own colours (and its dark rail). Grades, overdue and priority colours are
untouched. dashboard-next's 44 px column-filter boxes are untouched (27.10 decision).

**ONE PAGE COLUMN ON ANY SCREEN (build 591, CM_FLUID_V1, Rickie 05.11 12:20 "still feels different from other pages ... adjust
to any monitor or laptop").** Under /cm/ (`html.cmStd`), `<style id="cmFluid">` on both office pages makes the band's title, the
search row, the filter bar, every card and the footer start on one left edge (the side menu + a 24 px gutter; 20 px under 1280,
12 px on a phone) and end on the right gutter, with no width cap. Before: main capped at 1680 px and anchored left, the band's
text in the template's 1440 px centred column, so at 1920 the title sat 140 px right of the cards and a 2560 screen had 640 px
empty on the right. The filter bar is a card in the column (it was a strip from the menu to the screen edge). Padding in % is of
the containing block, so main / header.app / footer subtract `--sbw` and the band's inner row does not. Defects raised: the
column widths come from `cwWidths(box width)` - the compact CM_PLAIN_V1 widths on a laptop, and on a wider screen the room above
a 520 px description goes first to the cut columns; equipment type, priority and responsible print on two lines (`.cw2`) instead
of an ellipsis; a resize of 60 px or more redraws the table; the stage chips sit on the Export CSV row. The site template does the
same for every page from SITE_STD_V1 v1.9 (askpi-site). `tests/cmfluid.cjs` measures it at 1280 / 1536 / 1920 / 2560, EN and RU,
Overview and Defects raised, and fails 72 assertions on build 590.

**AN OFFICE PAGE SAVES THROUGH THE OFFICE SITE, WHATEVER ADDRESS ITS BROWSER ONCE SAVED (build 618, CM_DESKROUTE_V1, Rickie 13.11.2026
"When editing comments its giving error").** The edit panel said "Не сохранено — office changes go through
maintenance.vegadevelopment.com". That sentence is Google's (`DESK_REFUSED_`, PROJECT_FACTS F16): an office change (edit, void,
resolve, rewrite, delete) is accepted only with the desk key PECHANKA's `/cm-api` adds. `CMDrive`'s `cfg()` lets an address saved
in the browser (`cm_drive_url`) outrank the page's own default, so a browser that still held a Google `/exec` address posted
straight to Google from the office page. `deskRoute()` in `dashboard/drive.js`: when the page's own default is same-origin (the
site's forwarder) and the saved address is on script.google.com, the saved address, its secret and its cursor are dropped, once.
Anywhere else nothing changes, and a saved address that is not Google is kept. `CMDrive.viaSite()` says whether writes go through
the site. `edErr` on both pages says Google's refusal in the page's language with where to make the change (`ed_deskonly`): that
is what a desk on the Firebase or GitHub copy sees, where corrections cannot be saved by design. If the refusal still appears on
maintenance.vegadevelopment.com after this build, the forwarder is not adding the key (PECHANKA, not this repository).
`tests/deskroute.cjs` (both pages; fails on build 617). No backend change.

**A WEAR ROUND THAT IS SEVERE BY ITS MEASUREMENTS SAYS "PLAN INTO THE NEXT SHUTDOWN" (build 619, daily audit 13.11.2026).** DZ004's
undercarriage sheet of 12.11 (grouser 81 % worn, grade 4 under the scale of build 614) printed the general decision for a 4,
"Repair soon; control operation", against the site's decision of 12.11 that above 80 % worn is planned into the next shutdown.
`ratingBar` (report-core.js) prints `dec_4w` when the round is UC, GET or TB, its rating is 4 and no point was graded 4 or 5 by
hand; an inspected Severe finding keeps `dec_4`. `tests/sweep614.cjs`. Shared engine; no backend change.

**AN EXISTING DEFECT SHOWS 1C'S DESCRIPTION, AND THE ONES THAT MATCH THE COMMENT COME FIRST (build 621, CM_EXMATCH_V1, Rickie 13.11.2026
"what if its different defects ... build it").** Day summary → Existing defect listed every open defect of someone else on the same
unit and system, whatever it was about: on EX016 a "wash the radiator" defect stood against a rubbing coolant pipe. `existOf`
(`dashboard/day-summary.js`, both office pages and the e-mail copy) now prints 1C's description under each number, ranks the
candidates by the words their description shares with the inspector's comment (`exStems`: words of 4+ letters cut to 5, filler
words out) and marks them "similar description" or "same system — check". Nothing is hidden. 1C's defect type only breaks a tie:
the same seat was filed as 1.06, 1.08 and 1.10, and the 1C list carries no cause. A number typed in the comment stays "from the
comment" and gets the description too. Still at most `EX_MAX` (3), now the best three. `tests/exmatch.cjs`.

**AN EXISTING DEFECT THAT IS NOT RELATED CAN BE REMOVED FROM A FINDING (build 622, CM_EXHIDE_V1, Rickie 14.11.2026 "the option to
remove it, if one defect is not related at all").** Day summary preview: each defect in the Existing defect column has a ×
(`data-exrm`). Pressing it takes that defect off that finding (`EXH`, kept in this browser as `cm_daysum_exhide`, keyed
unit|date|round|point|defect number); the next candidate takes its place, and a finding left with none says "Not raised in 1C"
again. A line under the table says how many were removed and offers Restore. The × is in the preview only: `mailHtml(rows, list,
prev)` draws it only with `prev`, so the copied e-mail and the CSV carry the remaining defects and no button. One browser only:
another desk still sees the defect. `tests/exmatch.cjs`.

**ONE ROUND A MACHINE, A TYPE AND A DAY ON ONE PHONE (build 635, Rickie 15.11.2026 "the do 2 inspection same day.. i only
saw 1").** EX019, 15.11: phone DRGZCS saved two General Inspections of EX019 that morning. A round's record goes up as
`<unit>_<date>_<type>.json`, one name per phone, so the second (05:48, HS.DL) replaced the first one's record on the server.
The first round's eight photographs (HS.MP, OC.SE) stayed in the folder; its findings did not. Now, on the phone: Save of a
new round looks for a saved round of the same type, machine and day from this phone (`twinOnPhone`; FIR, NCR and RTW keep
their own rules) and becomes an edit of it. The new points are added (`twinJoin`): a point in both takes the new one, unless
the new round only passed through it (`twinBlank`: nothing but defaults and the 1C stamp). The inspector is told
(`m_joined_t`/`m_joined_b`). Rounds already split on a phone are joined once at start (`twinMerge`): the newest keeps its
id, takes the older ones' other points, goes up again (rev+1, `sent`/`conf` dropped), and the older records are deleted. When
DRGZCS takes build 635, EX019's first round comes back on the server, provided the phone still holds it. `tests/twinround.cjs`.
Also: Severe on a measured round starts at 60 % worn (`GRADE.fromRemaining`, confirmed 15.11), so the UC/TB summary row counts
"Above 60%" (`uc_above80`, the key keeps its name) and the wear legend says 60 %.
Defer reasons: "Not in the scope of condition monitoring" (`noscope`, build 634).

**A LOST INDEXEDDB CONNECTION IS REOPENED ON A READ TOO (build 637).** DRGZCS, 15.11.2026 22:09: WebKit answered
"Connection to Indexed Database server lost. Refresh the page to try again" and every queue read failed the same way for
over twenty minutes (`queue-unreadable` in the trace), because only three failed WRITES reopened the connection
(`dbWriteFail`) and a run that cannot read its queue writes nothing. `dbLost(e)` reopens at once when an IndexedDB read or
write fails with that sentence, "The database connection is closing" or InvalidStateError; any other error keeps the
connection. The store functions are wrappers (`dbAll` → `dbAll0`, likewise dbTeam, dbGet, dbDel, dbPutRaw); the caller
still gets the error. `tests/idblost.cjs` fails 2 assertions on build 636. Phone only; no backend change.

**THE SHARED PHOTO EDITOR'S SAVE WENT TO A FUNCTION THAT DID NOT EXIST, AND EVERY EDIT REVERTED TO THE ORIGINAL (build 640,
PX_SHARED_SAVE_V1, reported 05.12.2026 "its not saving, it goes to original").** Both office pages open the site's
editor (`/site/px-tools.js`, PX_TOOLS_V1, served by PECHANKA and not in this repository; the editor itself is
`/site/px-tools.html` in a frame) from `pxOpenPanel`. Its `onSave` hands the page a rendered JPEG (`b64`) and the editor's
own recipe (`{v, cap, rec:{rot, flip, crop, adj, cap, marks[] in pixels}, refs}`), a different format from this page's
(`rot / straighten / crop / caption / preferred / marks`, in fractions of the frame). The first wiring (b0144c55, 24.11)
set the lightbox picture and then called `pxPut(...)` inside `if(typeof pxPut==="function")`. `pxPut` is defined nowhere,
so the guard skipped it for ever: nothing was stored, nothing sent, and the photograph went back to the original the next
time anybody opened it. The same commit changed both dashboards and left BUILD at 639, so a desk with a cached page may
not even have had the wiring (`tests/bump.cjs` fails on 639 once the history is deep enough to see 839bc28c; a shallow
clone read a bot commit as "where BUILD was set" and passed).

What stands now: `pxSaveFromTools(rk, name, res, origSrc)` uploads the rendered JPEG with `CMDrive.putMedia` as
`<stem>.px2-<hash>.jpg` (the call a photograph added from a desk already uses; no backend change, nothing to redeploy),
and writes the edit document with `media[name].px2 = {file, rec, cap, v}` beside the usual `by / at / fp / v / hist`.
`PX_BLANK` carries `px2`, so `pxNorm`, `pxVisual`, `pxTouched` and `pxSig` all see it (a recipe key `pxNorm` does not
know is dropped). `pxDerive` and `pxPaint` show that stored file (`CMDrive.fetchByName`) wherever a recipe would have
been drawn: history, drawer, lightbox, reports (`pxDeriveAll`). Reopening hands the editor its own recipe on the ORIGINAL
(`pxOrigSrc`), never on the derivative, or the edit would be applied twice. Three rules keep it honest:
- The shared editor opens only when its save can be kept (`typeof pxSaveFromTools==="function"`) and not over an edit made
  in the page's own editor (`pxVisual(pxRecipe) && !pxRecipe.px2`): that edit cannot be carried into it and would be lost.
  Such a photograph opens the old editor, as does any browser with `localStorage px_tools = "old"`.
- The old editor's Save sets `px2:null` (an edit made there supersedes) and keeps the old `px2` in `hist`.
- A failed upload or save rejects `onSave`, so the editor says why, and the stored edit is untouched (the edit document is
  rolled back as the old save always did).
Not done: if the stored picture cannot be fetched later, `pxShown` falls back to the original without saying so. A
failed fetch of an edited photograph in a report is the same silence; a visible warning is the follow-up.

**Testing it needed the opposite of what the first test did.** The first check defined `pxPut` itself in the test page
to read what was passed to it, which made the guard pass and reported "pxPut called" on a page where it was never
called. `tests/pxshared.cjs` (both pages, registered in `runall.sh`) stands in for the SITE'S editor only, a stub that opens
and calls `onSave`, and leaves every line of the page's own save, upload, store, reload and redisplay real, against
`tests/ed-srv.cjs` (the real Apps Script logic over an in-memory Drive; the page is pointed at it with
`cm_drive_url`, because an automated browser is refused every other host). It checks: opened on the original with no
recipe; save uploads and stores; still there after a reload and not the original (the bytes are the saved picture's);
reopen returns the recipe, the original and the caption; a failed upload stores nothing; a photograph edited in the
page's own editor opens that editor. `__seed` resets the server between pages, because the first page's saved edit is
rightly there when the second loads. It fails 12+ checks on build 639. The site's real editor was run against both pages
in a headless browser (it opens, draws, returns a 330 kB JPEG), but one real edit, save and reopen on a desk is what
confirms it end to end.

**THE SHARED EDITOR'S FOLLOW-UPS (build 642).** Three loose ends of builds 640-641, closed. (1) An edited
photograph whose stored picture cannot be fetched is SAID, not shown as the original: `pxLost` flashes
`px_lost` ("N edited photograph(s) could not be loaded; the original is shown"), and `pxDeriveAll` returns the
count so a report's status line says `px_lost_rpt`. (2) A turn and a crop made in the page's own editor
reopen in the shared one (`pxSharedFromOld`: both turn clockwise from the picture's own size; the crop is
fractions of the turned frame here and pixels of it there). A straightening angle or marks have no exact
counterpart, so those still open the old editor and nothing is guessed. The preferred flag is kept through a
shared-editor save. (3) `tests/lint.cjs` reads `dashboard-next/index.html` too, and found its week stepper's
arrows (`‹ ›`) with no accessible name in the markup (the label was set only at runtime). `tests/pxshared.cjs`
§6b/§7 cover (1) and (2) on both pages.

**THE SWEEP OF 05.12.2026 ON BUILD 641 (build 642).** Twelve suites red; two were real defects, ten were tests that had aged.
Real: both dashboards asked for `/site/px-tools.js` on every host, so every host without the site kit (a test server,
GitHub Pages) logged a 404 and broke the rule that nothing is requested from `/site/` outside `/cm/`. Firebase does serve the
file, so it is now asked for only under `/cm/` and on `*.web.app` (an inline loader in the head of both pages); a test that wants
the shared editor off the site puts its stub in with `addInitScript`, as `tests/pxshared.cjs` does. And Equipment History's "Next 1C PM"
card printed every round type of a work order on one line; it shows the first and a count, the whole list on its title.
Aged tests: fixed "future" due dates that have passed (`ops4`, as `rptfleet` before it), a fixture older than the 90-day window
(`data-window-next`, `failure-next`), the 25-row pager that build 628 retired (`tablekit-scale-next`), a live 1C order stamping a
position (`sweep614`: plant `SCHED`), and the old-rule card that was designed to go on 23.11 (`cmflow`). dashboard-next's Affected
equipment lists findings and the classic page lists machines: a recorded difference (`docs/dashboard-next-parity.md`), and
`failure-next` now checks the two cover the same machines. Still silent: `eq1c.cjs` asserts nothing (not looked at).

**AN EDITED PHOTOGRAPH FILLS ITS TILE LIKE EVERY OTHER (build 643, Rickie 05.12.2026 "the middle photo i edited ... the report did not fit. the other photos fit").** Build 641 fitted a photograph edited in the shared editor INSIDE its square (`CMR.keepWhole`), which left white bars above and below it on a board whose other tiles were filled. `dashboard/report.js` no longer calls `keepWhole` (the function stays in the engine, tested by `tests/pxwhole.cjs`); an edited frame is cropped to the tile like the rest, so a mark near an edge can be clipped. To control what is kept, crop to a square in the editor. `tests/pxshared.cjs` now asserts the engine is not told to print it whole.

**THE SHARED EDITOR CLOSES AT ONCE AND THE PICTURE GOES UP BEHIND IT, AT FULL QUALITY (build 645, Rickie 05.12.2026 "its already in the drive so editing and saving should be fast ... we should not reduce the quality").** Saving took about 10 s because the editor waited for the upload of its rendered picture and for the save of the edit (two round trips to the script). The 1280 px cap of build 644 is gone: the editor's own file is stored as it is. `pxSaveFromTools(..., bg)` now applies the edit on the page (picture, redraw) and returns; the upload and the save go on behind it (`window.__pxBg`, `{ok}` / `{ok:false, err}`), "Saving the edited photograph..." shows on the status line, and a failure takes the edit back out of the page and the server as before and says why on the status line. Closing the tab while it runs asks first. Until the upload lands another desk sees the original and the lost-picture notice; it settles in seconds. `tests/pxshared.cjs` awaits `__pxBg` and asserts the editor closes before the upload ends and the stored file is the editor's own. `tests/audit-scan.cjs` caught `if(window.bad) bad(...)` in my own new code (and in build 642's `pxLost`): `bad` is a module-scope let, so the guard was always false; both call `bad` inside a try now.

**NO PHOTO COUNT LIMIT, EXCEPT THE MACHINE PHOTO SLOTS (build 646, Rickie 05.12.2026 "remove limit all, except for Phone: machine photo slots").** The phone's `MAX_PHOTOS` (10 per position, RTW item and general evidence), `FIR_MAX` (6) and `NCR_MAX` (12) are `Infinity`, and the hints and counters no longer name a number (the code that tests `>= MAX_PHOTOS` is Infinity-safe). A machine photograph slot still holds ONE photograph (Retake replaces it); "Additional" is unlimited. The video limit (60 s, one clip) is unchanged. The offices' `MEDIA_MAX` is 99 (was 20): it only bounds the names `mediaOf` guesses for rounds with NO attachment manifest and the free-name search for a desk upload; a round with a manifest lists every photograph whatever its count. `tests/photos4.cjs` and `tests/rtw.cjs` §5b now assert there is no cap. The report prints any number of photographs in rows of four. Phone and desks; no backend change.

**THE DAY SUMMARY DOWNLOADS THE TICKED ROUNDS' REPORTS IN ONE GO (build 647, CM_DAYZIP_V1, Rickie 07.12.2026 "a button to mass download what marked checked, so its ready to attach").** Reports → Day summary (`dashboard/day-summary.js`, both office pages): "Download reports (PDF)" makes the PDF report of every ticked round with the page's own `runReport('one', key)` and the report options in force, and saves them as ONE store-only ZIP (`CM_reports_<from>[_<to>].zip`, `zipStore`, CRC-32) or, with "One ZIP file" off (`cm_daymail_zip`), as separate PDFs. `CMReport.generate` takes `opts.collect(name, blob)`; without it it saves as before. A round that cannot be made is named in the message and the rest still come. Phone and backend untouched; nothing to deploy on the VM. `tests/dayzip.cjs` (both pages, EN/RU; parses the ZIP, checks CRCs and that an unticked round is absent).

**BUILD 648: THE GUESSED-PHOTO-NAME LOOP STOPS AFTER A RUN OF GAPS, AND THE ZIP BUTTON SHOWS ITS PROGRESS ON ITSELF.** Build 646 raised `MEDIA_MAX` from 20 to 99, and `mediaOf` / the folder-photo search try every suffix `_1`..`_99` (times extensions, times the device variant) for EVERY position of EVERY round — five times the work on each repaint, which a desk with thousands of findings felt as a slow dashboard (reported 07.12). Both loops now stop after `PHOTO_GAP` (6) consecutive missing numbers (photos are numbered in order); a round with a manifest never used the guess. The Day summary's "Download reports" shows "Making report i of n…" on the button itself, because `#dsMsg` sits under the whole table, out of sight (Rickie 07.12 "cant click it").

**PHOTOGRAPHS GO BEFORE VIDEO IN AN UPLOAD (build 649, found on TK146).** The LUBE round of 19.11.2026 from phone DRTR86 stalled for 17 days: two clips (47.0 MB and 41.7 MB, about 63 and 56 MB on the wire, over what an Apps Script request carries) were refused, a refused file ends the record's turn, and three small photographs of 4BL queued behind them never went. `putAll` now sorts the files so every photograph is tried before any clip (stable inside each group). A clip that cannot go still fails the round, as before, but costs only itself. NOT fixed: the clips themselves (they need recompressing or a shorter recording on the phone) and the round's claim on Drive, which lists 5 attachments that will never arrive until somebody removes them (admin rewrite of the sidecar, or deleting the round on the phone). `tests/videolast.cjs`. Phone only; nothing to deploy on the VM.

**A CLIP THE UPLOAD CANNOT CARRY IS REFUSED AT THE MACHINE (build 650, TK146 follow-up).** Build 649 stopped a refused clip from stranding the photographs behind it; it did not stop the clip being taken. `acceptVideo` now refuses a file over `VIDEO_MAX_BYTES` (30 MB, which is about 40 MB on the wire against Apps Script's roughly 50 MB a request) with `video_too_big`, naming its size and sending the inspector to the in-app video button. The limit is an estimate from the two clips that failed (41.7 and 47.0 MB); if a larger clip is ever shown to go through, raise it. NOT done: the 5 attachment claims already on TK146 LUBE 19.11 (DRTR86) stay until the office withdraws them or the round is rewritten. The 3 photographs will arrive by themselves once the phone is on build 649. `tests/videobig.cjs`. Phone only; nothing to deploy on the VM.

**THE OFFICE CAN STOP WAITING FOR PHOTOGRAPHS THAT WILL NEVER ARRIVE (build 651, CM_GAPWAIVE_V1).** Data & Sync's attachment-gap table has a "Stop waiting" button on every row (both office pages; `gapWaive(rk)`). It asks for a name and a confirmation, then writes an ordinary correction (`CMDrive.saveEdit`) that lowers each affected point's claimed `photos` by the number missing, so the row leaves the table; a refused save rolls back and says why. It counts photographs only: a clip the phone claimed stays in the manifest. It does not touch the phone's own copy, and it is the answer for TK146 LUBE 19.11 (DRTR86), whose two clips were over what an upload carries (build 650 stops new ones). Desk writes need the site's desk key, so it works on `/cm/` only. `tests/gapwaive.cjs`. Dashboard only; nothing to deploy on the VM.

**THE REASONS PANEL READS EVERY REASON ON RECORD, AND COUNTS FREE WORDS BY WHAT THEY SAY (build 652, CM_MISS_V2, Rickie 12.12 "check the reasons and the free text below, and ensure everything is in dashboard").** Plan vs Actual's "Why scheduled rounds were not done" (`CMFlow.missStats`, `dashboard/cm-flow.js`, shared by both office pages) printed "No reason recorded" for CN009, GR008, TK004 and TK005, four machines whose deferrals were on file since September and October: it read a deferral only when it was made within `COMP_DAYS` before the plan date, but a deferral with no end date stays in force until a round is walked. `deferHolds(x, p)` is the rule now: not cleared, `until` not before the plan date, `pm` not reached. And roughly 70 of the 171 deferrals on record are the inspectors' own words ("Не подлежит инспекции.", "не подлежит к инспекции", "Выполнили ТО в ночь", "Стоит на ремонте", "Бензовоз не подлежит инспекции" ...), each spelling a row of its own. `whyNorm(d)` counts a free text under the listed reason it says (`WHY_WORDS`: night shift, not released, under repair, not in scope, duplicate), keeps what was typed on the row's tooltip, and groups the rest by their words with case and punctuation ignored. Two things this does not do: it does not invent a reason for a machine nobody deferred (that stays "No reason recorded", red), and the key words are a short list in Russian and English; a reason in other words stays its own row. One live deferral is not a reason at all, "TK005 AMT 653900 IVECO" on TK005's MP, FC and TB; it shows as typed. `tests/missreason.cjs` (both pages). Dashboard only; nothing to deploy on the VM.

**THE REASONS PANEL HAS A PERIOD, AND EVERY REASON ON RECORD IS LISTED UNDER IT (build 653, CM_MISS_V3, Rickie 12.12 "statistics showing incomplete ... where are the others").** Plan vs Actual's "Why scheduled rounds were not done" looked back 30 days only, so ~170 deferrals on file gave 14 rows. It has period buttons (30 days, 90 days, Year, All; `cm_miss_days`) and, under the table, "Every reason on record" (`#cmAllWhy`): every deferral still on file grouped by reason (same `whyNorm`), whatever the plan date, following the filter bar's scope. The server keeps only the LATEST deferral per machine and round (`type|unit`), so a replaced older reason cannot be listed; keeping history needs a `google-upload.gs` change and a redeploy, not done. A ternary followed by `+ (function(){...})()` swallows it into the else branch: wrap the ternary in parentheses. `tests/missreason.cjs` covers both. Dashboard only; nothing to deploy on the VM.

**ONE REASONS TABLE, AND IT FOLLOWS THE FILTER BAR (build 654, CM_MISS_V4, Rickie 12.12 "it should interact with the filter ... remove the top table its confusing").** Plan vs Actual's "Why scheduled rounds were not done" is now ONE table: every deferral still on file grouped by reason (`allReasons`, `whyNorm`), for the machines the filter bar shows (`barOk` = the page's `barUnitOK` with the round type, plus the search box), and it says what it shows ("Showing: all machines and rounds · 177"). The 30-day order table, its four cards and the period buttons are gone: they counted a different thing (1C orders with no CM round, 14 of them) and two tables read as a contradiction. `CMFlow.missStats` stays for tests. `tests/missreason.cjs`, `tests/tblstd.cjs`. Dashboard only; nothing to deploy on the VM.

**FOUR MORE LISTED REASONS FOR "NOT BEING DONE" (build 655, CM_WHY18_V1, Rickie 13.12 "include in the dropdown list all the causes that are repeating").** Read off the 177 deferrals on the live folder: the free words people typed most often that no listed reason covered were "Не актуально" (16), "Меняется масло" / "Меняют масло на ТО" (3), "Проинспектирована …" / "выполнено" and "Нет в графики" (2). `mobile/terms.js` `WHY` now has 18: `obsolete` (No longer relevant / Больше не актуально), `oilchg` (Oil change in progress / Идёт замена масла), `done` (Already inspected or done / Уже осмотрено или выполнено), `notsched` (Not in the schedule / Нет в графике). Both phone and both desks read the one list, so the dropdown shows them everywhere. `CMFlow.whyNorm` (exported) counts older free texts under them (`не актуально` and `нет в графики` used to fall under "not in scope"). A Cyrillic word in a regex needs `[а-яё]`, not `\w`. Not mapped: "TK005 AMT 653900 IVECO" is not a reason; the maintainer should replace it. Existing deferrals keep their words; nothing is rewritten on the server. `tests/deferwhy.cjs`, `tests/missreason.cjs`. No VM deploy.
