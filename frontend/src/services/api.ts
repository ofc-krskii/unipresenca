const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE = rawApiUrl
  ? rawApiUrl.endsWith('/api')
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : '/api';

function getAuthHeader(): Record<string, string> {
  const token =
    localStorage.getItem('unipresenca_token') || sessionStorage.getItem('unipresenca_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errorMsg = 'Ocorreu um erro no servidor';
    try {
      const errData = await res.json();
      errorMsg = errData.message || errorMsg;
      if (Array.isArray(errorMsg)) errorMsg = errorMsg.join(', ');
    } catch {
      // fallback
    }
    if (res.status === 401) {
      localStorage.removeItem('unipresenca_token');
      sessionStorage.removeItem('unipresenca_token');
      window.dispatchEvent(new CustomEvent('unipresenca:auth_expired'));
    }
    throw new Error(errorMsg);
  }
  return res.json();
}

export const api = {
  // Auth
  async registerCoordinator(data: {
    name: string;
    email: string;
    password: string;
    departmentName: string;
    departmentCode: string;
    institution?: string;
    phone?: string;
    verificationToken: string;
  }) {
    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<{ accessToken: string; user: any }>(res);
  },

  async sendOtp(data: {
    email: string;
    purpose: 'REGISTER_COORDINATOR' | 'VERIFY_FIRST_LOGIN' | 'PASSWORD_RESET';
  }) {
    const res = await fetch(`${API_BASE}/auth/otp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<{
      message: string;
      email: string;
      expiresInSeconds: number;
      mailConfigured: boolean;
      devOtp?: string;
    }>(res);
  },

  async verifyOtp(data: {
    email: string;
    code: string;
    purpose: 'REGISTER_COORDINATOR' | 'VERIFY_FIRST_LOGIN' | 'PASSWORD_RESET';
  }) {
    const res = await fetch(`${API_BASE}/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<{
      verified: boolean;
      verificationToken: string;
      email: string;
      purpose: string;
      message: string;
    }>(res);
  },

  async login(email: string, password: string) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return handleResponse<{ accessToken: string; user: any }>(res);
  },

  async forgotPassword(email: string) {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    return handleResponse<{
      message: string;
      email?: string;
      expiresInSeconds?: number;
      mailConfigured?: boolean;
      devOtp?: string;
    }>(res);
  },

  async resetPasswordWithOtp(data: {
    email: string;
    verificationToken: string;
    newPassword: string;
  }) {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<{ message: string }>(res);
  },

  async switchDemo(role: string) {
    const res = await fetch(`${API_BASE}/auth/switch-demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    return handleResponse<{ accessToken: string; user: any }>(res);
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    return handleResponse<{ message: string }>(res);
  },

  async changeEmail(newEmail: string, currentPassword: string) {
    const res = await fetch(`${API_BASE}/auth/change-email`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ newEmail, currentPassword }),
    });
    return handleResponse<{ accessToken: string; user: any }>(res);
  },

  async completeFirstLogin(data: {
    newPassword: string;
    email?: string;
    phone?: string;
    verificationToken: string;
  }) {
    const res = await fetch(`${API_BASE}/auth/complete-first-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<{ accessToken: string; user: any }>(res);
  },

  async updateAvatar(avatar: string) {
    const res = await fetch(`${API_BASE}/auth/update-avatar`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ avatar }),
    });
    return handleResponse<any>(res);
  },

  // Users
  async getUsers(role?: string, search?: string) {
    const query = new URLSearchParams();
    if (role) query.append('role', role);
    if (search) query.append('search', search);
    const res = await fetch(`${API_BASE}/users?${query.toString()}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async createUser(data: any) {
    const res = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async updateUser(id: string, data: any) {
    const res = await fetch(`${API_BASE}/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async toggleActiveUser(id: string) {
    const res = await fetch(`${API_BASE}/users/${id}/toggle-active`, {
      method: 'PATCH',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async resetUserPassword(id: string, newPassword?: string) {
    const res = await fetch(`${API_BASE}/users/${id}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ newPassword }),
    });
    return handleResponse<any>(res);
  },

  // Academic - Classes
  async getClasses() {
    const res = await fetch(`${API_BASE}/academic/classes`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async getMyClasses() {
    const res = await fetch(`${API_BASE}/academic/my-classes`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async getMySubjects() {
    const res = await fetch(`${API_BASE}/academic/my-subjects`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async getClassById(id: string) {
    const res = await fetch(`${API_BASE}/academic/classes/${id}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async createClass(data: any) {
    const res = await fetch(`${API_BASE}/academic/classes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async updateClass(id: string, data: any) {
    const res = await fetch(`${API_BASE}/academic/classes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async deleteClass(id: string) {
    const res = await fetch(`${API_BASE}/academic/classes/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async enrollStudent(classId: string, studentId: string) {
    const res = await fetch(`${API_BASE}/academic/classes/${classId}/enroll`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ studentId }),
    });
    return handleResponse<any>(res);
  },

  async unenrollStudent(classId: string, studentId: string) {
    const res = await fetch(`${API_BASE}/academic/classes/${classId}/unenroll/${studentId}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  // Academic - Subjects
  async getSubjects() {
    const res = await fetch(`${API_BASE}/academic/subjects`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async createSubject(data: any) {
    const res = await fetch(`${API_BASE}/academic/subjects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async updateSubject(id: string, data: any) {
    const res = await fetch(`${API_BASE}/academic/subjects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async deleteSubject(id: string) {
    const res = await fetch(`${API_BASE}/academic/subjects/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async assignSubjectToClass(classId: string, subjectId: string, hoursPerWeek = 4) {
    const res = await fetch(`${API_BASE}/academic/subjects/assign-class`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ classId, subjectId, hoursPerWeek }),
    });
    return handleResponse<any>(res);
  },

  async assignProfessor(
    professorId: string,
    subjectIdOrIds: string | string[],
    classId: string,
    distinction = 'REGENTE',
    replaceExisting = false,
  ) {
    const isArray = Array.isArray(subjectIdOrIds);
    const body: any = {
      professorId,
      classId,
      distinction,
      replaceExisting,
    };
    if (isArray) {
      body.subjectIds = subjectIdOrIds;
      body.subjectId = subjectIdOrIds[0];
    } else {
      body.subjectId = subjectIdOrIds;
      body.subjectIds = [subjectIdOrIds];
    }
    const res = await fetch(`${API_BASE}/academic/professors/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(body),
    });
    return handleResponse<any>(res);
  },

  async removeProfessorAssignment(assignmentId: string) {
    const res = await fetch(`${API_BASE}/academic/professors/assign/${assignmentId}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getAcademicYears() {
    const res = await fetch(`${API_BASE}/academic/academic-years`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async createAcademicYear(data: any) {
    const res = await fetch(`${API_BASE}/academic/academic-years`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async getSchedules(classId?: string, professorId?: string) {
    const q = new URLSearchParams();
    if (classId) q.append('classId', classId);
    if (professorId) q.append('professorId', professorId);
    const res = await fetch(`${API_BASE}/academic/schedules?${q.toString()}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  // Attendance
  async createAttendanceList(data: any) {
    const res = await fetch(`${API_BASE}/attendance/lists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async getAttendanceList(id: string) {
    const res = await fetch(`${API_BASE}/attendance/lists/${id}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async openAttendanceList(id: string) {
    const res = await fetch(`${API_BASE}/attendance/lists/${id}/open`, {
      method: 'PATCH',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async closeAttendanceList(id: string) {
    const res = await fetch(`${API_BASE}/attendance/lists/${id}/close`, {
      method: 'PATCH',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  // DIGITAL SIGNATURE
  async signAttendance(listId: string) {
    const res = await fetch(`${API_BASE}/attendance/sign/${listId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getListQrToken(listId: string) {
    const res = await fetch(`${API_BASE}/attendance/lists/${listId}/qr-token`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<{
      token: string;
      nonce: string;
      expiresAt: string;
      refreshAfterSeconds: number;
      list: { id: string; code: string; subjectName: string; className: string };
    }>(res);
  },

  async getQrTokenStatus(listId: string, nonce: string) {
    const res = await fetch(
      `${API_BASE}/attendance/lists/${listId}/qr-status?nonce=${encodeURIComponent(nonce)}`,
      { headers: { ...getAuthHeader() } },
    );
    return handleResponse<{ used: boolean; usedAt?: string | null }>(res);
  },

  async signAttendanceWithQr(token: string) {
    const res = await fetch(`${API_BASE}/attendance/sign-qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ token }),
    });
    return handleResponse<any>(res);
  },

  async correctRecord(recordId: string, status: string, reason: string) {
    const res = await fetch(`${API_BASE}/attendance/records/${recordId}/correct`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ status, reason }),
    });
    return handleResponse<any>(res);
  },

  async markManualAttendance(
    recordId: string,
    status: 'PRESENT' | 'ABSENT' | 'JUSTIFIED' = 'PRESENT',
    reason?: string,
  ) {
    const res = await fetch(`${API_BASE}/attendance/records/${recordId}/manual-mark`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ status, reason }),
    });
    return handleResponse<any>(res);
  },

  async assignRecordScore(recordId: string, score: number | null) {
    const res = await fetch(`${API_BASE}/attendance/records/${recordId}/score`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ score }),
    });
    return handleResponse<any>(res);
  },

  async getProfessorClassStudentStats(classId: string) {
    const res = await fetch(`${API_BASE}/attendance/professor/class/${classId}/students-stats`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getStudentActiveLists() {
    const res = await fetch(`${API_BASE}/attendance/student/active`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async getStudentStats() {
    const res = await fetch(`${API_BASE}/attendance/student/my-stats`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getProfessorLists() {
    const res = await fetch(`${API_BASE}/attendance/professor/lists`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async getDelegateLists() {
    const res = await fetch(`${API_BASE}/attendance/delegate/lists`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async getCoordinatorClosedLists() {
    const res = await fetch(`${API_BASE}/attendance/coordinator/closed-lists`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  // Delegates
  async getDelegatesByClass(classId: string) {
    const res = await fetch(`${API_BASE}/delegates/class/${classId}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async assignDelegate(studentId: string, classId: string, canCreateLists = true) {
    const res = await fetch(`${API_BASE}/delegates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ studentId, classId, canCreateLists }),
    });
    return handleResponse<any>(res);
  },

  async revokeDelegate(id: string) {
    const res = await fetch(`${API_BASE}/delegates/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  // Reports & Dashboards
  async getCoordinatorDashboard() {
    const res = await fetch(`${API_BASE}/reports/coordinator-dashboard`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getProfessorDashboard() {
    const res = await fetch(`${API_BASE}/reports/professor-dashboard`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getDelegateDashboard() {
    const res = await fetch(`${API_BASE}/reports/delegate-dashboard`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getDepartmentSettings() {
    const res = await fetch(`${API_BASE}/reports/settings`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async updateDepartmentSettings(data: any) {
    const res = await fetch(`${API_BASE}/reports/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async getAuditLogs(limit = 50) {
    const res = await fetch(`${API_BASE}/reports/audit-logs?limit=${limit}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  // Notifications
  async getNotifications() {
    const res = await fetch(`${API_BASE}/notifications`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },

  async markNotificationAsRead(id: string) {
    const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
      method: 'PATCH',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async markAllNotificationsAsRead() {
    const res = await fetch(`${API_BASE}/notifications/read-all`, {
      method: 'PATCH',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  // Document Theme (Institutional PDF Branding)
  async getDocumentTheme() {
    const res = await fetch(`${API_BASE}/document-theme`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async updateDocumentTheme(data: any) {
    const res = await fetch(`${API_BASE}/document-theme`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async resetDocumentTheme() {
    const res = await fetch(`${API_BASE}/document-theme/reset`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async recordDocumentEmission(data: { documentType: string; title: string; fileName: string }) {
    const res = await fetch(`${API_BASE}/document-theme/emissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(data),
    });
    return handleResponse<any>(res);
  },

  async getDocumentEmissions(limit = 20) {
    const res = await fetch(`${API_BASE}/document-theme/emissions?limit=${limit}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any[]>(res);
  },
};
