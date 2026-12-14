import { BadRequestError, NotFoundError } from "@kamalyb/errors";
import argon2 from "argon2";
import { nanoid } from "nanoid";
import type {
  RoomMode,
  RoomStatus,
  Room as RoomType,
  RoomVisibility,
  User
} from "types";
import { env } from "../../lib/env.js";
import type { EventPayload } from "../socket/types.js";

export class Room {
  static rooms = new Map<string, Room>();

  public readonly id: string;

  public name: string;

  public description?: string;

  public creator: User;

  public created_at: Date;

  public updated_at: Date;

  public visibility: RoomVisibility;

  public mode: RoomMode;

  /**
   * Bearer secret returned only to the creator. Because the anonymous user id
   * is minted per page load, this is what lets the same browser reclaim host
   * after a reload or a closed tab.
   */
  public readonly host_key: string;

  private readonly password?: string;

  private constructor({
    name,
    visibility,
    mode,
    description,
    password,
    creator
  }: EventPayload<"create room"> & { creator: User }) {
    this.id = nanoid(6);

    this.host_key = nanoid(32);

    this.name = name;

    this.visibility = visibility;

    this.mode = mode ?? "open";

    this.description = description;

    this.password = password;

    this.created_at = this.updated_at = new Date();

    this.creator = creator;
  }

  static async create(
    payload: EventPayload<"create room"> & { creator: User }
  ): Promise<Room> {
    if (payload.password)
      payload.password = await argon2.hash(payload.password);

    const room = new Room(payload);

    Room.rooms.set(room.id, room);

    return room;
  }

  static find(): Room[] {
    return Array.from(Room.rooms.values())
      .filter((room) => room.visibility === "public")
      .sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
  }

  static find_by_id_or_fail(id: string): Room {
    const room = Room.rooms.get(id);

    if (!room) throw new NotFoundError("Room does not exist");

    return room;
  }

  static delete(id: string): boolean {
    const room = Room.rooms.get(id);

    if (!room || (env.isDevelopment && room?.name.toLowerCase() === "test"))
      return false;

    return Room.rooms.delete(room.id);
  }

  get status(): RoomStatus {
    return this.password ? "protected" : "unprotected";
  }

  matches_host_key(key: string | undefined): boolean {
    return Boolean(key) && key === this.host_key;
  }

  reassign_creator(user: User): void {
    this.creator = user;
    this.updated_at = new Date();
  }

  verify_password(plain: string): Promise<boolean> {
    if (!this.password)
      throw new BadRequestError("Room is not password protected");

    return argon2.verify(this.password, plain);
  }

  is_public(): boolean {
    return this.visibility === "public";
  }

  json(): Omit<RoomType, "members_count"> {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      created_at: this.created_at.toISOString(),
      updated_at: this.updated_at.toISOString(),
      visibility: this.visibility,
      mode: this.mode,
      creator: this.creator,
      status: this.status
    };
  }
}
