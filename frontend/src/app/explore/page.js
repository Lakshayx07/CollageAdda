"use client";
import { useState, useMemo, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  MapPin,
  Users,
  MessageSquare,
  Heart,
  Share2,
  Plus,
  Check,
  Building2,
  Bookmark,
  Send,
  Zap,
  TrendingUp,
  Hand,
  GraduationCap,
  Smile,
  Library,
  FlaskConical,
  Trees,
  Compass,
  Trophy,
  Swords,
  MonitorPlay,
  Target,
  Shield,
  Crosshair,
  Activity,
  Medal,
  Play,
  Loader2,
  Gamepad2,
  Globe,
  Landmark,
  BookOpen,
  SearchX,
  X,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Flame,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useApiQuery } from "../../utils/useApiQuery";
import { useQueryClient } from "@tanstack/react-query";
import { getAvatarSrc, getDefaultAvatar } from "@/utils/defaultAvatars";
import VerifiedBadge from "@/components/VerifiedBadge";
import PlayerCard from "@/components/PlayerCard";
import PlayerCardForm from "@/components/PlayerCardForm";
import clsx from "clsx";
import { getExploreColleges, getExploreCollegePool, getCollegeDisplayName, STATIC_COLLEGE_STUBS_BY_ID } from "@/config/exploreColleges";
import { supabase } from "@/utils/supabase";
import { getAuthenticatedSupabaseClient } from "@/utils/supabaseAuthUser";

const COLLEGE_BANNER_FALLBACK =
  "https://images.unsplash.com/photo-1562774053-701939374585?w=800&q=80";

const ESPORTS_NETWORKS = [
  { name: "BGMI", key: "bgmi", icon: Gamepad2, accent: "#39FF82" },
  { name: "Free Fire", key: "freefire", icon: Flame, accent: "#FF8C00" },
  { name: "Valorant", key: "valorant", icon: Crosshair, accent: "#FF4655" },
  { name: "FIFA", key: "fifa", icon: Trophy, accent: "#00A3FF" },
  { name: "Chess", key: "chess", icon: Medal, accent: "#C8922A" },
];

const handleBannerError = (event) => {
  const img = event.currentTarget;
  if (img.dataset.fallbackApplied === "1") return;
  img.dataset.fallbackApplied = "1";
  img.src = COLLEGE_BANNER_FALLBACK;
};

const ConfettiSparkles = ({ active }) => {
  const [pieces, setPieces] = useState([]);

  useEffect(() => {
    if (!active) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPieces([]);
      return;
    }

    const colors = [
      '#C8922A', // Theme Amber Gold
      '#7C3AED', // Theme Purple
      '#10B981', // Emerald
      '#EC4899', // Pink
      '#3B82F6', // Blue
      '#FBBF24', // Yellow
    ];

    const newPieces = Array.from({ length: 80 }).map((_, i) => {
      const isSparkle = Math.random() > 0.5;
      return {
        id: i,
        x: Math.random() * 100, // percentage
        color: colors[Math.floor(Math.random() * colors.length)],
        size: isSparkle ? Math.random() * 8 + 6 : Math.random() * 12 + 6,
        height: isSparkle ? null : Math.random() * 8 + 10,
        isSparkle,
        delay: Math.random() * 1.5,
        duration: Math.random() * 2.5 + 2.5,
        sway: Math.random() * 80 - 40,
        rotateSpeed: Math.random() * 720 + 360,
      };
    });

    setPieces(newPieces);
  }, [active]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden">
      {pieces.map(p => (
        <motion.div
          key={p.id}
          initial={{
            x: `${p.x}vw`,
            y: "-10vh",
            rotate: 0,
            opacity: 1
          }}
          animate={{
            y: "110vh",
            x: `${p.x + (p.sway / 10)}vw`,
            rotate: p.rotateSpeed,
            opacity: [1, 1, 0.8, 0]
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: "linear",
          }}
          style={{
            position: "absolute",
            width: p.size,
            height: p.isSparkle ? p.size : p.height,
            backgroundColor: p.isSparkle ? "transparent" : p.color,
            borderRadius: p.isSparkle ? "50%" : "2px",
            backgroundImage: p.isSparkle
              ? `radial-gradient(circle, ${p.color} 20%, transparent 60%)`
              : "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          {p.isSparkle && (
            <svg viewBox="0 0 24 24" className="w-full h-full" style={{ fill: p.color }}>
              <path d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4Z" />
            </svg>
          )}
        </motion.div>
      ))}
    </div>
  );
};

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <ExploreContent />
    </Suspense>
  );
}

const EMPTY_ARRAY = [];

function ExploreContent() {
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);
  const [search, setSearch] = useState("");
  const [selectedCollege, setSelectedCollege] = useState(null);
  
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(tabParam || "posts");
  
  useEffect(() => {
    setActiveTab(tabParam || "posts");
  }, [tabParam]);
  const modeParam = searchParams.get('mode');
  const [exploreMode, setExploreMode] = useState(modeParam === "arena" ? "arena" : "colleges");

  useEffect(() => {
    if (modeParam === "arena") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExploreMode("arena");
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExploreMode("colleges");
    }
  }, [modeParam]);
  const arenaCategory = "esports";
  const [arenaSportFilter, setArenaSportFilter] = useState("All");
  const [arenaTab, setArenaTab] = useState("posts"); // legacy fallback
  const [showPlayerCardForm, setShowPlayerCardForm] = useState(false);
  const [topPlayers, setTopPlayers] = useState([]);

  useEffect(() => {
    const fetchTopPlayers = async () => {
      try {
        const { data, error } = await supabase
          .from('arena_player_cards')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20);
        
        if (error) throw error;
        if (data) {
          // Flatten data back to what the frontend expects
          const normalized = data.map(row => ({
            ...row,
            ...row.card_data
          }));
          setTopPlayers(normalized);
        }
      } catch (err) {
        console.error('Failed to fetch top players from Supabase', err);
      }
    };
    
    if (supabase) {
      fetchTopPlayers();
    }
  }, []);

  const handleSetTopPlayers = async (updater) => {
    let next;
    setTopPlayers((prev) => {
      next = typeof updater === 'function' ? updater(prev) : updater;
      if (Array.isArray(next) && next.length > 20) {
        next = next.slice(0, 20);
      }
      return next;
    });

    if (Array.isArray(next) && next.length > 0) {
      const newPlayer = next[0];
      if (supabase && !newPlayer.id) {
        try {
          const { client: authClient, user } = await getAuthenticatedSupabaseClient();
          const userId = user?.id;
          
          const { error } = await authClient
            .from('arena_player_cards')
            .insert({
              user_id: userId || null,
              username: newPlayer.username,
              game_or_sport: newPlayer.game_or_sport,
              category: newPlayer.category,
              photo_url: newPlayer.photo_url,
              card_data: newPlayer.card_data || {}
            });
            
          if (error) throw error;
        } catch (err) {
          console.error('Failed to save to Supabase:', err);
        }
      }
    }
  };
const [viewingPlayerCard, setViewingPlayerCard] = useState(null);
  const [followed, setFollowed] = useState({});
  const [addedStudents, setAddedStudents] = useState({});
  const [likes, setLikes] = useState({});
  const [chatWithStudent, setChatWithStudent] = useState(null);
  const [chatMessages, setChatMessages] = useState({});
  const [loadingCollegeId, setLoadingCollegeId] = useState(null);
  const [loadingStudents, setLoadingStudents] = useState(false);

  const [currentStudentIndices, setCurrentStudentIndices] = useState({});
  const [studentSearch, setStudentSearch] = useState("");
  const [swipeDirection, setSwipeDirection] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [dragX, setDragX] = useState(0);
  const [viewMode, setViewMode] = useState("cards"); // 'cards' or 'list'
  const [selectedMemoryIndex, setSelectedMemoryIndex] = useState(null);

  const [spinGameQuestionIndex, setSpinGameQuestionIndex] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinResultStudent, setSpinResultStudent] = useState(null);

  const SPIN_QUESTIONS = [
    "Who is your next gym buddy? 💪",
    "Who is the best coder on campus? 💻",
    "Who is most likely to become a CEO? 🚀",
    "Who throws the best parties? 🎉",
    "Who gives the best startup advice? 💡",
    "Who should you start a band with? 🎸",
    "Who is always late to class? ⏰",
    "Who takes the best aesthetic photos? 📸",
    "Who is the ultimate debate champion? 🎤",
    "Who has the best music taste? 🎧",
  ];

  const handleSpinNow = () => {
    setIsSpinning(true);
    setSpinResultStudent(null);
    setSpinGameQuestionIndex(Math.floor(Math.random() * SPIN_QUESTIONS.length));
    
    const collegeStudents = selectedCollege?.studentsData || [];
    const randomStudent = collegeStudents[Math.floor(Math.random() * collegeStudents.length)];
    
    setTimeout(() => {
      setSpinResultStudent(randomStudent);
      setIsSpinning(false);
    }, 2500); 
  };

  // ── Filter bar state ────────────────────────────────────────────────────────
  const [filterCity, setFilterCity] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStream, setFilterStream] = useState("All");
  const [sortBy, setSortBy] = useState("Default");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";
  const queryClient = useQueryClient();
  const getToken = useCallback(() => typeof window !== "undefined" ? localStorage.getItem("collegeadda_token") : null, []);

  const [commentInputs, setCommentInputs] = useState({});
  const [activeCommentPost, setActiveCommentPost] = useState(null);
  const [refreshCountdown, setRefreshCountdown] = useState("Auto-refreshes daily");
  const [discoveryConnectStatus, setDiscoveryConnectStatus] = useState({});
  const [spinRotation, setSpinRotation] = useState(0);
  // ── Pagination for college posts ───────────────────────────────────────────
  const [postsHasMore, setPostsHasMore] = useState(false);
  const [postsLoadingMore, setPostsLoadingMore] = useState(false);
  const [postsCurrentPage, setPostsCurrentPage] = useState(1);
  // ── TanStack Query: Colleges ──────────────────────────────────────────────
  const { data: colleges = EMPTY_ARRAY, isLoading: collegesLoading } = useApiQuery(
    "explore-colleges",
    "/api/colleges",
    {
      enabled: isMounted && !!getToken(),
      staleTime: (query) =>
        Array.isArray(query.state.data) && query.state.data.length > 0
          ? 5 * 60 * 1000
          : 0,
      refetchOnMount: (query) =>
        Array.isArray(query.state.data) && query.state.data.length > 0
          ? true
          : "always",
      fetchOptions: { cache: "no-cache" },
    }
  );

  // ── TanStack Query: Following list ────────────────────────────────────────
  const { data: myFollowingRaw = EMPTY_ARRAY } = useApiQuery(
    "explore-following",
    "/api/users/me/following",
    {
      enabled: isMounted && !!getToken(),
      staleTime: 2 * 60 * 1000,
    }
  );

  const [localFollowingIds, setLocalFollowingIds] = useState([]);
  const myFollowing = useMemo(() => {
    const apiIds = Array.isArray(myFollowingRaw) ? myFollowingRaw.map(u => u._id || u.id || u) : [];
    return [...new Set([...apiIds, ...localFollowingIds])];
  }, [myFollowingRaw, localFollowingIds]);

  const currentUserId = useMemo(() => {
    if (typeof window === "undefined") return null;
    try {
      const user = JSON.parse(localStorage.getItem("collegeadda_user") || "{}");
      return user._id || user.id || null;
    } catch {
      return null;
    }
  }, [isMounted]);

  const setMyFollowing = useCallback((updater) => {
    setLocalFollowingIds(prev => typeof updater === 'function' ? updater(prev) : updater);
  }, []);

  // ── TanStack Query: Daily Discovery ───────────────────────────────────────
  const TWELVE_HOURS = 12 * 60 * 60 * 1000;
  const { data: dailyDiscoveryRaw = EMPTY_ARRAY, isLoading: dailyDiscoveryLoading } = useApiQuery(
    "explore-daily-discovery",
    "/api/users/daily-drop",
    {
      enabled: isMounted && !!getToken(),
      staleTime: TWELVE_HOURS,
      gcTime: TWELVE_HOURS,
    }
  );

  const dailyDiscovery = useMemo(() => {
    const currentUser = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem("collegeadda_user") || "{}") : {};
    const students = Array.isArray(dailyDiscoveryRaw) ? dailyDiscoveryRaw.slice(0, 3) : [];
    return students.map(u => {
      let tag = "Explore 🌐";
      if (u.university && currentUser.university && u.university === currentUser.university) {
        tag = "Same Campus 🏫";
      } else if (Array.isArray(u.interests) && Array.isArray(currentUser.interests)) {
        const shared = u.interests.filter(i => currentUser.interests.includes(i)).length;
        if (shared > 0) tag = `${shared} shared interests ✨`;
      }
      return { ...u, tag };
    });
  }, [dailyDiscoveryRaw]);

  const loading = !isMounted || collegesLoading;

  // Derive followed map from colleges data
  useEffect(() => {
    if (!colleges || colleges.length === 0) return;
    const me = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('collegeadda_user') || '{}') : {};
    const myId = me._id || me.id;
    const followedMap = {};
    colleges.forEach(c => {
      if (Array.isArray(c.followers)) {
        followedMap[c._id] = c.followers.some(f => (f._id || f) === myId);
      }
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFollowed(prev => ({ ...prev, ...followedMap }));
  }, [colleges]);

  // Derive discovery connect status from following + discovery data
  useEffect(() => {
    if (!dailyDiscovery.length) return;
    const initStatus = {};
    dailyDiscovery.forEach(u => {
      const uid = u._id || u.id;
      initStatus[uid] = myFollowing.includes(uid) ? 'connected' : 'idle';
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDiscoveryConnectStatus(prev => {
      let isDifferent = false;
      for (const uid in initStatus) {
        if (prev[uid] !== initStatus[uid]) {
          isDifferent = true;
          break;
        }
      }
      return isDifferent ? { ...prev, ...initStatus } : prev;
    });
  }, [dailyDiscovery, myFollowing]);

  const handleDiscoveryConnect = async (student) => {
    const uid = student._id || student.id;
    setDiscoveryConnectStatus(prev => ({ ...prev, [uid]: 'pending' }));
    try {
      const token = localStorage.getItem("collegeadda_token");
      await fetch(`${apiUrl}/api/users/${uid}/follow`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` }
      });
      setDiscoveryConnectStatus(prev => ({ ...prev, [uid]: 'connected' }));
      setMyFollowing(prev => [...prev, uid]);

      queryClient.invalidateQueries({ queryKey: ["network-profile"] });
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      queryClient.invalidateQueries({ queryKey: ["explore-following"] });
      queryClient.invalidateQueries({ queryKey: ["user-following"] });
      queryClient.invalidateQueries({ queryKey: ["friends"] });
      queryClient.invalidateQueries({ queryKey: ["network-suggested"] });
      queryClient.invalidateQueries({ queryKey: ["suggested"] });
    } catch (err) {
      console.error("Connect error:", err);
      setDiscoveryConnectStatus(prev => ({ ...prev, [uid]: 'idle' }));
    }
  };

  const handleDeleteMemory = async (postId) => {
    if (!window.confirm("Are you sure you want to delete this post?")) return;
    try {
      const token = localStorage.getItem("collegeadda_token");
      const res = await fetch(`${apiUrl}/api/posts/${postId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        queryClient.invalidateQueries({ queryKey: ["explore-colleges"] });
        setSelectedMemoryIndex(null);
        setToastMessage("Post deleted successfully");
        setTimeout(() => setToastMessage(null), 3000);
      } else {
        const err = await res.json();
        alert(err.message || "Failed to delete post");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting post");
    }
  };

  const toggleLike = async (postId) => {
    try {
      const token = localStorage.getItem("collegeadda_token");

      // Optimistic update (supports slim likesCount/likedByMe and legacy likes[])
      setSelectedCollege(prev => ({
        ...prev,
        postsData: (prev.postsData || []).map(post => {
          if (post._id !== postId) return post;
          const wasLiked = typeof post.likedByMe === "boolean"
            ? post.likedByMe
            : !!(currentUserId && post.likes?.some((id) => String(id) === String(currentUserId)));
          const prevCount = typeof post.likesCount === "number"
            ? post.likesCount
            : (post.likes?.length || 0);
          return {
            ...post,
            likedByMe: !wasLiked,
            likesCount: wasLiked ? Math.max(0, prevCount - 1) : prevCount + 1,
          };
        })
      }));

      const res = await fetch(`${apiUrl}/api/posts/${postId}/like`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedCollege(prev => ({
          ...prev,
          postsData: (prev.postsData || []).map(post => {
            if (post._id !== postId) return post;
            return {
              ...post,
              likedByMe: typeof data.liked === "boolean" ? data.liked : post.likedByMe,
              likesCount: typeof data.likes === "number" ? data.likes : post.likesCount,
            };
          })
        }));
        queryClient.setQueryData(["college-detail", collegeIdParam], (old) => {
          if (!old?.postsData) return old;
          return {
            ...old,
            postsData: old.postsData.map((post) => {
              if (post._id !== postId) return post;
              return {
                ...post,
                likedByMe: typeof data.liked === "boolean" ? data.liked : post.likedByMe,
                likesCount: typeof data.likes === "number" ? data.likes : post.likesCount,
              };
            }),
          };
        });
      }
    } catch (err) {
      console.error("Error toggling like:", err);
    }
  };

  const handleComment = async (postId) => {
    const text = commentInputs[postId];
    if (!text?.trim()) return;

    try {
      const token = localStorage.getItem("collegeadda_token");
      const user = JSON.parse(localStorage.getItem('collegeadda_user') || '{}');

      const res = await fetch(`${apiUrl}/api/posts/${postId}/comment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text })
      });

      if (res.ok) {
        setSelectedCollege(prev => ({
          ...prev,
          postsData: (prev.postsData || []).map(post => {
            if (post._id !== postId) return post;
            const newComment = {
              _id: Date.now(),
              user: { name: user.name, profilePic: user.profilePic, _id: user._id || user.id },
              text,
            };
            const nextComments = [...(post.comments || []), newComment];
            return {
              ...post,
              comments: nextComments,
              commentsCount: (typeof post.commentsCount === "number" ? post.commentsCount : (post.comments?.length || 0)) + 1,
            };
          })
        }));
        setCommentInputs(prev => ({ ...prev, [postId]: "" }));
      }
    } catch (err) {
      console.error("Error posting comment:", err);
    }
  };

  const generateStudentDeck = useCallback((students, currentFollowing) => {
    if (!Array.isArray(students) || students.length === 0) return [];
    
    // Create a pool where each student appears exactly twice
    let pool = [...students, ...students];
    
    // Find unconnected students based on currentFollowing array
    const unconnected = students.filter(s => !currentFollowing.includes(s._id || s.id));
    
    let firstCard = null;
    if (unconnected.length > 0) {
      // Pick a random unconnected student for the very first card
      const randomIndex = Math.floor(Math.random() * unconnected.length);
      firstCard = unconnected[randomIndex];
      // Remove one instance of this student from the pool
      const poolIndex = pool.findIndex(s => (s._id || s.id) === (firstCard._id || firstCard.id));
      if (poolIndex !== -1) pool.splice(poolIndex, 1);
    } else {
      // If all are connected, pick any random card
      const randomIndex = Math.floor(Math.random() * pool.length);
      firstCard = pool[randomIndex];
      pool.splice(randomIndex, 1);
    }
    
    // Shuffle the rest of the pool
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    
    return [firstCard, ...pool];
  }, []);

  const collegeIdParam = searchParams.get("collegeId");
  const isStaticCollege = collegeIdParam?.startsWith("static-");

  // Always fetch fresh college detail so posts are never stale (staleTime: 0)
  const {
    data: collegeDetail,
    isLoading: collegeDetailLoading,
    isFetching: collegeDetailFetching,
  } = useApiQuery(
    ["college-detail", collegeIdParam],
    collegeIdParam && !isStaticCollege ? `/api/colleges/${collegeIdParam}?page=1&limit=20` : null,
    {
      enabled: isMounted && !!getToken() && !!collegeIdParam && !isStaticCollege,
      staleTime: 0,  // always fetch fresh posts
    }
  );

  // Load additional pages of posts for the currently selected college
  const loadMorePosts = useCallback(async () => {
    if (postsLoadingMore || !postsHasMore || !selectedCollege) return;
    const collegeId = selectedCollege._id || selectedCollege.id;
    if (!collegeId) return;
    const nextPage = postsCurrentPage + 1;
    setPostsLoadingMore(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('collegeadda_token') : null;
      const res = await fetch(`${apiUrl}/api/colleges/${collegeId}?page=${nextPage}&limit=20`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const newPosts = data.postsData || [];
      setSelectedCollege((prev) => {
        if (!prev || String(prev._id || prev.id) !== String(collegeId)) return prev;
        const existingIds = new Set((prev.postsData || []).map(p => String(p._id)));
        const deduplicated = newPosts.filter(p => !existingIds.has(String(p._id)));
        return { ...prev, postsData: [...(prev.postsData || []), ...deduplicated] };
      });
      setPostsCurrentPage(nextPage);
      setPostsHasMore(data.hasMore ?? false);
    } catch (err) {
      console.error('Error loading more posts:', err);
    } finally {
      setPostsLoadingMore(false);
    }
  }, [postsLoadingMore, postsHasMore, selectedCollege, postsCurrentPage, apiUrl]);

  // Optimistic shell from colleges list while detail loads
  useEffect(() => {
    if (!collegeIdParam) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedCollege(null);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoadingCollegeId(null);
      return;
    }

    if (!tabParam) {
      setActiveTab("posts");
    }
    // Reset pagination whenever we switch to a different college
    setPostsCurrentPage(1);
    setPostsHasMore(false);

    // If this is a static stub, resolve it directly — no API call needed
    if (isStaticCollege) {
      const stub = STATIC_COLLEGE_STUBS_BY_ID[collegeIdParam];
      if (stub) {
        setSelectedCollege({ ...stub, studentsData: [], postsData: [] });
        setLoadingCollegeId(null);
      }
      return;
    }

    const listMatch =
      colleges.find((c) => String(c._id || c.id) === String(collegeIdParam)) || null;

    setSelectedCollege((prev) => {
      // Build an optimistic shell for immediate UI feedback
      // (the real postsData will arrive from the API via useApiQuery)
      const prevId = prev?._id || prev?.id;
      if (prevId && String(prevId) === String(collegeIdParam)) {
        // same college — keep what we have as a shell; API will overwrite
        return prev;
      }
      if (!listMatch) return prev;
      return {
        ...listMatch,
        studentsData: listMatch.studentsData || [],
        postsData: [], // intentionally empty — let API provide real posts
      };
    });
  }, [collegeIdParam, colleges, isStaticCollege]);

  // Merge fetched detail into selected college (preserve lazy-loaded students)
  // Also sync hasMore from the first-page response
  useEffect(() => {
    if (!collegeDetail || !collegeIdParam) return;
    if (String(collegeDetail._id || collegeDetail.id) !== String(collegeIdParam)) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPostsHasMore(collegeDetail.hasMore ?? false);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPostsCurrentPage(1);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedCollege((prev) => {
      const sameCollege =
        prev &&
        String(prev._id || prev.id) === String(collegeDetail._id || collegeDetail.id);
      if (sameCollege && prev.studentsData?.length && !collegeDetail.studentsData?.length) {
        return { ...collegeDetail, studentsData: prev.studentsData };
      }
      return collegeDetail;
    });
  }, [collegeDetail, collegeIdParam]);

  useEffect(() => {
    if (!collegeIdParam) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoadingCollegeId(null);
      return;
    }
    const waitingForPosts =
      (collegeDetailLoading || collegeDetailFetching) &&
      !(collegeDetail?.postsData?.length > 0) &&
      !(selectedCollege?.postsData?.length > 0 &&
        String(selectedCollege?._id || selectedCollege?.id) === String(collegeIdParam));
    setLoadingCollegeId(waitingForPosts ? collegeIdParam : null);
  }, [
    collegeIdParam,
    collegeDetailLoading,
    collegeDetailFetching,
    collegeDetail,
    selectedCollege,
  ]);

  // Lazy-load students only when the Students tab is opened (keeps Posts fast)
  useEffect(() => {
    if (activeTab !== "students" || !selectedCollege) return;
    const collegeId = selectedCollege._id || selectedCollege.id;
    if (!collegeId) return;
    if (selectedCollege.studentsData?.length > 0) return;

    const controller = new AbortController();
    let cancelled = false;
    const loadStudents = async () => {
      setLoadingStudents(true);
      try {
        const token = localStorage.getItem("collegeadda_token");
        const res = await fetch(`${apiUrl}/api/colleges/${collegeId}/students`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;
        setSelectedCollege((prev) => {
          if (!prev || String(prev._id || prev.id) !== String(collegeId)) return prev;
          return {
            ...prev,
            studentsData: generateStudentDeck(data.studentsData || [], myFollowing),
            realStudentCount: data.realStudentCount ?? prev.realStudentCount,
          };
        });
      } catch (err) {
        if (err.name === 'AbortError' || err.message === 'Failed to fetch') {
          console.warn("Fetch students aborted/failed due to navigation:", err.message);
        } else {
          console.error("Error fetching college students:", err);
        }
      } finally {
        if (!cancelled) setLoadingStudents(false);
      }
    };
    loadStudents();
    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, selectedCollege?._id, selectedCollege?.id, apiUrl]);



  const toggleAddStudent = useCallback((id) => {
    setAddedStudents(prev => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleSwipe = async (collegeId, direction, student) => {
    setSwipeDirection(direction);

    if (direction === 'right') {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 5000);
      try {
        const token = localStorage.getItem("collegeadda_token");
        // Follow the user
        await fetch(`${apiUrl}/api/users/${student._id || student.id}/follow`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` }
        });

        const autoMessage = `Hey! just connected with you on Campus Adda! Say hi back`;

        setChatMessages(prev => ({
          ...prev,
          [student._id || student.id]: [...(prev[student._id || student.id] || []), { text: autoMessage, time: 'now' }]
        }));

        setToastMessage("Connected successfully! They'll see your message");
        toggleAddStudent(student._id || student.id);

        // Optimistically update following list
        setMyFollowing(prev => [...prev, student._id || student.id]);

        queryClient.invalidateQueries({ queryKey: ["network-profile"] });
        queryClient.invalidateQueries({ queryKey: ["user-profile"] });
        queryClient.invalidateQueries({ queryKey: ["explore-following"] });
        queryClient.invalidateQueries({ queryKey: ["user-following"] });
        queryClient.invalidateQueries({ queryKey: ["friends"] });
        queryClient.invalidateQueries({ queryKey: ["network-suggested"] });
        queryClient.invalidateQueries({ queryKey: ["suggested"] });
      } catch (err) {
        console.log("Error connecting with user:", err.message);
      }
      setTimeout(() => setToastMessage(null), 3000);
    } else {
      const isAlreadyConnected = myFollowing.includes(student._id || student.id);
      if (!isAlreadyConnected) {
        setToastMessage("Skipped! Next up");
        setTimeout(() => setToastMessage(null), 2000);
      }
    }

    // Instantly increment index and trigger 1 full smooth clockwise spin (+360 deg)
    setSpinRotation(prev => prev + 360);
    setCurrentStudentIndices(prev => ({
      ...prev,
      [collegeId]: (prev[collegeId] || 0) + 1
    }));
    setSwipeDirection(null);
    setDragX(0);
  };

  // Auto-skip "ALREADY NETWORK" users after 5 seconds
  useEffect(() => {
    if (activeTab !== "students" || viewMode !== "cards" || !selectedCollege?.studentsData) return;
    
    const collegeId = selectedCollege._id || selectedCollege.id;
    const currentIndex = currentStudentIndices[collegeId] || 0;
    
    if (currentIndex >= selectedCollege.studentsData.length) return;
    
    const currentStudent = selectedCollege.studentsData[currentIndex];
    const isConnected = myFollowing.includes(currentStudent._id || currentStudent.id);
    
    if (isConnected) {
      const timer = setTimeout(() => {
        handleSwipe(collegeId, 'left', currentStudent);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [activeTab, viewMode, selectedCollege, currentStudentIndices, myFollowing, handleSwipe]);

  // ── Category → Stream mapping ────────────────────────────────────────────
  const STREAM_MAP = {
    IIT: "Engineering",
    NIT: "Engineering",
    Engineering: "Engineering",
    General: "Engineering",
    Medical: "Medicine",
    Law: "Law",
    Design: "Design & Architecture",
  };
  const SORT_OPTIONS = ["Default", "Most Students", "Most Active", "Trending This Week", "Newest Added"];
  const CATEGORY_OPTIONS = ["All", "IIT", "NIT", "Engineering", "Medical", "Law", "Design", "General"];

  // ── Dynamic city list derived from all colleges ──────────────────────────
  // Excludes placeholder / TBD values so they never pollute the dropdown
  const exploreCollegePool = useMemo(
    () => getExploreCollegePool(colleges),
    [colleges]
  );

  const cityOptions = useMemo(() => {
    const cities = [
      ...new Set(
        exploreCollegePool
          .map(c => c.location)
          .filter(loc => loc && loc !== "Location TBD" && !loc.toLowerCase().startsWith("tbd"))
      )
    ].sort((a, b) => a.localeCompare(b));
    return ["All", ...cities];
  }, [exploreCollegePool]);

  // ── Filtered curated colleges (max 20, priority order) ───────────────────
  const filteredColleges = useMemo(
    () =>
      getExploreColleges(colleges, {
        search,
        filterCity,
        filterCategory,
        filterStream,
        streamMap: STREAM_MAP,
        sortBy,
      }),
    [search, colleges, filterCity, filterCategory, filterStream, sortBy]
  );

  const hasActiveFilters = filterCity !== "All" || filterCategory !== "All" || filterStream !== "All" || sortBy !== "Default";

  const clearFilters = () => {
    setFilterCity("All");
    setFilterCategory("All");
    setFilterStream("All");
    setSortBy("Default");
  };

  const toggleFollow = async (id) => {
    try {
      const token = localStorage.getItem('collegeadda_token');
      const res = await fetch(`${apiUrl}/api/colleges/${id}/follow`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json(); // { following: bool, followersCount: number }
        setFollowed(prev => ({ ...prev, [id]: data.following }));
        setSelectedCollege(curr => {
          if (!curr) return curr;
          return { ...curr, followersCount: data.followersCount };
        });
        // Also update the college in the grid list
        setColleges(prev => prev.map(c =>
          (c._id === id || c.id === id) ? { ...c, followersCount: data.followersCount } : c
        ));
      }
    } catch (err) {
      console.error('Follow error:', err);
    }
  };

  const handleConnect = async (student) => {
    try {
      const token = localStorage.getItem("collegeadda_token");
      const userId = student._id || student.id;

      if (!myFollowing.includes(userId)) {
        await fetch(`${apiUrl}/api/users/${userId}/follow`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` }
        });
        setMyFollowing(prev => [...prev, userId]);
        setToastMessage("Connected! You can now chat.");

        queryClient.invalidateQueries({ queryKey: ["network-profile"] });
        queryClient.invalidateQueries({ queryKey: ["user-profile"] });
        queryClient.invalidateQueries({ queryKey: ["explore-following"] });
        queryClient.invalidateQueries({ queryKey: ["user-following"] });
        queryClient.invalidateQueries({ queryKey: ["friends"] });
        queryClient.invalidateQueries({ queryKey: ["network-suggested"] });
        queryClient.invalidateQueries({ queryKey: ["suggested"] });

        setTimeout(() => setToastMessage(null), 2000);
      }
    } catch (err) {
      console.error("Error connecting:", err);
    }
  };

  const handleDirectMessage = async (student) => {
    try {
      const token = localStorage.getItem("collegeadda_token");
      const userId = student._id || student.id;

      setToastMessage("Opening chat...");
      router.push(`/messages?userId=${userId}`);
      setTimeout(() => setToastMessage(null), 2000);
    } catch (err) {
      console.error("Error starting direct message:", err);
    }
  };



  const memoryPosts = useMemo(() => {
    return (selectedCollege?.postsData || []).filter(p => p.mediaUrl || p.image);
  }, [selectedCollege?.postsData]);

  return (
    <div className="page-shell flex flex-col overflow-x-hidden">
      <ConfettiSparkles active={showConfetti} />
      <AnimatePresence mode="wait">
        {!selectedCollege ? (
          /* --- EXPLORE GRID VIEW --- */
          <motion.div
            key="explore"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1 flex flex-col"
          >
            <header className="page-header sticky top-0 z-40 py-4 backdrop-blur-md">
              <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-11 w-11 rounded-2xl brand-mark flex items-center justify-center shrink-0 shadow-sm">
                    {exploreMode === "colleges" ? (
                      <Building2 size={20} className="text-[#FFFFFF]" strokeWidth={2.25} />
                    ) : (
                      <Swords size={20} className="text-[#FFFFFF]" strokeWidth={2.25} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-[1.35rem] sm:text-2xl font-black tracking-tight text-[#1A1A1A] truncate leading-tight">
                      {exploreMode === "colleges" ? "Explore Colleges" : "Campus Arena"}
                    </h1>
                    <p className="text-[12px] font-medium text-[#6B6B6B] mt-0.5 tracking-wide">
                      {exploreMode === "colleges"
                        ? "Discover campuses near you"
                        : "Esports networks & campus battles"}
                    </p>
                  </div>
                </div>

                <div className="explore-control-row flex items-center gap-2.5 w-full sm:w-auto">
                  <div className="relative w-full sm:w-72 md:w-80 group">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#888888] transition-colors group-focus-within:text-[#C8922A]"
                      size={16}
                      strokeWidth={2.25}
                    />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      type="text"
                      placeholder={exploreMode === "colleges" ? "Search college..." : "Search players..."}
                      className="explore-search-input ca-input w-full py-2.5 pl-10 pr-3.5 text-sm font-medium rounded-xl"
                    />
                  </div>
                  {exploreMode === "arena" && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      whileHover={{ y: -1 }}
                      onClick={() => {
                        setExploreMode("colleges");
                        setSearch("");
                        setArenaSportFilter("All");
                        router.push("/explore", { scroll: false });
                      }}
                      className="explore-mode-switch flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 font-bold transition-all cursor-pointer bg-[#FFFFFF] border-[#E8E6E0] shadow-sm hover:border-[#C8922A]/55 hover:bg-[#FFF8EC]"
                    >
                      <Building2 size={16} strokeWidth={2.4} className="text-[#C8922A]" />
                      <span className="tracking-wider uppercase text-[11px] text-[#C8922A]">Colleges</span>
                    </motion.button>
                  )}
                </div>
              </div>

              {exploreMode === "arena" && (
                <div className="mx-auto w-full max-w-6xl mt-3 flex overflow-x-auto gap-2 pb-1 no-scrollbar px-4 sm:px-5">
                  {[
                    { id: "All", label: "All Games" },
                    { id: "BGMI", label: "BGMI" },
                    { id: "Free Fire", label: "Free Fire" },
                    { id: "Valorant", label: "Valorant" },
                    { id: "FIFA", label: "FIFA" },
                    { id: "Chess", label: "Chess" },
                  ].map((game) => {
                    const active = arenaSportFilter === game.id;
                    return (
                      <button
                        key={game.id}
                        type="button"
                        onClick={() => setArenaSportFilter(game.id)}
                        className={clsx(
                          "explore-arena-chip shrink-0 px-3.5 py-1.5 rounded-full font-bold tracking-wide transition-all cursor-pointer border",
                          active
                            ? "explore-arena-chip--active bg-gradient-to-r from-[#C8922A] to-[#D4A843] border-transparent shadow-sm"
                            : "explore-arena-chip--idle bg-[#F9F8F5] border-[#E8E6E0] hover:border-[#C8922A]/40"
                        )}
                      >
                        <span className="uppercase" style={{ fontSize: 11 }}>
                          {game.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </header>

            {exploreMode === "colleges" ? (
              <>

                {/* ── Filter Bar ────────────────────────────────────────────── */}
                <section className="mx-auto w-full max-w-6xl px-4 pt-6 pb-4 sm:px-5 sm:pt-8 sm:pb-6">
                  <div className="explore-filter-panel app-panel rounded-[1.5rem] p-5 sm:p-6 shadow-sm">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
                      {/* City filter */}
                      <div className="min-w-0">
                        <label className="mb-2 flex items-center gap-1.5 pl-0.5 text-[10px] font-black uppercase tracking-[0.16em] text-[#6B6B6B]">
                          <Globe size={12} strokeWidth={2.4} className="text-[#C8922A]" />
                          City
                        </label>
                        <select
                          value={filterCity}
                          onChange={e => setFilterCity(e.target.value)}
                          aria-label="Filter by city"
                          className="explore-filter-select ca-input w-full py-2.5 pl-3.5 pr-9 text-xs font-semibold appearance-none cursor-pointer rounded-xl"
                        >
                          {cityOptions.map(city => (
                            <option key={city} value={city}>{city === "All" ? "All Cities" : city}</option>
                          ))}
                        </select>
                      </div>

                      {/* Category filter */}
                      <div className="min-w-0">
                        <label className="mb-2 flex items-center gap-1.5 pl-0.5 text-[10px] font-black uppercase tracking-[0.16em] text-[#6B6B6B]">
                          <Landmark size={12} strokeWidth={2.4} className="text-[#C8922A]" />
                          Category
                        </label>
                        <select
                          value={filterCategory}
                          onChange={e => setFilterCategory(e.target.value)}
                          aria-label="Filter by category"
                          className="explore-filter-select ca-input w-full py-2.5 pl-3.5 pr-9 text-xs font-semibold appearance-none cursor-pointer rounded-xl"
                        >
                          {CATEGORY_OPTIONS.map(cat => (
                            <option key={cat} value={cat}>{cat === "All" ? "All Categories" : cat}</option>
                          ))}
                        </select>
                      </div>

                      {/* Enter Arena Button */}
                      <div className="min-w-0 flex flex-col justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setExploreMode("arena");
                            setSearch("");
                            router.push("/explore?mode=arena", { scroll: false });
                          }}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C8922A] to-[#D4A843] py-3 text-[11px] font-black uppercase tracking-widest text-[#FFFFFF] shadow-[0_4px_14px_rgba(200,146,42,0.28)] hover:scale-[1.02] active:scale-[0.98] transition-all"
                        >
                          <Swords size={14} strokeWidth={2.5} />
                          Enter Arena
                        </button>
                      </div>
                    </div>

                    {/* Active filter summary + college count */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#EFEDE6] pt-3.5">
                      <p className="text-[11px] text-[#6B6B6B] font-medium">
                        {!loading && (
                          <>
                            Showing{" "}
                            <span className="font-black text-[#1A1A1A] tabular-nums">{filteredColleges.length}</span>
                            {" "}college{filteredColleges.length !== 1 ? "s" : ""}
                            {hasActiveFilters && (
                              <span className="ml-1.5 inline-flex items-center rounded-full bg-[#FFF8EC] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#B07D20]">
                                Filtered
                              </span>
                            )}
                          </>
                        )}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {hasActiveFilters && (
                          <>
                            {filterCity !== "All" && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF8EC] border border-[#E8D9B0] px-2.5 py-1 text-[9px] font-black text-[#B07D20] uppercase tracking-wider">
                                <MapPin size={10} strokeWidth={2.5} />
                                {filterCity}
                              </span>
                            )}
                            {filterCategory !== "All" && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF8EC] border border-[#E8D9B0] px-2.5 py-1 text-[9px] font-black text-[#B07D20] uppercase tracking-wider">
                                {filterCategory}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={clearFilters}
                              className="shrink-0 flex items-center gap-1 rounded-full border border-[#E8E6E0] bg-[#FFFFFF] px-3 py-1 text-[9px] font-black uppercase tracking-widest text-[#6B6B6B] transition-all hover:border-[#C8922A]/45 hover:bg-[#FFF8EC] hover:text-[#1A1A1A] active:scale-95"
                              aria-label="Clear all filters"
                            >
                              Clear
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-5 px-4 pb-12 sm:grid-cols-2 sm:gap-6 sm:px-5 xl:grid-cols-3">
                  {loading && (
                    <div className="col-span-full flex justify-center py-20">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary"></div>
                    </div>
                  )}

                  {filteredColleges.map((college, index) => (
                    <motion.div
                      key={college._id || college.id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.24) }}
                      whileHover={{ y: -4 }}
                      className="explore-college-card relative flex flex-col rounded-[1.6rem] overflow-hidden text-left group shadow-[0_8px_28px_rgba(26,26,26,0.12)] hover:shadow-[0_14px_36px_rgba(26,26,26,0.18)] transition-shadow duration-300 cursor-default ring-1 ring-black/5"
                      style={{ height: "420px" }}
                    >
                      {/* Full-bleed background image */}
                      <img
                        src={college.banner || COLLEGE_BANNER_FALLBACK}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                        alt={college.name}
                        referrerPolicy="no-referrer"
                        onError={handleBannerError}
                      />

                      {/* Dark gradient overlay — richer depth at bottom */}
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.55) 42%, rgba(0,0,0,0.18) 70%, rgba(0,0,0,0.05) 100%)",
                        }}
                      />
                      <div
                        className="absolute inset-x-0 top-0 h-24 pointer-events-none"
                        style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.28), transparent)" }}
                      />

                      {/* Location pill (Top-left) */}
                      <div className="absolute top-5 left-5 right-5 flex items-center gap-2 flex-wrap z-10">
                        <div className="flex items-center gap-1.5 rounded-full border border-[#FFFFFF]/12 px-3 py-1.5 backdrop-blur-md shadow-sm" style={{ backgroundColor: "rgba(0,0,0,0.42)" }}>
                          <MapPin size={11} color="white" />
                          <span className="text-[11px] font-semibold truncate max-w-[120px]" style={{ color: "white" }}>{college.location}</span>
                        </div>
                      </div>

                      {/* Content overlaid on image */}
                      <div className="absolute inset-0 flex flex-col justify-end p-5 space-y-4">
                        {/* College name + followers badge */}
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            className="font-black text-[1.05rem] leading-snug line-clamp-2 flex-1 tracking-tight"
                            style={{ color: "white", textShadow: "0 2px 10px rgba(0,0,0,0.55)" }}
                          >
                            {getCollegeDisplayName(college)}
                          </h3>
                          {(college.followersCount ?? 0) > 0 && (
                            <div className="flex items-center gap-1 shrink-0 rounded-full border border-[#FFFFFF]/15 bg-[#000000]/45 px-2.5 py-1 backdrop-blur-md mt-1">
                              <Users size={10} color="white" />
                              <span className="text-[10px] font-bold" style={{ color: "white" }}>
                                {college.followersCount}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Explore Now button — only interactive hotspot on the card */}
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            router.push(`/explore?collegeId=${college._id || college.id}`);
                          }}
                          disabled={loadingCollegeId === (college._id || college.id)}
                          className="explore-college-cta w-full bg-[#FFFFFF] rounded-2xl py-3.5 flex items-center justify-center text-sm font-extrabold tracking-wide text-[#1A1A1A] shadow-md transition-all hover:bg-neutral-100 disabled:opacity-80 cursor-pointer"
                        >
                          {loadingCollegeId === (college._id || college.id) ? (
                            <Loader2 className="h-5 w-5 animate-spin text-[#1A1A1A]" />
                          ) : (
                            "Explore Now"
                          )}
                        </motion.button>
                      </div>
                    </motion.div>
                  ))}

                </div>

                {!loading && filteredColleges.length === 0 && (
                  <div className="flex-1 flex flex-col items-center justify-center py-16 px-6 text-center">
                    <div className="explore-empty-panel app-panel mx-auto max-w-sm rounded-[1.75rem] p-9 flex flex-col items-center gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl brand-mark shadow-sm">
                        <SearchX size={24} className="text-[#FFFFFF]" strokeWidth={2.25} />
                      </div>
                      <div>
                        <p className="text-sm font-black text-[#1A1A1A] mb-1.5">
                          {hasActiveFilters
                            ? "No colleges match these filters"
                            : `No colleges found matching "${search}"`}
                        </p>
                        <p className="text-xs text-[#6B6B6B] leading-relaxed">
                          {hasActiveFilters
                            ? "Try adjusting or clearing your filters."
                            : "Try a different search term."}
                        </p>
                      </div>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="mt-1 rounded-2xl bg-gradient-to-r from-[#C8922A] to-[#D4A843] px-5 py-2.5 text-[11px] font-black uppercase tracking-widest text-[#1A1A1A] shadow-[0_4px_14px_rgba(200,146,42,0.28)] hover:opacity-95 active:scale-95 transition-all"
                        >
                          Reset Filters
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* --- ARENA VIEW (Esports only) --- */
              <div className="flex flex-col flex-1 relative bg-transparent">
                <div className="flex-1 overflow-y-auto custom-scrollbar px-4 sm:px-5 pb-24 pt-2">
                  <motion.div
                    key="esports"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mx-auto w-full max-w-6xl space-y-7"
                  >
                    {/* Section header + CTA */}
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <h3 className="text-[#1A1A1A] font-black uppercase tracking-wider flex items-center text-sm">
                          <Swords className="mr-2 text-[#C8922A]" size={16} /> Esports Networks
                        </h3>
                        <p className="text-[11px] text-[#888888] font-medium mt-1">
                          Pick a game and jump into campus matchmaking
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPlayerCardForm(true)}
                        className="shrink-0 ca-btn-primary px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition cursor-pointer"
                      >
                        + Create Card
                      </button>
                    </div>

                    {/* Esports game cards */}
                    <section>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                        {ESPORTS_NETWORKS.filter(
                          (game) =>
                            arenaSportFilter === "All" ||
                            arenaSportFilter === game.name
                        ).map((game) => {
                          const Icon = game.icon;
                          return (
                            <motion.button
                              key={game.key}
                              type="button"
                              whileHover={{ y: -3 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => router.push(`/arena/sport/${game.key}`)}
                              className="group relative rounded-[1.35rem] border border-[#E8E6E0] bg-[#FFFFFF] shadow-[0_2px_10px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] hover:border-[#C8922A]/45 transition-all cursor-pointer overflow-hidden text-left"
                            >
                              <div
                                className="h-1.5 w-full"
                                style={{ background: `linear-gradient(90deg, ${game.accent}, ${game.accent}88)` }}
                              />
                              <div className="p-4 flex flex-col gap-3">
                                <div
                                  className="w-11 h-11 rounded-xl flex items-center justify-center border transition-transform group-hover:scale-105"
                                  style={{
                                    background: `${game.accent}14`,
                                    borderColor: `${game.accent}35`,
                                  }}
                                >
                                  <Icon size={20} style={{ color: game.accent }} strokeWidth={2.25} />
                                </div>
                                <div>
                                  <p className="text-sm font-black text-[#1A1A1A] tracking-tight">
                                    {game.name}
                                  </p>
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#888888] mt-0.5 group-hover:text-[#C8922A] transition-colors">
                                    Open lobby
                                  </p>
                                </div>
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </section>

                    {/* Top Players */}
                    <section>
                      <h3 className="text-[#1A1A1A] font-black uppercase tracking-wider mb-3 flex items-center text-sm">
                        <Target className="mr-2 text-[#C8922A]" size={16} /> Top Players
                      </h3>
                      {topPlayers.length === 0 ? (
                        <div className="rounded-[1.5rem] border border-[#E8E6E0] bg-gradient-to-b from-[#FFF8EC]/70 to-[#F9F8F5] px-6 py-12 flex flex-col items-center text-center gap-3">
                          <div className="w-14 h-14 rounded-2xl bg-[#FFFFFF] border border-[#E8D9B0] shadow-sm flex items-center justify-center">
                            <Gamepad2 size={24} className="text-[#C8922A]" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-[#1A1A1A] text-center">
                              Be the first on the board
                            </p>
                            <p className="text-[11px] text-[#888888] font-medium mt-1 max-w-xs">
                              Create your player card and show up in Top Players for your campus.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowPlayerCardForm(true)}
                            className="mt-1 ca-btn-primary px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest cursor-pointer"
                          >
                            Create My Card
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {topPlayers.map((player, idx) => (
                            <div 
                              key={idx} 
                              onClick={() => setViewingPlayerCard(player)}
                              className="group bg-[#FFFFFF] border border-[#E8E6E0] rounded-[1.5rem] p-4 flex items-center gap-4 cursor-pointer hover:border-[#C8922A] hover:shadow-lg transition-all"
                            >
                              <div className="w-16 h-16 rounded-2xl bg-[#F3F4F6] overflow-hidden shrink-0 border border-[#E5E7EB]">
                                {player.photo_url ? (
                                  <img src={player.photo_url} alt={player.username} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-[#E5E7EB] text-[#9CA3AF] font-bold text-xl">
                                    {(player.username || 'A')[0].toUpperCase()}
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="text-[#1A1A1A] font-black text-lg truncate">{player.username}</h4>
                                <div className="text-xs font-bold text-[#C8922A] uppercase tracking-wider mt-0.5">{player.game_or_sport}</div>
                                <div className="text-xs text-[#6B7280] font-medium truncate mt-1">{player.tagline || 'Ready to play'}</div>
                              </div>
                              <div className="w-8 h-8 rounded-full bg-[#F9FAFB] group-hover:bg-[#FFF8EC] text-[#9CA3AF] group-hover:text-[#C8922A] flex items-center justify-center transition-colors">
                                <Target size={16} />
                              </div>
                            </div>
                          ))}
                          <div 
                            onClick={() => setShowPlayerCardForm(true)}
                            className="bg-transparent border border-dashed border-[#D1D5DB] rounded-[1.5rem] p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-[#C8922A] hover:bg-[#FFF8EC]/50 transition-all min-h-[100px]"
                          >
                            <Gamepad2 size={24} className="text-[#9CA3AF]" />
                            <span className="text-xs font-black text-[#6B7280] uppercase tracking-widest">Create Yours</span>
                          </div>
                        </div>
                      )}
                    </section>
                  </motion.div>
                </div>

                {/* Form Overlay */}
                <AnimatePresence>
                  {showPlayerCardForm && (
                    <PlayerCardForm
                      initialCategory={arenaCategory}
                      onClose={() => setShowPlayerCardForm(false)}
                      onSubmit={(data) => {
                        handleSetTopPlayers(prev => [data, ...prev]);
                      }}
                    />
                  )}
                  {viewingPlayerCard && (
                    <PlayerCardForm
                      initialCategory={arenaCategory}
                      viewOnlyData={viewingPlayerCard}
                      onClose={() => setViewingPlayerCard(null)}
                    />
                  )}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        ) : (
          /* --- COLLEGE PROFILE VIEW --- */
          <motion.div
            key="profile"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="flex-1 flex flex-col"
          >
            {/* Profile Header — framed banner with padding */}
            <div className="relative px-3 pt-3">
              <div className="h-[380px] sm:h-[420px] w-full bg-[#F3F2EE] relative overflow-hidden rounded-2xl shadow-sm border border-[#E8E6E0]">
                <img
                  src={selectedCollege.banner || COLLEGE_BANNER_FALLBACK}
                  className="w-full h-full object-cover object-center"
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={handleBannerError}
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.45) 45%, rgba(0,0,0,0.15) 100%)",
                  }}
                />

                {/* Back Button — hardcoded white stroke (global CSS overrides lucide currentColor) */}
                <button
                  type="button"
                  onClick={() => {
                    if (window.history.length > 1) {
                      router.back();
                    } else {
                      router.push('/explore');
                    }
                  }}
                  className="explore-college-banner__back absolute top-3 left-3 p-2.5 bg-[#000000]/45 backdrop-blur-md rounded-full hover:bg-[#000000]/65 transition-colors z-20 border border-[#FFFFFF]/10 cursor-pointer"
                  aria-label="Back to explore"
                  style={{ cursor: "pointer", color: "#ffffff" }}
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M15 18l-6-6 6-6"
                      stroke="#ffffff"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                {/* College Info on Banner */}
                <div className="absolute bottom-5 left-4 right-4 flex items-end space-x-4 z-10">
                  <div className="w-16 h-16 rounded-2xl bg-[#FFFFFF]/95 backdrop-blur-md border border-[#FFFFFF]/40 flex items-center justify-center shadow-2xl shrink-0">
                    {selectedCollege.emoji ? (
                      <span className="text-3xl leading-none" aria-hidden>
                        {selectedCollege.emoji}
                      </span>
                    ) : (
                      <Building2 size={32} className="text-[#1A1A1A]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 pb-0.5">
                    <h2 className="explore-college-banner__title text-2xl font-bold leading-tight">
                      {selectedCollege.name}
                    </h2>
                    <p className="explore-college-banner__meta text-sm flex items-center mt-1.5">
                      <MapPin size={14} className="mr-1 shrink-0" />
                      <span className="truncate">{selectedCollege.location}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 px-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-stretch gap-2 sm:gap-3">
                {[
                  {
                    label: "Students",
                    value: selectedCollege.realStudentCount ?? selectedCollege.students,
                  },
                  {
                    label: "Posts",
                    value: selectedCollege.realPostCount ?? selectedCollege.posts,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="min-w-[72px] rounded-2xl border border-[#E8E6E0] bg-[#F9F8F5] px-3 py-2.5 text-center"
                  >
                    <p className="text-base font-bold text-[#1A1A1A] leading-none">{stat.value}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#888888] mt-1.5">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>

              {/* Follower count + Follow toggle */}
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 bg-[#F9F8F5] border border-[#E8E6E0] rounded-2xl px-3 py-2.5">
                  <Users size={14} className="text-[#888888]" />
                  <span className="text-sm font-bold text-[#1A1A1A]">
                    {selectedCollege.followersCount ?? 0}
                  </span>
                </div>
                <button
                  onClick={() => toggleFollow(selectedCollege._id || selectedCollege.id)}
                  className={clsx(
                    "px-5 py-2.5 rounded-2xl text-sm font-bold transition-all active:scale-95",
                    followed[selectedCollege._id || selectedCollege.id]
                      ? "bg-[#FFFFFF] text-[#1A1A1A] border border-[#E8E6E0] shadow-sm"
                      : "text-[#FFFFFF] shadow-md"
                  )}
                  style={
                    !followed[selectedCollege._id || selectedCollege.id]
                      ? {
                        backgroundColor: selectedCollege.accent || "#C8922A",
                        boxShadow: `0 8px 18px -4px ${selectedCollege.accent || "#C8922A"}40`,
                      }
                      : {}
                  }
                >
                  {followed[selectedCollege._id || selectedCollege.id] ? "Following" : "Follow"}
                </button>
              </div>
            </div>

            {/* Tabs Navigation */}
            <div className="mt-6 px-4 flex border-b border-[#E8E6E0]">
              {["posts", "students", "memories"].map(tab => (
                <button
                  key={tab}
                  onClick={() => router.push(`/explore?collegeId=${collegeIdParam}&tab=${tab}`)}
                  className={clsx(
                    "flex-1 py-3.5 text-sm font-bold capitalize tracking-wide transition-all relative",
                    activeTab === tab ? "text-[#1A1A1A]" : "text-[#888888] hover:text-[#4A4A4A]"
                  )}
                  style={
                    activeTab === tab
                      ? { color: selectedCollege.accent || "#C8922A" }
                      : {}
                  }
                >
                  {tab}
                  {activeTab === tab && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute bottom-0 left-2 right-2 h-[3px] rounded-full"
                      style={{ backgroundColor: selectedCollege.accent || "#C8922A" }}
                    />
                  )}
                </button>
              ))}
            </div>

            {/* Tabs Content */}
            <div className="p-4">
              <AnimatePresence mode="wait">
                {activeTab === "posts" && (
                  <motion.div
                    key="posts"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    {(() => {
                      const feedPosts = (selectedCollege.postsData || []).filter(p => !p.isMemoryOnly);
                      if (feedPosts.length === 0 && loadingCollegeId === (selectedCollege._id || selectedCollege.id)) {
                        return (
                          <div className="flex flex-col items-center justify-center py-16">
                            <Loader2 className="h-8 w-8 animate-spin text-[#C8922A]" />
                            <p className="text-xs text-[#888888] mt-3 font-semibold">Loading posts…</p>
                          </div>
                        );
                      }
                      if (feedPosts.length === 0) {
                        return (
                          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                            <div className="w-14 h-14 rounded-2xl bg-[#F9F8F5] border border-[#E8E6E0] flex items-center justify-center mb-4">
                              <MessageSquare size={24} className="text-[#C8922A]" />
                            </div>
                            <p className="text-sm font-semibold text-[#1A1A1A]">No posts yet</p>
                            <p className="text-xs text-[#888888] mt-1 max-w-xs">
                              Be the first to share something from {selectedCollege.name}.
                            </p>
                          </div>
                        );
                      }
                      return feedPosts.map(post => {
                        const isLiked = typeof post.likedByMe === "boolean"
                          ? post.likedByMe
                          : !!(currentUserId && post.likes?.some(
                            (id) => String(id) === String(currentUserId)
                          ));
                        const likeCount = typeof post.likesCount === "number"
                          ? post.likesCount
                          : (post.likes?.length || 0);
                        const commentCount = typeof post.commentsCount === "number"
                          ? post.commentsCount
                          : (post.comments?.length || 0);
                        return (
                          <article
                            key={post._id}
                            className="bg-[#FFFFFF] border border-[#E8E6E0] rounded-3xl p-5 shadow-sm space-y-4"
                          >
                            <div className="flex items-center space-x-4">
                              <div className="w-12 h-12 rounded-full p-[2px] bg-[#F3F2EE] overflow-hidden shrink-0">
                                <img
                                  src={getAvatarSrc(post.author?.profilePic, post.author?.name, post.author?._id || post.author?.id)}
                                  className="w-full h-full object-cover rounded-full bg-[#FFFFFF]"
                                  alt=""
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-[15px] font-semibold text-[#1A1A1A] leading-none flex items-center gap-1.5">
                                  {post.author?.name || "Student"}
                                  <VerifiedBadge user={post.author} size={16} />
                                </p>
                                <p className="text-sm text-[#888888] mt-1 truncate">
                                  {post.author?.university || selectedCollege.name}
                                  {post.createdAt ? ` • ${timeAgo(post.createdAt)}` : ""}
                                </p>
                              </div>
                            </div>

                            {post.content ? (
                              <p className="text-[15px] text-[#1A1A1A] leading-relaxed whitespace-pre-wrap">
                                {post.content}
                              </p>
                            ) : null}

                            {post.mediaUrl && (
                              <div className="rounded-2xl overflow-hidden border border-[#E8E6E0] bg-[#F3F2EE]">
                                {post.mediaType === "video" ? (
                                  <video
                                    src={post.mediaUrl}
                                    controls
                                    className="w-full h-auto max-h-[420px] object-contain"
                                  />
                                ) : (
                                  <img
                                    src={post.mediaUrl}
                                    className="w-full h-auto max-h-[420px] object-contain mx-auto"
                                    alt=""
                                  />
                                )}
                              </div>
                            )}

                            <div className="flex flex-col space-y-3">
                              <div className="flex items-center justify-between border-t border-[#EBEBEB] pt-4">
                                <div className="flex items-center space-x-4">
                                  <button
                                    onClick={() => toggleLike(post._id)}
                                    className={clsx(
                                      "flex items-center space-x-2 p-2 rounded-full transition-colors group",
                                      isLiked
                                        ? "text-[#C8922A]"
                                        : "text-[#888888] hover:text-[#C8922A]"
                                    )}
                                  >
                                    <Heart
                                      size={22}
                                      className={clsx(
                                        "transition-transform group-active:scale-75",
                                        isLiked && "fill-[#C8922A]"
                                      )}
                                    />
                                    <span className="text-sm text-[#888888]">{likeCount}</span>
                                  </button>
                                  <button
                                    onClick={() => setActiveCommentPost(activeCommentPost === post._id ? null : post._id)}
                                    className="flex items-center space-x-2 p-2 rounded-full text-[#888888] hover:text-[#C8922A] transition-colors group"
                                  >
                                    <MessageSquare size={22} className="transition-transform group-active:scale-75" />
                                    <span className="text-sm text-[#888888]">{commentCount}</span>
                                  </button>
                                </div>
                                <button
                                  onClick={() => window.open(`https://wa.me/?text=Check out this post from ${selectedCollege.name} on CollageAdda: ${encodeURIComponent(post.content || "")}`, "_blank")}
                                  className="p-2 rounded-full text-[#888888] hover:text-[#C8922A] transition-colors"
                                >
                                  <Share2 size={20} />
                                </button>
                              </div>

                              {activeCommentPost === post._id && (
                                <div className="space-y-3 border-t border-[#EBEBEB] pt-4">
                                  {post.comments?.length > 0 && (
                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                      {post.comments.map((comment, i) => (
                                        <div
                                          key={comment._id || i}
                                          className="flex items-start space-x-3 text-sm bg-[#F9F8F5] p-3 rounded-2xl"
                                        >
                                          <div className="h-8 w-8 rounded-full gradient-bg p-[1px] shrink-0">
                                            <img
                                              src={getAvatarSrc(comment.user?.profilePic, comment.user?.name, comment.user?._id || comment.user?.id || comment._id)}
                                              alt={comment.user?.name || "Student"}
                                              className="h-full w-full rounded-full object-cover bg-[#FFFFFF]"
                                              onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = getDefaultAvatar(comment.user?.name || "Student", comment.user?._id || comment.user?.id || comment._id);
                                              }}
                                            />
                                          </div>
                                          <div className="min-w-0">
                                            <p className="font-semibold text-[#1A1A1A] leading-tight">
                                              {comment.user?.name || "Student"}
                                            </p>
                                            <p className="text-[#6B6B6B] mt-0.5">{comment.text}</p>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  <div className="flex items-center space-x-2">
                                    <input
                                      value={commentInputs[post._id] || ""}
                                      onChange={e => setCommentInputs(prev => ({ ...prev, [post._id]: e.target.value }))}
                                      onKeyPress={e => e.key === "Enter" && handleComment(post._id)}
                                      placeholder="Add a comment..."
                                      className="flex-1 bg-[#F9F8F5] border border-[#E8E6E0] rounded-full px-4 py-2.5 text-sm text-[#1A1A1A] placeholder:text-[#888888] focus:outline-none focus:border-[#C8922A]/50 transition-colors"
                                    />
                                    <button
                                      onClick={() => handleComment(post._id)}
                                      className="bg-[#C8922A] text-[#FFFFFF] p-2.5 rounded-full hover:scale-105 active:scale-95 transition-all shadow-md shadow-[#C8922A]/20"
                                    >
                                      <Send size={14} />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </article>
                        );
                      });
                    })()}

                    {/* Load More Posts Button */}
                    {postsHasMore && (
                      <div className="flex justify-center pt-2 pb-4">
                        <button
                          type="button"
                          onClick={loadMorePosts}
                          disabled={postsLoadingMore}
                          className="flex items-center gap-2 rounded-2xl border border-[#E8D9B0] bg-[#FFF8EC] px-6 py-3 text-sm font-bold text-[#B07D20] shadow-sm transition-all hover:bg-[#FFF0CC] hover:shadow-md active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                          {postsLoadingMore ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Loading…
                            </>
                          ) : (
                            <>
                              <Plus size={16} strokeWidth={2.5} />
                              Load More Posts
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}

                {activeTab === "students" && (
                  <motion.div
                    key="students"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex flex-col items-center"
                  >
                    {loadingStudents && !(selectedCollege.studentsData?.length > 0) ? (
                      <div className="flex flex-col items-center justify-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-[#C8922A]" />
                        <p className="text-xs text-[#888888] mt-3 font-semibold">Loading students…</p>
                      </div>
                    ) : (
                      <>
                        {/* Top Bar */}
                        <div className="w-full flex items-center justify-between mb-6">
                          <div className="flex flex-col">
                            <h4 className="text-lg md:text-xl font-bold text-foreground tracking-tight">
                              {viewMode === 'cards' ? 'Discover Students' : 'Student Directory'}
                            </h4>
                            <p className="text-xs md:text-sm text-muted font-medium mt-0.5">
                              {((selectedCollege.studentsData?.length || 0) / 2)} students found
                            </p>
                          </div>
                          <div className="flex bg-surface-hover p-1 rounded-xl border border-border/50">
                            <button
                              onClick={() => setViewMode('cards')}
                              className={clsx(
                                "px-4 py-2 rounded-lg text-xs font-bold transition-all",
                                viewMode === 'cards' ? "bg-primary text-[#1A1A1A] shadow-sm" : "text-muted hover:text-foreground"
                              )}
                            >
                              Cards
                            </button>
                            <button
                              onClick={() => setViewMode('list')}
                              className={clsx(
                                "px-4 py-2 rounded-lg text-xs font-bold transition-all",
                                viewMode === 'list' ? "bg-primary text-[#1A1A1A] shadow-sm" : "text-muted hover:text-foreground"
                              )}
                            >
                              List
                            </button>
                          </div>
                        </div>

                        {viewMode === 'list' && (
                          <div className="w-full mb-6 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={14} />
                            <input
                              value={studentSearch}
                              onChange={(e) => setStudentSearch(e.target.value)}
                              placeholder="Search students by name or interest..."
                              className="w-full bg-surface-hover border border-border/50 rounded-xl py-2 pl-9 pr-4 text-xs text-foreground focus:outline-none focus:border-primary transition-all"
                            />
                          </div>
                        )}

                        {/* Toast Notification */}
                        <AnimatePresence>
                          {toastMessage && (
                            <motion.div
                              initial={{ opacity: 0, y: -20, scale: 0.9 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -20, scale: 0.9 }}
                              className="app-panel fixed top-24 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-full text-sm font-bold flex items-center text-foreground"
                            >
                              {toastMessage}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* 3D Roulette Cylinder Stack */}
                        {viewMode === 'cards' ? (
                          <div className="relative w-full max-w-[900px] flex flex-col items-center justify-center mb-10 mx-auto overflow-visible" style={{ perspective: "1200px" }}>

                            {/* The Static Wheel Container */}
                            <div
                              className="relative w-[320px] sm:w-[350px] h-[580px] flex items-center justify-center"
                              style={{ transformStyle: "preserve-3d" }}
                            >
                              {/* Empty State / Spin Game */}
                              {(currentStudentIndices[selectedCollege?._id || selectedCollege?.id] || 0) >= selectedCollege.studentsData.length && (
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  className="flex flex-col items-center justify-center text-center p-6 space-y-5 bg-gradient-to-b from-[#FFF8EC] to-white rounded-[32px] w-full h-full border border-[#F3E8D3] shadow-xl absolute z-10 overflow-hidden"
                                >
                                  {!spinResultStudent && !isSpinning ? (
                                    <>
                                      <div className="w-24 h-24 rounded-full bg-[#FFFFFF] shadow-sm border border-border/50 flex items-center justify-center mb-4">
                                        <span className="text-5xl">🎰</span>
                                      </div>
                                      <div>
                                        <h3 className="text-2xl font-black text-foreground tracking-tight px-4 leading-snug">Let's check who fits for you!</h3>
                                        <p className="text-sm text-muted font-medium mt-3 px-4">
                                          {SPIN_QUESTIONS[spinGameQuestionIndex]}
                                        </p>
                                      </div>
                                      <button
                                        onClick={handleSpinNow}
                                        className="mt-6 px-8 py-3.5 bg-[#C8922A] text-[#FFFFFF] font-black text-sm uppercase tracking-widest rounded-full shadow-lg hover:scale-105 transition-all"
                                      >
                                        SPIN NOW
                                      </button>
                                    </>
                                  ) : isSpinning ? (
                                    <div className="flex flex-col items-center justify-center space-y-6">
                                      <Loader2 className="h-12 w-12 text-[#C8922A] animate-spin" />
                                      <h3 className="text-xl font-black text-foreground animate-pulse text-center px-4">{SPIN_QUESTIONS[spinGameQuestionIndex]}</h3>
                                      <p className="text-xs font-bold text-muted uppercase tracking-widest">Finding the perfect match...</p>
                                    </div>
                                  ) : (
                                    <div className="flex flex-col items-center justify-center w-full h-full relative">
                                      <div className="absolute top-4 w-full px-4 text-center z-20">
                                        <h3 className="text-lg font-black text-[#C8922A] drop-shadow-sm leading-tight bg-[#FFFFFF]/80 backdrop-blur-md rounded-xl py-2 px-4 shadow-sm border border-[#F3E8D3]">
                                          {SPIN_QUESTIONS[spinGameQuestionIndex]}
                                        </h3>
                                      </div>
                                      
                                      <div className="w-32 h-32 rounded-full border-[6px] border-[#FFFFFF] shadow-xl bg-muted z-20 mt-8">
                                        <img
                                          src={getAvatarSrc(spinResultStudent.profilePic, spinResultStudent.name, spinResultStudent._id || spinResultStudent.id)}
                                          alt=""
                                          className="w-full h-full object-cover rounded-full bg-[#FFFFFF] text-transparent"
                                        />
                                      </div>
                                      <h2 className="text-2xl font-black text-[#1A1A1A] tracking-tight mt-4">{spinResultStudent.name}</h2>
                                      <p className="text-xs font-bold text-muted mt-1 uppercase tracking-wider text-center px-4">{spinResultStudent.course} • {spinResultStudent.studyYear}</p>
                                      
                                      <button
                                        onClick={() => setSpinResultStudent(null)}
                                        className="mt-8 px-6 py-2.5 bg-surface-hover text-muted font-bold text-xs uppercase tracking-widest rounded-full border border-border/50 hover:bg-[#FFFFFF] hover:shadow-sm transition-all"
                                      >
                                        Spin Again
                                      </button>
                                    </div>
                                  )}
                                </motion.div>
                              )}

                              {/* Cards */}
                              <AnimatePresence>
                                {selectedCollege.studentsData.map((student, idx) => {
                                  const currentIndex = currentStudentIndices[selectedCollege?._id || selectedCollege?.id] || 0;
                                  // Render up to 8 cards around the cylinder for a continuous wheel look
                                  if (Math.abs(idx - currentIndex) > 4) return null;

                                  const isTop = idx === currentIndex;
                                  const absOffset = Math.abs(idx - currentIndex);

                                  const isAlreadyConnected = myFollowing.includes(student._id || student.id);
                                  
                                  // Cards physically orbit the center point!
                                  const targetRotateY = ((idx - currentIndex) * -45) + spinRotation;

                                  return (
                                    <motion.div
                                      key={`${student._id || student.id}-${idx}`}
                                      drag={isTop && !isAlreadyConnected ? "x" : false}
                                      dragConstraints={{ left: 0, right: 0 }}
                                      onDrag={(e, info) => isTop && !isAlreadyConnected && setDragX(info.offset.x)}
                                      onDragEnd={(e, info) => {
                                        if (!isTop || isAlreadyConnected) return;
                                        setDragX(0);
                                        if (info.offset.x > 80) handleSwipe(selectedCollege?._id || selectedCollege?.id, 'right', student);
                                        else if (info.offset.x < -80) handleSwipe(selectedCollege?._id || selectedCollege?.id, 'left', student);
                                      }}
                                      initial={false}
                                      animate={{
                                        rotateY: targetRotateY + (isTop ? dragX * 0.1 : 0),
                                        x: isTop ? dragX : 0,
                                        scale: isTop ? 1.05 : 0.85,
                                        opacity: absOffset <= 3 ? 1 : 0
                                      }}
                                      transition={{ type: "spring", bounce: 0, duration: 1.2 }} // Ultra-smooth natural physics deceleration
                                      className={`absolute w-full h-[95%] bg-surface border border-border/50 rounded-[32px] overflow-hidden flex flex-col ${isTop ? (isAlreadyConnected ? 'shadow-sm pointer-events-none' : 'cursor-grab active:cursor-grabbing shadow-[0_20px_60px_-10px_rgba(var(--primary),0.4)]') : 'shadow-none pointer-events-none'}`}
                                      style={{ transformOrigin: "50% 50% -450px" }} // Large radius prevents intersection!
                                    >
                                      {/* ALREADY NETWORK Overlay */}
                                      {isTop && isAlreadyConnected && (
                                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none w-[90%] max-w-[280px]">
                                          <div className="bg-[#FFFFFF]/90 backdrop-blur-md px-6 py-3 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] flex items-center justify-center gap-3 border border-border/50 animate-bounce">
                                            <span className="text-2xl">🤝</span>
                                            <span className="text-[#1A1A1A] font-black tracking-widest text-[11px] uppercase" style={{ color: '#1A1A1A' }}>Already Network</span>
                                          </div>
                                        </div>
                                      )}
                                      {/* Student Profile Photo Area - Top Banner */}
                                      <div className="relative w-full h-[28%] bg-[#F3F2EE] shrink-0 pointer-events-none">
                                        <img src={selectedCollege.banner || COLLEGE_BANNER_FALLBACK} alt="Banner" className="w-full h-full object-cover opacity-60 mix-blend-multiply" />

                                        {/* Verified Badge */}
                                        {student.isVerified && (
                                          <div className="absolute top-4 left-4 bg-[#FFFFFF] px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm border border-green-100 z-20">
                                            <div className="bg-green-500 rounded-full p-0.5"><Check size={10} className="text-[#FFFFFF]" strokeWidth={3} /></div>
                                            <span className="text-[10px] font-black text-green-700 tracking-wider">VERIFIED</span>
                                          </div>
                                        )}
                                      </div>

                                      {/* Details Area */}
                                      <div className="flex-1 flex flex-col items-center px-4 pt-14 pb-4 text-center bg-[#FFFFFF] relative">
                                        {/* Circular Profile Picture */}
                                        <div className="absolute -top-14 left-1/2 -translate-x-1/2">
                                          <div className="relative w-[110px] h-[110px] rounded-full border-[5px] border-[#FFFFFF] shadow-sm bg-muted z-20">
                                            <img
                                              src={getAvatarSrc(student.profilePic, student.name, student._id || student.id)}
                                              alt=""
                                              className="w-full h-full object-cover rounded-full bg-[#FFFFFF] text-transparent"
                                              onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = getDefaultAvatar(student.name, student._id || student.id); }}
                                            />
                                          </div>
                                        </div>

                                        {/* Name & Contributor Badge */}
                                        <div className="mt-1 w-full">
                                          <h2 className="text-2xl font-black text-[#1A1A1A] tracking-tight truncate px-2">
                                            {student.name}
                                          </h2>
                                          {((student.postsCount || student.posts?.length || 0) > 10) && (
                                            <div className="mt-1.5 flex justify-center">
                                              <span className="inline-flex items-center gap-1.5 bg-[#FFF8EC] text-[#C8922A] px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border border-[#F3E8D3]">
                                                <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                                                Campus Contributor
                                              </span>
                                            </div>
                                          )}
                                        </div>

                                        {/* Bio Block */}
                                        <div className="mt-4 w-full bg-[#FFF8EC] border border-[#F3E8D3] rounded-2xl p-3.5 flex gap-2.5 text-left">
                                          <div className="text-[#C8922A] shrink-0 font-serif text-3xl leading-none pt-1.5">“</div>
                                          <p className="text-xs text-[#4A4A4A] font-medium italic leading-relaxed line-clamp-3">
                                            {student.bio || "No bio yet."}
                                          </p>
                                        </div>

                                        {/* Education Details Block */}
                                        <div className="mt-3 w-full bg-[#FAFAF8] border border-[#E8E6E0] rounded-2xl p-3.5 flex flex-col gap-2.5 text-left">
                                          <div className="flex justify-between items-center text-[11px] font-bold text-[#4A4A4A]">
                                            <span className="truncate pr-2">🏫 {student.university || selectedCollege.name}</span>
                                            <span className="shrink-0">👨🏻‍🎓 {student.course || "B.Tech"}, {student.branch || "CSE"}</span>
                                          </div>
                                          <div className="flex justify-between items-center text-[11px] font-bold text-[#4A4A4A]">
                                            <span>📚 {student.studyYear || "1st Year"}</span>
                                            <span>🏛️ Class of {student.passOutBatch || "2028"}</span>
                                          </div>
                                        </div>

                                        {/* Rank & Badge Pills */}
                                        <div className="mt-2.5 w-full flex flex-wrap items-center gap-2 justify-center">
                                          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FFF8EC] border border-[#F3E8D3] rounded-full text-[10px] font-bold text-[#1A1A1A]">
                                            <span>🏆</span>
                                            <span>Campus Rank #{student.campusRank || student.rank || Math.max(1, 100 - Math.floor((student.xp || 0) / 10))}</span>
                                          </div>
                                          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FFF8EC] border border-[#F3E8D3] rounded-full text-[10px] font-bold text-[#1A1A1A] uppercase tracking-wider">
                                            <span>🏅</span>
                                            <span>{student.unlockedBadges && student.unlockedBadges.length > 0 ? student.unlockedBadges[0].badgeId : "Networker"}</span>
                                          </div>
                                        </div>

                                        {/* Footer Badges */}
                                        <div className="mt-auto pt-3 w-full flex flex-wrap justify-center items-center gap-x-2 gap-y-1.5 bg-[#F9F8F5] border border-[#E8E6E0] rounded-xl py-2 px-1 text-[9px] font-bold text-[#6B6B6B] uppercase tracking-wider">
                                          <span className="flex items-center gap-1 shrink-0">📌 <span className="truncate max-w-[80px]">{student.hometownDistrict || student.hometownState || "Delhi, India"}</span></span>
                                          <div className="w-[1px] h-2.5 bg-[#D4D4D4] shrink-0" />
                                          <span className="flex items-center gap-1 shrink-0">📅 Joined {new Date(student.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                                          {((student.xp || 0) > 150) && (
                                            <>
                                              <div className="w-[1px] h-2.5 bg-[#D4D4D4] shrink-0" />
                                              <span className="flex items-center gap-1 shrink-0 text-[#1A1A1A]">🤝 Active Member</span>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </motion.div>
                                  );
                                }).reverse()}
                              </AnimatePresence>
                            </div>


                          </div>
                        ) : (
                          /* --- LIST VIEW --- */
                          <div className="w-full space-y-3 pb-10">
                            {Array.from(new Map(selectedCollege.studentsData.map(s => [s._id || s.id, s])).values())
                              .filter(s =>
                                s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
                                s.interests?.some(i => i.toLowerCase().includes(studentSearch.toLowerCase()))
                              )
                              .map((student) => (
                                <motion.div
                                  key={student._id || student.id}
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="bg-surface border border-border/50 p-4 rounded-2xl flex items-center justify-between group hover:border-primary/30 transition-all shadow-sm"
                                >
                                  <div className="flex items-center space-x-4">
                                    <div className="w-14 h-14 rounded-2xl overflow-hidden bg-muted flex-shrink-0">
                                      <img src={getAvatarSrc(student.profilePic, student.name, student._id || student.id)} onError={(e) => { e.target.src = getAvatarSrc("", student.name, student._id || student.id); }} className="w-full h-full object-cover" alt="" />
                                    </div>
                                    <div className="min-w-0">
                                      <h4 className="font-bold text-foreground text-sm flex items-center gap-1.5 truncate">
                                        {student.name}
                                        <VerifiedBadge user={student} size={14} />
                                      </h4>
                                      <p className="text-[11px] text-muted truncate mt-0.5">{student.university || selectedCollege.name}</p>
                                      <p className="text-[11px] text-muted/60 truncate mt-0.5 italic">"{student.bio?.substring(0, 30) || "Campus student"}..."</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    {myFollowing.includes(student._id || student.id) ? (
                                      <button
                                        onClick={() => handleDirectMessage(student)}
                                        className="p-2.5 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-[#1A1A1A] transition-all shadow-sm"
                                        title="Message"
                                      >
                                        <MessageSquare size={18} />
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => handleConnect(student)}
                                        className="p-2.5 bg-surface-hover text-muted hover:text-primary hover:bg-primary/10 rounded-xl transition-all border border-border/30"
                                        title="Connect"
                                      >
                                        <Plus size={18} />
                                      </button>
                                    )}
                                  </div>
                                </motion.div>
                              ))}
                          </div>
                        )}

                        {/* Action Buttons - Only show in Card View and if not finished */}
                        {viewMode === 'cards' && (currentStudentIndices[selectedCollege?._id || selectedCollege?.id] || 0) < (selectedCollege?.studentsData?.length || 0) && (
                          <div className={`flex items-center justify-center space-x-4 mt-2 w-full max-w-xs mx-auto transition-opacity duration-300 ${myFollowing.includes(selectedCollege.studentsData[currentStudentIndices[selectedCollege?._id || selectedCollege?.id] || 0]?._id || selectedCollege.studentsData[currentStudentIndices[selectedCollege?._id || selectedCollege?.id] || 0]?.id) ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleSwipe(selectedCollege?._id || selectedCollege?.id, 'left', selectedCollege.studentsData[currentStudentIndices[selectedCollege?._id || selectedCollege?.id] || 0])}
                              className="flex-1 py-3.5 bg-[#FFFFFF] border border-[#E8E6E0] rounded-[20px] text-[13px] font-black text-[#1A1A1A] flex items-center justify-center gap-2 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:bg-[#F9F8F5] transition-all"
                            >
                              SKIP
                            </motion.button>

                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleSwipe(selectedCollege?._id || selectedCollege?.id, 'right', selectedCollege.studentsData[currentStudentIndices[selectedCollege?._id || selectedCollege?.id] || 0])}
                              className="relative flex-1 py-3.5 bg-blue-500 rounded-[20px] text-[13px] font-black text-[#FFFFFF] flex items-center justify-center gap-2 shadow-md hover:bg-blue-600 transition-all overflow-hidden"
                              style={{ color: '#ffffff' }}
                            >
                              <span className="relative z-10 flex items-center gap-2" style={{ color: '#ffffff' }}>⚡ CONNECT</span>
                            </motion.button>
                          </div>
                        )}
                      </>
                    )}
                  </motion.div>
                )}

                {activeTab === "memories" && (
                  <motion.div
                    key="memories"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="w-full"
                  >
                    {memoryPosts.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-[#F9F8F5] border border-[#E8E6E0] flex items-center justify-center mb-4">
                          <Bookmark size={24} className="text-[#C8922A]" />
                        </div>
                        <p className="text-sm font-semibold text-[#1A1A1A]">No memories yet</p>
                        <p className="text-xs text-[#888888] mt-1 max-w-xs">
                          Photo posts from this campus will show up here.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-1.5 md:gap-2">
                        {memoryPosts.map((post, i) => (
                          <div
                            key={post._id || i}
                            onClick={() => setSelectedMemoryIndex(i)}
                            className="aspect-square relative group overflow-hidden bg-[#F3F2EE] rounded-xl border border-[#E8E6E0] p-1.5 cursor-pointer"
                          >
                            {post.mediaType === "video" ? (
                              <video
                                src={post.mediaUrl}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                autoPlay
                                loop
                                muted
                                playsInline
                              />
                            ) : (
                              <img
                                src={post.mediaUrl || post.image}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                alt=""
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-out Chat Drawer */}
      <AnimatePresence>
        {chatWithStudent && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setChatWithStudent(null)}
              className="fixed inset-0 bg-[#000000]/60 backdrop-blur-sm z-[100]"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-sm bg-[#FAFAF8] z-[101] shadow-2xl flex flex-col"
            >
              <header className="p-4 border-b border-border/50 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-[#1A1A1A] font-bold"
                    style={{ background: `linear-gradient(135deg, ${selectedCollege.accent}, #a5b4fc)` }}
                  >
                    {chatWithStudent.avatar}
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-sm">{chatWithStudent.name}</h3>
                    <p className="text-[10px] text-muted">{selectedCollege.name}</p>
                  </div>
                </div>
                <button onClick={() => setChatWithStudent(null)} className="p-2 text-muted hover:text-foreground">
                  <Plus className="rotate-45" size={20} />
                </button>
              </header>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div className="flex justify-center my-4">
                  <span className="text-[10px] bg-surface-hover px-4 py-1.5 rounded-full text-muted border border-border/20">
                    Say hi to {chatWithStudent.name}! You are now connected.
                  </span>
                </div>

                {(chatMessages[chatWithStudent.id] || []).map((msg, i) => (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={i}
                    className="flex justify-end"
                  >
                    <div
                      className="p-3 rounded-2xl rounded-tr-none text-sm text-[#1A1A1A] shadow-lg"
                      style={{ backgroundColor: selectedCollege.accent }}
                    >
                      {msg.text}
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="p-4 border-t border-border/50 bg-surface">
                <div className="flex items-center space-x-2">
                  <input
                    id="chatInput"
                    type="text"
                    placeholder={`Message ${chatWithStudent.name}...`}
                    className="flex-1 bg-surface-hover border border-border/50 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-primary transition-all"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        const val = e.target.value;
                        if (!val.trim()) return;
                        setChatMessages(prev => ({
                          ...prev,
                          [chatWithStudent.id]: [...(prev[chatWithStudent.id] || []), { text: val, time: 'now' }]
                        }));
                        e.target.value = '';
                      }
                    }}
                  />
                  <button
                    onClick={() => {
                      const el = document.getElementById('chatInput');
                      const val = el.value;
                      if (!val.trim()) return;
                      setChatMessages(prev => ({
                        ...prev,
                        [chatWithStudent.id]: [...(prev[chatWithStudent.id] || []), { text: val, time: 'now' }]
                      }));
                      el.value = '';
                    }}
                    className="p-3 rounded-xl text-[#1A1A1A] shadow-lg active:scale-95 transition-all"
                    style={{ backgroundColor: selectedCollege.accent }}
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedMemoryIndex !== null && memoryPosts[selectedMemoryIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#000000]/95 p-4"
            onClick={() => setSelectedMemoryIndex(null)}
          >
            <div className="absolute top-6 left-6 z-40 flex items-center">
              <span
                className="font-bold text-base md:text-lg tracking-wide drop-shadow-xl pointer-events-auto"
                style={{ color: '#ffffff' }}
              >
                @{memoryPosts[selectedMemoryIndex].author?.name?.toLowerCase().replace(/\s+/g, '') || "student"}
              </span>
            </div>

            <div className="absolute top-5 right-6 z-40 flex items-center gap-2">
              {String(memoryPosts[selectedMemoryIndex].author?._id || memoryPosts[selectedMemoryIndex].author?.id) === String(currentUserId) && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteMemory(memoryPosts[selectedMemoryIndex]._id || memoryPosts[selectedMemoryIndex].id);
                  }}
                  className="text-red-500 hover:text-red-400 p-2 transition-colors pointer-events-auto"
                >
                  <Trash2 color="#ef4444" size={24} strokeWidth={2.5} />
                </button>
              )}
              <button
                onClick={() => setSelectedMemoryIndex(null)}
                className="text-[#FFFFFF]/80 hover:text-[#FFFFFF] p-2 transition-colors pointer-events-auto"
              >
                <X color="#FFFFFF" size={26} strokeWidth={2.5} />
              </button>
            </div>

            <div className="absolute bottom-8 left-0 right-0 flex items-center justify-center gap-12 z-30 pointer-events-none">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (selectedMemoryIndex > 0) setSelectedMemoryIndex(selectedMemoryIndex - 1);
                }}
                disabled={selectedMemoryIndex === 0}
                className={`text-[#FFFFFF] p-4 pointer-events-auto transition-all drop-shadow-xl ${selectedMemoryIndex === 0 ? "opacity-30 cursor-not-allowed" : "hover:text-[#FFFFFF]/80 hover:scale-110 active:scale-95"
                  }`}
              >
                <ChevronLeft color="#FFFFFF" size={44} strokeWidth={3} />
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (selectedMemoryIndex < memoryPosts.length - 1) setSelectedMemoryIndex(selectedMemoryIndex + 1);
                }}
                disabled={selectedMemoryIndex === memoryPosts.length - 1}
                className={`text-[#FFFFFF] p-4 pointer-events-auto transition-all drop-shadow-xl ${selectedMemoryIndex === memoryPosts.length - 1 ? "opacity-30 cursor-not-allowed" : "hover:text-[#FFFFFF]/80 hover:scale-110 active:scale-95"
                  }`}
              >
                <ChevronRight color="#FFFFFF" size={44} strokeWidth={3} />
              </button>
            </div>

            <motion.div
              key={selectedMemoryIndex}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="relative max-w-full max-h-[90vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(e, { offset }) => {
                if (offset.x < -50 && selectedMemoryIndex < memoryPosts.length - 1) {
                  setSelectedMemoryIndex(selectedMemoryIndex + 1);
                } else if (offset.x > 50 && selectedMemoryIndex > 0) {
                  setSelectedMemoryIndex(selectedMemoryIndex - 1);
                }
              }}
            >
              {memoryPosts[selectedMemoryIndex].mediaType === "video" ? (
                <video
                  src={memoryPosts[selectedMemoryIndex].mediaUrl}
                  className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl pointer-events-auto"
                  autoPlay
                  controls
                  playsInline
                />
              ) : (
                <img
                  src={memoryPosts[selectedMemoryIndex].mediaUrl || memoryPosts[selectedMemoryIndex].image}
                  className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl pointer-events-none"
                  alt="Memory"
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
