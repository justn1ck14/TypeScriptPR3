
type DayOfWeek = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday";

type TimeSlot =
  | "8:30-10:00"
  | "10:15-11:45"
  | "12:15-13:45"
  | "14:00-15:30"
  | "15:45-17:15";

type CourseType = "Lecture" | "Seminar" | "Lab" | "Practice";

type Professor = {
  id: number;
  name: string;
  department: string;
};

type Classroom = {
  number: string;
  capacity: number;
  hasProjector: boolean;
};

type Course = {
  id: number;
  name: string;
  type: CourseType;
};

type Lesson = {
  id: number; // локальний ідентифікатор заняття (зручно для модифікацій/видалення)
  courseId: number;
  professorId: number;
  classroomNumber: string;
  dayOfWeek: DayOfWeek;
  timeSlot: TimeSlot;
};

type ScheduleConflict = {
  type: "ProfessorConflict" | "ClassroomConflict";
  lessonDetails: Lesson;
};

/* =========================
   Дані (масиви)
   ========================= */

const professors: Professor[] = [];
const classrooms: Classroom[] = [];
const courses: Course[] = [];
const schedule: Lesson[] = [];

/* =========================
   Допоміжні утилітарні функції
   ========================= */

// Перевірка існування айді у базових масивах
function existsProfessor(id: number): boolean {
  return professors.some((p) => p.id === id);
}

function existsCourse(id: number): boolean {
  return courses.some((c) => c.id === id);
}

function existsClassroom(number: string): boolean {
  return classrooms.some((r) => r.number === number);
}

// Пошук конфліктів заняття у вже доданому розкладі
function findConflicts(lesson: Lesson): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];

  for (const existing of schedule) {
    const sameTime =
      existing.dayOfWeek === lesson.dayOfWeek &&
      existing.timeSlot === lesson.timeSlot;

    if (!sameTime) continue;

    // Конфлікт професора: той самий професор одночасно на двох заняттях
    if (existing.professorId === lesson.professorId) {
      conflicts.push({ type: "ProfessorConflict", lessonDetails: existing });
    }
    // Конфлікт аудиторії: та сама аудиторія використовується одночасно двома заняттями
    if (existing.classroomNumber === lesson.classroomNumber) {
      conflicts.push({ type: "ClassroomConflict", lessonDetails: existing });
    }
  }

  return conflicts;
}

/* =========================
   Операції додавання
   ========================= */

// a) Додати професора
function addProfessor(professor: Professor): void {
  // Базова валідація: унікальний id, непорожнє ім'я/департамент
  if (existsProfessor(professor.id)) {
    console.warn(`Professor with id=${professor.id} already exists.`);
    return;
  }
  if (!professor.name.trim() || !professor.department.trim()) {
    console.warn("Professor name/department must be non-empty.");
    return;
  }
  professors.push(professor);
}

// Додати курс
function addCourse(course: Course): void {
  if (existsCourse(course.id)) {
    console.warn(`Course with id=${course.id} already exists.`);
    return;
  }
  if (!course.name.trim()) {
    console.warn("Course name must be non-empty.");
    return;
  }
  courses.push(course);
}

// Додати аудиторію
function addClassroom(classroom: Classroom): void {
  if (existsClassroom(classroom.number)) {
    console.warn(`Classroom ${classroom.number} already exists.`);
    return;
  }
  if (classroom.capacity <= 0) {
    console.warn("Classroom capacity must be positive.");
    return;
  }
  classrooms.push(classroom);
}

/* =========================
   Валідація заняття
   ========================= */

// b) validateLesson: повертає конфлікт або null
function validateLesson(lesson: Lesson): ScheduleConflict | null {
  // Перевірка існування базових сутностей
  if (!existsProfessor(lesson.professorId)) {
    console.warn(`Professor ${lesson.professorId} does not exist.`);
    return {
      type: "ProfessorConflict",
      lessonDetails: lesson,
    };
  }
  if (!existsCourse(lesson.courseId)) {
    console.warn(`Course ${lesson.courseId} does not exist.`);
    return {
      type: "ClassroomConflict", // умовно, конфлікт за структуру даних (не знайдено курс)
      lessonDetails: lesson,
    };
  }
  if (!existsClassroom(lesson.classroomNumber)) {
    console.warn(`Classroom ${lesson.classroomNumber} does not exist.`);
    return {
      type: "ClassroomConflict",
      lessonDetails: lesson,
    };
  }

  // Перевірка конфліктів у існуючому розкладі
  const conflicts = findConflicts(lesson);
  if (conflicts.length > 0) {
    // Повертаємо перший знайдений конфлікт (можна розширити під кілька)
    return conflicts[0];
  }
  return null;
}

/* =========================
   Додавання заняття
   ========================= */

// c) addLesson: додає заняття, якщо немає конфліктів
function addLesson(lesson: Lesson): boolean {
  const conflict = validateLesson(lesson);
  if (conflict) {
    console.warn(
      `Cannot add lesson due to ${conflict.type} with existing lesson id=${conflict.lessonDetails.id}.`
    );
    return false;
  }
  schedule.push(lesson);
  return true;
}

/* =========================
   Пошук і фільтрація
   ========================= */

// a) Знайти вільні аудиторії у час/день
function findAvailableClassrooms(
  timeSlot: TimeSlot,
  dayOfWeek: DayOfWeek
): string[] {
  // Аудиторії, зайняті у вказаний час
  const occupied = new Set<string>();
  for (const l of schedule) {
    if (l.timeSlot === timeSlot && l.dayOfWeek === dayOfWeek) {
      occupied.add(l.classroomNumber);
    }
  }
  // Вільні = всі мінус зайняті
  return classrooms
    .map((c) => c.number)
    .filter((number) => !occupied.has(number));
}

// b) Розклад професора
function getProfessorSchedule(professorId: number): Lesson[] {
  return schedule.filter((l) => l.professorId === professorId);
}

/* =========================
   Аналіз та звіти
   ========================= */

// a) Відсоток використання аудиторії (кількість занятть у тижні / максимум можливих)
function getClassroomUtilization(classroomNumber: string): number {
  const totalSlots: number = 5 /* days */ * 5 /* time slots */; // 5×5 = 25 можливих слотів
  const used = schedule.filter((l) => l.classroomNumber === classroomNumber)
    .length;

  if (totalSlots === 0) return 0;
  const utilization = (used / totalSlots) * 100;
  // Округлення до 2 знаків
  return Math.round(utilization * 100) / 100;
}

// b) Найпопулярніший тип занять
function getMostPopularCourseType(): CourseType {
  const counts: { [T in CourseType]: number } = {
    Lecture: 0,
    Seminar: 0,
    Lab: 0,
    Practice: 0,
  };

  // Рахуємо за фактичними заняттями (можна рахувати й за курсами)
  for (const l of schedule) {
    const course = courses.find((c) => c.id === l.courseId);
    if (course) counts[course.type] += 1;
  }

  // Обрати максимум
  let winner: CourseType = "Lecture";
  let max = counts[winner];
  for (const t of ["Lecture", "Seminar", "Lab", "Practice"] as CourseType[]) {
    if (counts[t] > max) {
      max = counts[t];
      winner = t;
    }
  }
  return winner;
}

/* =========================
   Модифікації даних
   ========================= */

// a) Змінити аудиторію для заняття (якщо не створює конфлікт)
function reassignClassroom(
  lessonId: number,
  newClassroomNumber: string
): boolean {
  const idx = schedule.findIndex((l) => l.id === lessonId);
  if (idx === -1) {
    console.warn(`Lesson id=${lessonId} not found.`);
    return false;
  }
  if (!existsClassroom(newClassroomNumber)) {
    console.warn(`Classroom ${newClassroomNumber} does not exist.`);
    return false;
  }

  const updated: Lesson = {
    ...schedule[idx],
    classroomNumber: newClassroomNumber,
  };

  const conflict = validateLesson(updated);
  if (conflict) {
    console.warn(
      `Cannot reassign classroom due to ${conflict.type} with existing lesson id=${conflict.lessonDetails.id}.`
    );
    return false;
  }

  schedule[idx] = updated;
  return true;
}

// b) Скасувати заняття
function cancelLesson(lessonId: number): void {
  const idx = schedule.findIndex((l) => l.id === lessonId);
  if (idx === -1) {
    console.warn(`Lesson id=${lessonId} not found.`);
    return;
  }
  schedule.splice(idx, 1);
}

/* =========================
   Приклади використання (можна прибрати у продакшені)
   ========================= */

// Базові дані
addProfessor({ id: 1, name: "Dr. Smith", department: "CS" });
addProfessor({ id: 2, name: "Dr. Ivanenko", department: "Math" });

addClassroom({ number: "A101", capacity: 40, hasProjector: true });
addClassroom({ number: "B202", capacity: 25, hasProjector: false });

addCourse({ id: 101, name: "Algorithms", type: "Lecture" });
addCourse({ id: 102, name: "Data Structures", type: "Lab" });

// Додавання занять
addLesson({
  id: 1,
  courseId: 101,
  professorId: 1,
  classroomNumber: "A101",
  dayOfWeek: "Monday",
  timeSlot: "8:30-10:00",
});

addLesson({
  id: 2,
  courseId: 102,
  professorId: 2,
  classroomNumber: "B202",
  dayOfWeek: "Monday",
  timeSlot: "10:15-11:45",
});

// Перевірка конфлікту: той самий професор у той самий час
const added = addLesson({
  id: 3,
  courseId: 101,
  professorId: 1,
  classroomNumber: "B202",
  dayOfWeek: "Monday",
  timeSlot: "8:30-10:00",
});
console.log("Add conflicting lesson:", added); // очікуємо false

// Вільні аудиторії у понеділок 8:30-10:00
console.log(
  "Available classrooms:",
  findAvailableClassrooms("8:30-10:00", "Monday")
);

// Розклад професора
console.log("Professor 1 schedule:", getProfessorSchedule(1));

// Використання аудиторії
console.log("A101 utilization %:", getClassroomUtilization("A101"));

// Зміна аудиторії
console.log("Reassign classroom:", reassignClassroom(2, "A101"));

// Скасувати заняття
cancelLesson(1);
console.log("Schedule after cancel:", schedule);