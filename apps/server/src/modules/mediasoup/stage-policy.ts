import type { RoomMode, RoomRole } from "types";

export type StageAction = "invite" | "remove";

export interface StageActionInput {
  mode: RoomMode;
  host_id: string;
  actor_id: string;
  target_id: string;
  target_exists: boolean;
  target_role: RoomRole;
}

export interface StagePolicyViolation {
  kind: "not_authorized" | "bad_request";
  message: string;
}

export function check_stage_action(
  action: StageAction,
  input: StageActionInput
): StagePolicyViolation | null {
  if (input.actor_id !== input.host_id)
    return { kind: "not_authorized", message: "Only the host can do that." };

  if (input.mode !== "stage")
    return {
      kind: "bad_request",
      message: "This room does not have a stage."
    };

  if (input.target_id === input.host_id)
    return {
      kind: "bad_request",
      message:
        action === "invite"
          ? "The host is already on stage."
          : "The host cannot be removed from the stage."
    };

  if (!input.target_exists)
    return {
      kind: "bad_request",
      message: "That member is no longer in the room."
    };

  if (action === "invite" && input.target_role === "speaker")
    return { kind: "bad_request", message: "That member is already on stage." };

  if (action === "remove" && input.target_role !== "speaker")
    return { kind: "bad_request", message: "That member is not on stage." };

  return null;
}
