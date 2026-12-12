#!/bin/bash
# Every suite, in the order the servers they need come up.
# The sweep is long enough now that a helper server can die halfway through and
# take the rest of the run with it. Check the ports before each suite and put
# back whatever is missing, so a dead server costs one suite, not twenty.
cd "$(dirname "$0")"
up(){ (exec 3<>/dev/tcp/127.0.0.1/$1) 2>/dev/null; }
start(){ case "$1" in
  8092) node ed-srv.cjs 8092 NONE    >srv92.log 2>&1 & ;;
  8093) node ed-srv.cjs 8093 letmein >srv93.log 2>&1 & ;;
  8094) node ed-srv.cjs 8094 letmein >srv94.log 2>&1 & ;;
  8101) node ed-srv.cjs 8101 NONE    >srv101.log 2>&1 & ;;
  8102) CM_OLD=1 node ed-srv.cjs 8102 NONE >srv102.log 2>&1 & ;;
  8098) node mock.cjs 8098 >srvmock.log 2>&1 & ;;
  8099) node mock.cjs 8099 >srvmock99.log 2>&1 & ;;
  8096) node stab-srv.cjs >srvstab.log 2>&1 & ;;
  8097) node hang.cjs >srvhang.log 2>&1 & ;;
  8085) node up-srv.cjs 8085 120 >srvup.log 2>&1 & ;;
esac; }
# Wait until each port ANSWERS, not a fixed two seconds. A helper that took
# longer than that to bind made the suite behind it fail on a connection
# refused — which reads as a broken app and is a slow machine. Across five
# passes that noise buries the real failures it exists to find.
ensure(){ local miss=0
  for p in 8085 8092 8093 8094 8096 8097 8098 8099 8101 8102; do up $p || { start $p; miss=1; }; done
  [ $miss = 1 ] || return 0
  for p in 8085 8092 8093 8094 8096 8097 8098 8099 8101 8102; do
    for _ in $(seq 1 60); do up $p && break; sleep 0.25; done
  done
  return 0; }
# Three switches for tests/runfast.sh, which runs this file in several lanes at once:
#   RUNALL_LIST=1      print the suite names and stop;
#   RUNALL_ONLY=file   run only the suites named in that file (one a line);
#   RUNALL_LANE=1      leave other lanes' helper servers alone (pkill sees every lane) and stop our own at the end.
want(){ [ -z "$RUNALL_ONLY" ] || grep -qxF "$1" "$RUNALL_ONLY"; }
if [ -z "$RUNALL_LIST" ]; then
  [ -n "$RUNALL_LANE" ] || pkill -f 'ed-srv.cjs|mock.cjs|stab-srv.cjs|hang.cjs|up-srv.cjs' 2>/dev/null
  sleep 0.5
  ensure; sleep 1
fi
BAD=0
# 15, not 13: teamphoto.cjs is exactly 13 characters and ran into the status
# word, which made the five-pass tally read it as a suite called
# "teamphoto.cjsok" that failed every time. It had passed every time.
# A SUITE THAT ASSERTS NOTHING IS NOT A SUITE THAT PASSED.
# Retiring the bundled records left photoedit, evidence and reportlife with no
# fixture, so all three SKIPped and printed "ok 0 pass" — 120 assertions
# stopped running and the sweep read as green. Zero is called out by name and
# listed at the end; it is not a failure, because a genuine environment skip
# (regen needs python3 + openpyxl) is a real answer, but it can never again be
# something the eye slides over.
SILENT=""
# A listed suite that is not there ran nothing, which is not a pass either:
# opt.cjs sat on this list from the day the suites were committed and never
# existed, skipped in silence on every sweep until 2026-10-27.
MISSING=""
run(){ ensure; printf "%-15s" "$1"; if out=$(node "$1" 2>&1); then
    n=$(echo "$out" | grep -c PASS)
    if [ "$n" = 0 ]; then echo "ok   0 pass  <- SILENT, asserted nothing"; SILENT="$SILENT $1"
    else echo "ok   $n pass"; fi
  else echo "FAIL"; echo "$out" | grep -E 'FAIL|Error|error:' | head -8; BAD=1; fi; }
for t in bump.cjs eq1c.cjs noprodhit.cjs prodguard.cjs pwguard.cjs idxcap.cjs fboverlay.cjs audit-scan.cjs crawl.cjs norej.cjs noloop.cjs deferwhy.cjs deferpm.cjs rptmirror.cjs synctrace.cjs schedwo.cjs cmraised.cjs rptclean.cjs ownbytes.cjs gallerybatch.cjs postsave.cjs wakehold.cjs redraft.cjs staleedit.cjs twinround.cjs idblost.cjs ownstore.cjs sweep614.cjs deskroute.cjs exmatch.cjs framecam.cjs upload-recovery-edge.cjs upload-chunk-merge.cjs sync-writeback-race.cjs recovery.cjs histwide.cjs galorphan.cjs galportrait.cjs galmixed4.cjs galjustify.cjs galshort.cjs unitgenphoto.cjs genevtile.cjs mpcard3.cjs readpath.cjs upidle.cjs replylost.cjs intake.cjs wofresh.cjs pushdead.cjs officesign.cjs signfail.cjs putmedia.cjs rtwoffice.cjs schedstrip.cjs swmixed.cjs recoverinv.cjs medstale.cjs quarflash.cjs markers.cjs edswap.cjs edcomp.cjs teamedit.cjs teamtray.cjs updatesafe.cjs bootstall.cjs updheal.cjs updretry.cjs bgpush.cjs mphoto.cjs signfold.cjs pxcrop.cjs pxreport.cjs pxcaption.cjs edreview.cjs edall.cjs falang.cjs i18ndup.cjs rptall.cjs histfilt.cjs mpfold.cjs atplugs.cjs rptappx.cjs pfwidth.cjs p1ui.cjs terms.cjs design.cjs steps.cjs toolbar.cjs ops4.cjs rptlang.cjs rptest.cjs rptmiss.cjs rptnote.cjs rptfit.cjs rptmapty.cjs tabsa11y.cjs bigday.cjs netfresh.cjs tabletru.cjs faxfilt.cjs comment1.cjs pxmark.cjs pxshared.cjs pxwhole.cjs zoom200.cjs camready.cjs stepview.cjs schedparity.cjs actcols.cjs actcolq.cjs actfold.cjs machphoto.cjs photomove.cjs refile2.cjs rpthybrid.cjs rptfleet.cjs progwear.cjs rptsummary.cjs rpttypes.cjs rptwrap.cjs syncgap.cjs needgrade.cjs tempgrade.cjs dbnullerr.cjs deviceid.cjs curitemrace.cjs videoown.cjs mpskip.cjs histskip.cjs histpair.cjs loadonce.cjs ru2.cjs perf.cjs baseline.cjs grade5.cjs migrate5.cjs overview2.cjs ovtables.cjs phase3.cjs phase4.cjs phase5.cjs phase6.cjs drwleave.cjs urlstate.cjs scaleload.cjs gsearch.cjs clock.cjs daysame.cjs photoaudit.cjs gonedate.cjs wearfields.cjs dispose.cjs pxhist.cjs scale.cjs manifest.cjs sevgap.cjs durable.cjs photoclaim.cjs rptfoot.cjs dashupd.cjs autopull.cjs verify.cjs rptstat.cjs emptypoint.cjs normwire.cjs drivecache.cjs orphanphoto.cjs lint.cjs regen.cjs layout.cjs queue.cjs sendstate.cjs refile.cjs cfdiff.cjs dispreload.cjs tablebusy.cjs confirm.cjs actdef.cjs grade.cjs photoedit.cjs evidence.cjs syncops.cjs pop146.cjs attid.cjs reportlife.cjs duework.cjs interval.cjs parity.cjs lubekeep.cjs dashui.cjs ucpage.cjs pagecut.cjs ucbox.cjs measpair.cjs prevmeas.cjs ptname.cjs duetab.cjs duepm.cjs duecm.cjs progchg.cjs onevisit.cjs dueplan.cjs cmwo.cjs cwen.cjs daysum.cjs dayzip.cjs videolast.cjs videobig.cjs gapwaive.cjs missreason.cjs otherdef.cjs cmweek.cjs plainwords.cjs pacover.cjs gencatchall.cjs schedcompare.cjs duefreeze.cjs thawsync.cjs thawkey.cjs recover.cjs swrescue.cjs histage.cjs histfull.cjs histgap.cjs bigfolder.cjs neverdone.cjs histsrc.cjs foldbad.cjs upkeep.cjs idem.cjs receipt.cjs truestamp.cjs agree.cjs quiet.cjs duehours.cjs deldue.cjs dashdue.cjs rate.cjs rptphoto.cjs teamphoto.cjs field.cjs offlinedue.cjs gasonly.cjs yandex.cjs cfy.cjs toctou.cjs gsscan.cjs crossdashedit.cjs cfstale.cjs delscope.cjs delrival.cjs restorewins.cjs lubescope.cjs modelround.cjs lubemaster.cjs lubehead.cjs lubehandover.cjs lubesample.cjs cursec.cjs compare.cjs mirror.cjs swap.cjs settings.cjs dashswap.cjs chain.cjs edgrade.cjs migrate.cjs lube.cjs lubegap.cjs lubeovr.cjs lubecap.cjs lubesync.cjs lubetab.cjs lubemtx.cjs luberef.cjs lubestd.cjs lubrpt.cjs pdfprint.cjs teamheal.cjs live.cjs index.cjs teamopen.cjs hdrfit.cjs rptbi.cjs cssvar.cjs skin2.cjs tabs.cjs cover.cjs setup.cjs follow.cjs media.cjs reach.cjs gauge.cjs draft.cjs recent.cjs fit.cjs hdr.cjs iso.cjs cam.cjs fcast.cjs base.cjs skin.cjs bodychk.cjs tray.cjs getart.cjs fe.cjs static.cjs alldev.cjs figtext.cjs batch.cjs batchup.cjs staleblob.cjs audit3.cjs resume.cjs speed.cjs figfall.cjs mapsel.cjs guide.cjs pickgal.cjs getfig.cjs upfast.cjs folder3.cjs voidcnt.cjs theme.cjs autoupd.cjs swfail.cjs seam.cjs ident.cjs pwa.cjs autosync.cjs deloff.cjs stale404.cjs flow.cjs orphan.cjs prio.cjs photos4.cjs rt5.cjs edit5.cjs rpt2.cjs e2e.cjs dashrpt.cjs sizes.cjs perfuc.cjs cold2.cjs ucflatten.cjs bodyflatten.cjs photogallerysize.cjs phgstretch.cjs getlabel.cjs uhflow.cjs photostandard.cjs findingcard.cjs rptoverflow.cjs rptwords.cjs ucodd.cjs sitetbl.cjs cmboot.cjs wearlimits.cjs limitsall.cjs draincut.cjs autodrain.cjs \
         cards.cjs v4.cjs wear.cjs uc.cjs ucmap.cjs sheet.cjs ucside.cjs ucreach.cjs map2.cjs stale.cjs ver.cjs \
         cf.cjs cfd.cjs cfp.cjs f4.cjs s3.cjs s1.cjs edit.cjs ed2.cjs gs.cjs gsdupdir.cjs gsindex.cjs uicontrast.cjs phonetap.cjs phonepolish.cjs puckhit.cjs upkeepreg.cjs defercancel.cjs dashlayout.cjs cards.cjs sitestd.cjs cmtpl.cjs sitefb.cjs cmfluid.cjs cmwomlook.cjs cmflow.cjs sched1c.cjs tblstd.cjs cmheld.cjs histpull.cjs gassafety.cjs drv.cjs \
         dash.cjs fold2.cjs stab.cjs team.cjs wedge.cjs audit.cjs offline.cjs \
         pick.cjs lang.cjs rtw.cjs rtwopen.cjs firdefects.cjs firround.cjs ncrround.cjs ncrlist.cjs unitrange.cjs relingest.cjs reliability.cjs srcpill.cjs installprog.cjs truncate.cjs favicon.cjs holder.cjs resumewords.cjs; do
  want "$t" || continue
  if [ -n "$RUNALL_LIST" ]; then echo "$t"; continue; fi
  if [ -f "$t" ]; then run "$t"; else MISSING="$MISSING $t"; fi
done
if [ -n "$RUNALL_LANE" ]; then kill $(jobs -p) 2>/dev/null
elif [ -z "$RUNALL_LIST" ]; then pkill -f 'ed-srv.cjs|mock.cjs|stab-srv.cjs|hang.cjs|up-srv.cjs' 2>/dev/null; fi

# dashboard-next/index.html's own parity suite. Until docs/dashboard-next-
# parity.md said so in so many words, NONE of these ran here -- the ~150
# suites above proved mobile/ and dashboard/ still worked on every push to
# this branch, and said nothing at all about whether dashboard-next did,
# even though it loads the same mobile/report-core.js, dashboard/drive.js,
# sync-adapter.js and report.js every one of those suites was busy proving
# correct. Each -next suite starts its own ephemeral server (`srv.listen(0)`)
# and needs none of the shared helpers ensure() starts above, so this loop
# needs no `ensure` call of its own. equipment-panel-next.cjs alone takes
# ~2 minutes (it deliberately reboots the page seven times to prove the
# self-update guard holds off every kind of overlay) and tablekit-scale-
# next.cjs takes ~80s (4,200 records) -- `run()` imposes no timeout on any
# suite, here or above, so neither needs special-casing; they simply take as
# long as they take, same as e.g. bigday.cjs already does above.
for t in actions-next.cjs assignphotos-next.cjs conflict-next.cjs data-window-next.cjs datasources-next.cjs defects-next.cjs defer-next.cjs detail-next.cjs disposition-next.cjs due-next.cjs editround-next.cjs equipment-panel-next.cjs failure-next.cjs followup-next.cjs history-next.cjs lube-next.cjs missingphotos-next.cjs nav-shell-next.cjs overview-next.cjs period-filter-next.cjs photoeditor-next.cjs plan-next.cjs reports-next.cjs sync-next.cjs tablekit-next.cjs tablekit-scale-next.cjs wear-next.cjs; do
  want "$t" || continue
  if [ -n "$RUNALL_LIST" ]; then echo "$t"; continue; fi
  if [ -f "$t" ]; then run "$t"; else MISSING="$MISSING $t"; fi
done
[ -n "$SILENT" ] && echo "SILENT (asserted nothing):$SILENT"
[ -n "$MISSING" ] && { echo "MISSING (listed, no such file):$MISSING"; BAD=1; }
exit $BAD
