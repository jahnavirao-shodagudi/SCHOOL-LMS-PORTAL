import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
export type BoardType = 'CBSE' | 'ICSE' | 'STATE';
export type FeeStatus = 'PAID' | 'PENDING' | 'PARTIAL';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE';
export type AssignmentStatus = 'PUBLISHED' | 'DRAFT' | 'CLOSED';
export type SubmissionStatus = 'SUBMITTED' | 'GRADED' | 'LATE';
export type ExamType = 'UNIT_TEST' | 'MID_TERM' | 'FINAL' | 'QUIZ';
export type ContentType = 'VIDEO' | 'PDF' | 'NOTES' | 'QUIZ';
export type PaymentMethod = 'UPI' | 'NEFT' | 'CARD' | 'CASH';
export type AudienceType = 'ALL' | 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
export type EventCategory = 'ACADEMIC' | 'SPORTS' | 'CULTURAL' | 'HOLIDAY' | 'PTM';
export type NotificationCategory = 'ASSIGNMENT' | 'EXAM' | 'ATTENDANCE' | 'FEE' | 'MESSAGE' | 'NOTICE';
export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface BaseDoc {
  id: string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface UserProfile extends BaseDoc {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  schoolName?: string;
  board?: BoardType;
  phone?: string;
  active: boolean;
  linkedChildIds?: string[];
  classId?: string;
}

export interface Student extends BaseDoc {
  admissionNo: string;
  name: string;
  email?: string;
  ownerUid?: string;
  parentUid?: string;
  classId: string;
  className: string;
  sectionName: string;
  rollNo: number;
  board: BoardType;
  parentName: string;
  parentPhone?: string;
  parentEmail?: string;
  attendanceRate?: number;
  averageScore?: number;
  feeStatus: FeeStatus;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface Teacher extends BaseDoc {
  employeeId: string;
  name: string;
  email: string;
  ownerUid?: string;
  qualification: string;
  phone?: string;
  subjectNames?: string[];
  classNames?: string[];
  experienceYears?: number;
  status: 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE';
}

export interface SchoolClass extends BaseDoc {
  name: string;
  gradeLevel: number;
  sections?: string[];
  academicYear: string;
  classTeacherName?: string;
  roomNo?: string;
  studentCount?: number;
}

export interface Subject extends BaseDoc {
  code: string;
  name: string;
  department: string;
  board: BoardType;
  teacherName?: string;
  classNames?: string[];
  credits?: number;
}

export interface Course extends BaseDoc {
  title: string;
  subjectName: string;
  className: string;
  teacherId?: string;
  teacherName: string;
  description?: string;
  imageUrl?: string;
  chaptersCount: number;
  totalLessons: number;
  completedLessons: number;
  academicYear?: string;
}

export interface Lesson extends BaseDoc {
  courseId: string;
  chapterNo: number;
  title: string;
  contentType: ContentType;
  durationMins: number;
  resourceUrl?: string;
  summary?: string;
  completed: boolean;
}

export interface Assignment extends BaseDoc {
  title: string;
  description?: string;
  subjectName: string;
  className: string;
  teacherId: string;
  teacherName: string;
  dueDate: string;
  maxMarks: number;
  attachmentName?: string;
  attachmentUrl?: string;
  status: AssignmentStatus;
}

export interface Submission extends BaseDoc {
  assignmentId: string;
  assignmentTitle: string;
  studentId: string;
  ownerUid: string;
  parentUid?: string;
  studentName: string;
  className: string;
  fileName?: string;
  notes?: string;
  status: SubmissionStatus;
  marksObtained?: number;
  maxMarks: number;
  feedback?: string;
  submittedAt?: string;
}

export interface AttendanceRecord extends BaseDoc {
  date: string;
  className: string;
  sectionName: string;
  studentId: string;
  ownerUid?: string;
  parentUid?: string;
  studentName: string;
  status: AttendanceStatus;
  markedBy: string;
  remarks?: string;
}

export interface Examination extends BaseDoc {
  title: string;
  examType: ExamType;
  className: string;
  subjectName: string;
  examDate: string;
  durationMins: number;
  maxMarks: number;
  passingMarks: number;
  published: boolean;
}

export interface ExamResult extends BaseDoc {
  examId: string;
  examTitle: string;
  studentId: string;
  ownerUid?: string;
  parentUid?: string;
  studentName: string;
  className: string;
  subjectName: string;
  marksObtained: number;
  maxMarks: number;
  grade: string;
  remarks?: string;
  published: boolean;
}

export interface FeeStructure extends BaseDoc {
  title: string;
  className: string;
  academicYear: string;
  tuitionFee: number;
  labFee?: number;
  transportFee?: number;
  libraryFee?: number;
  totalAmount: number;
  dueDate: string;
  installment?: string;
}

export interface Payment extends BaseDoc {
  receiptNo: string;
  studentId: string;
  ownerUid?: string;
  parentUid?: string;
  studentName: string;
  className: string;
  feeTitle: string;
  amountPaid: number;
  totalDue: number;
  method: PaymentMethod;
  status: FeeStatus;
  paidAt?: string;
}

export interface Announcement extends BaseDoc {
  title: string;
  body: string;
  audience: AudienceType;
  targetClass?: string;
  authorId: string;
  authorName: string;
  priority: 'NORMAL' | 'HIGH';
  pinned: boolean;
}

export interface AppNotification extends BaseDoc {
  recipientId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  link?: string;
}

export interface Message extends BaseDoc {
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string;
  recipientName: string;
  recipientRole: UserRole;
  subject: string;
  body: string;
  read: boolean;
}

export interface TimetableSlot extends BaseDoc {
  className: string;
  day: DayOfWeek;
  periodNo: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  teacherName: string;
  roomNo?: string;
}

export interface SchoolEvent extends BaseDoc {
  title: string;
  description?: string;
  eventDate: string;
  category: EventCategory;
  location: string;
  audience: AudienceType;
}
