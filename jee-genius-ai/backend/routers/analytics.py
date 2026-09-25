from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List, Optional
from datetime import datetime, timedelta, timezone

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

# -----------------------------------------------------------------------------
# STUDENT ANALYTICS ENDPOINTS
# -----------------------------------------------------------------------------

@router.post("/save-score")
def save_mock_score(
    payload: SaveScoreRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Saves a student's mock test result and updates analytics."""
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
    db.commit()
    db.refresh(score_entry)
    return {"message": "Score saved successfully", "id": score_entry.id}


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
    db.commit()
    return {"message": "Attempt logged successfully"}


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
    mock_questions = sum(max(1, round(s.total / 4)) for s in scores)
    mock_correct = sum(max(0, round((s.score / s.total) * max(1, round(s.total / 4)))) for s in scores if s.total > 0)

    total_questions_solved = pyq_count + mock_questions
    total_correct = pyq_correct + mock_correct

    overall_accuracy = round((total_correct / total_questions_solved * 100), 1) if total_questions_solved > 0 else 0.0

    # 2. Study Streak Calculation Algorithm (Calendar-Aware)
    activity_dates = set()
    for a in attempts:
        if a.createdAt:
            activity_dates.add(a.createdAt.date())
    for s in scores:
        if s.createdAt:
            activity_dates.add(s.createdAt.date())
    for q in ai_queries:
        if q.createdAt:
            activity_dates.add(q.createdAt.date())
    for n in notes:
        if n.createdAt:
            activity_dates.add(n.createdAt.date())
    if current_user.createdAt:
        activity_dates.add(current_user.createdAt.date())

    today = datetime.now(timezone.utc).date()
    yesterday = today - timedelta(days=1)

    streak = 0
    if today in activity_dates:
        curr = today
        while curr in activity_dates:
            streak += 1
            curr -= timedelta(days=1)
    elif yesterday in activity_dates:
        # Streak unbroken from yesterday, awaiting today's activity
        curr = yesterday
        while curr in activity_dates:
            streak += 1
            curr -= timedelta(days=1)
    else:
        # If user registered today, give them Day 1 streak
        streak = 1 if current_user.createdAt and current_user.createdAt.date() == today else 0

    # 3. AI Queries Used Today
    today_start = datetime.now(timezone.utc).replace(tzinfo=None, hour=0, minute=0, second=0, microsecond=0)
    queries_used_today = sum(1 for q in ai_queries if q.createdAt and q.createdAt >= today_start)

    # 4. Subject Breakdown
    subjects = ["Physics", "Chemistry", "Mathematics"]
    breakdown = {}
    for sub in subjects:
        sub_attempts = [a for a in pure_pyq_attempts if sub.lower() in (a.subject or "").lower()]
        sub_scores = [s for s in scores if sub.lower() in (s.subject or "").lower()]

        sub_q_count = len(sub_attempts) + sum(max(1, round(s.total / 4)) for s in sub_scores)
        sub_q_correct = sum(1 for a in sub_attempts if a.isCorrect) + sum(
            max(0, round((s.score / s.total) * max(1, round(s.total / 4))))
            for s in sub_scores if s.total > 0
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
            "accuracy": round(s.accuracy, 1) if s.accuracy is not None else (round((s.score / s.total) * 100, 1) if s.total > 0 else 0.0),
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
                daily_map[ds]["count"] += max(1, round(s.total / 4))
                daily_map[ds]["avgScore"] = max(daily_map[ds]["avgScore"], s.accuracy or 0)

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
        "pyqsSolved": total_questions_solved,
        "questionsSolved": total_questions_solved,
        "accuracy": overall_accuracy,
        "averageAccuracy": overall_accuracy,
        "totalTests": len(scores),
        "mockTestsCount": len(scores),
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
