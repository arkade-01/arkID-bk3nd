import crypto from "crypto";
import { config } from "../config/config";

// No 0/O/1/l/I so a code read off a printed card can't be mistyped.
const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
const LENGTH = 10;

/**
 * Random, non-guessable code printed (as a URL) in a card's QR. Deliberately
 * unrelated to card_id: card_id is what activates a card, so it must never be
 * readable from the QR.
 */
export const generateQrCode = (): string => {
      const bytes = crypto.randomBytes(LENGTH);
      let code = "";
      for (let i = 0; i < LENGTH; i++) code += ALPHABET[bytes[i] % ALPHABET.length];
      return code;
};

/**
 * The URL encoded in the printed QR. It never contains the username, so the
 * card can be re-pointed (username fix, card swap) without reprinting.
 */
export const buildQrLink = (code: string): string => `${config.FRONTEND_URL}/q/${code}`;
