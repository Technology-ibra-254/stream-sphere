import { useCallback, useEffect, useState } from "react";
import { Heart, MessageSquare, Send, Loader2, Reply, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface CommentRow {
  id: string;
  user_id: string;
  body: string;
  parent_id: string | null;
  created_at: string;
}

interface Props {
  detailPath: string;
  mediaType: "movie" | "tv";
  title?: string;
}

const initials = (id: string) => id.replace(/-/g, "").slice(0, 2).toUpperCase();

const timeAgo = (iso: string) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

/** Likes + comments for a single title, rendered on the player page. */
const TitleSocial = ({ detailPath, mediaType, title }: Props) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [likeCount, setLikeCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<CommentRow | null>(null);
  const [posting, setPosting] = useState(false);

  const loadLikes = useCallback(async () => {
    const { count } = await supabase
      .from("title_likes")
      .select("id", { count: "exact", head: true })
      .eq("detail_path", detailPath);
    setLikeCount(count ?? 0);
    if (user) {
      const { data } = await supabase
        .from("title_likes")
        .select("id")
        .eq("detail_path", detailPath)
        .eq("user_id", user.id)
        .maybeSingle();
      setLiked(!!data);
    } else {
      setLiked(false);
    }
  }, [detailPath, user]);

  const loadComments = useCallback(async () => {
    const { data } = await supabase
      .from("title_comments")
      .select("id,user_id,body,parent_id,created_at")
      .eq("detail_path", detailPath)
      .order("created_at", { ascending: false })
      .limit(100);
    setComments((data as CommentRow[]) ?? []);
    setLoading(false);
  }, [detailPath]);

  useEffect(() => {
    setLoading(true);
    loadLikes();
    loadComments();
  }, [loadLikes, loadComments]);

  // Realtime updates so likes/comments appear without a refresh.
  useEffect(() => {
    const channel = supabase
      .channel(`title-social-${detailPath}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "title_likes", filter: `detail_path=eq.${detailPath}` }, () => loadLikes())
      .on("postgres_changes", { event: "*", schema: "public", table: "title_comments", filter: `detail_path=eq.${detailPath}` }, () => loadComments())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [detailPath, loadLikes, loadComments]);

  const requireAuth = () => {
    toast.error("Sign in to join the conversation");
    navigate("/profile?view=signup");
  };

  const toggleLike = async () => {
    if (!user) return requireAuth();
    if (likeBusy) return;
    setLikeBusy(true);
    // Optimistic
    setLiked((v) => !v);
    setLikeCount((c) => c + (liked ? -1 : 1));
    try {
      if (liked) {
        await supabase.from("title_likes").delete().eq("detail_path", detailPath).eq("user_id", user.id);
      } else {
        await supabase.from("title_likes").insert({
          detail_path: detailPath, media_type: mediaType, user_id: user.id, title: title ?? null,
        });
      }
    } catch {
      loadLikes();
    } finally {
      setLikeBusy(false);
    }
  };

  const submit = async () => {
    if (!user) return requireAuth();
    const text = body.trim();
    if (!text) return;
    setPosting(true);
    const { error } = await supabase.from("title_comments").insert({
      detail_path: detailPath,
      media_type: mediaType,
      user_id: user.id,
      body: text,
      parent_id: replyTo?.id ?? null,
    });
    setPosting(false);
    if (error) { toast.error("Couldn't post your comment"); return; }
    setBody("");
    setReplyTo(null);
    loadComments();
  };

  const remove = async (id: string) => {
    await supabase.from("title_comments").delete().eq("id", id);
    setComments((c) => c.filter((x) => x.id !== id && x.parent_id !== id));
  };

  const roots = comments.filter((c) => !c.parent_id);
  const repliesOf = (id: string) => comments.filter((c) => c.parent_id === id).reverse();

  const Bubble = ({ c, nested = false }: { c: CommentRow; nested?: boolean }) => (
    <div className={`flex gap-3 ${nested ? "ml-10" : ""}`}>
      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-black text-foreground/80">
        {initials(c.user_id)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl rounded-tl-sm bg-secondary/70 px-3.5 py-2.5">
          <p className="text-sm text-foreground/90 whitespace-pre-wrap break-words">{c.body}</p>
        </div>
        <div className="mt-1 flex items-center gap-3 pl-1 text-[11px] font-bold text-muted-foreground">
          <span>{timeAgo(c.created_at)}</span>
          {!nested && (
            <button onClick={() => setReplyTo(c)} className="inline-flex items-center gap-1 hover:text-foreground">
              <Reply className="h-3 w-3" /> Reply
            </button>
          )}
          {user?.id === c.user_id && (
            <button onClick={() => remove(c.id)} className="inline-flex items-center gap-1 hover:text-destructive">
              <Trash2 className="h-3 w-3" /> Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <section className="mb-10">
      {/* Like bar */}
      <div className="flex items-center gap-3 border-b border-border/60 pb-4">
        <button
          type="button"
          onClick={toggleLike}
          className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-black transition ${
            liked
              ? "border-primary/60 bg-primary/15 text-primary"
              : "border-border bg-secondary/60 text-foreground hover:border-primary/40"
          }`}
          aria-pressed={liked}
        >
          <Heart className={`h-4 w-4 ${liked ? "fill-primary" : ""}`} />
          {liked ? "Liked" : "Like"}
        </button>
        <span className="text-sm font-bold text-muted-foreground">
          {likeCount} {likeCount === 1 ? "like" : "likes"}
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground">
          <MessageSquare className="h-4 w-4" /> {comments.length}
        </span>
      </div>

      {/* Composer */}
      <div className="mt-4">
        {replyTo && (
          <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
            Replying to “{replyTo.body.slice(0, 40)}”
            <button onClick={() => setReplyTo(null)} className="font-black text-primary">Cancel</button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onFocus={() => { if (!user) requireAuth(); }}
            rows={1}
            placeholder={user ? "Add a comment…" : "Sign in to comment"}
            className="min-h-[44px] flex-1 resize-none rounded-xl border border-border bg-secondary/50 px-3.5 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary/60"
          />
          <Button
            onClick={submit}
            disabled={posting || !body.trim()}
            className="h-11 gap-2 rounded-xl bg-primary font-black text-primary-foreground hover:brightness-110"
          >
            {posting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Post
          </Button>
        </div>
      </div>

      {/* Thread */}
      <div className="mt-6 space-y-5">
        {loading && (
          <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading comments…
          </div>
        )}
        {!loading && roots.length === 0 && (
          <p className="py-6 text-sm italic text-muted-foreground">
            No comments yet — be the first to share your thoughts.
          </p>
        )}
        {roots.map((c) => (
          <div key={c.id} className="space-y-3">
            <Bubble c={c} />
            {repliesOf(c.id).map((r) => (
              <Bubble key={r.id} c={r} nested />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
};

export default TitleSocial;
