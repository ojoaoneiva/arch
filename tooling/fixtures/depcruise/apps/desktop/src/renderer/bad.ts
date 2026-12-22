import { readFileSync } from "node:fs";
import { secret } from "../main/secret.ts";

export const leak = [readFileSync, secret];
