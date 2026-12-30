import { describe, expect, it } from "vitest";
import {
  commitThenRunActions,
  runAfterCommit,
} from "@/kafka/consumer/after-commit.js";

describe("commitThenRunActions", () => {
  it("runs the action only after the commit", async () => {
    const steps: string[] = [];

    await commitThenRunActions(async () => {
      runAfterCommit(() => steps.push("sent"));
      await Promise.resolve();
      steps.push("committed");
    });

    expect(steps).toEqual(["committed", "sent"]);
  });

  it("drops the action when the transaction fails", async () => {
    const steps: string[] = [];

    const failed = commitThenRunActions(async () => {
      runAfterCommit(() => steps.push("sent"));
      throw new Error("rolled back");
    });

    await expect(failed).rejects.toThrow("rolled back");
    expect(steps).toEqual([]);
  });
});
