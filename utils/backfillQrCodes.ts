/**
 * One-off backfill: give every card created before dynamic QR a qr_code, and
 * copy the resulting QR link onto its provisioned order(s).
 *
 * Usage:
 *   npx ts-node utils/backfillQrCodes.ts --dry-run   (logs only, no writes)
 *   npx ts-node utils/backfillQrCodes.ts             (applies the updates)
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import { Card } from "../models/card";
import { Sales } from "../models/sales";
import { generateQrCode, buildQrLink } from "./qrCode";

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/arkid";

const DRY_RUN = process.argv.includes("--dry-run");

async function backfillQrCodes() {
      try {
            await mongoose.connect(MONGODB_URI);
            console.log(`✓ Connected to MongoDB${DRY_RUN ? " (dry run — no writes will be made)" : ""}`);

            const cards = await Card.find({
                  $or: [{ qr_code: { $exists: false } }, { qr_code: null }, { qr_code: "" }],
            });
            console.log(`Found ${cards.length} card(s) missing a qr_code`);

            let updated = 0;
            for (const card of cards) {
                  const code = generateQrCode();
                  if (DRY_RUN) {
                        console.log(`[dry run] ${card.card_id} (${card.username}) -> would set ${buildQrLink(code)}`);
                        continue;
                  }
                  card.qr_code = code;
                  await card.save();
                  await Sales.updateMany({ cardId: card.card_id }, { $set: { qrLink: buildQrLink(code) } });
                  console.log(`✓ ${card.card_id} (${card.username}) -> ${buildQrLink(code)}`);
                  updated++;
            }

            console.log(`\nDone. ${DRY_RUN ? "Dry run complete." : `Updated ${updated} card(s).`}`);
      } catch (error) {
            console.error("Backfill failed:", error);
            process.exitCode = 1;
      } finally {
            await mongoose.disconnect();
      }
}

backfillQrCodes();
