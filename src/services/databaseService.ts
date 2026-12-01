import { supabase } from "../lib/supabase";

export interface Subject {
  $id?: string;
  userId: string;
  name: string;
  color: string;
  createdAt: string;
  order?: number;
  archived?: boolean;
}

export interface Topic {
  $id?: string;
  subjectId: string;
  name: string;
}

export interface Task {
  $id?: string;
  userId: string;
  subjectId: string;
  title: string;
  dueDate: string;
  reminderTime?: string;
  status: "pending" | "completed";
  createdAt: string;
  priority?: "low" | "medium" | "high";
  tags?: string;
  notes?: string;
  archived?: boolean;
  completedAt?: string;
  repeat?: "none" | "daily" | "weekly" | "monthly";
}

export interface Exam {
  $id?: string;
  userId: string;
  subjectId: string;
  examName: string;
  examDate: string;
  notes?: string;
  location?: string;
  reminderTime?: string;
  archived?: boolean;
  createdAt?: string;
}

export interface ProgressLog {
  $id?: string;
  userId: string;
  date: string;
  tasksCompleted: number;
}

export interface PomodoroSession {
  $id?: string;
  userId: string;
  subjectId?: string;
  startTime: string;
  endTime: string;
  duration: number;
  createdAt: string;
}

export interface QuizHistory {
  $id?: string;
  userId: string;
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  questionCount: number;
  questionType: "mcq" | "short" | "mixed";
  quizContent: string;
  createdAt: string;
  attempts?: number;
}

export interface NotesHistory {
  $id?: string;
  userId: string;
  topic: string;
  subject?: string;
  noteType: "short" | "full";
  notesContent: string;
  createdAt: string;
}

export interface RoadmapHistory {
  $id?: string;
  userId: string;
  goal: string;
  subject?: string;
  duration?: string;
  level?: string;
  roadmapType: "quick" | "detailed";
  roadmapContent: string;
  createdAt: string;
}

export interface TutorHistory {
  $id?: string;
  userId: string;
  topic: string;
  subject?: string;
  level?: string;
  explainType: "simple" | "deep" | "doubt";
  tutorContent: string;
  createdAt: string;
}

type DatabaseRow = Record<string, unknown> & { id: string };

function fromRow<T extends { $id?: string }>(row: DatabaseRow): T {
  const { id, ...fields } = row;
  return { ...fields, $id: id } as T;
}

function toRow(data: object): Record<string, unknown> {
  const row = { ...data } as Record<string, unknown>;
  delete row.$id;
  delete row.id;
  return row;
}

async function insert<T extends { $id?: string }>(
  table: string,
  data: object,
): Promise<T> {
  const { data: row, error } = await supabase
    .from(table)
    .insert(toRow(data))
    .select("*")
    .single();
  if (error) throw error;
  return fromRow<T>(row as DatabaseRow);
}

async function update<T extends { $id?: string }>(
  table: string,
  id: string,
  data: object,
): Promise<T> {
  const { data: row, error } = await supabase
    .from(table)
    .update(toRow(data))
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return fromRow<T>(row as DatabaseRow);
}

async function getById<T extends { $id?: string }>(
  table: string,
  id: string,
): Promise<T> {
  const { data: row, error } = await supabase
    .from(table)
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw error;
  return fromRow<T>(row as DatabaseRow);
}

async function remove(table: string, id: string): Promise<void> {
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw error;
}

class DatabaseService {
  async createSubject(subject: Omit<Subject, "$id">): Promise<Subject> {
    return insert<Subject>("subjects", subject);
  }

  async getSubjects(
    userId: string,
    options?: { includeArchived?: boolean },
  ): Promise<Subject[]> {
    let query = supabase
      .from("subjects")
      .select("*")
      .eq("userId", userId)
      .order("order", { ascending: true })
      .order("createdAt", { ascending: false });
    if (!options?.includeArchived) query = query.eq("archived", false);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<Subject>(row as DatabaseRow));
  }

  async updateSubject(subjectId: string, data: Partial<Subject>): Promise<Subject> {
    return update<Subject>("subjects", subjectId, data);
  }

  async deleteSubject(subjectId: string): Promise<void> {
    await remove("subjects", subjectId);
  }

  async createTopic(topic: Omit<Topic, "$id">): Promise<Topic> {
    return insert<Topic>("topics", topic);
  }

  async getTopicsBySubject(subjectId: string): Promise<Topic[]> {
    const { data, error } = await supabase
      .from("topics")
      .select("*")
      .eq("subjectId", subjectId);
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<Topic>(row as DatabaseRow));
  }

  async deleteTopic(topicId: string): Promise<void> {
    await remove("topics", topicId);
  }

  async updateTopic(topicId: string, data: Partial<Topic>): Promise<Topic> {
    return update<Topic>("topics", topicId, data);
  }

  async createTask(task: Omit<Task, "$id">): Promise<Task> {
    return insert<Task>("tasks", task);
  }

  async getTasks(
    userId: string,
    limit = 100,
    options?: { includeArchived?: boolean; sort?: "dueDate" | "createdAt" },
  ): Promise<Task[]> {
    const sortField = options?.sort === "createdAt" ? "createdAt" : "dueDate";
    let query = supabase
      .from("tasks")
      .select("*")
      .eq("userId", userId)
      .order(sortField, { ascending: false })
      .limit(limit);
    if (!options?.includeArchived) query = query.eq("archived", false);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<Task>(row as DatabaseRow));
  }

  async getTasksByDate(userId: string, date: string): Promise<Task[]> {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("userId", userId)
      .eq("dueDate", date)
      .order("createdAt", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<Task>(row as DatabaseRow));
  }

  async updateTask(taskId: string, data: Partial<Task>): Promise<Task> {
    return update<Task>("tasks", taskId, data);
  }

  async deleteTask(taskId: string): Promise<void> {
    await remove("tasks", taskId);
  }

  async createExam(exam: Omit<Exam, "$id">): Promise<Exam> {
    return insert<Exam>("exams", exam);
  }

  async getExams(
    userId: string,
    options?: { includeArchived?: boolean; sort?: "examDate" | "createdAt" },
  ): Promise<Exam[]> {
    const sortField = options?.sort === "createdAt" ? "createdAt" : "examDate";
    let query = supabase
      .from("exams")
      .select("*")
      .eq("userId", userId)
      .order(sortField, { ascending: true });
    if (!options?.includeArchived) query = query.eq("archived", false);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<Exam>(row as DatabaseRow));
  }

  async updateExam(examId: string, data: Partial<Exam>): Promise<Exam> {
    return update<Exam>("exams", examId, data);
  }

  async deleteExam(examId: string): Promise<void> {
    await remove("exams", examId);
  }

  async createProgressLog(log: Omit<ProgressLog, "$id">): Promise<ProgressLog> {
    return insert<ProgressLog>("progressLogs", log);
  }

  async getProgressLogs(userId: string, limit = 30): Promise<ProgressLog[]> {
    const { data, error } = await supabase
      .from("progressLogs")
      .select("*")
      .eq("userId", userId)
      .order("date", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<ProgressLog>(row as DatabaseRow));
  }

  async createPomodoroSession(
    session: Omit<PomodoroSession, "$id">,
  ): Promise<PomodoroSession> {
    return insert<PomodoroSession>("pomodoroSessions", session);
  }

  async getPomodoroSessions(
    userId: string,
    limit = 100,
  ): Promise<PomodoroSession[]> {
    const { data, error } = await supabase
      .from("pomodoroSessions")
      .select("*")
      .eq("userId", userId)
      .order("createdAt", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((row) =>
      fromRow<PomodoroSession>(row as DatabaseRow),
    );
  }

  async updatePomodoroSession(
    sessionId: string,
    data: Partial<PomodoroSession>,
  ): Promise<PomodoroSession> {
    return update<PomodoroSession>("pomodoroSessions", sessionId, data);
  }

  async deletePomodoroSession(sessionId: string): Promise<void> {
    await remove("pomodoroSessions", sessionId);
  }

  async getPomodoroSessionsByDateRange(
    userId: string,
    startDate: string,
    endDate: string,
  ): Promise<PomodoroSession[]> {
    const { data, error } = await supabase
      .from("pomodoroSessions")
      .select("*")
      .eq("userId", userId)
      .gte("createdAt", startDate)
      .lte("createdAt", endDate)
      .order("createdAt", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) =>
      fromRow<PomodoroSession>(row as DatabaseRow),
    );
  }

  async createQuiz(quiz: Omit<QuizHistory, "$id">): Promise<QuizHistory> {
    return insert<QuizHistory>("quizhistory", quiz);
  }

  async getQuizzes(userId: string): Promise<QuizHistory[]> {
    const { data, error } = await supabase
      .from("quizhistory")
      .select("*")
      .eq("userId", userId)
      .order("createdAt", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<QuizHistory>(row as DatabaseRow));
  }

  async getQuizById(quizId: string): Promise<QuizHistory> {
    return getById<QuizHistory>("quizhistory", quizId);
  }

  async updateQuiz(
    quizId: string,
    data: Partial<QuizHistory>,
  ): Promise<QuizHistory> {
    return update<QuizHistory>("quizhistory", quizId, data);
  }

  async deleteQuiz(quizId: string): Promise<void> {
    await remove("quizhistory", quizId);
  }

  async deleteAllUserQuizzes(userId: string): Promise<void> {
    const { error } = await supabase
      .from("quizhistory")
      .delete()
      .eq("userId", userId);
    if (error) throw error;
  }

  async createNote(note: Omit<NotesHistory, "$id">): Promise<NotesHistory> {
    return insert<NotesHistory>("notesHistory", note);
  }

  async getNotes(userId: string): Promise<NotesHistory[]> {
    const { data, error } = await supabase
      .from("notesHistory")
      .select("*")
      .eq("userId", userId)
      .order("createdAt", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<NotesHistory>(row as DatabaseRow));
  }

  async getNoteById(noteId: string): Promise<NotesHistory> {
    return getById<NotesHistory>("notesHistory", noteId);
  }

  async updateNote(
    noteId: string,
    data: Partial<NotesHistory>,
  ): Promise<NotesHistory> {
    return update<NotesHistory>("notesHistory", noteId, data);
  }

  async deleteNote(noteId: string): Promise<void> {
    await remove("notesHistory", noteId);
  }

  async deleteAllUserNotes(userId: string): Promise<void> {
    const { error } = await supabase
      .from("notesHistory")
      .delete()
      .eq("userId", userId);
    if (error) throw error;
  }

  async createRoadmap(
    roadmap: Omit<RoadmapHistory, "$id">,
  ): Promise<RoadmapHistory> {
    return insert<RoadmapHistory>("roadmapHistory", roadmap);
  }

  async getRoadmaps(userId: string): Promise<RoadmapHistory[]> {
    const { data, error } = await supabase
      .from("roadmapHistory")
      .select("*")
      .eq("userId", userId)
      .order("createdAt", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<RoadmapHistory>(row as DatabaseRow));
  }

  async getRoadmapById(roadmapId: string): Promise<RoadmapHistory> {
    return getById<RoadmapHistory>("roadmapHistory", roadmapId);
  }

  async updateRoadmap(
    roadmapId: string,
    data: Partial<RoadmapHistory>,
  ): Promise<RoadmapHistory> {
    return update<RoadmapHistory>("roadmapHistory", roadmapId, data);
  }

  async deleteRoadmap(roadmapId: string): Promise<void> {
    await remove("roadmapHistory", roadmapId);
  }

  async deleteAllUserRoadmaps(userId: string): Promise<void> {
    const { error } = await supabase
      .from("roadmapHistory")
      .delete()
      .eq("userId", userId);
    if (error) throw error;
  }

  async createTutorEntry(
    entry: Omit<TutorHistory, "$id">,
  ): Promise<TutorHistory> {
    return insert<TutorHistory>("tutorHistory", entry);
  }

  async getTutorEntries(userId: string): Promise<TutorHistory[]> {
    const { data, error } = await supabase
      .from("tutorHistory")
      .select("*")
      .eq("userId", userId)
      .order("createdAt", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row) => fromRow<TutorHistory>(row as DatabaseRow));
  }

  async getTutorEntryById(entryId: string): Promise<TutorHistory> {
    return getById<TutorHistory>("tutorHistory", entryId);
  }

  async updateTutorEntry(
    entryId: string,
    data: Partial<TutorHistory>,
  ): Promise<TutorHistory> {
    return update<TutorHistory>("tutorHistory", entryId, data);
  }

  async deleteTutorEntry(entryId: string): Promise<void> {
    await remove("tutorHistory", entryId);
  }

  async deleteAllUserTutorEntries(userId: string): Promise<void> {
    const { error } = await supabase
      .from("tutorHistory")
      .delete()
      .eq("userId", userId);
    if (error) throw error;
  }
}

export default new DatabaseService();
