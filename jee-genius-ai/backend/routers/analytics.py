from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List, Optional, Any
from datetime import datetime, timedelta, timezone

def _to_float(val: Any, default: float = 0.0) -> float:
    try:
        return float(val) if val is not None else default
    except Exception:
        return default

from database import get_db
from models import User, MockTestScore, PYQAttempt, AIQueryLog, Note, AICache, DocumentChunk
from security import get_current_user, verify_admin_user

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

# -----------------------------------------------------------------------------
# PYDANTIC SCHEMAS
# -----------------------------------------------------------------------------
class SaveScoreRequest(BaseModel):
    subject: str
    chapter: Optional[str] = "Full Mock"
    score: int
    total: int
    accuracy: Optional[float] = None

class PYQAttemptRequest(BaseModel):
    subject: str
    chapter: Optional[str] = None
    year: Optional[str] = None
    questionId: Optional[str] = None
    isCorrect: bool
    timeSpentSeconds: Optional[int] = 0

class SyncStatsRequest(BaseModel):
    streak: Optional[int] = None
    longestStreak: Optional[int] = None
    mockTestsCount: Optional[int] = None
    questionsSolved: Optional[int] = None
    accuracy: Optional[float] = None
    lastActiveDate: Optional[str] = None

# -----------------------------------------------------------------------------
# STUDENT ANALYTICS ENDPOINTS
# -----------------------------------------------------------------------------

@router.post("/save-score")
def save_mock_score(
    payload: SaveScoreRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Saves a student's mock test result and updates analytics & persistent streak."""
    acc = payload.accuracy
    if acc is None and payload.total > 0:
        acc = round((payload.score / payload.total) * 100, 1)
        
    score_entry = MockTestScore(
        userId=current_user.id,
        subject=payload.subject,
        chapter=payload.chapter or "Full Mock",
        score=payload.score,
        total=payload.total,
        accuracy=acc
    )
    db.add(score_entry)

    # Advance persistent streak and test count on user profile
    ist_now = datetime.now(timezone.utc) + timedelta(hours=5, minutes=30)
    today_str = ist_now.date().isoformat()
    yesterday_str = (ist_now.date() - timedelta(days=1)).isoformat()

    prev_streak = int(current_user.streak or 0)
    if current_user.lastActiveDate == yesterday_str:
        setattr(current_user, "streak", prev_streak + 1)
    elif current_user.lastActiveDate != today_str:
        setattr(current_user, "streak", max(1, prev_streak or 1))

    cur_streak = int(current_user.streak or 1)
    longest = int(current_user.longestStreak or 1)
    mock_tests = int(current_user.totalMockTests or 0)

    setattr(current_user, "lastActiveDate", today_str)
    setattr(current_user, "longestStreak", max(longest, cur_streak))
    setattr(current_user, "totalMockTests", mock_tests + 1)

    db.commit()
    db.refresh(score_entry)
    return {"message": "Score saved successfully", "id": score_entry.id, "streak": int(current_user.streak or 1)}


@router.post("/pyq-attempt")
def record_pyq_attempt(
    payload: PYQAttemptRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Records practice window / PYQ / Daily Challenge attempts for real-time analytics."""
    chapter_name = payload.chapter or (f"PYQ {payload.year}" if payload.year else "General Practice")
    attempt = PYQAttempt(
        userId=current_user.id,
        subject=payload.subject,
        chapter=chapter_name,
        questionId=payload.questionId,
        isCorrect=payload.isCorrect,
        timeSpentSeconds=payload.timeSpentSeconds or 0
    )
    db.add(attempt)

    # Advance persistent streak and question count on user profile
    ist_now = datetime.now(timezone.utc) + timedelta(hours=5, minutes=30)
    today_str = ist_now.date().isoformat()
    yesterday_str = (ist_now.date() - timedelta(days=1)).isoformat()

    prev_streak = int(current_user.streak or 0)
    if current_user.lastActiveDate == yesterday_str:
        setattr(current_user, "streak", prev_streak + 1)
    elif current_user.lastActiveDate != today_str:
        setattr(current_user, "streak", max(1, prev_streak or 1))

    cur_streak = int(current_user.streak or 1)
    longest = int(current_user.longestStreak or 1)
    q_solved = int(current_user.totalQuestionsSolved or 0)

    setattr(current_user, "lastActiveDate", today_str)
    setattr(current_user, "longestStreak", max(longest, cur_streak))
    setattr(current_user, "totalQuestionsSolved", q_solved + 1)

    db.commit()
    return {"message": "Attempt logged successfully", "streak": int(current_user.streak or 1)}


@router.post("/sync-stats")
def sync_user_stats(
    payload: SyncStatsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Safely synchronizes and preserves client-side telemetry across app updates and redeploys."""
    cur_streak = int(current_user.streak or 0)
    cur_longest = int(current_user.longestStreak or 0)
    cur_q_solved = int(current_user.totalQuestionsSolved or 0)
    cur_mock_tests = int(current_user.totalMockTests or 0)

    if payload.streak and payload.streak > cur_streak:
        setattr(current_user, "streak", payload.streak)
    if payload.longestStreak and payload.longestStreak > cur_longest:
        setattr(current_user, "longestStreak", payload.longestStreak)
    elif payload.streak and payload.streak > cur_longest:
        setattr(current_user, "longestStreak", payload.streak)
    if payload.questionsSolved and payload.questionsSolved > cur_q_solved:
        setattr(current_user, "totalQuestionsSolved", payload.questionsSolved)
    if payload.mockTestsCount and payload.mockTestsCount > cur_mock_tests:
        setattr(current_user, "totalMockTests", payload.mockTestsCount)
    if payload.lastActiveDate:
        setattr(current_user, "lastActiveDate", payload.lastActiveDate)
    db.commit()
    return {
        "message": "Stats synced successfully",
        "streak": int(current_user.streak or 1),
        "longestStreak": int(current_user.longestStreak or 1)
    }


@router.get("/performance")
def get_user_performance(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Calculates unified real-time student metrics:
    - Study Streak (consecutive calendar days with active practice)
    - Total Questions Solved (PYQ attempts + Mock questions + Daily Challenge)
    - Overall Mathematical Accuracy (% of correct answers)
    - AI Queries Used Today
    - Granular Subject & 14-Day Progression Breakdown
    """
    scores = db.query(MockTestScore).filter(MockTestScore.userId == current_user.id).order_by(MockTestScore.createdAt.desc()).all()
    attempts = db.query(PYQAttempt).filter(PYQAttempt.userId == current_user.id).all()
    ai_queries = db.query(AIQueryLog).filter(AIQueryLog.userId == current_user.id).all()
    notes = db.query(Note).filter(Note.userId == current_user.id).all()

    # 1. Total Questions Solved & Mathematical Accuracy
    # Distinguish practice PYQ attempts from mock test question logs
    pure_pyq_attempts = [
        a for a in attempts 
        if not (a.questionId and str(a.questionId).startswith("mock_")) and a.chapter != "Mock Test"
    ]
    pyq_count = len(pure_pyq_attempts)
    pyq_correct = sum(1 for a in pure_pyq_attempts if a.isCorrect)

    # In JEE, each question is 4 marks. Estimate questions per test:
    mock_questions = sum(max(1, round(_to_float(s.total) / 4.0)) for s in scores)
    mock_correct = sum(
        max(0, round((_to_float(s.score) / max(1.0, _to_float(s.total))) * max(1, round(_to_float(s.total) / 4.0))))
        for s in scores if _to_float(s.total) > 0
    )

    total_questions_solved = pyq_count + mock_questions
    total_correct = pyq_correct + mock_correct

    overall_accuracy = round((total_correct / total_questions_solved * 100), 1) if total_questions_solved > 0 else 0.0

    # 2. Study Streak Calculation Algorithm (Calendar-Aware & Persistent)
    ist_now = datetime.now(timezone.utc) + timedelta(hours=5, minutes=30)
    today_ist = ist_now.date()
    today = today_ist
    yesterday_ist = today_ist - timedelta(days=1)
    today_utc = datetime.now(timezone.utc).date()
    yesterday_utc = today_utc - timedelta(days=1)

    activity_dates = set()
    for a in attempts:
        if a.createdAt:
            activity_dates.add(a.createdAt.date())
            activity_dates.add((a.createdAt + timedelta(hours=5, minutes=30)).date())
    for s in scores:
        if s.createdAt:
            activity_dates.add(s.createdAt.date())
            activity_dates.add((s.createdAt + timedelta(hours=5, minutes=30)).date())
    for q in ai_queries:
        if q.createdAt:
            activity_dates.add(q.createdAt.date())
            activity_dates.add((q.createdAt + timedelta(hours=5, minutes=30)).date())
    for n in notes:
        if n.createdAt:
            activity_dates.add(n.createdAt.date())
            activity_dates.add((n.createdAt + timedelta(hours=5, minutes=30)).date())
    if current_user.createdAt:
        activity_dates.add(current_user.createdAt.date())
        activity_dates.add((current_user.createdAt + timedelta(hours=5, minutes=30)).date())

    calendar_streak = 0
    start_date = None
    if today_ist in activity_dates or today_utc in activity_dates:
        start_date = today_ist if today_ist in activity_dates else today_utc
    elif yesterday_ist in activity_dates or yesterday_utc in activity_dates:
        start_date = yesterday_ist if yesterday_ist in activity_dates else yesterday_utc

    if start_date:
        curr = start_date
        while curr in activity_dates:
            calendar_streak += 1
            curr -= timedelta(days=1)

    # Persistent streak preservation:
    # Streak should NEVER reset to 1 on an app update or server restart!
    # Take the highest of calendar_streak, user.streak, or user.longestStreak
    user_saved_streak = int(current_user.streak or 1)
    streak = max(calendar_streak, user_saved_streak)

    # Advance persistent streak if user active today following yesterday's activity
    if (today_ist in activity_dates or today_utc in activity_dates):
        if current_user.lastActiveDate == yesterday_ist.isoformat():
            streak = max(streak, user_saved_streak + 1)
        setattr(current_user, "lastActiveDate", today_ist.isoformat())

    cur_user_streak = int(current_user.streak or 0)
    cur_user_longest = int(current_user.longestStreak or 1)

    if streak > cur_user_streak:
        setattr(current_user, "streak", streak)
        setattr(current_user, "longestStreak", max(cur_user_longest, streak))
        try:
            db.commit()
        except Exception:
            db.rollback()

    # 3. AI Queries Used Today
    today_start = datetime.now(timezone.utc).replace(tzinfo=None, hour=0, minute=0, second=0, microsecond=0)
    queries_used_today = sum(1 for q in ai_queries if q.createdAt and q.createdAt >= today_start)

    # 4. Subject Breakdown
    subjects = ["Physics", "Chemistry", "Mathematics"]
    breakdown = {}
    for sub in subjects:
        sub_attempts = [a for a in pure_pyq_attempts if sub.lower() in (a.subject or "").lower()]
        sub_scores = [s for s in scores if sub.lower() in (s.subject or "").lower()]

        sub_q_count = len(sub_attempts) + sum(max(1, round(_to_float(s.total) / 4.0)) for s in sub_scores)
        sub_q_correct = sum(1 for a in sub_attempts if a.isCorrect) + sum(
            max(0, round((_to_float(s.score) / max(1.0, _to_float(s.total))) * max(1, round(_to_float(s.total) / 4.0))))
            for s in sub_scores if _to_float(s.total) > 0
        )

        sub_acc = round((sub_q_correct / sub_q_count * 100), 1) if sub_q_count > 0 else 0.0
        breakdown[sub] = {
            "tests": len(sub_scores),
            "questions": sub_q_count,
            "avgAccuracy": sub_acc,
            "accuracy": sub_acc
        }

    # 5. Recent Mock Test Scores (Latest 25)
    recent = [
        {
            "id": s.id,
            "subject": s.subject,
            "chapter": s.chapter,
            "score": s.score,
            "total": s.total,
            "accuracy": round(_to_float(s.accuracy), 1) if s.accuracy is not None else (round((_to_float(s.score) / max(1.0, _to_float(s.total))) * 100.0, 1) if _to_float(s.total) > 0 else 0.0),
            "date": s.createdAt.isoformat() if s.createdAt else datetime.now(timezone.utc).isoformat()
        }
        for s in scores[:25]
    ]

    # 6. Daily 14-Day Activity Trend
    daily_map = {}
    for i in range(14):
        d = today - timedelta(days=13 - i)
        date_str = d.strftime("%Y-%m-%d")
        daily_map[date_str] = {
            "date": date_str,
            "displayDate": d.strftime("%b %d"),
            "count": 0,
            "correct": 0,
            "avgScore": 0
        }

    for a in pure_pyq_attempts:
        if a.createdAt:
            ds = a.createdAt.strftime("%Y-%m-%d")
            if ds in daily_map:
                daily_map[ds]["count"] += 1
                if a.isCorrect:
                    daily_map[ds]["correct"] += 1

    for s in scores:
        if s.createdAt:
            ds = s.createdAt.strftime("%Y-%m-%d")
            if ds in daily_map:
                daily_map[ds]["count"] += max(1, round(_to_float(s.total) / 4.0))
                daily_map[ds]["avgScore"] = max(daily_map[ds]["avgScore"], _to_float(s.accuracy))

    daily_list = []
    for ds, val in sorted(daily_map.items()):
        acc = round((val["correct"] / val["count"] * 100), 1) if val["count"] > 0 else (val["avgScore"] or 0)
        daily_list.append({
            "date": val["date"],
            "displayDate": val["displayDate"],
            "questions": val["count"],
            "count": val["count"],
            "avgScore": acc,
            "accuracy": acc
        })

    # 7. Topic & Chapter Breakdown for Weak Topics
    chapter_stats = {}
    for a in attempts:
        key = f"{a.subject} - {a.chapter}"
        if key not in chapter_stats:
            chapter_stats[key] = {"subject": a.subject, "chapter": a.chapter, "attempts": 0, "correct": 0}
        chapter_stats[key]["attempts"] += 1
        if a.isCorrect:
            chapter_stats[key]["correct"] += 1

    topic_breakdown = []
    for key, val in chapter_stats.items():
        acc = round((val["correct"] / val["attempts"] * 100), 1) if val["attempts"] > 0 else 0.0
        status = "Mastered" if acc >= 75 else "Needs Revision" if acc >= 50 else "Critical Weakness"
        topic_breakdown.append({
            "name": f"{val['subject']} : {val['chapter']}",
            "subject": val["subject"],
            "chapter": val["chapter"],
            "attempts": val["attempts"],
            "accuracy": acc,
            "status": status
        })

    return {
        "streak": streak,
        "longestStreak": int(current_user.longestStreak or streak),
        "pyqsSolved": max(total_questions_solved, int(current_user.totalQuestionsSolved or 0)),
        "questionsSolved": max(total_questions_solved, int(current_user.totalQuestionsSolved or 0)),
        "accuracy": overall_accuracy,
        "averageAccuracy": overall_accuracy,
        "totalTests": max(len(scores), int(current_user.totalMockTests or 0)),
        "mockTestsCount": max(len(scores), int(current_user.totalMockTests or 0)),
        "queriesUsed": queries_used_today,
        "totalScore": sum(s.score for s in scores),
        "subjectBreakdown": breakdown,
        "recentScores": recent,
        "daily": daily_list,
        "topicBreakdown": topic_breakdown,
        "chapters": topic_breakdown
    }


@router.get("/chapter-breakdown")
def get_chapter_breakdown(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns granular chapter-by-chapter mastery and raw attempts for weak topics engine."""
    attempts = db.query(PYQAttempt).filter(PYQAttempt.userId == current_user.id).all()
    scores = db.query(MockTestScore).filter(MockTestScore.userId == current_user.id).all()
    perf = get_user_performance(current_user=current_user, db=db)
    return {
        "chapters": sorted(perf["topicBreakdown"], key=lambda x: x["accuracy"]),
        "topicBreakdown": perf["topicBreakdown"],
        "mockScores": [
            {"subject": s.subject, "chapter": s.chapter, "score": s.score, "total": s.total, "accuracy": s.accuracy}
            for s in scores
        ],
        "pyqAttempts": [
            {"subject": a.subject, "chapter": a.chapter, "isCorrect": a.isCorrect}
            for a in attempts
        ]
    }


@router.get("/trend")
def get_performance_trend(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns daily activity, questions count, and accuracy progression over the last 14 days."""
    perf = get_user_performance(current_user=current_user, db=db)
    return {
        "trend": perf["recentScores"],
        "daily": perf["daily"]
    }


# -----------------------------------------------------------------------------
# ADMIN PLATFORM ANALYTICS
# -----------------------------------------------------------------------------
@router.get("/admin/stats")
def get_admin_stats(
    admin: User = Depends(verify_admin_user),
    db: Session = Depends(get_db)
):
    """Platform-wide analytics for Admin Dashboard."""
    total_users = db.query(func.count(User.id)).scalar() or 0
    pro_users = db.query(func.count(User.id)).filter(User.plan.in_(["pro", "annual"])).scalar() or 0
    total_tests = db.query(func.count(MockTestScore.id)).scalar() or 0
    total_attempts = db.query(func.count(PYQAttempt.id)).scalar() or 0
    total_queries = db.query(func.count(AIQueryLog.id)).scalar() or 0
    cache_hits = db.query(func.sum(AICache.hit_count)).scalar() or 0
    doc_chunks = db.query(func.count(DocumentChunk.id)).scalar() or 0
    
    # Calculate MRR estimate (Pro: ₹499/mo, Annual: ₹2999/yr)
    pro_count = db.query(func.count(User.id)).filter(User.plan == "pro").scalar() or 0
    annual_count = db.query(func.count(User.id)).filter(User.plan == "annual").scalar() or 0
    mrr = (pro_count * 499) + int((annual_count * 2999) / 12)

    return {
        "totalUsers": total_users,
        "totalStudents": total_users,
        "premiumStudents": pro_users,
        "freeStudents": total_users - pro_users,
        "totalMockTestsTaken": total_tests,
        "totalQuestionsPracticed": total_attempts,
        "totalQueries": total_queries,
        "cacheHits": cache_hits,
        "documentChunks": doc_chunks,
        "estimatedMRR": mrr,
        "systemHealth": "Operational (All Systems Nominal)",
        "activeEngine": "Gemini 2.0 Flash + Python FastAPI + PostgreSQL Ready"
    }
