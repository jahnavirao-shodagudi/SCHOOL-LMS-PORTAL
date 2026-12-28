import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { todayISO } from '@/src/utils/format';

export const COURSE_IMAGES = {
  math: '/src/assets/images/course_mathematics_1798432126547.jpg',
  science: '/src/assets/images/course_science_1798432127561.jpg',
  literature: '/src/assets/images/course_literature_1798432126921.jpg',
  cs: '/src/assets/images/course_computer_science_1798432127180.jpg',
};

/**
 * Seeds a realistic, cohesive Indian CBSE/ICSE school dataset in Firestore.
 * Triggered explicitly by an authenticated Admin (never automatically on mount).
 */
export async function seedSchoolDemoData(adminUid: string, adminName: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    const dependentBatch = writeBatch(db);
    const ts = { createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
    const today = todayISO();

    // Classes (4)
    const classes = [
      { id: 'cls_8', name: 'Class 8', gradeLevel: 8, sections: ['A', 'B'], academicYear: '2026-27', classTeacherName: 'Dr. Kavita Menon', roomNo: 'B-201', studentCount: 38 },
      { id: 'cls_9', name: 'Class 9', gradeLevel: 9, sections: ['A', 'B'], academicYear: '2026-27', classTeacherName: 'Rajeshwari Nair', roomNo: 'B-304', studentCount: 41 },
      { id: 'cls_10', name: 'Class 10', gradeLevel: 10, sections: ['A', 'B'], academicYear: '2026-27', classTeacherName: 'Prof. Arvind Iyer', roomNo: 'A-102', studentCount: 44 },
      { id: 'cls_12', name: 'Class 12 Science', gradeLevel: 12, sections: ['A'], academicYear: '2026-27', classTeacherName: 'Siddharth Kulkarni', roomNo: 'C-401', studentCount: 36 },
    ];
    for (const c of classes) {
      const { id, ...rest } = c;
      batch.set(doc(db, 'classes', id), { ...rest, ...ts });
    }

    // Teachers (4)
    const teachers = [
      { id: 'tch_1', employeeId: 'EMP-101', name: 'Prof. Arvind Iyer', email: 'arvind.iyer@eduvanta.edu.in', qualification: 'M.Sc. Mathematics, B.Ed.', phone: '+91 98450 22104', subjectNames: ['Mathematics'], classNames: ['Class 10', 'Class 12 Science'], experienceYears: 14, status: 'ACTIVE' },
      { id: 'tch_2', employeeId: 'EMP-104', name: 'Dr. Kavita Menon', email: 'kavita.menon@eduvanta.edu.in', qualification: 'Ph.D. Physics', phone: '+91 98450 33109', subjectNames: ['Physics', 'Science'], classNames: ['Class 8', 'Class 10', 'Class 12 Science'], experienceYears: 11, status: 'ACTIVE' },
      { id: 'tch_3', employeeId: 'EMP-108', name: 'Rajeshwari Nair', email: 'rajeshwari.nair@eduvanta.edu.in', qualification: 'M.A. English Literature, B.Ed.', phone: '+91 98450 44210', subjectNames: ['English Literature'], classNames: ['Class 8', 'Class 9', 'Class 10'], experienceYears: 9, status: 'ACTIVE' },
      { id: 'tch_4', employeeId: 'EMP-112', name: 'Siddharth Kulkarni', email: 'siddharth.k@eduvanta.edu.in', qualification: 'M.Tech. Computer Science', phone: '+91 98450 55981', subjectNames: ['Computer Science'], classNames: ['Class 10', 'Class 12 Science'], experienceYears: 8, status: 'ACTIVE' },
    ];
    for (const t of teachers) {
      const { id, ...rest } = t;
      batch.set(doc(db, 'teachers', id), { ...rest, ...ts });
    }

    // Students (8 realistic Indian demo records)
    const students = [
      { id: 'stu_1', admissionNo: 'EDV-2026-001', name: 'Aarav Sharma', email: 'aarav.sharma@student.eduvanta.edu.in', ownerUid: adminUid, parentUid: adminUid, classId: 'cls_10', className: 'Class 10', sectionName: 'A', rollNo: 1, board: 'CBSE', parentName: 'Vikram Sharma', parentPhone: '+91 98201 11201', parentEmail: 'vikram.sharma@example.in', attendanceRate: 96, averageScore: 92, feeStatus: 'PAID', status: 'ACTIVE' },
      { id: 'stu_2', admissionNo: 'EDV-2026-002', name: 'Ananya Iyer', email: 'ananya.iyer@student.eduvanta.edu.in', classId: 'cls_10', className: 'Class 10', sectionName: 'A', rollNo: 2, board: 'CBSE', parentName: 'Suresh Iyer', parentPhone: '+91 98201 11202', parentEmail: 'suresh.iyer@example.in', attendanceRate: 98, averageScore: 95, feeStatus: 'PAID', status: 'ACTIVE' },
      { id: 'stu_3', admissionNo: 'EDV-2026-003', name: 'Rohan Deshmukh', email: 'rohan.d@student.eduvanta.edu.in', classId: 'cls_10', className: 'Class 10', sectionName: 'A', rollNo: 3, board: 'CBSE', parentName: 'Mahesh Deshmukh', parentPhone: '+91 98201 11203', parentEmail: 'mahesh.d@example.in', attendanceRate: 84, averageScore: 76, feeStatus: 'PENDING', status: 'ACTIVE' },
      { id: 'stu_4', admissionNo: 'EDV-2026-004', name: 'Diya Nair', email: 'diya.nair@student.eduvanta.edu.in', classId: 'cls_10', className: 'Class 10', sectionName: 'B', rollNo: 4, board: 'ICSE', parentName: 'Pradeep Nair', parentPhone: '+91 98201 11204', parentEmail: 'pradeep.nair@example.in', attendanceRate: 93, averageScore: 88, feeStatus: 'PAID', status: 'ACTIVE' },
      { id: 'stu_5', admissionNo: 'EDV-2026-005', name: 'Kabir Malhotra', email: 'kabir.m@student.eduvanta.edu.in', classId: 'cls_9', className: 'Class 9', sectionName: 'A', rollNo: 1, board: 'CBSE', parentName: 'Deepak Malhotra', parentPhone: '+91 98201 11205', parentEmail: 'deepak.m@example.in', attendanceRate: 89, averageScore: 81, feeStatus: 'PARTIAL', status: 'ACTIVE' },
      { id: 'stu_6', admissionNo: 'EDV-2026-006', name: 'Meera Patel', email: 'meera.patel@student.eduvanta.edu.in', classId: 'cls_12', className: 'Class 12 Science', sectionName: 'A', rollNo: 1, board: 'CBSE', parentName: 'Ramesh Patel', parentPhone: '+91 98201 11206', parentEmail: 'ramesh.patel@example.in', attendanceRate: 95, averageScore: 91, feeStatus: 'PAID', status: 'ACTIVE' },
      { id: 'stu_7', admissionNo: 'EDV-2026-007', name: 'Vihaan Reddy', email: 'vihaan.reddy@student.eduvanta.edu.in', classId: 'cls_8', className: 'Class 8', sectionName: 'A', rollNo: 2, board: 'STATE', parentName: 'Srinivas Reddy', parentPhone: '+91 98201 11207', parentEmail: 'srinivas.r@example.in', attendanceRate: 91, averageScore: 84, feeStatus: 'PAID', status: 'ACTIVE' },
      { id: 'stu_8', admissionNo: 'EDV-2026-008', name: 'Ishita Banerjee', email: 'ishita.b@student.eduvanta.edu.in', classId: 'cls_12', className: 'Class 12 Science', sectionName: 'A', rollNo: 2, board: 'ICSE', parentName: 'Subir Banerjee', parentPhone: '+91 98201 11208', parentEmail: 'subir.b@example.in', attendanceRate: 79, averageScore: 68, feeStatus: 'PENDING', status: 'ACTIVE' },
    ];
    for (const s of students) {
      const { id, ...rest } = s;
      batch.set(doc(db, 'students', id), { ...rest, ...ts });
    }

    // Subjects (4)
    const subjects = [
      { id: 'sub_math', code: 'MTH-101', name: 'Mathematics', department: 'Sciences & Quantitative', board: 'CBSE', teacherName: 'Prof. Arvind Iyer', classNames: ['Class 10', 'Class 12 Science'], credits: 5 },
      { id: 'sub_sci', code: 'PHY-204', name: 'Physics & Lab', department: 'Sciences & Quantitative', board: 'CBSE', teacherName: 'Dr. Kavita Menon', classNames: ['Class 10', 'Class 12 Science'], credits: 5 },
      { id: 'sub_eng', code: 'ENG-112', name: 'English Literature', department: 'Humanities', board: 'ICSE', teacherName: 'Rajeshwari Nair', classNames: ['Class 8', 'Class 9', 'Class 10'], credits: 4 },
      { id: 'sub_cs', code: 'CSC-301', name: 'Computer Science', department: 'Technology', board: 'CBSE', teacherName: 'Siddharth Kulkarni', classNames: ['Class 10', 'Class 12 Science'], credits: 4 },
    ];
    for (const sub of subjects) {
      const { id, ...rest } = sub;
      batch.set(doc(db, 'subjects', id), { ...rest, ...ts });
    }

    // Courses (4 with our generated high-fidelity images)
    const courses = [
      { id: 'crs_math', title: 'Foundations of Algebra & Trigonometry', subjectName: 'Mathematics', className: 'Class 10', teacherId: adminUid, teacherName: 'Prof. Arvind Iyer', description: 'Quadratic equations, trigonometric identities, coordinate geometry, and board problem sets.', imageUrl: COURSE_IMAGES.math, chaptersCount: 6, totalLessons: 4, completedLessons: 3, academicYear: '2026-27' },
      { id: 'crs_sci', title: 'Optics, Electricity & Chemical Reactions', subjectName: 'Physics & Lab', className: 'Class 10', teacherId: adminUid, teacherName: 'Dr. Kavita Menon', description: 'Refraction through prisms, Ohm’s law lab workbooks, magnetic effects, and stoichiometry.', imageUrl: COURSE_IMAGES.science, chaptersCount: 5, totalLessons: 3, completedLessons: 2, academicYear: '2026-27' },
      { id: 'crs_eng', title: 'Modern Prose & Analytical Writing', subjectName: 'English Literature', className: 'Class 10', teacherId: adminUid, teacherName: 'Rajeshwari Nair', description: 'Critical appreciation of contemporary Indian and global essays, poetry analysis, and grammar.', imageUrl: COURSE_IMAGES.literature, chaptersCount: 4, totalLessons: 2, completedLessons: 1, academicYear: '2026-27' },
      { id: 'crs_cs', title: 'Python Programming & Data Logic', subjectName: 'Computer Science', className: 'Class 10', teacherId: adminUid, teacherName: 'Siddharth Kulkarni', description: 'Functions, file handling, relational SQL basics, and algorithmic problem solving.', imageUrl: COURSE_IMAGES.cs, chaptersCount: 5, totalLessons: 2, completedLessons: 1, academicYear: '2026-27' },
    ];
    for (const crs of courses) {
      const { id, ...rest } = crs;
      batch.set(doc(db, 'courses', id), { ...rest, ...ts });
    }

    // Lessons (8)
    const lessons = [
      { id: 'lsn_1', courseId: 'crs_math', chapterNo: 1, title: 'Quadratic Equations & Factorisation', contentType: 'VIDEO', durationMins: 32, summary: 'Solving standard quadratic forms using discriminant method and real-world word problems.', completed: true },
      { id: 'lsn_2', courseId: 'crs_math', chapterNo: 2, title: 'Trigonometric Ratios & Identities', contentType: 'PDF', durationMins: 25, summary: 'Comprehensive reference sheet covering standard angles and proof strategies.', completed: true },
      { id: 'lsn_3', courseId: 'crs_math', chapterNo: 3, title: 'Heights & Distances Practice Set', contentType: 'QUIZ', durationMins: 20, summary: 'Angle of elevation and depression problems patterned on CBSE board exams.', completed: true },
      { id: 'lsn_4', courseId: 'crs_math', chapterNo: 4, title: 'Coordinate Geometry Section Formula', contentType: 'NOTES', durationMins: 18, summary: 'Distance formula, midpoint theorem, and area of triangles on the Cartesian plane.', completed: false },
      { id: 'lsn_5', courseId: 'crs_sci', chapterNo: 1, title: 'Refraction of Light Through Glass Prism', contentType: 'VIDEO', durationMins: 28, summary: 'Dispersion spectrum, Snell’s law derivation, and lab apparatus walkthrough.', completed: true },
      { id: 'lsn_6', courseId: 'crs_sci', chapterNo: 2, title: 'Ohm’s Law & Circuit Resistance', contentType: 'PDF', durationMins: 22, summary: 'Series and parallel resistor combinations with solved numerical worksheets.', completed: true },
      { id: 'lsn_7', courseId: 'crs_eng', chapterNo: 1, title: 'Essay Structure & Persuasive Rhetoric', contentType: 'NOTES', durationMins: 24, summary: 'Crafting compelling introductions, textual citations, and formal letter formats.', completed: true },
      { id: 'lsn_8', courseId: 'crs_cs', chapterNo: 1, title: 'Python Lists, Dictionaries & Loops', contentType: 'VIDEO', durationMins: 35, summary: 'Hands-on coding exercises covering comprehensions and structured data iteration.', completed: true },
    ];
    for (const l of lessons) {
      const { id, ...rest } = l;
      dependentBatch.set(doc(db, 'lessons', id), { ...rest, ...ts });
    }

    // Assignments (4)
    const assignments = [
      { id: 'asg_1', title: 'Trigonometric Identities Problem Set 4.2', description: 'Complete questions 1–12 showing step-by-step proofs. Upload scanned PDF or clear images.', subjectName: 'Mathematics', className: 'Class 10', teacherId: adminUid, teacherName: 'Prof. Arvind Iyer', dueDate: '2026-12-30', maxMarks: 25, attachmentName: 'Trig_Worksheet_4_2.pdf', status: 'PUBLISHED' },
      { id: 'asg_2', title: 'Prism Refraction Lab Observation Report', description: 'Plot angle of incidence vs angle of deviation graph and state the refractive index calculated.', subjectName: 'Physics & Lab', className: 'Class 10', teacherId: adminUid, teacherName: 'Dr. Kavita Menon', dueDate: '2027-01-04', maxMarks: 20, attachmentName: 'Optics_Lab_Rubric.pdf', status: 'PUBLISHED' },
      { id: 'asg_3', title: 'Analytical Essay: Voices of Modern India', description: 'Write an 800-word analytical response citing two poems from Unit 3.', subjectName: 'English Literature', className: 'Class 10', teacherId: adminUid, teacherName: 'Rajeshwari Nair', dueDate: '2027-01-07', maxMarks: 30, status: 'PUBLISHED' },
      { id: 'asg_4', title: 'Student Gradebook CLI in Python', description: 'Implement a CSV-backed Python menu script supporting average and grade computation.', subjectName: 'Computer Science', className: 'Class 10', teacherId: adminUid, teacherName: 'Siddharth Kulkarni', dueDate: '2027-01-10', maxMarks: 40, attachmentName: 'Python_Project_Spec.pdf', status: 'PUBLISHED' },
    ];
    for (const a of assignments) {
      const { id, ...rest } = a;
      batch.set(doc(db, 'assignments', id), { ...rest, ...ts });
    }

    // Submissions (2)
    const submissions = [
      { id: 'sub_1', assignmentId: 'asg_1', assignmentTitle: 'Trigonometric Identities Problem Set 4.2', studentId: 'stu_1', ownerUid: adminUid, parentUid: adminUid, studentName: 'Aarav Sharma', className: 'Class 10', fileName: 'Aarav_Trig_Solutions.pdf', notes: 'Completed all 12 identity proofs.', status: 'GRADED', marksObtained: 23, maxMarks: 25, feedback: 'Clean derivations. Double-check sign simplification in Question 9.', submittedAt: '2026-12-26' },
      { id: 'sub_2', assignmentId: 'asg_2', assignmentTitle: 'Prism Refraction Lab Observation Report', studentId: 'stu_2', ownerUid: adminUid, studentName: 'Ananya Iyer', className: 'Class 10', fileName: 'Ananya_Optics_Lab.pdf', notes: 'Includes plotted deviation curve.', status: 'SUBMITTED', maxMarks: 20, submittedAt: '2026-12-27' },
    ];
    for (const sub of submissions) {
      const { id, ...rest } = sub;
      batch.set(doc(db, 'submissions', id), { ...rest, ...ts });
    }

    // Attendance (6 records for today)
    const attEntries = [
      { id: 'att_1', date: today, className: 'Class 10', sectionName: 'A', studentId: 'stu_1', ownerUid: adminUid, parentUid: adminUid, studentName: 'Aarav Sharma', status: 'PRESENT', markedBy: adminName },
      { id: 'att_2', date: today, className: 'Class 10', sectionName: 'A', studentId: 'stu_2', studentName: 'Ananya Iyer', status: 'PRESENT', markedBy: adminName },
      { id: 'att_3', date: today, className: 'Class 10', sectionName: 'A', studentId: 'stu_3', studentName: 'Rohan Deshmukh', status: 'ABSENT', markedBy: adminName, remarks: 'Informed via parent note' },
      { id: 'att_4', date: today, className: 'Class 10', sectionName: 'B', studentId: 'stu_4', studentName: 'Diya Nair', status: 'PRESENT', markedBy: adminName },
      { id: 'att_5', date: today, className: 'Class 9', sectionName: 'A', studentId: 'stu_5', studentName: 'Kabir Malhotra', status: 'LATE', markedBy: adminName, remarks: 'Arrived 10 mins late' },
      { id: 'att_6', date: today, className: 'Class 12 Science', sectionName: 'A', studentId: 'stu_6', studentName: 'Meera Patel', status: 'PRESENT', markedBy: adminName },
    ];
    for (const a of attEntries) {
      const { id, ...rest } = a;
      batch.set(doc(db, 'attendance', id), { ...rest, ...ts });
    }

    // Examinations (4)
    const exams = [
      { id: 'exm_1', title: 'Term II Mid-Term Mathematics', examType: 'MID_TERM', className: 'Class 10', subjectName: 'Mathematics', examDate: '2027-01-18', durationMins: 180, maxMarks: 100, passingMarks: 33, published: true },
      { id: 'exm_2', title: 'Optics Unit Assessment', examType: 'UNIT_TEST', className: 'Class 10', subjectName: 'Physics & Lab', examDate: '2026-12-12', durationMins: 60, maxMarks: 50, passingMarks: 17, published: true },
      { id: 'exm_3', title: 'English Literature Term I', examType: 'MID_TERM', className: 'Class 10', subjectName: 'English Literature', examDate: '2026-11-22', durationMins: 180, maxMarks: 100, passingMarks: 33, published: true },
      { id: 'exm_4', title: 'Python Logic Quick Quiz', examType: 'QUIZ', className: 'Class 10', subjectName: 'Computer Science', examDate: '2027-01-09', durationMins: 30, maxMarks: 25, passingMarks: 9, published: true },
    ];
    for (const e of exams) {
      const { id, ...rest } = e;
      batch.set(doc(db, 'examinations', id), { ...rest, ...ts });
    }

    // Results (4)
    const results = [
      { id: 'res_1', examId: 'exm_2', examTitle: 'Optics Unit Assessment', studentId: 'stu_1', ownerUid: adminUid, parentUid: adminUid, studentName: 'Aarav Sharma', className: 'Class 10', subjectName: 'Physics & Lab', marksObtained: 46, maxMarks: 50, grade: 'A1', remarks: 'Outstanding ray diagram accuracy.', published: true },
      { id: 'res_2', examId: 'exm_3', examTitle: 'English Literature Term I', studentId: 'stu_1', ownerUid: adminUid, parentUid: adminUid, studentName: 'Aarav Sharma', className: 'Class 10', subjectName: 'English Literature', marksObtained: 89, maxMarks: 100, grade: 'A2', remarks: 'Strong analytical voice and structure.', published: true },
      { id: 'res_3', examId: 'exm_2', examTitle: 'Optics Unit Assessment', studentId: 'stu_2', studentName: 'Ananya Iyer', className: 'Class 10', subjectName: 'Physics & Lab', marksObtained: 48, maxMarks: 50, grade: 'A1', remarks: 'Exemplary numerical work.', published: true },
      { id: 'res_4', examId: 'exm_2', examTitle: 'Optics Unit Assessment', studentId: 'stu_3', studentName: 'Rohan Deshmukh', className: 'Class 10', subjectName: 'Physics & Lab', marksObtained: 34, maxMarks: 50, grade: 'C1', remarks: 'Recommended for extra revision session.', published: true },
    ];
    for (const r of results) {
      const { id, ...rest } = r;
      batch.set(doc(db, 'results', id), { ...rest, ...ts });
    }

    // Fee Structures (3 in INR)
    const feeStructures = [
      { id: 'fee_8', title: 'Class 8 Annual Term II', className: 'Class 8', academicYear: '2026-27', tuitionFee: 24000, labFee: 3500, transportFee: 6000, libraryFee: 1500, totalAmount: 35000, dueDate: '2027-01-15', installment: 'Term II' },
      { id: 'fee_10', title: 'Class 10 Board Prep Term II', className: 'Class 10', academicYear: '2026-27', tuitionFee: 28000, labFee: 4500, transportFee: 6500, libraryFee: 2000, totalAmount: 41000, dueDate: '2027-01-15', installment: 'Term II' },
      { id: 'fee_12', title: 'Class 12 Science Term II', className: 'Class 12 Science', academicYear: '2026-27', tuitionFee: 34000, labFee: 6000, transportFee: 6500, libraryFee: 2500, totalAmount: 49000, dueDate: '2027-01-20', installment: 'Term II' },
    ];
    for (const f of feeStructures) {
      const { id, ...rest } = f;
      batch.set(doc(db, 'feeStructures', id), { ...rest, ...ts });
    }

    // Payments (5 in INR)
    const payments = [
      { id: 'pay_1', receiptNo: 'RCPT-2026-401', studentId: 'stu_1', ownerUid: adminUid, parentUid: adminUid, studentName: 'Aarav Sharma', className: 'Class 10', feeTitle: 'Class 10 Board Prep Term II', amountPaid: 41000, totalDue: 41000, method: 'UPI', status: 'PAID', paidAt: '2026-12-10' },
      { id: 'pay_2', receiptNo: 'RCPT-2026-402', studentId: 'stu_2', studentName: 'Ananya Iyer', className: 'Class 10', feeTitle: 'Class 10 Board Prep Term II', amountPaid: 41000, totalDue: 41000, method: 'NEFT', status: 'PAID', paidAt: '2026-12-12' },
      { id: 'pay_3', receiptNo: 'RCPT-2026-403', studentId: 'stu_3', studentName: 'Rohan Deshmukh', className: 'Class 10', feeTitle: 'Class 10 Board Prep Term II', amountPaid: 0, totalDue: 41000, method: 'UPI', status: 'PENDING' },
      { id: 'pay_4', receiptNo: 'RCPT-2026-404', studentId: 'stu_5', studentName: 'Kabir Malhotra', className: 'Class 9', feeTitle: 'Class 9 Term II', amountPaid: 20000, totalDue: 38000, method: 'CARD', status: 'PARTIAL', paidAt: '2026-12-18' },
      { id: 'pay_5', receiptNo: 'RCPT-2026-405', studentId: 'stu_6', studentName: 'Meera Patel', className: 'Class 12 Science', feeTitle: 'Class 12 Science Term II', amountPaid: 49000, totalDue: 49000, method: 'NEFT', status: 'PAID', paidAt: '2026-12-20' },
    ];
    for (const p of payments) {
      const { id, ...rest } = p;
      batch.set(doc(db, 'payments', id), { ...rest, ...ts });
    }

    // Announcements (3)
    const announcements = [
      { id: 'ann_1', title: 'Term II Parent-Teacher Meeting Scheduled', body: 'PTM for Classes 8 through 12 will be conducted on Saturday, 16 January 2027 from 9:00 AM to 1:00 PM in the Main Atrium.', audience: 'ALL', authorId: adminUid, authorName: adminName, priority: 'HIGH', pinned: true },
      { id: 'ann_2', title: 'CBSE Pre-Board Practical Timetable Released', body: 'Physics, Chemistry, and Computer Science practical slots are now published under Examinations.', audience: 'ALL', targetClass: 'Class 10', authorId: adminUid, authorName: adminName, priority: 'NORMAL', pinned: false },
      { id: 'ann_3', title: 'Annual Science & Robotics Exhibition', body: 'Students interested in submitting prototypes may register with Dr. Kavita Menon before 10 January 2027.', audience: 'ALL', authorId: adminUid, authorName: adminName, priority: 'NORMAL', pinned: false },
    ];
    for (const a of announcements) {
      const { id, ...rest } = a;
      batch.set(doc(db, 'announcements', id), { ...rest, ...ts });
    }

    // Events (4)
    const events = [
      { id: 'evt_1', title: 'Term II Parent-Teacher Meet', description: 'Individual academic review sessions with class teachers.', eventDate: '2027-01-16', category: 'PTM', location: 'Main Library Atrium', audience: 'ALL' },
      { id: 'evt_2', title: 'Inter-House Athletics Meet', description: 'Track and field qualifiers for Junior and Senior houses.', eventDate: '2027-01-23', category: 'SPORTS', location: 'Campus Sports Complex', audience: 'ALL' },
      { id: 'evt_3', title: 'Republic Day Celebration', description: 'Flag hoisting ceremony and cultural ensemble performance.', eventDate: '2027-01-26', category: 'HOLIDAY', location: 'Central Courtyard', audience: 'ALL' },
      { id: 'evt_4', title: 'Annual Science Symposium', description: 'Student physics, chemistry, and AI prototype showcase.', eventDate: '2027-02-05', category: 'ACADEMIC', location: 'Auditorium Block B', audience: 'ALL' },
    ];
    for (const ev of events) {
      const { id, ...rest } = ev;
      batch.set(doc(db, 'events', id), { ...rest, ...ts });
    }

    // Timetable slots (8 sample periods for Class 10)
    const slots = [
      { id: 'tt_1', className: 'Class 10', day: 'Mon', periodNo: 1, startTime: '08:30', endTime: '09:15', subjectName: 'Mathematics', teacherName: 'Prof. Arvind Iyer', roomNo: 'A-102' },
      { id: 'tt_2', className: 'Class 10', day: 'Mon', periodNo: 2, startTime: '09:15', endTime: '10:00', subjectName: 'Physics & Lab', teacherName: 'Dr. Kavita Menon', roomNo: 'Lab-2' },
      { id: 'tt_3', className: 'Class 10', day: 'Mon', periodNo: 3, startTime: '10:15', endTime: '11:00', subjectName: 'English Literature', teacherName: 'Rajeshwari Nair', roomNo: 'A-102' },
      { id: 'tt_4', className: 'Class 10', day: 'Tue', periodNo: 1, startTime: '08:30', endTime: '09:15', subjectName: 'Computer Science', teacherName: 'Siddharth Kulkarni', roomNo: 'CS-Lab' },
      { id: 'tt_5', className: 'Class 10', day: 'Wed', periodNo: 2, startTime: '09:15', endTime: '10:00', subjectName: 'Mathematics', teacherName: 'Prof. Arvind Iyer', roomNo: 'A-102' },
      { id: 'tt_6', className: 'Class 10', day: 'Thu', periodNo: 1, startTime: '08:30', endTime: '09:15', subjectName: 'Physics & Lab', teacherName: 'Dr. Kavita Menon', roomNo: 'Lab-2' },
      { id: 'tt_7', className: 'Class 10', day: 'Fri', periodNo: 2, startTime: '09:15', endTime: '10:00', subjectName: 'English Literature', teacherName: 'Rajeshwari Nair', roomNo: 'A-102' },
      { id: 'tt_8', className: 'Class 10', day: 'Sat', periodNo: 1, startTime: '09:00', endTime: '10:00', subjectName: 'Computer Science', teacherName: 'Siddharth Kulkarni', roomNo: 'CS-Lab' },
    ];
    for (const s of slots) {
      const { id, ...rest } = s;
      batch.set(doc(db, 'timetables', id), { ...rest, ...ts });
    }

    // Notifications (2)
    batch.set(doc(db, 'notifications', 'ntf_1'), {
      recipientId: adminUid,
      title: 'School workspace initialized',
      message: 'Sample CBSE/ICSE classes, students, faculty, courses, and INR fee records are ready.',
      category: 'NOTICE',
      read: false,
      link: '/dashboard',
      ...ts,
    });
    batch.set(doc(db, 'notifications', 'ntf_2'), {
      recipientId: adminUid,
      title: 'Term II Fee Reminder',
      message: '2 students have pending Term II fee installments due 15 January 2027.',
      category: 'FEE',
      read: false,
      link: '/fees',
      ...ts,
    });

    // Message (1)
    batch.set(doc(db, 'messages', 'msg_1'), {
      senderId: adminUid,
      senderName: 'Prof. Arvind Iyer',
      senderRole: 'TEACHER',
      recipientId: adminUid,
      recipientName: adminName,
      recipientRole: 'ADMIN',
      subject: 'Class 10 Pre-Board Revision Schedule',
      body: 'Extra morning doubt-clearing sessions for Trigonometry and Coordinate Geometry begin next Monday at 8:00 AM in Room A-102.',
      read: false,
      ...ts,
    });

    await batch.commit();
    await dependentBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedSchoolDemoData');
  }
}
