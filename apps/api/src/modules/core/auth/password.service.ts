import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  type ScryptOptions,
} from "node:crypto";
import { Injectable } from "@nestjs/common";

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keylen, options, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

const DEFAULT_SCRYPT_N = 16384;
const DEFAULT_SCRYPT_R = 8;
const DEFAULT_SCRYPT_P = 1;
const DEFAULT_KEYLEN = 64;
const SALT_BYTES = 16;
const MAX_SCRYPT_MEM = 64 * 1024 * 1024;

@Injectable()
export class PasswordService {
  private dummyHashPromise?: Promise<string>;

  async hashPassword(plainPassword: string): Promise<string> {
    const salt = randomBytes(SALT_BYTES);
    const normalized = plainPassword.normalize("NFKC");
    const derivedKey = await scryptAsync(normalized, salt, DEFAULT_KEYLEN, {
      N: DEFAULT_SCRYPT_N,
      r: DEFAULT_SCRYPT_R,
      p: DEFAULT_SCRYPT_P,
      maxmem: MAX_SCRYPT_MEM,
    });

    return `$scrypt$n=${DEFAULT_SCRYPT_N},r=${DEFAULT_SCRYPT_R},p=${DEFAULT_SCRYPT_P}$${salt.toString("base64url")}$${derivedKey.toString("base64url")}`;
  }

  async verifyPassword(plainPassword: string, encodedHash: string): Promise<boolean> {
    const parts = encodedHash.split("$");
    // Expected PHC layout: ["", "scrypt", "n=16384,r=8,p=1", "<salt>", "<hash>"]
    if (parts.length !== 5 || parts[1] !== "scrypt") {
      return false;
    }

    const paramsRaw = parts[2];
    const saltRaw = parts[3];
    const expectedRaw = parts[4];
    if (!paramsRaw || !saltRaw || !expectedRaw) {
      return false;
    }

    const params = new Map<string, number>();
    for (const pair of paramsRaw.split(",")) {
      const [k, v] = pair.split("=");
      if (k && v) {
        params.set(k, Number(v));
      }
    }

    const n = params.get("n");
    const r = params.get("r");
    const p = params.get("p");
    if (!n || !r || !p || !Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) {
      return false;
    }

    try {
      const salt = Buffer.from(saltRaw, "base64url");
      const expectedKey = Buffer.from(expectedRaw, "base64url");
      if (salt.length === 0 || expectedKey.length === 0) {
        return false;
      }

      const normalized = plainPassword.normalize("NFKC");
      const actualKey = await scryptAsync(normalized, salt, expectedKey.length, {
        N: n,
        r: r,
        p: p,
        maxmem: MAX_SCRYPT_MEM,
      });

      if (actualKey.length !== expectedKey.length) {
        return false;
      }

      return timingSafeEqual(actualKey, expectedKey);
    } catch {
      return false;
    }
  }

  /**
   * Executes a dummy password check when an email does not exist so login latency
   * does not leak account existence.
   */
  async verifyAgainstDummy(plainPassword: string): Promise<void> {
    if (!this.dummyHashPromise) {
      this.dummyHashPromise = this.hashPassword("dummy-timing-shield-password-0000");
    }
    const dummyHash = await this.dummyHashPromise;
    await this.verifyPassword(plainPassword, dummyHash);
  }
}
