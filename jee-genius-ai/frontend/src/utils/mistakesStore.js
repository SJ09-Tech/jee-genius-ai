/**
 * ===============================================================================
 * JEE GENIUS AI — MISTAKE NOTEBOOK STORAGE & TELEMETRY ENGINE (mistakesStore.js)
 * ===============================================================================
 * Automatically records, tracks, and manages student errors across Mock Tests,
 * PYQ practice, and CBT simulations.
 * Supports re-attempts, mastery marking, and persistent sync.
 * ===============================================================================
 */

export function getMistakesStorageKey(exam = 'jee_main') {
  return `jg_mistakes_${exam || 'jee_main'}`
}

/**
 * Retrieves all mistakes for the given examination
 */
export function getMistakes(exam = 'jee_main') {
  try {
    const raw = localStorage.getItem(getMistakesStorageKey(exam))
    return raw ? JSON.parse(raw) : []
  } catch (e) {
    console.warn('[MistakesStore] Error loading mistakes:', e)
    return []
  }
}

/**
 * Records a single mistake into the student's notebook.
 * Prevents duplicates for the same question within the same session.
 */
export function recordMistake({
  exam = 'jee_main',
  subject = 'Physics',
  chapter = 'General',
  questionId,
  question,
  options = [],
  studentAnswer,
  correctAnswer,
  solution = '',
  source = 'Mock Test'
}) {
  if (!question && !questionId) return

  try {
    const key = getMistakesStorageKey(exam)
    const existing = getMistakes(exam)
    const qKey = String(questionId || question).slice(0, 100)

    // Check if already in mistake notebook
    const index = existing.findIndex(m => String(m.questionId || m.question).slice(0, 100) === qKey)

    const mistakeItem = {
      id: index >= 0 ? existing[index].id : `mistake_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      questionId: String(questionId || `q_${Date.now()}`),
      exam,
      subject,
      chapter: chapter || 'Mock Test',
      question: question || '',
      options: options || [],
      studentAnswer: studentAnswer !== undefined ? String(studentAnswer) : 'Skipped',
      correctAnswer: correctAnswer !== undefined ? String(correctAnswer) : '',
      solution: solution || '',
      source: source || 'Practice',
      mastered: false,
      attemptsCount: index >= 0 ? (existing[index].attemptsCount || 1) + 1 : 1,
      createdAt: index >= 0 ? existing[index].createdAt : new Date().toISOString(),
      lastAttemptedAt: new Date().toISOString()
    }

    let updated
    if (index >= 0) {
      // Update existing mistake with latest attempt
      updated = [...existing]
      updated[index] = { ...existing[index], ...mistakeItem, mastered: false }
    } else {
      // Prepend newest mistake
      updated = [mistakeItem, ...existing].slice(0, 300) // Keep up to 300 mistakes
    }

    localStorage.setItem(key, JSON.stringify(updated))
    return mistakeItem
  } catch (err) {
    console.warn('[MistakesStore] Error recording mistake:', err)
  }
}

/**
 * Batch records multiple mistakes from a finished mock test
 */
export function recordBatchMistakes(mistakesList, exam = 'jee_main') {
  if (!Array.isArray(mistakesList) || mistakesList.length === 0) return
  mistakesList.forEach(m => recordMistake({ ...m, exam }))
}

/**
 * Marks a mistake as Mastered (student answered it correctly on re-attempt)
 */
export function markMistakeMastered(mistakeId, exam = 'jee_main') {
  try {
    const key = getMistakesStorageKey(exam)
    const list = getMistakes(exam)
    const updated = list.map(m => m.id === mistakeId ? { ...m, mastered: true, masteredAt: new Date().toISOString() } : m)
    localStorage.setItem(key, JSON.stringify(updated))
    return true
  } catch (e) {
    console.warn('[MistakesStore] Error marking mastered:', e)
    return false
  }
}

/**
 * Marks a mistake as Active / Unmastered
 */
export function unmarkMistakeMastered(mistakeId, exam = 'jee_main') {
  try {
    const key = getMistakesStorageKey(exam)
    const list = getMistakes(exam)
    const updated = list.map(m => m.id === mistakeId ? { ...m, mastered: false, masteredAt: null } : m)
    localStorage.setItem(key, JSON.stringify(updated))
    return true
  } catch (e) {
    console.warn('[MistakesStore] Error unmarking mastered:', e)
    return false
  }
}

/**
 * Removes a mistake permanently from the notebook
 */
export function removeMistake(mistakeId, exam = 'jee_main') {
  try {
    const key = getMistakesStorageKey(exam)
    const list = getMistakes(exam)
    const updated = list.filter(m => m.id !== mistakeId)
    localStorage.setItem(key, JSON.stringify(updated))
    return true
  } catch (e) {
    console.warn('[MistakesStore] Error removing mistake:', e)
    return false
  }
}

/**
 * Clears all mistakes for an exam
 */
export function clearAllMistakes(exam = 'jee_main') {
  try {
    localStorage.removeItem(getMistakesStorageKey(exam))
    return true
  } catch (e) {
    return false
  }
}

/**
 * Calculates aggregated mistake statistics for dashboard / analytics
 */
export function getMistakeStats(exam = 'jee_main') {
  const list = getMistakes(exam)
  const total = list.length
  const mastered = list.filter(m => m.mastered).length
  const needsReview = total - mastered

  // Frequency by chapter
  const chapterCounts = {}
  list.forEach(m => {
    if (!m.mastered && m.chapter) {
      chapterCounts[m.chapter] = (chapterCounts[m.chapter] || 0) + 1
    }
  })

  let topWeakChapter = null
  let maxCount = 0
  Object.entries(chapterCounts).forEach(([ch, count]) => {
    if (count > maxCount) {
      maxCount = count
      topWeakChapter = ch
    }
  })

  // Subject breakdown
  const bySubject = {}
  list.forEach(m => {
    const sub = m.subject || 'Other'
    if (!bySubject[sub]) bySubject[sub] = { total: 0, active: 0, mastered: 0 }
    bySubject[sub].total++
    if (m.mastered) bySubject[sub].mastered++
    else bySubject[sub].active++
  })

  return {
    total,
    mastered,
    needsReview,
    topWeakChapter: topWeakChapter ? `${topWeakChapter} (${maxCount} mistakes)` : 'None yet',
    bySubject
  }
}
