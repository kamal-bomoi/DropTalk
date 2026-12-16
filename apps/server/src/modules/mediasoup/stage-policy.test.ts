import { describe, expect, it } from "vitest";
import {
  check_stage_action,
  type StageActionInput,
  type StagePolicyViolation
} from "./stage-policy.js";

const input = (
  overrides: Partial<StageActionInput> = {}
): StageActionInput => ({
  mode: "stage",
  host_id: "host",
  actor_id: "host",
  target_id: "listener",
  target_exists: true,
  target_role: "listener",
  ...overrides
});

const invite = (overrides: Partial<StageActionInput> = {}) =>
  check_stage_action("invite", input(overrides));

const remove = (overrides: Partial<StageActionInput> = {}) =>
  check_stage_action("remove", input(overrides));

describe("check_stage_action", () => {
  it("allows the host to invite a listener", () => {
    expect(invite()).toBeNull();
  });

  it("allows the host to remove a speaker", () => {
    expect(remove({ target_role: "speaker" })).toBeNull();
  });

  it("rejects actors that are not the host", () => {
    const expected: StagePolicyViolation = {
      kind: "not_authorized",
      message: "Only the host can do that."
    };

    expect(invite({ actor_id: "listener" })).toEqual(expected);
    expect(remove({ actor_id: "listener", target_role: "speaker" })).toEqual(
      expected
    );
  });

  it("rejects stage actions in open rooms", () => {
    expect(invite({ mode: "open" })).toEqual({
      kind: "bad_request",
      message: "This room does not have a stage."
    });
  });

  it("rejects inviting the host", () => {
    expect(invite({ target_id: "host" })).toEqual({
      kind: "bad_request",
      message: "The host is already on stage."
    });
  });

  it("rejects removing the host", () => {
    expect(remove({ target_id: "host", target_role: "speaker" })).toEqual({
      kind: "bad_request",
      message: "The host cannot be removed from the stage."
    });
  });

  it("rejects targets that are no longer in the room", () => {
    expect(invite({ target_exists: false })).toEqual({
      kind: "bad_request",
      message: "That member is no longer in the room."
    });
    expect(remove({ target_exists: false, target_role: "speaker" })).toEqual({
      kind: "bad_request",
      message: "That member is no longer in the room."
    });
  });

  it("rejects inviting a peer that is already on stage", () => {
    expect(invite({ target_role: "speaker" })).toEqual({
      kind: "bad_request",
      message: "That member is already on stage."
    });
  });

  it("rejects removing a peer that is not on stage", () => {
    expect(remove()).toEqual({
      kind: "bad_request",
      message: "That member is not on stage."
    });
  });
});
