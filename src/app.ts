// Типи
type DayOfWeek = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday";
type TimeSlot = "8:30-10:00" | "10:15-11:45" | "12:15-13:45" | "14:00-15:30" | "15:45-17:15";
type CourseType = "Lecture" | "Seminar" | "Lab" | "Practice";

type Professor = { id: number; name: string; department: string };
type Classroom = { number: string; capacity: number; hasProjector: boolean };
type Course = { id: number; name: string; type: CourseType };
type Lesson = { id: number; courseId: number; professorId: number; classroomNumber: string; dayOfWeek: DayOfWeek; timeSlot: TimeSlot };

type ScheduleConflict = { type: "ProfessorConflict" | "ClassroomConflict"; lessonDetails: Lesson };

// Масиви
const professors: Professor[] = [];
const classrooms: Classroom[] = [];
const courses: Course[] = [];
const schedule: Lesson[] = [];

// Функції
function addProfessor(professor: Professor): void { professors.push(professor); }
function addLesson(lesson: Lesson): boolean {
  const conflict = schedule.find(l => l.dayOfWeek === lesson.dayOfWeek && l.timeSlot === lesson.timeSlot &&
    (l.professorId === lesson.professorId || l.classroomNumber === lesson.classroomNumber));
  if (conflict) return false;
  schedule.push(lesson);
  return true;
}
function findAvailableClassrooms(timeSlot: TimeSlot, dayOfWeek: DayOfWeek): string[] {
  const occupied = schedule.filter(l => l.timeSlot === timeSlot && l.dayOfWeek === dayOfWeek).map(l => l.classroomNumber);
  return classrooms.map(c => c.number).filter(num => !occupied.includes(num));
}