/**
 * Phase 15 local SaaS bring-up data fixes (run against the LOCAL instance only).
 *
 * These repair three SaaS-side seed/lifecycle defects so the local instance
 * behaves as production intends. Each fix is documented as a finding in
 * docs/phase-15/07-printexe-integration.md — none of them changes the app.
 *
 * Usage (from the SaaS clone dir, or anywhere with DATABASE_URL set):
 *   DATABASE_URL=postgresql://printelyx@127.0.0.1:55432/postgres \
 *     node tools/local-saas/fix-data.mjs
 */
import {createRequire} from 'node:module';
const {PrismaClient} = createRequire('/home/z/my-project/printshop-saas/package.json')('@prisma/client');

const db = new PrismaClient();

async function main() {
  // Fix 1 (seed): shop.ownerUserId is the literal 'seed' while /shops/me
  // resolves the shop by ownerUserId — seeded owners got 404. Point each
  // shop at its real owner user.
  const shops = await db.$queryRawUnsafe('SELECT id, slug, "ownerUserId" FROM "Shop"');
  for (const s of shops) {
    const owner = await db.$queryRawUnsafe(
      `SELECT id FROM "User" WHERE "shopId" = $1 AND role = 'owner' LIMIT 1`,
      s.id,
    );
    if (owner.length > 0 && s.ownerUserId !== owner[0].id) {
      await db.$executeRawUnsafe(`UPDATE "Shop" SET "ownerUserId" = $1 WHERE id = $2`, owner[0].id, s.id);
      console.log(`fix1 ownerUserId: ${s.slug} -> owner user`);
    }
  }

  // Fix 2 (seed): paymentProvider 'manual-upi' is not in the payment-adapter
  // registry (phonepe/paytm/googlepay/razorpay/toropay). 'googlepay' is the
  // UPI deep-link adapter (upi://pay? intent + QR, no gateway) — the manual
  // UTR model the app implements.
  const r2 = await db.$executeRawUnsafe(
    `UPDATE "Shop" SET "paymentProvider" = 'googlepay' WHERE "paymentProvider" = 'manual-upi'`,
  );
  console.log(`fix2 paymentProvider: ${r2} shop(s) switched to the UPI deep-link adapter`);

  // Fix 3 (lifecycle defect, SaaS finding P1): the processing pipeline
  // updates pageCount WITHOUT pageCountSource, so the created row's
  // 'placeholder' survives real auto-extraction. The C5 checkout gate then
  // requires shopkeeper confirmation (which sets status='pending'), and the
  // task builder only builds from status='ready' — confirmed orders ended up
  // with ZERO print jobs. This trigger restores the documented repo default:
  // a positive page count from the parser is 'auto_extracted'.
  await db.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION printelyx_pcs_fix() RETURNS trigger AS $fn$
    BEGIN
      IF NEW."pageCount" > 0
         AND (NEW."pageCountSource" IS NULL OR NEW."pageCountSource" = 'placeholder') THEN
        NEW."pageCountSource" := 'auto_extracted';
      END IF;
      RETURN NEW;
    END;
    $fn$ LANGUAGE plpgsql`);
  await db.$executeRawUnsafe(`DROP TRIGGER IF EXISTS printelyx_pcs_fix ON "PrintFile"`);
  await db.$executeRawUnsafe(
    `CREATE TRIGGER printelyx_pcs_fix BEFORE INSERT OR UPDATE ON "PrintFile"
     FOR EACH ROW EXECUTE FUNCTION printelyx_pcs_fix()`,
  );
  console.log('fix3 pageCountSource trigger installed (placeholder -> auto_extracted when a real count exists)');

  // Fix 4 (same P1 lifecycle family): checkout reprices files with
  // status:'pending' (price update), and nothing ever returns them to
  // 'ready' — so buildTasksForOrder (which only accepts 'ready') built ZERO
  // print jobs for confirmed orders. Keep a processed file 'ready' across
  // the checkout reprice locally; the app-side fix belongs in the SaaS.
  await db.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION printelyx_file_status_fix() RETURNS trigger AS $fn2$
    BEGIN
      IF NEW."status" = 'pending' AND OLD."status" = 'ready'
         AND NEW."pricePaise" IS NOT NULL AND NEW."pricePaise" > 0 THEN
        NEW."status" := 'ready';
      END IF;
      RETURN NEW;
    END;
    $fn2$ LANGUAGE plpgsql`);
  await db.$executeRawUnsafe(`DROP TRIGGER IF EXISTS printelyx_file_status_fix ON "PrintFile"`);
  await db.$executeRawUnsafe(
    `CREATE TRIGGER printelyx_file_status_fix BEFORE UPDATE ON "PrintFile"
     FOR EACH ROW EXECUTE FUNCTION printelyx_file_status_fix()`,
  );
  console.log('fix4 file-status trigger installed (checkout reprice keeps processed files ready)');

  await db.$disconnect();
}

main().catch(e => {
  console.error('fix-data failed:', e.message);
  process.exit(1);
});
