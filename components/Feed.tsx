
import React, { useState, useRef, useEffect } from 'react';
import { Post, User, NavTab, Comment } from '../types';
import { Heart, MessageSquare, Share2, Code2, Sparkles, Send, Repeat2, Check, HelpCircle, Briefcase, AlertCircle, Image as ImageIcon, X, Search, UserPlus, UserCheck, MessageCircle, Edit2, Trash2, ArrowRight, Flag, ShieldAlert } from 'lucide-react';
import { generatePostContent } from '../services/geminiService';
import { createPost, fetchPosts, uploadImage, likePost, repostPost, reportPost, commentOnPost, updatePostComment, searchUsers, followUser, unfollowUser } from '../services/apiService';
import Logo from './Logo';
import PostSuccess from './PostSuccess';
import NeonInput from './NeonInput';

interface FeedProps {
  type: 'social' | 'work';
  currentUser: User;
  onNavigate?: (tab: NavTab) => void;
  onUpdateUser?: (user: User) => void;
  onXPAction?: (amount: number, label: string) => void;
}

const Feed: React.FC<FeedProps> = ({ type, currentUser, onNavigate, onUpdateUser, onXPAction }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<'problem' | 'doubt' | 'experience' | 'general'>('general');
  const [postSearchQuery, setPostSearchQuery] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Search State
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Interaction states
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [repostedPosts, setRepostedPosts] = useState<Set<string>>(new Set());

  // Comment State
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [newCommentText, setNewCommentText] = useState('');
  const [editingComment, setEditingComment] = useState<{ id: string, text: string } | null>(null);

  // Report State
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [showAdminReview, setShowAdminReview] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPosts = async () => {
    try {
      const fetched = await fetchPosts();
      // Filter based on feed type
      const filtered = fetched.filter(p => type === 'work' ? p.type === 'work' : p.type !== 'work');
      setPosts(filtered);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadPosts();
    // Poll for updates every 10s since we don't have websocket/firestore stream yet
    const interval = setInterval(loadPosts, 10000);
    return () => clearInterval(interval);
  }, [type]);

  // Search Effect
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.length > 1) {
        setIsSearching(true);
        const results = await searchUsers(searchQuery);
        setSearchResults(results);
        setIsSearching(false);
      } else {
        setSearchResults([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // Keyboard accessibility: Close modals on ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showModal) setShowModal(false);
        if (showSearch) setShowSearch(false);
        if (showReportModal) setShowReportModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal, showSearch, showReportModal]);

  const handleAIHelp = async () => {
    if (!newPostContent.trim()) return;
    setIsGenerating(true);
    const generated = await generatePostContent(newPostContent, type === 'work' ? 'work' : 'meme');
    setNewPostContent(generated);
    setIsGenerating(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handlePost = async () => {
    if (!newPostContent && !selectedFile) return;
    setIsUploading(true);

    try {
      let imageUrl = undefined;

      if (selectedFile) {
        imageUrl = await uploadImage(selectedFile);
      }

      await createPost({
        content: newPostContent,
        type: type === 'work' ? 'work' : 'text',
        category: type === 'work' ? newPostCategory : undefined,
        image: imageUrl
      });

      if (onXPAction) onXPAction(50, "POST CREATED");

      // Clear State
      setNewPostContent('');
      handleRemoveImage();
      setShowModal(false);

      // Show Success Screen
      setShowSuccess(true);

      // Refresh feed in background
      loadPosts();

    } catch (error) {
      console.error("Error creating post:", error);
      alert("Failed to post.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleLike = async (id: string) => {
    if (likedPosts.has(id)) return; // Already liked locally

    if (onXPAction) onXPAction(10, "LIKE");

    // Optimistic update
    setLikedPosts(prev => new Set(prev).add(id));
    setPosts(prev => prev.map(p => p.id === id ? { ...p, likes: p.likes + 1 } : p));

    await likePost(id);
  };

  const handleRepost = async (id: string) => {
    if (repostedPosts.has(id)) return;

    if (onXPAction) onXPAction(25, "REPOST");

    setRepostedPosts(prev => new Set(prev).add(id));
    setPosts(prev => prev.map(p => p.id === id ? { ...p, reposts: p.reposts + 1 } : p));

    await repostPost(id);
  };

  const handleToggleComments = (id: string) => {
    if (expandedPostId === id) {
      setExpandedPostId(null);
      setEditingComment(null);
      setNewCommentText('');
    } else {
      setExpandedPostId(id);
      setEditingComment(null);
      setNewCommentText('');
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!newCommentText.trim()) return;

    if (onXPAction) onXPAction(15, "COMMENT");

    const tempId = 'temp-' + Date.now();
    const newComment: Comment = {
      id: tempId,
      userId: currentUser.id,
      user: currentUser,
      content: newCommentText,
      timestamp: 'Just now'
    };

    // Optimistic update
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return {
          ...p,
          comments: p.comments + 1,
          commentsList: [...(p.commentsList || []), newComment]
        };
      }
      return p;
    }));

    setNewCommentText('');

    const created = await commentOnPost(postId, newComment.content);
  };

  const handleSaveCommentEdit = async (postId: string) => {
    if (!editingComment || !editingComment.text.trim()) return;

    // Optimistic update
    setPosts(prev => prev.map(p => {
      if (p.id === postId && p.commentsList) {
        return {
          ...p,
          commentsList: p.commentsList.map(c =>
            c.id === editingComment.id ? { ...c, content: editingComment.text } : c
          )
        };
      }
      return p;
    }));

    const commentId = editingComment.id;
    const text = editingComment.text;
    setEditingComment(null);

    await updatePostComment(postId, commentId, text);
  };

  const handleShare = async (id: string) => {
    const url = `https://flux.dev/post/${id}`;

    // Use Web Share API if available
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Flux Post',
          text: 'Check out this post on Flux!',
          url: url
        });
        return;
      } catch (e) {
        console.log('Share failed or cancelled, falling back to clipboard');
      }
    }

    // Fallback: Copy to clipboard
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFollowToggle = async (user: User) => {
    let updatedUser;
    if (user.isFollowing) {
      updatedUser = await unfollowUser(user.id);
      setSearchResults(prev => prev.map(u => u.id === user.id ? { ...u, isFollowing: false, followers: u.followers - 1 } : u));
    } else {
      updatedUser = await followUser(user.id);
      if (onXPAction) onXPAction(20, "FOLLOWED USER");
      setSearchResults(prev => prev.map(u => u.id === user.id ? { ...u, isFollowing: true, followers: u.followers + 1 } : u));
    }

    // Update global state if callback provided
    if (onUpdateUser && updatedUser) {
      onUpdateUser(updatedUser);
    }
  };

  const handleMessageUser = (user: User) => {
    if (onNavigate) {
      setShowSearch(false);
      onNavigate(NavTab.MESSAGES);
    }
  };

  const handleOpenReport = (postId: string) => {
    setReportingPostId(postId);
    setShowReportModal(true);
    setReportReason('');
  };

  const handleSubmitReport = async () => {
    if (!reportingPostId || !reportReason.trim()) return;

    // Optimistic UI update
    setPosts(prev => prev.map(p => {
      if (p.id === reportingPostId) {
        return { ...p, reported: true, reports: (p.reports || 0) + 1 };
      }
      return p;
    }));

    await reportPost(reportingPostId, reportReason);
    setShowReportModal(false);
    setReportingPostId(null);
    setReportReason('');
    alert("Report submitted for review.");
  };

  const getCategoryIcon = (cat?: string) => {
    switch (cat) {
      case 'problem': return <AlertCircle size={14} className="text-red-400" />;
      case 'doubt': return <HelpCircle size={14} className="text-yellow-400" />;
      case 'experience': return <Briefcase size={14} className="text-blue-400" />;
      default: return null;
    }
  };

  if (showSuccess) {
    return <PostSuccess onComplete={() => setShowSuccess(false)} />;
  }

  // Filter posts based on admin view and search query
  const displayedPosts = posts.filter(p => {
    // Admin filter
    if (showAdminReview && (!p.reports || p.reports === 0)) return false;

    // Search filter
    if (!postSearchQuery) return true;
    const q = postSearchQuery.toLowerCase();
    return (
      p.content.toLowerCase().includes(q) ||
      p.user.name.toLowerCase().includes(q) ||
      p.user.handle.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-2xl mx-auto pb-32 md:pb-20 pt-8 px-4 md:px-0 relative animate-enter">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <Logo size={32} animated className="hidden md:flex" />
          <div>
            <h1 className="text-3xl font-light tracking-tight text-flux-text glitch-text" data-text={type === 'work' ? 'Workspace' : 'Flux Feed'}>
              {type === 'work' ? 'Workspace' : 'Flux Feed'}
            </h1>
            <p className="text-flux-muted text-sm font-light mt-1">
              {type === 'work' ? 'Solve problems, share experiences.' : 'Community thoughts'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAdminReview(!showAdminReview)}
            className={`p-2.5 rounded-full transition-all shadow-sm group border ${showAdminReview ? 'bg-red-500/10 text-red-500 border-red-500/50' : 'bg-flux-bg hover:bg-flux-border text-flux-muted border-flux-border'}`}
            title="Admin Review Flags"
          >
            <ShieldAlert size={20} />
          </button>
          <button
            onClick={() => setShowSearch(true)}
            className="bg-flux-bg hover:bg-flux-border text-flux-text border border-flux-border p-2.5 rounded-full transition-all shadow-sm group"
            title="Find People"
          >
            <Search size={20} className="group-hover:text-flux-accent transition-colors" />
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="bg-flux-surface hover:bg-flux-border text-flux-text border border-flux-border font-medium py-2.5 px-5 rounded-full transition-all hover:scale-105 active:scale-95 shadow-sm"
          >
            {type === 'work' ? '+ Post Update' : '+ Create'}
          </button>
        </div>
      </div>

      {/* Post Search Bar */}
      <div className="mb-8 relative group z-10">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          <Search size={18} className="text-flux-muted group-focus-within:text-flux-accent transition-colors" />
        </div>
        <input
          type="text"
          value={postSearchQuery}
          onChange={(e) => setPostSearchQuery(e.target.value)}
          placeholder={type === 'work' ? "Search workspace updates..." : "Search posts, topics, or users..."}
          className="w-full bg-flux-surface/30 hover:bg-flux-surface/50 focus:bg-flux-surface/50 border border-flux-border rounded-2xl py-3 pl-12 pr-4 text-flux-text focus:outline-none focus:border-flux-accent focus:ring-1 focus:ring-flux-accent transition-all placeholder-flux-muted/50"
        />
      </div>

      {showAdminReview && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-center gap-3 text-red-200">
          <ShieldAlert size={20} />
          <span className="font-bold">Admin Mode:</span> Reviewing {displayedPosts.length} flagged posts.
        </div>
      )}

      {/* Posts */}
      <div className="space-y-8">
        {displayedPosts.map((post, idx) => (
          <div key={post.id} className="group relative animate-enter" style={{ animationDelay: `${idx * 100}ms` }}>
            <div className="absolute left-6 top-16 bottom-[-32px] w-px bg-flux-border group-last:hidden"></div>
            <div className="flex gap-4">
              <div className="flex-shrink-0 relative z-10">
                <img src={post.user.avatar} alt={post.user.name} className="w-12 h-12 rounded-full border-2 border-flux-bg object-cover" />
              </div>

              <div className={`flex-1 bg-flux-surface/80 backdrop-blur-sm rounded-3xl p-6 border transition-all duration-300 shadow-sm hover:shadow-[0_0_20px_rgba(var(--accent-glow),0.15)] ${post.reports && post.reports > 0 ? 'border-red-500/30' : 'border-flux-border hover:border-flux-accent/50'}`}>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-semibold text-flux-text text-sm hover:text-flux-accent cursor-pointer transition-colors">{post.user.name}</span>
                    <span className="text-flux-muted text-xs ml-2">{post.user.handle} · {post.timestamp}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {post.reports && post.reports > 0 && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-[10px] font-bold uppercase tracking-wider">
                        <Flag size={10} /> {post.reports} Flags
                      </div>
                    )}
                    {post.category && (
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-flux-bg border border-flux-border shadow-sm">
                        {getCategoryIcon(post.category)}
                        <span className="text-[10px] uppercase tracking-wider font-bold text-flux-muted">{post.category}</span>
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-flux-text mb-4 leading-relaxed font-normal whitespace-pre-wrap text-sm md:text-base">
                  {post.content}
                </p>

                {post.image && (
                  <div className="mb-4 rounded-2xl overflow-hidden border border-flux-border shadow-lg">
                    <img src={post.image} alt="Post content" className="w-full h-auto object-cover hover:scale-105 transition-transform duration-700" />
                  </div>
                )}

                <div className="flex items-center justify-between text-flux-muted mt-2 pt-2 border-t border-transparent group-hover:border-flux-border/50 transition-colors">
                  <div className="flex gap-6">
                    <button
                      onClick={() => handleLike(post.id)}
                      className={`flex items-center gap-1.5 transition-colors group/btn ${likedPosts.has(post.id) ? 'text-pink-500' : 'hover:text-pink-500'}`}
                    >
                      <Heart size={16} className={`transition-all ${likedPosts.has(post.id) ? 'fill-pink-500 scale-110' : 'group-hover/btn:scale-110'}`} />
                      <span className="text-xs font-medium">{post.likes}</span>
                    </button>
                    <button
                      onClick={() => handleToggleComments(post.id)}
                      className={`flex items-center gap-1.5 transition-colors ${expandedPostId === post.id ? 'text-flux-accent' : 'hover:text-flux-accent'}`}
                    >
                      <MessageSquare size={16} />
                      <span className="text-xs font-medium">{post.comments}</span>
                    </button>
                    <button
                      onClick={() => handleRepost(post.id)}
                      className={`flex items-center gap-1.5 transition-colors ${repostedPosts.has(post.id) ? 'text-green-400' : 'hover:text-green-400'}`}
                    >
                      <Repeat2 size={16} />
                      <span className="text-xs font-medium">{post.reposts}</span>
                    </button>
                  </div>
                  <div className="flex gap-4">
                    <button onClick={() => handleShare(post.id)} className="hover:text-flux-text transition-colors flex items-center gap-1.5">
                      {copiedId === post.id ? <Check size={16} className="text-green-400" /> : <Share2 size={16} />}
                    </button>
                    <button
                      onClick={() => handleOpenReport(post.id)}
                      className={`hover:text-red-400 transition-colors flex items-center gap-1.5 ${post.reported ? 'text-red-500' : ''}`}
                      title="Report Post"
                    >
                      <Flag size={16} className={post.reported ? 'fill-red-500' : ''} />
                    </button>
                  </div>
                </div>

                {/* COMMENTS SECTION */}
                {expandedPostId === post.id && (
                  <div className="mt-4 pt-4 border-t border-flux-border animate-in slide-in-from-top-2 fade-in">
                    <div className="space-y-4 mb-4">
                      {post.commentsList && post.commentsList.length > 0 ? (
                        post.commentsList.map(comment => (
                          <div key={comment.id} className="flex gap-3">
                            <img src={comment.user.avatar} className="w-8 h-8 rounded-full object-cover border border-flux-border flex-shrink-0" alt={comment.user.name} />
                            <div className="flex-1">
                              <div className="bg-flux-bg/50 rounded-2xl px-4 py-2 border border-flux-border/50">
                                <div className="flex justify-between items-start mb-1">
                                  <span className="text-xs font-bold text-white">{comment.user.name}</span>
                                  <span className="text-[10px] text-flux-muted">{comment.timestamp}</span>
                                </div>

                                {editingComment?.id === comment.id ? (
                                  <div className="flex flex-col gap-2 mt-1">
                                    <input
                                      className="w-full bg-flux-bg border border-flux-accent/50 rounded p-1 text-sm text-white focus:outline-none"
                                      value={editingComment.text}
                                      onChange={(e) => setEditingComment({ ...editingComment, text: e.target.value })}
                                      autoFocus
                                    />
                                    <div className="flex justify-end gap-2">
                                      <button onClick={() => setEditingComment(null)} className="p-1 hover:bg-white/10 rounded-full text-flux-muted"><X size={14} /></button>
                                      <button onClick={() => handleSaveCommentEdit(post.id)} className="p-1 bg-flux-accent hover:bg-flux-accent/80 rounded-full text-white"><Check size={14} /></button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-sm text-flux-text leading-relaxed">{comment.content}</p>
                                )}
                              </div>

                              {/* Edit actions for own comments */}
                              {currentUser.id === comment.userId && !editingComment && (
                                <div className="flex gap-3 mt-1 ml-2">
                                  <button
                                    onClick={() => setEditingComment({ id: comment.id, text: comment.content })}
                                    className="text-[10px] text-flux-muted hover:text-flux-accent font-medium flex items-center gap-1"
                                  >
                                    Edit
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center text-xs text-flux-muted italic py-4">No comments yet.</div>
                      )}
                    </div>

                    {/* Add Comment Input */}
                    <div className="flex items-center gap-2">
                      <img src={currentUser.avatar} className="w-8 h-8 rounded-full object-cover border border-flux-border" alt="Me" />
                      <div className="flex-1 relative">
                        <input
                          type="text"
                          value={newCommentText}
                          onChange={(e) => setNewCommentText(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddComment(post.id)}
                          placeholder="Add a comment..."
                          className="w-full bg-flux-bg border border-flux-border rounded-full py-2 px-4 text-sm text-white focus:border-flux-accent focus:outline-none transition-colors"
                        />
                        <button
                          onClick={() => handleAddComment(post.id)}
                          disabled={!newCommentText.trim()}
                          className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 bg-flux-accent text-white rounded-full hover:bg-flux-accent/80 disabled:opacity-0 disabled:pointer-events-none transition-all"
                        >
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {displayedPosts.length === 0 && (
          <div className="text-center text-flux-muted py-10">
            {postSearchQuery
              ? "No posts match your search coordinates."
              : showAdminReview
                ? "No flagged posts. The network is secure."
                : "No posts yet. Be the first to start the flow!"}
          </div>
        )}
      </div>

      {/* REPORT POST MODAL */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-flux-surface w-full max-w-md rounded-3xl border border-red-500/30 shadow-2xl p-6 relative">
            <button onClick={() => setShowReportModal(false)} className="absolute top-4 right-4 text-flux-muted hover:text-white"><X size={20} /></button>
            <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2"><ShieldAlert size={20} className="text-red-500" /> Report Content</h3>
            <p className="text-flux-muted text-sm mb-6">Flag this content for review by the Flux admin protocol.</p>

            <div className="mb-6">
              <label className="text-xs font-mono text-flux-muted mb-2 block uppercase">Reason for reporting</label>
              <textarea
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="e.g. Spam, harassment, misinformation..."
                className="w-full bg-flux-bg border border-flux-border rounded-xl p-4 text-white focus:outline-none focus:border-red-500 min-h-[100px] resize-none"
                autoFocus
              />
            </div>

            <div className="flex justify-end gap-3">
              <button onClick={() => setShowReportModal(false)} className="px-4 py-2 text-flux-muted hover:text-white text-sm">Cancel</button>
              <button
                onClick={handleSubmitReport}
                disabled={!reportReason.trim()}
                className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold shadow-lg shadow-red-500/20 disabled:opacity-50"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* USER SEARCH MODAL */}
      {showSearch && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-flux-surface w-full max-w-xl rounded-3xl border border-flux-border shadow-2xl p-6 flex flex-col h-[70vh]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2"><Search size={20} className="text-flux-accent" /> Discover People</h3>
              <button onClick={() => setShowSearch(false)} className="text-flux-muted hover:text-white bg-white/5 p-2 rounded-full hover:bg-white/10 transition-colors"><X size={20} /></button>
            </div>

            <div className="mb-6">
              <NeonInput
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for developers, friends..."
                autoFocus
              />
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
              {isSearching ? (
                <div className="text-center text-flux-muted py-8 flex flex-col items-center">
                  <div className="w-6 h-6 border-2 border-flux-accent border-t-transparent rounded-full animate-spin mb-2"></div>
                  Searching frequency...
                </div>
              ) : searchResults.length > 0 ? (
                searchResults.map(user => (
                  <div key={user.id} className="flex items-center justify-between bg-flux-bg/50 border border-flux-border rounded-xl p-4 hover:border-flux-accent/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <img src={user.avatar} className="w-12 h-12 rounded-full object-cover border border-flux-border" alt={user.name} />
                      <div>
                        <h4 className="font-bold text-white text-sm">{user.name}</h4>
                        <p className="text-xs text-flux-muted">{user.handle} • {user.role}</p>
                        <div className="text-[10px] text-flux-muted mt-1 flex items-center gap-2">
                          <span>{user.followers} Followers</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleMessageUser(user)}
                        className="p-2 text-flux-muted hover:text-flux-accent hover:bg-flux-accent/10 rounded-lg transition-colors"
                        title="Message"
                      >
                        <MessageCircle size={18} />
                      </button>
                      <button
                        onClick={() => handleFollowToggle(user)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${user.isFollowing
                          ? 'bg-transparent border border-flux-border text-flux-muted hover:text-white'
                          : 'bg-flux-accent text-white shadow-lg shadow-flux-accent/20 hover:scale-105'
                          }`}
                      >
                        {user.isFollowing ? (
                          <>Following</>
                        ) : (
                          <><UserPlus size={14} /> Follow</>
                        )}
                      </button>
                    </div>
                  </div>
                ))
              ) : searchQuery ? (
                <div className="text-center text-flux-muted py-8">No users found in this sector.</div>
              ) : (
                <div className="text-center text-flux-muted/50 py-12 flex flex-col items-center">
                  <Search size={48} className="mb-4 opacity-20" />
                  <p>Type to search the Flux network...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Post Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-flux-surface w-full max-w-lg rounded-3xl border border-flux-border shadow-2xl p-6 relative">
            <h3 className="text-lg font-medium mb-4 text-flux-text">
              {type === 'work' ? 'Post to Workspace' : 'Create Post'}
            </h3>

            {type === 'work' && (
              <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-none">
                {(['general', 'problem', 'doubt', 'experience'] as const).map(cat => (
                  <button
                    key={cat}
                    onClick={() => setNewPostCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all whitespace-nowrap ${newPostCategory === cat ? 'bg-flux-accent text-white border-flux-accent' : 'bg-flux-bg border-flux-border text-flux-muted hover:border-flux-accent'}`}
                  >
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </button>
                ))}
              </div>
            )}

            <textarea
              value={newPostContent}
              onChange={(e) => setNewPostContent(e.target.value)}
              placeholder={type === 'work' ? "Describe your problem, share a solution, or talk about your work..." : "Share your flow..."}
              className="w-full bg-flux-bg border border-flux-border rounded-2xl p-4 text-flux-text focus:outline-none focus:border-flux-accent focus:ring-1 focus:ring-flux-accent min-h-[150px] resize-none placeholder-flux-muted/50 transition-all"
            />

            {imagePreview && (
              <div className="relative mt-4 rounded-xl overflow-hidden border border-flux-border group">
                <img src={imagePreview} alt="Preview" className="w-full h-48 object-cover" />
                <button
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-full hover:bg-red-500 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <div className="flex items-center justify-between mt-6">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleAIHelp}
                  disabled={isGenerating || isUploading}
                  className="flex items-center gap-2 text-flux-accent hover:text-flux-text transition-colors text-xs font-medium uppercase tracking-wider disabled:opacity-50"
                >
                  <Sparkles size={14} />
                  {isGenerating ? 'Thinking...' : 'AI Enhance'}
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="flex items-center gap-2 text-flux-muted hover:text-flux-text transition-colors text-xs font-medium uppercase tracking-wider disabled:opacity-50"
                >
                  <ImageIcon size={14} />
                  Add Image
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept="image/*"
                  className="hidden"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowModal(false)}
                  disabled={isUploading}
                  className="px-5 py-2 text-flux-muted hover:text-flux-text transition-colors text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePost}
                  disabled={(!newPostContent && !selectedFile) || isUploading}
                  className="bg-flux-text text-flux-bg px-6 py-2 rounded-full font-bold flex items-center gap-2 hover:opacity-90 transition-colors shadow-[0_0_15px_var(--accent-glow)] disabled:opacity-50 disabled:shadow-none"
                >
                  <Send size={14} /> {isUploading ? 'Uploading...' : 'Post'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Feed;
