# Physical Printer Validation — NOT EXECUTED (no hardware)

Blocked honestly: this environment has no Windows host and no physical
printer. PrintEXE's own Windows CI (build + MSI validation) is green.
The complete physical matrix to run when hardware exists (from the
Phase 15 plan + this phase's protocol reconciliation):

Pair a real device → print 1-page / multi-page / B&W / color / duplex /
copies / mixed-range jobs → failed job → disconnected printer → restart
during an uncertain job → verify no duplicate prints and needs_review
parking. Record: Windows version, printer model/driver, PrintEXE version,
PDF checksum, requested vs actual pages.
Until then: physical printing = NOT VERIFIED; device protocol = verified
with a SIMULATED device (labeled as such everywhere).
