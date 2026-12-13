import { minLength, pipe, strictObject } from "valibot";
import { RequiredText } from "../../../utils/schema.js";
import { Room } from "../../room/room.model.js";
import type { CallbackEvent } from "../types.js";

const UpdateDisplayNameSchema = strictObject({
  new_display_name: pipe(
    RequiredText("Display name is required."),
    minLength(3, "Display name must be at least 3 characters.")
  )
});

export const update_display_name: CallbackEvent<"update display name"> = {
  on: "update display name",
  input: UpdateDisplayNameSchema,
  invoke: ({ peer, payload, cb, io }) => {
    peer.user.display_name = payload.new_display_name;

    for (const room of Room.rooms.values())
      if (room.creator.id === peer.user.id)
        room.creator.display_name = payload.new_display_name;

    io.emit("peer updated", { peer: peer.user });

    cb({ ok: true, peer: peer.user });
  }
};
