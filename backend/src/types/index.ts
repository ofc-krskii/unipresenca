export type Role = 'COORDINATOR' | 'PROFESSOR' | 'DELEGATE' | 'STUDENT';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatar?: string;
  phone?: string;
  codeNumber?: string;
  active: boolean;
  mustChangePassword?: boolean;
  departmentId?: string;
  department?: {
    id: string;
    name: string;
    code: string;
    institution?: string;
    minAttendanceRate?: number;
  };
}

export interface AcademicClass {
  id: string;
  name: string;
  code: string;
  semester: number;
  shift: string;
  room: string;
  maxStudents: number;
  active: boolean;
  academicYearId: string;
  academicYear?: {
    id: string;
    name: string;
  };
  studentCount?: number;
  subjectCount?: number;
  attendanceRate?: number;
  enrollments?: {
    id: string;
    student: User;
    status: string;
  }[];
  subjectAssoc?: {
    id: string;
    subject: Subject;
    hoursPerWeek: number;
  }[];
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  workloadHours: number;
  credits: number;
  description?: string;
  scheduleDays?: string;
  classAssoc?: {
    class: {
      id: string;
      name: string;
      code: string;
    };
  }[];
}

export interface AttendanceRecord {
  id: string;
  attendanceListId: string;
  studentId: string;
  student: {
    id: string;
    name: string;
    email: string;
    codeNumber?: string;
    avatar?: string;
  };
  status: 'PRESENT' | 'ABSENT' | 'JUSTIFIED';
  signedAt?: string;
  signatureMethod?: string;
  ipAddress?: string;
  correctionReason?: string;
  score?: number | null;
  scoredAt?: string | null;
}

export interface AttendanceList {
  id: string;
  code: string;
  classId: string;
  class: {
    id: string;
    name: string;
    code: string;
    room?: string;
  };
  subjectId: string;
  subject: {
    id: string;
    name: string;
    code: string;
  };
  professorId: string;
  professor: {
    id: string;
    name: string;
    avatar?: string;
    email: string;
  };
  delegateId?: string;
  delegate?: {
    id: string;
    name: string;
    codeNumber?: string;
  };
  date: string;
  sessionType: 'TEORICA' | 'PRATICA' | 'LABORATORIO';
  status: 'SCHEDULED' | 'OPEN' | 'CLOSED' | 'CANCELLED';
  topic?: string;
  room?: string;
  scheduledEnd?: string;
  closedAt?: string;
  records?: AttendanceRecord[];
  statistics?: {
    totalStudents: number;
    presentStudents: number;
    absentStudents: number;
    justifiedStudents: number;
    attendancePercentage: number;
  };
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'INFO' | 'ATTENDANCE_OPEN' | 'WARNING';
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface StudentStats {
  totalEligibleClasses: number;
  attendedClasses: number;
  absences: number;
  justified: number;
  attendancePercentage: number;
  absencePercentage: number;
  minRequiredPercentage: number;
  isBelowThreshold: boolean;
  bySubject: {
    name: string;
    code: string;
    totalClasses: number;
    attendedClasses: number;
    attendancePercentage: number;
  }[];
  recentHistory: {
    id: string;
    date: string;
    subjectName: string;
    className: string;
    professorName: string;
    sessionType: string;
    status: 'PRESENT' | 'ABSENT' | 'JUSTIFIED';
    signedAt?: string;
  }[];
}
