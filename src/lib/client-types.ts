export type { ActionState } from "./types";

export type CurrentUserLite = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
};
