export type UserSummary = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
};

export type PostView = {
  id: string;
  content: string;
  imageUrl: string | null;
  imageAlt: string | null;
  createdAt: string;
  editedAt: string | null;
  author: UserSummary;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  isMine: boolean;
};

export type CommentView = {
  id: string;
  postId: string;
  content: string;
  createdAt: string;
  editedAt: string | null;
  author: UserSummary;
  likeCount: number;
  likedByMe: boolean;
  isMine: boolean;
};

export type FeedPage = { posts: PostView[]; nextCursor: string | null };

export type ActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Non-secret submitted values, echoed back so a failed submit doesn't wipe the form. */
  values?: Record<string, string>;
};
