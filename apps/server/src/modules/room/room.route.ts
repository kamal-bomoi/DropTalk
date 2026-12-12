import { Router } from "express";
import { Room } from "./room.model.js";

export const router = Router();

router.get("/:id", (req, res) => {
  res.json(Room.find_by_id_or_fail(req.params.id).json());
});
