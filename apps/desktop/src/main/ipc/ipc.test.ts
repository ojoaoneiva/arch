import { ok } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { IPC_CHANNELS } from "../../contract/ipc-contract.ts";
import { registerHandlers, route, type IpcRegistrar } from "./register-handlers.ts";
import { isTrustedSender, type IpcSender } from "./trusted-sender.ts";

const ORIGINS = ["app://grafita"];
const sender = (url: string, sub = false): IpcSender => {
  const mainFrame = { url };
  return { senderFrame: sub ? { url } : mainFrame, sender: { mainFrame } };
};

describe("trusted sender (SEC-13)", () => {
  it("accepts only the app's main frame", () => {
    expect(isTrustedSender(sender("app://grafita/index.html"), ORIGINS)).toBe(true);
    expect(isTrustedSender(sender("app://grafita/index.html", true), ORIGINS)).toBe(false);
    expect(isTrustedSender(sender("https://evil.example/"), ORIGINS)).toBe(false);
    expect(isTrustedSender(sender("garbage"), ORIGINS)).toBe(false);
    expect(isTrustedSender({ ...sender("app://grafita/"), senderFrame: null }, ORIGINS)).toBe(
      false,
    );
  });
});

describe("registerHandlers (SEC-13)", () => {
  const setup = (handle: (payload: string) => Promise<ReturnType<typeof ok>>) => {
    const listeners = new Map<string, Parameters<IpcRegistrar["handle"]>[1]>();
    const onUnexpected = vi.fn();
    registerHandlers(
      { handle: (channel, listener) => listeners.set(channel, listener) },
      [route({ channel: IPC_CHANNELS.create, payload: z.string().min(1), handle })],
      { allowedOrigins: ORIGINS, onUnexpected },
    );
    const call = listeners.get(IPC_CHANNELS.create);
    if (call === undefined) throw new Error("not registered");
    return { call, onUnexpected };
  };

  it("passes a valid payload from a trusted sender", async () => {
    const { call } = setup((name) => Promise.resolve(ok(name)));
    expect(await call(sender("app://grafita/"), "Casa")).toEqual(ok("Casa"));
  });

  it("rejects untrusted senders and invalid payloads before the handler runs", async () => {
    const handle = vi.fn();
    const { call } = setup(handle);
    const invalid = { ok: false, error: { code: "invalid-request" } };
    expect(await call(sender("https://evil.example/"), "Casa")).toEqual(invalid);
    expect(await call(sender("app://grafita/"), 42)).toEqual(invalid);
    expect(handle).not.toHaveBeenCalled();
  });

  it("hides unexpected exceptions behind a generic error", async () => {
    const { call, onUnexpected } = setup(() => Promise.reject(new Error("C:\\Users\\x\\secret")));
    expect(await call(sender("app://grafita/"), "Casa")).toEqual({
      ok: false,
      error: { code: "unexpected" },
    });
    expect(onUnexpected).toHaveBeenCalledWith(IPC_CHANNELS.create, expect.any(Error));
  });
});
