import { Message } from '@/app/page';

interface ChatMessageProps {
  message: Message;
}

const PUPILFIRST_URL = 'http://localhost:3002';

// Human-readable labels for management actions
const ACTION_LABELS: Record<string, { icon: string; label: string }> = {
  create_calendar_event: { icon: '📅', label: 'Calendar Event Created' },
  update_calendar_event: { icon: '📅', label: 'Calendar Event Updated' },
  delete_calendar_event: { icon: '🗑️', label: 'Calendar Event Deleted' },
  update_lesson: { icon: '📝', label: 'Lesson Updated' },
  add_lesson: { icon: '➕', label: 'Lesson Added' },
  delete_lesson: { icon: '🗑️', label: 'Lesson Deleted' },
  add_module: { icon: '📦', label: 'Module Added' },
  update_module: { icon: '📦', label: 'Module Updated' },
  delete_module: { icon: '🗑️', label: 'Module Deleted' },
  add_level: { icon: '📊', label: 'Level Added' },
  update_level: { icon: '📊', label: 'Level Updated' },
  delete_level: { icon: '🗑️', label: 'Level Deleted' },
  update_course: { icon: '⚙️', label: 'Course Updated' },
  archive_course: { icon: '📦', label: 'Course Archived' },
  unarchive_course: { icon: '📦', label: 'Course Unarchived' },
  add_evaluation_criterion: { icon: '📋', label: 'Grading Criterion Added' },
  update_evaluation_criterion: { icon: '📋', label: 'Grading Criterion Updated' },
  update_cohort: { icon: '👥', label: 'Cohort Updated' },
  manage_community: { icon: '💬', label: 'Community Updated' },
  enroll_coach: { icon: '🎓', label: 'Coach Enrolled' },
  create_students: { icon: '👤', label: 'Students Created' },
  update_student: { icon: '👤', label: 'Student Updated' },
  dropout_student: { icon: '⚠️', label: 'Student Dropped Out' },
  reactivate_student: { icon: '✅', label: 'Student Reactivated' },
  replace_image: { icon: '🖼️', label: 'Image Replaced' },
  add_image_to_lesson: { icon: '🖼️', label: 'Image Added to Lesson' },
  remove_image_from_lesson: { icon: '🗑️', label: 'Image Removed from Lesson' },
};

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  // Build the correct Pupilfirst course URL
  const getCourseUrl = () => {
    if (!message.courseData) return '#';
    const courseId = message.courseData.courseId;
    if (courseId) {
      return `${PUPILFIRST_URL}/school/courses/${courseId}/curriculum`;
    }
    return `${PUPILFIRST_URL}/school/courses`;
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}>
      <div className={`max-w-[85%] flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <div className="flex-shrink-0 mt-0.5">
          {isUser ? (
            <div className="w-7 h-7 rounded-lg bg-accent-indigo/20 flex items-center justify-center">
              <span className="text-accent-indigo text-xs">U</span>
            </div>
          ) : (
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-accent-violet/30 to-accent-indigo/30 flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-violet">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* User message */}
          {isUser && (
            <div className="rounded-2xl rounded-tr-md px-4 py-3 bg-accent-indigo text-white text-sm leading-relaxed">
              {message.content}
            </div>
          )}

          {/* Assistant: plain text (no course data, no management data) */}
          {!isUser && !message.courseData && !message.managementData && (
            <div className="rounded-2xl rounded-tl-md px-4 py-3 bg-dark-tertiary border border-subtle text-gray-300 text-sm leading-relaxed">
              {message.content}
            </div>
          )}

          {/* Assistant: Management action result */}
          {!isUser && message.managementData && (
            <div className="space-y-3">
              <div className="rounded-2xl rounded-tl-md px-4 py-3 bg-dark-tertiary border border-subtle text-gray-300 text-sm leading-relaxed flex items-start gap-2">
                <span className="text-accent-emerald flex-shrink-0 mt-0.5">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span>{message.content}</span>
              </div>

              {/* Management result card */}
              <div className="rounded-xl border border-subtle bg-dark-card overflow-hidden">
                <div className="px-4 py-3 flex items-center gap-3 border-b border-subtle">
                  <span className="text-lg">
                    {ACTION_LABELS[message.managementData.action]?.icon || '⚡'}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {ACTION_LABELS[message.managementData.action]?.label || message.managementData.action}
                    </p>
                    <p className="text-[10px] text-gray-600">
                      Course: {message.managementData.courseName}
                    </p>
                  </div>
                </div>
                <div className="px-4 py-2">
                  <a
                    href={`${PUPILFIRST_URL}/school/courses`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-accent-indigo hover:text-accent-violet transition-colors flex items-center gap-1"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                    View in Pupilfirst
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Assistant: Course success card */}
          {!isUser && message.courseData && (
            <div className="space-y-3">
              <div className="rounded-2xl rounded-tl-md px-4 py-3 bg-dark-tertiary border border-subtle text-gray-300 text-sm leading-relaxed flex items-start gap-2">
                <span className="text-accent-emerald flex-shrink-0 mt-0.5">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span>{message.content}</span>
              </div>

              <div className="rounded-xl border border-subtle bg-dark-card overflow-hidden">
                <div className="px-4 py-3 border-b border-subtle">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-white truncate">
                        {message.courseData.title}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                        {message.courseData.description}
                      </p>
                    </div>
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-accent-emerald/10 flex items-center justify-center">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-accent-emerald">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 divide-x divide-subtle">
                  <div className="px-3 py-3 text-center">
                    <div className="text-lg font-bold text-accent-indigo">{message.courseData.levels}</div>
                    <div className="text-[10px] text-gray-600 font-medium uppercase tracking-wider">Levels</div>
                  </div>
                  <div className="px-3 py-3 text-center">
                    <div className="text-lg font-bold text-accent-violet">{message.courseData.modules}</div>
                    <div className="text-[10px] text-gray-600 font-medium uppercase tracking-wider">Modules</div>
                  </div>
                  <div className="px-3 py-3 text-center">
                    <div className="text-lg font-bold text-accent-cyan">{message.courseData.lessons}</div>
                    <div className="text-[10px] text-gray-600 font-medium uppercase tracking-wider">Lessons</div>
                  </div>
                </div>

                <div className="p-3 border-t border-subtle">
                  <a
                    href={getCourseUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg text-xs font-medium transition-all
                      bg-gradient-to-r from-accent-indigo to-accent-violet text-white
                      hover:shadow-lg hover:shadow-accent-indigo/25 hover:brightness-110"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                    View Course in Pupilfirst
                  </a>
                </div>

                {/* Hint about follow-up actions */}
                <div className="px-4 py-2 border-t border-subtle bg-white/[0.02]">
                  <p className="text-[10px] text-gray-600 text-center">
                    💡 Continue chatting to add calendar events, update lessons, enroll students, and more
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Timestamp */}
          <p className={`text-[10px] text-gray-700 mt-1.5 ${isUser ? 'text-right' : 'text-left'}`}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>
    </div>
  );
}
