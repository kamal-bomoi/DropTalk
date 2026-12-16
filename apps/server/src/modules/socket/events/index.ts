import type { E } from "../types.js";
import { active_speaker } from "./active-speaker.js";
import { chat_message } from "./chat-message.js";
import { close_producer } from "./close-producer.js";
import { connect_transport } from "./connect-transport.js";
import { consumer_consumed } from "./consumer-consumed.js";
import { create_room } from "./create-room.js";
import { create_transport } from "./create-transport.js";
import { end_room } from "./end-room.js";
import { invite_to_speak } from "./invite-to-speak.js";
import { join_room } from "./join-room.js";
import { leave_room } from "./leave-room.js";
import { leave_stage } from "./leave-stage.js";
import { pause_producer } from "./pause-producer.js";
import { produce } from "./produce.js";
import { remove_from_stage } from "./remove-from-stage.js";
import { request_to_speak } from "./request-to-speak.js";
import { respond_to_speak_request } from "./respond-to-speak-request.js";
import { resume_producer } from "./resume-producer.js";
import { room_access } from "./room-access.js";
import { room_login } from "./room-login.js";
import { rooms } from "./rooms.js";
import { rtp_capabilities } from "./rtp-capabilities.js";
import { update_display_name } from "./update-display-name.js";

export const handlers = [
  active_speaker,
  chat_message,
  close_producer,
  connect_transport,
  consumer_consumed,
  create_room,
  create_transport,
  end_room,
  invite_to_speak,
  join_room,
  leave_room,
  leave_stage,
  pause_producer,
  produce,
  remove_from_stage,
  request_to_speak,
  respond_to_speak_request,
  resume_producer,
  room_access,
  room_login,
  rooms,
  rtp_capabilities,
  update_display_name
] as const as E[];
