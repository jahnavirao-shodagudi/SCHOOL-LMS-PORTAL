import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Circle, ExternalLink, FileText, PlayCircle, Plus, Search } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  Button,
  EmptyState,
  Field,
  inputClassName,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Toast,
} from '@/src/components/common/UI';
import { addCourse, addLesson, fetchCourses, fetchLessons, updateCourse, updateLesson } from '@/src/services/db';
import { COURSE_IMAGES } from '@/src/services/seed';
import { safeUrl } from '@/src/utils/format';
import type { ContentType, Course, Lesson } from '@/src/types';

export function CoursesPage() {
  const { user, profile, activeRole } = useAuth();
  const isStaff = activeRole === 'ADMIN' || activeRole === 'TEACHER';
  const [searchParams] = useSearchParams();

  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [courseModal, setCourseModal] = useState(false);
  const [lessonModal, setLessonModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [courseForm, setCourseForm] = useState({
    title: '',
    subjectName: 'Mathematics',
    className: 'Class 10',
    description: '',
    imageUrl: COURSE_IMAGES.math,
    chaptersCount: 5,
  });

  const [lessonForm, setLessonForm] = useState({
    chapterNo: 1,
    title: '',
    contentType: 'VIDEO' as ContentType,
    durationMins: 25,
    resourceUrl: '',
    summary: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, l] = await Promise.all([fetchCourses(), fetchLessons()]);
      setCourses(c);
      setLessons(l);
      setSelectedCourse((prev) => (prev ? c.find((x) => x.id === prev.id) || c[0] || null : c[0] || null));
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to load courses.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subjectName.toLowerCase().includes(q) ||
        c.className.toLowerCase().includes(q),
    );
  }, [courses, search]);

  const courseLessons = useMemo(() => {
    if (!selectedCourse) return [];
    return lessons
      .filter((l) => l.courseId === selectedCourse.id)
      .sort((a, b) => a.chapterNo - b.chapterNo);
  }, [lessons, selectedCourse]);

  const handleToggleLesson = async (lesson: Lesson) => {
    if (!selectedCourse) return;
    const nextCompleted = !lesson.completed;
    try {
      await updateLesson(lesson.id, { completed: nextCompleted });
      const updatedLessons = lessons.map((l) => (l.id === lesson.id ? { ...l, completed: nextCompleted } : l));
      setLessons(updatedLessons);
      const completedCount = updatedLessons.filter((l) => l.courseId === selectedCourse.id && l.completed).length;
      const totalCount = updatedLessons.filter((l) => l.courseId === selectedCourse.id).length;
      await updateCourse(selectedCourse.id, { completedLessons: completedCount, totalLessons: totalCount });
      setCourses((prev) =>
        prev.map((c) =>
          c.id === selectedCourse.id ? { ...c, completedLessons: completedCount, totalLessons: totalCount } : c,
        ),
      );
      setSelectedCourse((prev) =>
        prev ? { ...prev, completedLessons: completedCount, totalLessons: totalCount } : null,
      );
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Could not update progress.', type: 'error' });
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addCourse({
        title: courseForm.title.trim(),
        subjectName: courseForm.subjectName.trim(),
        className: courseForm.className.trim(),
        teacherId: user?.uid,
        teacherName: profile?.name || user?.displayName || 'Faculty',
        description: courseForm.description.trim() || undefined,
        imageUrl: courseForm.imageUrl,
        chaptersCount: Number(courseForm.chaptersCount),
        totalLessons: 0,
        completedLessons: 0,
        academicYear: '2026-27',
      });
      setCourseModal(false);
      setCourseForm({ ...courseForm, title: '', description: '' });
      setToast({ msg: 'Course published.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Could not create course.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    setSaving(true);
    try {
      await addLesson({
        courseId: selectedCourse.id,
        chapterNo: Number(lessonForm.chapterNo),
        title: lessonForm.title.trim(),
        contentType: lessonForm.contentType,
        durationMins: Number(lessonForm.durationMins),
        resourceUrl: safeUrl(lessonForm.resourceUrl) || undefined,
        summary: lessonForm.summary.trim() || undefined,
        completed: false,
      });
      await updateCourse(selectedCourse.id, { totalLessons: courseLessons.length + 1 });
      setLessonModal(false);
      setLessonForm({ chapterNo: courseLessons.length + 2, title: '', contentType: 'VIDEO', durationMins: 25, resourceUrl: '', summary: '' });
      setToast({ msg: 'Learning material added.', type: 'success' });
      await load();
    } catch (err) {
      setToast({ msg: err instanceof Error ? err.message : 'Failed to add lesson.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses & Knowledge Library"
        description="Browse enrolled subjects, chapter notes, study materials, and lesson completion progress."
        actions={
          isStaff && (
            <Button size="sm" onClick={() => setCourseModal(true)}>
              <Plus className="w-3.5 h-3.5" />
              New Course
            </Button>
          )
        }
      />

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search courses or subjects..."
          className={`${inputClassName} pl-9`}
        />
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : filteredCourses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-5 h-5" />}
          title="No courses available"
          description="Create a subject course to organize PDFs, videos, and lesson modules."
          action={isStaff ? <Button size="sm" onClick={() => setCourseModal(true)}>Create First Course</Button> : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Course Cards Grid */}
          <div className="lg:col-span-5 space-y-3">
            {filteredCourses.map((course) => {
              const pct =
                course.totalLessons > 0 ? Math.round((course.completedLessons / course.totalLessons) * 100) : 0;
              const active = selectedCourse?.id === course.id;
              return (
                <button
                  key={course.id}
                  onClick={() => setSelectedCourse(course)}
                  className={`w-full text-left flex gap-4 p-3.5 rounded-xl border transition-colors cursor-pointer bg-white dark:bg-slate-900 ${
                    active
                      ? 'border-indigo-600 dark:border-indigo-500'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="w-24 aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                    {course.imageUrl ? (
                      <img src={course.imageUrl} alt={course.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <BookOpen className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {course.subjectName} · {course.className}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-1 mt-0.5">
                      {course.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{course.teacherName}</div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500">{pct}%</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Course Detail & Lessons */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {selectedCourse && (
              <>
                <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                      {selectedCourse.subjectName} · {selectedCourse.className} · {selectedCourse.academicYear || '2026-27'}
                    </div>
                    <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{selectedCourse.title}</h2>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                      {selectedCourse.description || 'Structured chapter curriculum and digital study materials.'}
                    </p>
                  </div>
                  {isStaff && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setLessonForm({ ...lessonForm, chapterNo: courseLessons.length + 1 });
                        setLessonModal(true);
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Material
                    </Button>
                  )}
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {courseLessons.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                      No chapters uploaded yet for this course.
                    </div>
                  ) : (
                    courseLessons.map((lesson) => {
                      const validLink = safeUrl(lesson.resourceUrl);
                      return (
                        <div key={lesson.id} className="px-6 py-4 flex items-start gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <button
                            onClick={() => void handleToggleLesson(lesson)}
                            aria-label="Toggle lesson completion"
                            className="mt-0.5 text-indigo-600 dark:text-indigo-400 cursor-pointer shrink-0"
                          >
                            {lesson.completed ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600" />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className={`text-sm font-semibold ${lesson.completed ? 'text-slate-500 line-through' : 'text-slate-900 dark:text-white'}`}>
                                Chapter {lesson.chapterNo}: {lesson.title}
                              </h3>
                              <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0 flex items-center gap-1">
                                {lesson.contentType === 'VIDEO' ? <PlayCircle className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                                {lesson.durationMins} min
                              </span>
                            </div>
                            {lesson.summary && (
                              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{lesson.summary}</p>
                            )}
                            <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                              <span>{lesson.contentType}</span>
                              {validLink && (
                                <a
                                  href={validLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                                >
                                  Open resource
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <Modal open={courseModal} title="Create Course" onClose={() => setCourseModal(false)}>
        <form onSubmit={handleCreateCourse} className="space-y-4">
          <Field label="Course Title" required>
            <input required value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} placeholder="Organic Chemistry Fundamentals" className={inputClassName} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Subject" required>
              <input required value={courseForm.subjectName} onChange={(e) => setCourseForm({ ...courseForm, subjectName: e.target.value })} className={inputClassName} />
            </Field>
            <Field label="Class" required>
              <input required value={courseForm.className} onChange={(e) => setCourseForm({ ...courseForm, className: e.target.value })} className={inputClassName} />
            </Field>
          </div>
          <Field label="Cover Theme">
            <select value={courseForm.imageUrl} onChange={(e) => setCourseForm({ ...courseForm, imageUrl: e.target.value })} className={inputClassName}>
              <option value={COURSE_IMAGES.math}>Mathematics &amp; Geometry</option>
              <option value={COURSE_IMAGES.science}>Physics &amp; Science Lab</option>
              <option value={COURSE_IMAGES.literature}>Literature &amp; Humanities</option>
              <option value={COURSE_IMAGES.cs}>Computer Science</option>
            </select>
          </Field>
          <Field label="Description">
            <textarea rows={3} value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} className={inputClassName} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setCourseModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create Course</Button>
          </div>
        </form>
      </Modal>

      <Modal open={lessonModal} title="Upload Learning Material" onClose={() => setLessonModal(false)}>
        <form onSubmit={handleAddLesson} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Chapter #" required>
              <input type="number" min={1} max={100} required value={lessonForm.chapterNo} onChange={(e) => setLessonForm({ ...lessonForm, chapterNo: Number(e.target.value) })} className={inputClassName} />
            </Field>
            <Field label="Type" required>
              <select value={lessonForm.contentType} onChange={(e) => setLessonForm({ ...lessonForm, contentType: e.target.value as ContentType })} className={inputClassName}>
                <option value="VIDEO">Video</option>
                <option value="PDF">PDF Notes</option>
                <option value="NOTES">Lesson Notes</option>
                <option value="QUIZ">Quiz</option>
              </select>
            </Field>
            <Field label="Duration (min)" required>
              <input type="number" min={1} max={300} required value={lessonForm.durationMins} onChange={(e) => setLessonForm({ ...lessonForm, durationMins: Number(e.target.value) })} className={inputClassName} />
            </Field>
          </div>
          <Field label="Lesson Title" required>
            <input required value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} className={inputClassName} />
          </Field>
          <Field label="Resource / Video URL (https://)">
            <input type="url" value={lessonForm.resourceUrl} onChange={(e) => setLessonForm({ ...lessonForm, resourceUrl: e.target.value })} placeholder="https://..." className={inputClassName} />
          </Field>
          <Field label="Summary Notes">
            <textarea rows={3} value={lessonForm.summary} onChange={(e) => setLessonForm({ ...lessonForm, summary: e.target.value })} className={inputClassName} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setLessonModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Add Material</Button>
          </div>
        </form>
      </Modal>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
