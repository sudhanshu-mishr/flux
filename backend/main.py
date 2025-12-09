
"""
Flux FastAPI backend
--------------------
Simple demo backend that matches the data-shape of your current frontend:
- Users (auth, profile, follow)
- Posts (feed, create, like, repost, comments, report)
- Clans (basic chat)
- Image upload (returns a URL string)

Run with:
    cd backend
    uvicorn main:app --reload

Make sure you install requirements.txt first:
    pip install -r requirements.txt
"""

from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
import os
import shutil
import uuid

from sqlalchemy import (
    create_engine,
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    UniqueConstraint,
)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker, Session

# -------------------------
# Database setup (SQLite)
# -------------------------

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "flux.db")
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# -------------------------
# SQLAlchemy models
# -------------------------

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    handle = Column(String, unique=True, index=True, nullable=True)
    avatar = Column(String, nullable=True)
    bio = Column(Text, nullable=True)
    role = Column(String, nullable=True)
    website = Column(String, nullable=True)
    location = Column(String, nullable=True)
    followers_count = Column(Integer, default=0)
    following_count = Column(Integer, default=0)
    password = Column(String, nullable=False)  # NOTE: plain text for demo only!
    created_at = Column(DateTime, default=datetime.utcnow)

    posts = relationship("Post", back_populates="user", cascade="all, delete-orphan")
    comments = relationship(
        "Comment", back_populates="user", cascade="all, delete-orphan"
    )


class Follow(Base):
    __tablename__ = "follows"
    follower_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    following_id = Column(Integer, ForeignKey("users.id"), primary_key=True)

    follower = relationship("User", foreign_keys=[follower_id], backref="following")
    following = relationship("User", foreign_keys=[following_id], backref="followers")


class Post(Base):
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    type = Column(String, nullable=False)  # 'meme' | 'text' | 'sticker' | 'work' | 'code'
    category = Column(String, nullable=True)  # 'problem' | 'doubt' | ...
    image = Column(String, nullable=True)
    code_language = Column(String, nullable=True)
    likes = Column(Integer, default=0)
    comments_count = Column(Integer, default=0)
    reposts = Column(Integer, default=0)
    reports = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="posts")
    comments = relationship(
        "Comment", back_populates="post", cascade="all, delete-orphan"
    )


class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True, index=True)
    post_id = Column(Integer, ForeignKey("posts.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    post = relationship("Post", back_populates="comments")
    user = relationship("User", back_populates="comments")


class Clan(Base):
    __tablename__ = "clans"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    tag = Column(String, nullable=True)
    image = Column(String, nullable=True)
    banner = Column(String, nullable=True)
    members = Column(Integer, default=1)


class ClanMessage(Base):
    __tablename__ = "clan_messages"

    id = Column(Integer, primary_key=True, index=True)
    clan_id = Column(Integer, ForeignKey("clans.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_name = Column(String, nullable=False)
    avatar = Column(String, nullable=True)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


# Create tables
Base.metadata.create_all(bind=engine)

# -------------------------
# Pydantic models (inputs)
# -------------------------

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    username: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    name: Optional[str] = None
    avatar: Optional[str] = None
    bio: Optional[str] = None
    role: Optional[str] = None
    website: Optional[str] = None
    location: Optional[str] = None


class PostCreate(BaseModel):
    user_id: int
    content: str
    type: str
    category: Optional[str] = None
    image: Optional[str] = None
    codeLanguage: Optional[str] = None  # keep frontend naming


class CommentCreate(BaseModel):
    user_id: int
    content: str


class CommentUpdate(BaseModel):
    content: str


class ClanMessageCreate(BaseModel):
    user_id: Optional[int] = None
    userName: str
    avatar: Optional[str] = None
    message: str


# -------------------------
# FastAPI app + CORS
# -------------------------

app = FastAPI(title="Flux FastAPI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local dev; tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -------------------------
# Dependency
# -------------------------

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# -------------------------
# Helper mappers
# -------------------------

def user_to_dict(u: User) -> dict:
    return {
        "id": str(u.id),
        "name": u.name,
        "handle": u.handle or f"@{u.username}",
        "avatar": u.avatar or "https://picsum.photos/150/150",
        "followers": u.followers_count,
        "following": u.following_count,
        "bio": u.bio or "",
        "role": u.role or "",
        "website": u.website or "",
        "location": u.location or "",
    }


def comment_to_dict(c: Comment) -> dict:
    return {
        "id": str(c.id),
        "userId": str(c.user_id),
        "user": user_to_dict(c.user),
        "content": c.content,
        "timestamp": c.created_at.isoformat(),
    }


def post_to_dict(p: Post, include_comments: bool = True) -> dict:
    data = {
        "id": str(p.id),
        "userId": str(p.user_id),
        "user": user_to_dict(p.user),
        "content": p.content,
        "type": p.type,
        "category": p.category,
        "image": p.image,
        "codeLanguage": p.code_language,
        "likes": p.likes,
        "comments": p.comments_count,
        "reposts": p.reposts,
        "timestamp": p.created_at.isoformat(),
        "reports": p.reports,
    }
    if include_comments:
        data["commentsList"] = [comment_to_dict(c) for c in p.comments]
    return data


def clan_message_to_dict(m: ClanMessage) -> dict:
    return {
        "id": str(m.id),
        "userId": str(m.user_id) if m.user_id is not None else "",
        "userName": m.user_name,
        "avatar": m.avatar or "https://picsum.photos/80/80",
        "message": m.message,
        "timestamp": m.created_at.strftime("%I:%M %p"),
    }


# -------------------------
# AUTH
# -------------------------

@app.post("/auth/register")
def register_user(payload: RegisterRequest, db: Session = Depends(get_db)):
    print(f"DEBUG: Received registration request - email: {payload.email}, username: {payload.username}")
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    handle = f"@{payload.username}"
    existing_handle = db.query(User).filter(User.handle == handle).first()
    if existing_handle:
        handle = f"{handle}_{uuid.uuid4().hex[:4]}"

    user = User(
        email=payload.email,
        username=payload.username,
        name=payload.username,
        handle=handle,
        password=payload.password,  # NOTE: do NOT do this in production
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = f"demo-token-{user.id}-{uuid.uuid4().hex[:6]}"

    return {
        "access_token": token,
        "user": user_to_dict(user),
    }


@app.post("/auth/login")
def login_user(payload: LoginRequest, db: Session = Depends(get_db)):
    user = (
        db.query(User)
        .filter(User.email == payload.email, User.password == payload.password)
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials"
        )

    token = f"demo-token-{user.id}-{uuid.uuid4().hex[:6]}"

    return {
        "access_token": token,
        "user": user_to_dict(user),
    }


# Simple helper to get a user by id (no real auth)
def get_user_or_404(db: Session, user_id: int) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# -------------------------
# USERS / PROFILE
# -------------------------

@app.get("/users/{user_id}")
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = get_user_or_404(db, user_id)
    return user_to_dict(user)


@app.put("/users/{user_id}")
def update_user(user_id: int, payload: UserUpdate, db: Session = Depends(get_db)):
    user = get_user_or_404(db, user_id)
    data = payload.dict(exclude_unset=True)
    for k, v in data.items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user_to_dict(user)


@app.get("/users/search")
def search_users(q: str, db: Session = Depends(get_db)):
    query = db.query(User)
    like = f"%{q.lower()}%"
    users = (
        query.filter(
            (User.name.ilike(like))
            | (User.username.ilike(like))
            | (User.handle.ilike(like))
            | (User.role.ilike(like))
        )
        .limit(20)
        .all()
    )
    return [user_to_dict(u) for u in users]


@app.post("/users/{user_id}/follow")
def follow_user(user_id: int, follower_id: int, db: Session = Depends(get_db)):
    user = get_user_or_404(db, user_id)
    follower = get_user_or_404(db, follower_id)

    existing = (
        db.query(Follow)
        .filter(Follow.follower_id == follower.id, Follow.following_id == user.id)
        .first()
    )
    if existing:
        return user_to_dict(user)

    rel = Follow(follower_id=follower.id, following_id=user.id)
    db.add(rel)
    user.followers_count += 1
    follower.following_count += 1
    db.commit()
    db.refresh(user)
    db.refresh(follower)
    return user_to_dict(user)


@app.post("/users/{user_id}/unfollow")
def unfollow_user(user_id: int, follower_id: int, db: Session = Depends(get_db)):
    user = get_user_or_404(db, user_id)
    follower = get_user_or_404(db, follower_id)

    rel = (
        db.query(Follow)
        .filter(Follow.follower_id == follower.id, Follow.following_id == user.id)
        .first()
    )
    if not rel:
        return user_to_dict(user)

    db.delete(rel)
    user.followers_count = max(0, user.followers_count - 1)
    follower.following_count = max(0, follower.following_count - 1)
    db.commit()
    db.refresh(user)
    db.refresh(follower)
    return user_to_dict(user)


@app.get("/users/{user_id}/followers")
def get_followers(user_id: int, db: Session = Depends(get_db)):
    user = get_user_or_404(db, user_id)
    relations = db.query(Follow).filter(Follow.following_id == user.id).all()
    followers = [rel.follower for rel in relations]
    return [user_to_dict(u) for u in followers]


@app.get("/users/{user_id}/following")
def get_following(user_id: int, db: Session = Depends(get_db)):
    user = get_user_or_404(db, user_id)
    relations = db.query(Follow).filter(Follow.follower_id == user.id).all()
    following = [rel.following for rel in relations]
    return [user_to_dict(u) for u in following]


# -------------------------
# POSTS / FEED
# -------------------------

@app.get("/posts")
def list_posts(db: Session = Depends(get_db)):
    posts = db.query(Post).order_by(Post.created_at.desc()).all()
    return [post_to_dict(p) for p in posts]


@app.post("/posts")
def create_post(payload: PostCreate, db: Session = Depends(get_db)):
    user = get_user_or_404(db, payload.user_id)

    post = Post(
        user_id=user.id,
        content=payload.content,
        type=payload.type,
        category=payload.category,
        image=payload.image,
        code_language=payload.codeLanguage,
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return post_to_dict(post)


@app.post("/posts/{post_id}/like")
def like_post(post_id: int, db: Session = Depends(get_db)):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    post.likes += 1
    db.commit()
    db.refresh(post)
    return {"likes": post.likes}


@app.post("/posts/{post_id}/repost")
def repost_post(post_id: int, db: Session = Depends(get_db)):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    post.reposts += 1
    db.commit()
    db.refresh(post)
    return {"reposts": post.reposts}


@app.post("/posts/{post_id}/report")
def report_post(post_id: int, reason: str, db: Session = Depends(get_db)):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    post.reports += 1
    db.commit()
    return {"status": "ok"}


@app.post("/posts/{post_id}/comments")
def add_comment(post_id: int, payload: CommentCreate, db: Session = Depends(get_db)):
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    user = get_user_or_404(db, payload.user_id)

    comment = Comment(post_id=post.id, user_id=user.id, content=payload.content)
    db.add(comment)
    post.comments_count += 1
    db.commit()
    db.refresh(comment)
    db.refresh(post)
    return comment_to_dict(comment)


@app.put("/posts/{post_id}/comments/{comment_id}")
def update_comment(
    post_id: int,
    comment_id: int,
    payload: CommentUpdate,
    db: Session = Depends(get_db),
):
    comment = (
        db.query(Comment)
        .filter(Comment.id == comment_id, Comment.post_id == post_id)
        .first()
    )
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    comment.content = payload.content
    db.commit()
    db.refresh(comment)
    return comment_to_dict(comment)


# -------------------------
# CLANS (basic chat)
# -------------------------

@app.get("/clans/{clan_id}/messages")
def get_clan_messages(clan_id: int, db: Session = Depends(get_db)):
    msgs = (
        db.query(ClanMessage)
        .filter(ClanMessage.clan_id == clan_id)
        .order_by(ClanMessage.created_at.asc())
        .all()
    )
    return [clan_message_to_dict(m) for m in msgs]


@app.post("/clans/{clan_id}/messages")
def send_clan_message(
    clan_id: int, payload: ClanMessageCreate, db: Session = Depends(get_db)
):
    # ensure clan exists or create a simple one
    clan = db.query(Clan).filter(Clan.id == clan_id).first()
    if not clan:
        clan = Clan(
            id=clan_id,
            name=f"Clan {clan_id}",
            description="Auto-created clan",
            tag=f"CLAN{clan_id}",
        )
        db.add(clan)
        db.commit()
        db.refresh(clan)

    user_id = payload.user_id
    if user_id is not None:
        _ = get_user_or_404(db, user_id)

    msg = ClanMessage(
        clan_id=clan.id,
        user_id=user_id,
        user_name=payload.userName,
        avatar=payload.avatar,
        message=payload.message,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return clan_message_to_dict(msg)


# -------------------------
# IMAGE UPLOAD
# -------------------------

UPLOAD_DIR = os.path.join(BASE_DIR, "uploaded_images")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@app.post("/upload/image")
async def upload_image(file: UploadFile = File(...)):
    # Save file to UPLOAD_DIR and return a URL path
    ext = os.path.splitext(file.filename)[1] or ".png"
    filename = f"{uuid.uuid4().hex}{ext}"
    dest_path = os.path.join(UPLOAD_DIR, filename)

    with open(dest_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # In dev you'll probably serve this directory with something like:
    #   app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
    # But for now we just return a relative path you can build on in the frontend.
    return {"url": f"/uploads/{filename}"}
