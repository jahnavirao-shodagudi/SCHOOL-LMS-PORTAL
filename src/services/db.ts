import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import type {
  Announcement,
  AppNotification,
  Assignment,
  AttendanceRecord,
  Course,
  Examination,
  ExamResult,
  FeeStructure,
  Lesson,
  Message,
  Payment,
  SchoolClass,
  SchoolEvent,
  Student,
  Subject,
  Submission,
  Teacher,
  TimetableSlot,
  UserProfile,
  UserRole,
} from '@/src/types';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

async function listDocs<T>(
  collectionName: string,
  constraints: QueryConstraint[] = [],
  maxItems = 100,
): Promise<T[]> {
  try {
    const q = query(collection(db, collectionName), ...constraints, limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

async function createDocRecord(
  collectionName: string,
  data: Record<string, unknown>,
  customId?: string,
): Promise<string> {
  const payload = stripUndefined({
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    if (customId) {
      await setDoc(doc(db, collectionName, customId), payload);
      return customId;
    }
    const ref = await addDoc(collection(db, collectionName), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, collectionName);
  }
}

async function updateDocRecord(
  collectionName: string,
  id: string,
  data: Record<string, unknown>,
): Promise<void> {
  const payload = stripUndefined({
    ...data,
    updatedAt: serverTimestamp(),
  });
  try {
    await updateDoc(doc(db, collectionName, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${collectionName}/${id}`);
  }
}

async function deleteDocRecord(collectionName: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${id}`);
  }
}

// Users
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function createUserProfile(
  uid: string,
  data: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  await createDocRecord('users', data as unknown as Record<string, unknown>, uid);
}

export async function updateUserProfile(
  uid: string,
  data: Partial<Pick<UserProfile, 'name' | 'schoolName' | 'board' | 'phone'>>,
): Promise<void> {
  await updateDocRecord('users', uid, data as Record<string, unknown>);
}

export const fetchUsers = () => listDocs<UserProfile>('users');

// Students
export const fetchStudents = (isStaff: boolean, uid?: string, role?: UserRole) => {
  if (isStaff) return listDocs<Student>('students');
  if (role === 'PARENT' && uid) return listDocs<Student>('students', [where('parentUid', '==', uid)]);
  if (uid) return listDocs<Student>('students', [where('ownerUid', '==', uid)]);
  return Promise.resolve([]);
};
export const addStudent = (data: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('students', data as unknown as Record<string, unknown>);
export const updateStudent = (id: string, data: Partial<Student>) =>
  updateDocRecord('students', id, data as Record<string, unknown>);
export const deleteStudent = (id: string) => deleteDocRecord('students', id);

// Teachers
export const fetchTeachers = (isAdmin = true) =>
  isAdmin ? listDocs<Teacher>('teachers') : listDocs<Teacher>('teachers', [where('status', '==', 'ACTIVE')]);
export const fetchActiveTeachers = () => listDocs<Teacher>('teachers', [where('status', '==', 'ACTIVE')]);
export const addTeacher = (data: Omit<Teacher, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('teachers', data as unknown as Record<string, unknown>);
export const updateTeacher = (id: string, data: Partial<Teacher>) =>
  updateDocRecord('teachers', id, data as Record<string, unknown>);
export const deleteTeacher = (id: string) => deleteDocRecord('teachers', id);

// Classes
export const fetchClasses = () => listDocs<SchoolClass>('classes', [where('gradeLevel', '>=', 1)]);
export const addSchoolClass = (data: Omit<SchoolClass, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('classes', data as unknown as Record<string, unknown>);
export const updateSchoolClass = (id: string, data: Partial<SchoolClass>) =>
  updateDocRecord('classes', id, data as Record<string, unknown>);
export const deleteSchoolClass = (id: string) => deleteDocRecord('classes', id);

// Subjects
export const fetchSubjects = () => listDocs<Subject>('subjects', [where('board', 'in', ['CBSE', 'ICSE', 'STATE'])]);
export const addSubject = (data: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('subjects', data as unknown as Record<string, unknown>);
export const updateSubject = (id: string, data: Partial<Subject>) =>
  updateDocRecord('subjects', id, data as Record<string, unknown>);
export const deleteSubject = (id: string) => deleteDocRecord('subjects', id);

// Courses & Lessons
export const fetchCourses = () => listDocs<Course>('courses', [where('totalLessons', '>=', 0)]);
export const addCourse = (data: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('courses', data as unknown as Record<string, unknown>);
export const updateCourse = (id: string, data: Partial<Course>) =>
  updateDocRecord('courses', id, data as Record<string, unknown>);
export const deleteCourse = (id: string) => deleteDocRecord('courses', id);

export const fetchLessons = (courseId?: string) =>
  courseId
    ? listDocs<Lesson>('lessons', [where('courseId', '==', courseId), where('chapterNo', '>=', 1)])
    : listDocs<Lesson>('lessons', [where('chapterNo', '>=', 1)]);
export const addLesson = (data: Omit<Lesson, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('lessons', data as unknown as Record<string, unknown>);
export const updateLesson = (id: string, data: Partial<Lesson>) =>
  updateDocRecord('lessons', id, data as Record<string, unknown>);
export const deleteLesson = (id: string) => deleteDocRecord('lessons', id);

// Assignments & Submissions
export const fetchAssignments = (isStaff: boolean) =>
  isStaff
    ? listDocs<Assignment>('assignments')
    : listDocs<Assignment>('assignments', [where('status', '==', 'PUBLISHED')]);
export const addAssignment = (data: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('assignments', data as unknown as Record<string, unknown>);
export const updateAssignment = (id: string, data: Partial<Assignment>) =>
  updateDocRecord('assignments', id, data as Record<string, unknown>);
export const deleteAssignment = (id: string) => deleteDocRecord('assignments', id);

export const fetchSubmissions = (isStaff: boolean, uid?: string, role?: UserRole) => {
  if (isStaff) return listDocs<Submission>('submissions');
  if (role === 'PARENT' && uid) return listDocs<Submission>('submissions', [where('parentUid', '==', uid)]);
  if (uid) return listDocs<Submission>('submissions', [where('ownerUid', '==', uid)]);
  return Promise.resolve([]);
};
export const addSubmission = (data: Omit<Submission, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('submissions', data as unknown as Record<string, unknown>);
export const updateSubmission = (id: string, data: Partial<Submission>) =>
  updateDocRecord('submissions', id, data as Record<string, unknown>);
export const deleteSubmission = (id: string) => deleteDocRecord('submissions', id);

// Attendance
export const fetchAttendance = (isStaff: boolean, uid?: string, role?: UserRole) => {
  if (isStaff) return listDocs<AttendanceRecord>('attendance', [], 200);
  if (role === 'PARENT' && uid) return listDocs<AttendanceRecord>('attendance', [where('parentUid', '==', uid)], 120);
  if (uid) return listDocs<AttendanceRecord>('attendance', [where('ownerUid', '==', uid)], 120);
  return Promise.resolve([]);
};
export const addAttendance = (data: Omit<AttendanceRecord, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('attendance', data as unknown as Record<string, unknown>);
export const updateAttendance = (id: string, data: Partial<AttendanceRecord>) =>
  updateDocRecord('attendance', id, data as Record<string, unknown>);

// Examinations & Results
export const fetchExaminations = (isStaff: boolean) =>
  isStaff
    ? listDocs<Examination>('examinations')
    : listDocs<Examination>('examinations', [where('published', '==', true)]);
export const addExamination = (data: Omit<Examination, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('examinations', data as unknown as Record<string, unknown>);
export const updateExamination = (id: string, data: Partial<Examination>) =>
  updateDocRecord('examinations', id, data as Record<string, unknown>);
export const deleteExamination = (id: string) => deleteDocRecord('examinations', id);

export const fetchResults = (isStaff: boolean, uid?: string, role?: UserRole) => {
  if (isStaff) return listDocs<ExamResult>('results', [], 200);
  if (role === 'PARENT' && uid)
    return listDocs<ExamResult>('results', [where('published', '==', true), where('parentUid', '==', uid)]);
  if (uid) return listDocs<ExamResult>('results', [where('published', '==', true), where('ownerUid', '==', uid)]);
  return Promise.resolve([]);
};
export const addResult = (data: Omit<ExamResult, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('results', data as unknown as Record<string, unknown>);
export const updateResult = (id: string, data: Partial<ExamResult>) =>
  updateDocRecord('results', id, data as Record<string, unknown>);
export const deleteResult = (id: string) => deleteDocRecord('results', id);

// Fees & Payments
export const fetchFeeStructures = () => listDocs<FeeStructure>('feeStructures', [where('totalAmount', '>=', 0)]);
export const addFeeStructure = (data: Omit<FeeStructure, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('feeStructures', data as unknown as Record<string, unknown>);
export const updateFeeStructure = (id: string, data: Partial<FeeStructure>) =>
  updateDocRecord('feeStructures', id, data as Record<string, unknown>);
export const deleteFeeStructure = (id: string) => deleteDocRecord('feeStructures', id);

export const fetchPayments = (isAdmin: boolean, uid?: string, role?: UserRole) => {
  if (isAdmin) return listDocs<Payment>('payments', [], 150);
  if (role === 'PARENT' && uid) return listDocs<Payment>('payments', [where('parentUid', '==', uid)]);
  if (uid) return listDocs<Payment>('payments', [where('ownerUid', '==', uid)]);
  return Promise.resolve([]);
};
export const addPayment = (data: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('payments', data as unknown as Record<string, unknown>);
export const updatePayment = (id: string, data: Partial<Payment>) =>
  updateDocRecord('payments', id, data as Record<string, unknown>);
export const deletePayment = (id: string) => deleteDocRecord('payments', id);

// Announcements
export const fetchAnnouncements = (isAdmin: boolean, role: UserRole) =>
  isAdmin
    ? listDocs<Announcement>('announcements')
    : listDocs<Announcement>('announcements', [where('audience', 'in', ['ALL', role])]);
export const addAnnouncement = (data: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('announcements', data as unknown as Record<string, unknown>);
export const updateAnnouncement = (id: string, data: Partial<Announcement>) =>
  updateDocRecord('announcements', id, data as Record<string, unknown>);
export const deleteAnnouncement = (id: string) => deleteDocRecord('announcements', id);

// Notifications
export const fetchNotifications = (isAdmin: boolean, uid?: string) => {
  if (isAdmin) return listDocs<AppNotification>('notifications', [], 50);
  if (!uid) return Promise.resolve([]);
  return listDocs<AppNotification>('notifications', [where('recipientId', '==', uid)], 50);
};
export const addNotification = (data: Omit<AppNotification, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('notifications', data as unknown as Record<string, unknown>);
export const markNotificationRead = (id: string) => updateDocRecord('notifications', id, { read: true });
export const deleteNotification = (id: string) => deleteDocRecord('notifications', id);

// Messages
export const fetchMessages = async (isAdmin: boolean, uid?: string): Promise<Message[]> => {
  if (isAdmin) return listDocs<Message>('messages', [], 100);
  if (!uid) return [];
  const [sent, received] = await Promise.all([
    listDocs<Message>('messages', [where('senderId', '==', uid)], 50),
    listDocs<Message>('messages', [where('recipientId', '==', uid)], 50),
  ]);
  const map = new Map<string, Message>();
  for (const m of [...sent, ...received]) map.set(m.id, m);
  return Array.from(map.values());
};
export const addMessage = (data: Omit<Message, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('messages', data as unknown as Record<string, unknown>);
export const markMessageRead = (id: string) => updateDocRecord('messages', id, { read: true });

// Timetable & Events
export const fetchTimetables = () => listDocs<TimetableSlot>('timetables', [where('periodNo', '>=', 1)], 120);
export const addTimetableSlot = (data: Omit<TimetableSlot, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('timetables', data as unknown as Record<string, unknown>);
export const deleteTimetableSlot = (id: string) => deleteDocRecord('timetables', id);

export const fetchEvents = (isAdmin: boolean, role: UserRole) =>
  isAdmin
    ? listDocs<SchoolEvent>('events')
    : listDocs<SchoolEvent>('events', [where('audience', 'in', ['ALL', role])]);
export const addEvent = (data: Omit<SchoolEvent, 'id' | 'createdAt' | 'updatedAt'>) =>
  createDocRecord('events', data as unknown as Record<string, unknown>);
export const deleteEvent = (id: string) => deleteDocRecord('events', id);
