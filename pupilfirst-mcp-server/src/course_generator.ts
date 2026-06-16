import { spawn } from 'child_process';
import * as fs from 'fs';

// ─────────────────────────────────────────────────────────────
// Type Definitions — Full Pupilfirst Curriculum Hierarchy
// ─────────────────────────────────────────────────────────────

/** A single answer option for a quiz question */
export interface AnswerOptionData {
  /** Display text for this answer choice */
  value: string;
  /** Optional hint shown after answering (can be empty string) */
  hint?: string;
}

/** A single quiz question with multiple answer options */
export interface QuizQuestionData {
  /** The question text (supports Markdown) */
  question: string;
  /** Optional description/context for the question */
  description?: string;
  /** Array of answer options (min 2) */
  answer_options: AnswerOptionData[];
  /** 0-based index of the correct answer in answer_options array */
  correct_answer_index: number;
}

/** Quiz configuration attached to an assignment */
export interface QuizData {
  /** Title of the quiz */
  title: string;
  /** Array of quiz questions */
  questions: QuizQuestionData[];
}

/** Metadata for multiChoice checklist items */
export interface ChecklistItemMetadata {
  choices: string[];
  allowMultiple: boolean;
}

/** A single checklist item for submission-based assignments */
export interface ChecklistItem {
  /** Type of input: "shortText", "longText", "link", "files", "multiChoice", "audio" */
  kind: "shortText" | "longText" | "link" | "files" | "multiChoice" | "audio";
  /** The question/prompt text (supports Markdown) */
  title: string;
  /** Whether this checklist item is optional */
  optional: boolean;
  /** Required for multiChoice: { choices: string[], allowMultiple: boolean } */
  metadata?: ChecklistItemMetadata | {};
}

/** A course highlight / key learning outcome shown on the course landing page */
export interface CourseHighlightData {
  /** Icon identifier (e.g. "academic-cap", "badge-check") */
  icon: string;
  /** Highlight title (e.g. "Hands-on Projects") */
  title: string;
  /** Short description of the highlight */
  description: string;
}

/** Evaluation criterion for grading submissions */
export interface EvaluationCriterionData {
  /** Name of the criterion (e.g. "Quality", "Completeness") */
  name: string;
  /** Maximum grade value (e.g. 2 means grades 1 and 2) */
  max_grade: number;
  /** Labels for each grade level, from 1 to max_grade */
  grade_labels: { grade: number; label: string }[];
}

/** Assignment configuration for a lesson/target */
export interface AssignmentData {
  /** Role: "student" for individual, "team" for group assignments */
  role: "student" | "team";
  /** Whether this is a milestone assignment (appears in Reports > Overview > Milestones) */
  milestone: boolean;
  /** Milestone number (required if milestone is true). Shown as M1, M2, etc. in Reports */
  milestone_number?: number;
  /** Whether peer discussion is enabled on this assignment */
  discussion: boolean;
  /** Whether anonymous submissions are allowed */
  allow_anonymous?: boolean;
  /** Optional instructions shown to students for completing the assignment */
  completion_instructions?: string;
  /** Checklist items that define what the student must submit */
  checklist?: ChecklistItem[];
  /** Names of evaluation criteria to attach (must match criteria defined at course level).
   *  These drive the "Average Grades" section in Reports > Overview */
  evaluation_criteria_names?: string[];
  /** Quiz data — if provided, the assignment becomes a quiz-based assignment.
   *  Shows "Take Quiz" tab instead of "Submissions & Feedback" tab */
  quiz?: QuizData;
  /** Titles of prerequisite lessons that must be completed before this assignment.
   *  Maps to the assignments_prerequisite_assignments join table in the DB */
  prerequisite_targets?: string[];
}

/** A single content block within a lesson */
export interface ContentBlockData {
  /** Block type: "markdown", "embed", "image", "audio", "file" */
  block_type: "markdown" | "embed" | "image" | "audio" | "file";
  /** For markdown: the markdown text. For embed: the embed URL. For others: see specific fields */
  content?: string;
  
  // Image block specific fields
  /** Image caption (required for image blocks) */
  caption?: string;
  /** Image filename (required for image blocks) */
  filename?: string;
  /** Image URL (required for image blocks) */
  url?: string;
  /** Image width: Auto, Full, FourFifths, ThreeFifths, TwoFifths, OneFifth (required for image blocks) */
  width?: "Auto" | "Full" | "FourFifths" | "ThreeFifths" | "TwoFifths" | "OneFifth";
  /** Image generation prompt (optional, for IDE image generation) */
  image_prompt?: string;
  /** Base64 encoded file data to bypass docker volume limits */
  base64_data?: string;
  
  // Audio/File block specific fields
  /** Title for audio/file blocks */
  title?: string;
}

/** A single lesson (Target in Pupilfirst) */
export interface LessonData {
  /** Title of the lesson */
  title: string;
  /** Optional short description */
  description?: string;
  /** Lesson visibility: 'live' (default), 'draft', or 'archived' */
  visibility?: "live" | "draft" | "archived";
  /** Content blocks (Learn tab content). If empty, a single markdown block from 'body' is used */
  content_blocks?: ContentBlockData[];
  /** Simple markdown body (shorthand — used if content_blocks is not provided) */
  body?: string;
  /** Assignment configuration (Submissions & Feedback tab). If omitted, lesson is "Mark as read".
   *  Lessons without assignments show as "Unread/Read" in Reports > Overview > Targets.
   *  Lessons with assignments show as "Incomplete/Pending Review/Completed" in Reports > Overview > Assignments */
  assignment?: AssignmentData;
  /** Whether students can resubmit after rejection (default: true).
   *  When false, rejected submissions in Reports > Submissions are final */
  resubmittable?: boolean;
  /** Custom text for the submission button (max 20 chars, e.g. "Submit Project") */
  call_to_action?: string;
  /** Coach review checklist — used by coaches when reviewing submissions.
   *  Each item has a title and a list of result options.
   *  This drives the coach's grading workflow visible in Reports > Submissions */
  review_checklist?: ReviewChecklistItem[];
}

/** A module/target group containing lessons */
export interface ModuleData {
  /** Module name */
  name: string;
  /** Optional module description */
  description?: string;
  /** Lessons within this module */
  lessons: LessonData[];
}

/** A level containing modules */
export interface LevelData {
  /** Level name (e.g. "Beginner", "Advanced") */
  name: string;
  /** Level number (must be unique within a course) */
  number: number;
  /** Optional level description */
  description?: string;
  /** Optional unlock date (ISO 8601). Level is locked until this date */
  unlock_at?: string;
  /** Modules within this level */
  modules: ModuleData[];
}

/** Coach review checklist result option */
export interface ReviewChecklistResult {
  /** Result title (e.g. "Good", "Needs Work") */
  title: string;
  /** Optional template feedback inserted when coach selects this result */
  feedback?: string;
}

/** Coach review checklist item — guides coaches when grading submissions */
export interface ReviewChecklistItem {
  /** The review question/criterion title */
  title: string;
  /** Possible result options the coach can select */
  result: ReviewChecklistResult[];
}

/** Cohort configuration */
export interface CohortData {
  /** Cohort name (e.g. "Summer 2026", "Batch 1") */
  name: string;
  /** Optional cohort description */
  description?: string;
  /** Optional end date (ISO 8601 format). If set and in the past, cohort is "ended" */
  ends_at?: string;
}

/** Full course creation payload */
export interface CourseData {
  /** Course title */
  title: string;
  /** Short course description */
  description: string;
  /** Detailed about text (supports markdown). Shown on the course landing page */
  about?: string;
  /** Course progression behavior: "limited" | "unlimited" | "strict" */
  progression_behavior?: string;
  /** Progression limit (0-4, default 0) */
  progression_limit?: number;
  /** Whether anyone can join without an invite (default: false) */
  public_signup?: boolean;
  /** Whether the curriculum is visible to non-students (default: false) */
  public_preview?: boolean;
  /** Whether the course shows on the school homepage (default: true) */
  featured?: boolean;
  /** Key learning outcomes shown on the course landing page.
   *  Each highlight has an icon, title, and description */
  highlights?: CourseHighlightData[];
  /** Webhook/payment processing URL (optional) */
  processing_url?: string;
  /** Enable leaderboard for this course (default: false) */
  enable_leaderboard?: boolean;
  /** Evaluation criteria for the course (used by assignments).
   *  These power the "Average Grades" section in Reports > Overview */
  evaluation_criteria?: EvaluationCriterionData[];
  /** Whether to create a community (Discuss tab) linked to this course */
  create_community?: boolean;
  /** Name for the community (defaults to course title + " Community") */
  community_name?: string;
  /** Cohort configuration. If omitted, a "Default Cohort" is created.
   *  The cohort is shown at the top of Reports > Overview */
  cohort?: CohortData;
  /** Whether to enroll the admin user as a Faculty/Coach for this course.
   *  Coaches can review submissions and provide feedback (Reports > Submissions) */
  enroll_admin_as_coach?: boolean;
  /** Course thumbnail image prompt (for IDE image generation) or direct URL */
  thumbnail_prompt?: string;
  /** Direct URL to thumbnail image (if already generated/provided) */
  thumbnail_url?: string;
  /** Levels in the course */
  levels: LevelData[];
}

// ─────────────────────────────────────────────────────────────
// Ruby Script Generator — Builds the Rails runner script
// ─────────────────────────────────────────────────────────────

function generateRubyScript(base64Json: string): string {
  return `
require 'json'
require 'base64'

begin
  input = JSON.parse(Base64.decode64('${base64Json}'))
  
  # Check if this is a dry-run (validation only, no database changes)
  dry_run = input['_dry_run'] == true
  
  if dry_run
    STDERR.puts "🔍 DRY-RUN MODE: Validating without database changes"
  end

  # ── Ruby-Level Validation (Defense in Depth) ──────────────
  # This catches any data that somehow bypassed TypeScript validation
  validation_errors = []

  if input['title'].nil? || input['title'].to_s.strip.empty?
    validation_errors << "'title' is required and cannot be empty"
  end

  if input['description'].nil? || input['description'].to_s.strip.empty?
    validation_errors << "'description' is required and cannot be empty"
  end

  if input['levels'].nil?
    validation_errors << "'levels' is required (cannot be nil)"
  elsif !input['levels'].is_a?(Array)
    validation_errors << "'levels' must be an array"
  elsif input['levels'].length != 3
    validation_errors << "Course must have exactly 3 levels"
  else
    input['levels'].each_with_index do |level, level_idx|
      level_path = "Level #{level_idx + 1}"
      
      if level.nil? || !level.is_a?(Hash)
        validation_errors << "#{level_path}: must be a hash/object"
        next
      end
      
      if level['name'].nil? || level['name'].to_s.strip.empty?
        validation_errors << "#{level_path}: 'name' is required"
      end
      
      if level['number'].nil?
        validation_errors << "#{level_path}: 'number' is required"
      end

      if level['modules'].nil?
        validation_errors << "#{level_path}: 'modules' is required (cannot be nil)"
      elsif !level['modules'].is_a?(Array)
        validation_errors << "#{level_path}: 'modules' must be an array"
      elsif level['modules'].length != 2
        validation_errors << "#{level_path}: must have exactly 2 modules (chapters)"
      else
        level['modules'].each_with_index do |mod, mod_idx|
          mod_path = "#{level_path}, Module #{mod_idx + 1}"
          
          if mod.nil? || !mod.is_a?(Hash)
            validation_errors << "#{mod_path}: must be a hash/object"
            next
          end
          
          if mod['name'].nil? || mod['name'].to_s.strip.empty?
            validation_errors << "#{mod_path}: 'name' is required"
          end

          module_has_quiz = false
          module_has_assignment = false
          module_has_milestone = false
          module_word_count = 0
          
          if mod['lessons'].nil?
            validation_errors << "#{mod_path}: 'lessons' is required (cannot be nil)"
          elsif !mod['lessons'].is_a?(Array)
            validation_errors << "#{mod_path}: 'lessons' must be an array"
          elsif mod['lessons'].length != 2
            validation_errors << "#{mod_path}: must have exactly 2 topics (lessons)"
          else
            mod['lessons'].each_with_index do |lesson, lesson_idx|
              lesson_path = "#{mod_path}, Lesson #{lesson_idx + 1}"
              
              if lesson.nil? || !lesson.is_a?(Hash)
                validation_errors << "#{lesson_path}: must be a hash/object"
                next
              end
              
              if lesson['title'].nil? || lesson['title'].to_s.strip.empty?
                validation_errors << "#{lesson_path}: 'title' is required"
              end

              lesson_has_image = false
              
              # Check for images and markdown word count in content blocks
              if lesson['content_blocks'].is_a?(Array)
                lesson['content_blocks'].each do |cb|
                  if cb.is_a?(Hash)
                    if cb['block_type'] == 'image'
                      lesson_has_image = true
                    elsif cb['block_type'] == 'markdown' && cb['content']
                      module_word_count += cb['content'].to_s.split.size
                    end
                  end
                end
              end
              if lesson['body']
                module_word_count += lesson['body'].to_s.split.size
              end

              if !lesson_has_image
                validation_errors << "#{lesson_path}: must contain at least one image block"
              end

              # Check for assignments, milestones, and quizzes
              if lesson['assignment'].is_a?(Hash)
                module_has_assignment = true
                if lesson['assignment']['milestone'] == true
                  module_has_milestone = true
                end
                if lesson['assignment']['quiz'].is_a?(Hash)
                  module_has_quiz = true
                end
              end
            end
            
            # if module_word_count < 50
            #   validation_errors << "#{mod_path}: must contain at least 50 words of markdown content (found #{module_word_count})"
            # end
            # Module 1 (index 0) is content-only: no assignment/quiz required
            # Module 2 (index 1) is assessment: must have quiz + graded assignment
            if mod_idx == 1
              if !module_has_assignment
                validation_errors << "#{mod_path} (Assessment module): must contain at least one graded assignment"
              end
              if !module_has_quiz
                validation_errors << "#{mod_path} (Assessment module): must contain at least one quiz"
              end
              if !module_has_milestone
                validation_errors << "#{mod_path} (Assessment module): must contain at least one milestone"
              end
            end
          end
        end
      end
    end
  end

  # If validation failed, return errors immediately without touching the database
  # TESTING BYPASS: Set SKIP_RUBY_VALIDATION=true to bypass for testing
  if ENV['SKIP_RUBY_VALIDATION'] == 'true'
    STDERR.puts "TESTING MODE: Skipping Ruby validation (#{validation_errors.length} errors ignored)"
  end
  
  # If dry-run, return validation results without touching database
  if dry_run
    if validation_errors.empty?
      puts JSON.generate({
        success: true,
        dry_run: true,
        message: "All validations passed - course is ready to create"
      })
    else
      STDERR.puts "Dry-run validation failed with #{validation_errors.length} errors:"
      validation_errors.each { |err| STDERR.puts "  - #{err}" }
      
      puts JSON.generate({
        success: false,
        dry_run: true,
        validation_errors: validation_errors,
        hint: "Fix these errors and the course will be created successfully"
      })
    end
    exit
  end
  
  unless validation_errors.empty? || ENV['SKIP_RUBY_VALIDATION'] == 'true'
    STDERR.puts "Ruby validation failed with #{validation_errors.length} errors:"
    validation_errors.each { |err| STDERR.puts "  - #{err}" }
    
    puts JSON.generate({
      success: false,
      error: "Ruby validation failed - data structure does not meet strict 'deep course' criteria",
      validation_errors: validation_errors,
      hint: "All courses MUST have EXACTLY 3 levels, 2 modules per level, 2 topics per module, and include milestones, assignments, quizzes, 50+ words, and images per topic. Content MUST be well-formatted with headings and paragraphs."
    })
    exit
  end

  ActiveRecord::Base.transaction do
    school = School.first || School.create!(name: 'Default School')

    # ── 1. Create the Course ──────────────────────────────────
    course = Course.create!(
      name: input['title'],
      description: input['description'] || '',
      school: school,
      progression_limit: input['progression_limit'] || 0,
      progression_behavior: input['progression_behavior'] || 'limited',
      public_signup: input['public_signup'] || false,
      public_preview: input['public_preview'] || false,
      featured: input.key?('featured') ? input['featured'] : true,
      about: input['about'] || '',
      highlights: input['highlights'] || [],
      processing_url: input['processing_url'],
      enable_leaderboard: input['enable_leaderboard'] || false
    )

    if input['thumbnail_base64']
      require 'tempfile'
      file_name = input['thumbnail_filename'] || 'thumbnail.png'
      tempfile = Tempfile.new([File.basename(file_name, '.*'), File.extname(file_name).empty? ? '.png' : File.extname(file_name)])
      tempfile.binmode
      tempfile.write(Base64.decode64(input['thumbnail_base64']))
      tempfile.rewind

      course.thumbnail.attach(
        io: tempfile,
        filename: file_name,
        content_type: file_name.end_with?('.svg') ? 'image/svg+xml' : 'image/png'
      )
    end

    # ── 2. Create Cohort (shown in Reports > Overview header) ─
    cohort_data = input['cohort'] || { 'name' => 'Default Cohort' }
    cohort = Cohort.create!(
      name: cohort_data['name'] || 'Default Cohort',
      description: cohort_data['description'] || '',
      course: course,
      ends_at: cohort_data['ends_at'] ? Time.parse(cohort_data['ends_at']) : nil
    )
    course.update!(default_cohort: cohort)

    # ── 3. Assign Admin as Course Author ──────────────────────
    admin_user = User.first
    if admin_user
      CourseAuthor.find_or_create_by!(course: course, user: admin_user)
    end

    # ── 3b. Enroll Admin as Faculty/Coach ─────────────────────
    # Coaches can review submissions and grade them (Reports > Submissions)
    if input['enroll_admin_as_coach'] && admin_user
      faculty = Faculty.find_or_create_by!(user: admin_user) do |f|
        f.category = 'team'
      end
      FacultyCohortEnrollment.find_or_create_by!(faculty: faculty, cohort: cohort)
    end

    # ── 4. Create Evaluation Criteria ─────────────────────────
    eval_criteria_map = {}
    if input['evaluation_criteria']
      input['evaluation_criteria'].each do |ec_data|
        ec = EvaluationCriterion.create!(
          course: course,
          name: ec_data['name'],
          max_grade: ec_data['max_grade'],
          grade_labels: ec_data['grade_labels']
        )
        eval_criteria_map[ec_data['name']] = ec
      end
    end

    # ── 5. Create Community for Discuss Tab ───────────────────
    if input['create_community']
      community_name = input['community_name'] || (input['title'] + ' Community')
      community = Community.create!(
        name: community_name,
        school: school,
        target_linkable: true
      )
      CommunityCourseConnection.create!(
        community: community,
        course: course
      )
    end

    # ── 6. Build the Curriculum Hierarchy ─────────────────────
    # Track all assignments by lesson title for prerequisite linking (second pass)
    all_assignments_by_title = {}

    input['levels'].each do |level_data|
      level = Level.create!(
        course: course,
        name: level_data['name'],
        number: level_data['number'],
        description: level_data['description'] || '',
        unlock_at: level_data['unlock_at'] ? Time.parse(level_data['unlock_at']) : nil
      )

      (level_data['modules'] || []).each_with_index do |module_data, m_index|
        target_group = TargetGroup.create!(
          level: level,
          name: module_data['name'],
          description: module_data['description'] || '',
          sort_index: m_index
        )

        (module_data['lessons'] || []).each_with_index do |lesson_data, l_index|

          # ── 6a. Create Target (Lesson) ──────────────────────
          target = Target.create!(
            target_group: target_group,
            title: lesson_data['title'],
            description: lesson_data['description'] || '',
            sort_index: l_index,
            visibility: lesson_data['visibility'] || 'live',
            target_action_type: 'Todo',
            resubmittable: lesson_data['resubmittable'].nil? ? true : lesson_data['resubmittable'],
            call_to_action: lesson_data['call_to_action'] || '',
            review_checklist: lesson_data['review_checklist'] || []
          )

          # ── 6b. Create Content Blocks (Learn Tab) ───────────
          target_version = TargetVersion.create!(target: target)

          content_blocks = lesson_data['content_blocks']
          if content_blocks && content_blocks.any?
            content_blocks.each_with_index do |cb_data, cb_index|
              block_type = cb_data['block_type'] || 'markdown'
              content_hash = case block_type
                             when 'markdown'
                               { 'markdown' => cb_data['content'] || '' }
                             when 'embed'
                               { 'url' => cb_data['content'] || '', 'embed_code' => '', 'request_source' => 'User' }
                             when 'image'
                               # Only caption + width in content; url/filename come from ActiveStorage
                               { 
                                 'caption' => cb_data['caption'] || '',
                                 'width' => cb_data['width'] || 'Auto'
                               }
                             when 'audio'
                               {
                                 'title' => cb_data['title'] || '',
                               }
                             when 'file'
                               {
                                 'title' => cb_data['title'] || '',
                               }
                             else
                               { 'markdown' => cb_data['content'] || '' }
                             end
              cb = ContentBlock.create!(
                block_type: block_type,
                content: content_hash,
                sort_index: cb_index,
                target_version: target_version
              )

              # Attach file via ActiveStorage for image/audio/file blocks.
              # CRITICAL: The frontend ReScript decoder REQUIRES fileUrl for image blocks.
              # If we create an image ContentBlock without an attached file, the entire
              # TargetDetails JSON decode fails and the UI shows infinite skeleton loaders.
              if ['image', 'audio', 'file'].include?(block_type)
                file_name = cb_data['filename'] || 'image.png'
                content_type_map = { 'image' => 'image/svg+xml', 'audio' => 'audio/mpeg', 'file' => 'application/octet-stream' }
                
                file_data = nil
                file_content_type = content_type_map[block_type]

                if cb_data['base64_data']
                  # Real image data provided (base64-encoded by the host TypeScript process)
                  file_data = Base64.decode64(cb_data['base64_data'])
                  file_content_type = 'image/png'
                  file_name = cb_data['filename'] || 'image.png'
                elsif block_type == 'image'
                  # No real image available — generate an attractive SVG placeholder.
                  # This ensures the block ALWAYS has a valid file so the frontend
                  # ReScript decoder never crashes. The placeholder includes:
                  # - Professional gradient background
                  # - Camera/image icon
                  # - Caption text from the content block
                  caption_text = (content_hash['caption'] || 'Image').to_s
                  # Escape XML special characters for safe SVG embedding
                  safe_caption = caption_text
                    .gsub('&', '&amp;')
                    .gsub('<', '&lt;')
                    .gsub('>', '&gt;')
                    .gsub('"', '&quot;')
                    .gsub("'", '&apos;')
                  # Truncate long captions
                  safe_caption = safe_caption.length > 60 ? safe_caption[0..57] + '...' : safe_caption
                  
                  file_data = %{<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1e293b"/>
      <stop offset="100%" style="stop-color:#334155"/>
    </linearGradient>
  </defs>
  <rect width="800" height="450" fill="url(#bg)" rx="12"/>
  <g transform="translate(400,180)" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="-32" y="-28" width="64" height="56" rx="6"/>
    <circle cx="0" cy="-4" r="14"/>
    <path d="M-32 18 L-14 0 L6 18 L18 8 L32 22"/>
    <circle cx="16" cy="-14" r="4" fill="#94a3b8"/>
  </g>
  <text x="400" y="260" text-anchor="middle" fill="#cbd5e1" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="600">#{safe_caption}</text>
  <text x="400" y="290" text-anchor="middle" fill="#64748b" font-family="system-ui,-apple-system,sans-serif" font-size="13">AI-generated image placeholder</text>
</svg>}
                  file_name = 'placeholder.svg'
                  file_content_type = 'image/svg+xml'
                end

                if file_data
                  require 'tempfile'
                  ext = file_name.end_with?('.svg') ? '.svg' : '.png'
                  tempfile = Tempfile.new([File.basename(file_name, '.*'), ext])
                  tempfile.binmode
                  tempfile.write(file_data)
                  tempfile.rewind
                  
                  cb.file.attach(
                    io: tempfile,
                    filename: file_name,
                    content_type: file_content_type
                  )
                else
                  # No file data available for audio/file block — remove the block
                  # to prevent frontend decode crash
                  cb.destroy!
                end
              end
            end
          elsif lesson_data['body']
            ContentBlock.create!(
              block_type: 'markdown',
              content: { 'markdown' => lesson_data['body'] },
              sort_index: 0,
              target_version: target_version
            )
          else
            ContentBlock.create!(
              block_type: 'markdown',
              content: { 'markdown' => '' },
              sort_index: 0,
              target_version: target_version
            )
          end

          # ── 6c. Create Assignment (Submissions Tab) ─────────
          if lesson_data['assignment']
            a_data = lesson_data['assignment']

            assignment = Assignment.create!(
              target: target,
              role: a_data['role'] || 'student',
              milestone: a_data['milestone'] || false,
              milestone_number: a_data['milestone_number'],
              discussion: a_data['discussion'] || false,
              allow_anonymous: a_data['allow_anonymous'] || false,
              completion_instructions: a_data['completion_instructions'] || '',
              checklist: a_data['checklist'] || []
            )

            # Track assignment by lesson title for prerequisite linking
            all_assignments_by_title[lesson_data['title']] = assignment

            # Link evaluation criteria to assignment
            # IMPORTANT: Quiz and evaluation_criteria are mutually exclusive in Pupilfirst.
            # If a quiz exists, do NOT attach evaluation criteria (otherwise quiz won't render).
            if !a_data['quiz'] && a_data['evaluation_criteria_names']
              a_data['evaluation_criteria_names'].each do |ec_name|
                ec = eval_criteria_map[ec_name]
                if ec
                  assignment.evaluation_criteria << ec
                end
              end
            end

            # ── 6d. Create Quiz (if provided) ─────────────────
            if a_data['quiz']
              q_data = a_data['quiz']
              quiz = Quiz.create!(
                title: q_data['title'],
                assignment: assignment
              )

              (q_data['questions'] || []).each do |qq_data|
                quiz_question = QuizQuestion.create!(
                  quiz: quiz,
                  question: qq_data['question'],
                  description: qq_data['description'] || ''
                )

                # Create answer options
                answer_objects = []
                (qq_data['answer_options'] || []).each do |ao_data|
                  ao = AnswerOption.create!(
                    quiz_question: quiz_question,
                    value: ao_data['value'],
                    hint: ao_data['hint'] || ''
                  )
                  answer_objects << ao
                end

                # Set correct answer
                correct_index = qq_data['correct_answer_index'] || 0
                if answer_objects[correct_index]
                  quiz_question.update!(correct_answer: answer_objects[correct_index])
                end
              end
            end
          end
        end
      end
    end

    # ── 7. Link Prerequisite Assignments (second pass) ────────
    input['levels'].each do |level_data|
      (level_data['modules'] || []).each do |module_data|
        (module_data['lessons'] || []).each do |lesson_data|
          next unless lesson_data['assignment'] && lesson_data['assignment']['prerequisite_targets']
          assignment = all_assignments_by_title[lesson_data['title']]
          next unless assignment
          lesson_data['assignment']['prerequisite_targets'].each do |prereq_title|
            prereq_assignment = all_assignments_by_title[prereq_title]
            if prereq_assignment
              ActiveRecord::Base.connection.execute(
                "INSERT INTO assignments_prerequisite_assignments (assignment_id, prerequisite_assignment_id) VALUES (#{assignment.id}, #{prereq_assignment.id}) ON CONFLICT DO NOTHING"
              )
            end
          end
        end
      end
    end

    # ── 8. Auto-enroll admin user as student ────────────────────
    admin_user = User.find_by(email: 'admin@example.com') || User.first
    if admin_user
      Student.find_or_create_by!(user: admin_user, cohort: cohort)
    end

    # ── Summary for Reports awareness ─────────────────────────
    milestone_count = Assignment.where(target: course.targets, milestone: true).count
    quiz_count = Quiz.joins(:assignment).where(assignments: { target: course.targets }).count
    assignment_count = Assignment.where(target: course.targets).count
    read_only_count = course.targets.count - assignment_count

    puts JSON.generate({
      success: true,
      course_id: course.id,
      details: {
        levels: course.levels.count,
        target_groups: course.target_groups.count,
        targets: course.targets.count,
        evaluation_criteria: eval_criteria_map.keys.count,
        has_community: input['create_community'] || false,
        cohort_name: cohort.name,
        reports_overview: {
          milestones: milestone_count,
          quizzes: quiz_count,
          graded_assignments: assignment_count - quiz_count,
          mark_as_read_lessons: read_only_count
        },
        coach_enrolled: input['enroll_admin_as_coach'] || false,
        student_enrolled: admin_user&.email
      }
    })
  end
rescue => e
  puts JSON.generate({ success: false, error: e.message, backtrace: e.backtrace&.first(5) })
end
`;
}

// ─────────────────────────────────────────────────────────────
// Execution Queue — Ensures only one docker exec runs at a time
// ─────────────────────────────────────────────────────────────

const generatorQueue: Array<() => void> = [];
let generatorRunning = false;

function enqueueGenerator<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const run = async () => {
      generatorRunning = true;
      try {
        const result = await fn();
        resolve(result);
      } catch (err) {
        reject(err);
      } finally {
        generatorRunning = false;
        const next = generatorQueue.shift();
        if (next) next();
      }
    };
    if (generatorRunning) {
      generatorQueue.push(run);
    } else {
      run();
    }
  });
}

// ─────────────────────────────────────────────────────────────
// Course Generator — Executes Ruby via Docker (sequential + timeout)
// ─────────────────────────────────────────────────────────────

const GENERATOR_TIMEOUT_MS = 180_000; // 3 minute timeout for full course creation

function execGeneratorScript(rubyScript: string, courseTitle: string): Promise<{ success: boolean; [key: string]: any }> {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (result: { success: boolean; [key: string]: any }) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    // Execute the script using docker compose
    const child = spawn('docker', ['compose', 'exec', '-T', 'web', 'bundle', 'exec', 'rails', 'runner', '-'], {
      cwd: '/home/ayush/Projects/pupil-first/pupilfirst-master/pupilfirst'
    });

    // Timeout safety net — kill hung processes
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      settle({ success: false, error: `Course generation for '${courseTitle}' timed out after ${GENERATOR_TIMEOUT_MS / 1000}s` });
    }, GENERATOR_TIMEOUT_MS);

    let output = '';
    let errorOutput = '';

    child.stdout.on('data', (data: Buffer) => {
      output += data.toString();
    });

    child.stderr.on('data', (data: Buffer) => {
      errorOutput += data.toString();
    });

    child.on('close', (code: number | null) => {
      clearTimeout(timer);
      try {
        // Extract the last JSON line from stdout
        const lines = output.trim().split('\n');
        let jsonLine = '';
        for (let i = lines.length - 1; i >= 0; i--) {
          const trimmed = lines[i].trim();
          if (trimmed.startsWith('{')) {
            jsonLine = trimmed;
            break;
          }
        }
        const result = JSON.parse(jsonLine);
        settle(result);
      } catch (e) {
        settle({
          success: false,
          error: `Failed to parse script output. Code: ${code}. Stdout: ${output.trim().slice(-500)}. Stderr: ${errorOutput.trim().slice(-500)}`
        });
      }
    });

    child.on('error', (err: Error) => {
      clearTimeout(timer);
      settle({ success: false, error: `Spawn error: ${err.message}` });
    });

    // Write script to stdin and close
    child.stdin.write(rubyScript);
    child.stdin.end();
  });
}

export async function generateCourse(data: CourseData): Promise<{ success: boolean; [key: string]: any }> {
  // ── Pre-process: Inject base64 data for file-backed content blocks ──
  // The Ruby script runs inside Docker and can't access host files directly.
  // We read the files on the host, base64-encode them, and inject into the payload.
  let imageStats = { found: 0, missing: 0, placeholders: 0 };

  for (const level of data.levels || []) {
    for (const mod of level.modules || []) {
      for (const lesson of mod.lessons || []) {
        for (const cb of lesson.content_blocks || []) {
          if (!['image', 'audio', 'file'].includes(cb.block_type)) continue;
          
          // Skip if already has base64 data
          if (cb.base64_data) {
            imageStats.found++;
            continue;
          }

          // Try to resolve the file from the url field
          let resolved = false;
          if (cb.url) {
            // Try multiple path formats
            const candidates = [
              cb.url,
              cb.url.replace(/^file:\/\//, ''),
              cb.url.replace(/^file:\/\/\//, '/'),
            ];

            for (const candidate of candidates) {
              try {
                if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
                  const fileData = fs.readFileSync(candidate);
                  cb.base64_data = fileData.toString('base64');
                  if (!cb.filename) {
                    cb.filename = candidate.split('/').pop() || 'image.png';
                  }
                  imageStats.found++;
                  resolved = true;
                  break;
                }
              } catch (e) {
                // Try next candidate
              }
            }
          }

          if (!resolved && cb.block_type === 'image') {
            // Image will get an SVG placeholder from the Ruby script
            imageStats.placeholders++;
            console.error(`[CourseGenerator] Image block "${cb.caption || 'untitled'}" has no file — SVG placeholder will be used`);
          } else if (!resolved) {
            imageStats.missing++;
            console.error(`[CourseGenerator] ${cb.block_type} block has no resolvable file at: ${cb.url || '(no url)'}`);
          }
        }
      }
    }
  }

  // Also process the course thumbnail
  if (data.thumbnail_url) {
    const candidates = [
      data.thumbnail_url,
      data.thumbnail_url.replace(/^file:\/\//, ''),
      data.thumbnail_url.replace(/^file:\/\/\//, '/'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const fileData = fs.readFileSync(candidate);
        (data as any).thumbnail_base64 = fileData.toString('base64');
        (data as any).thumbnail_filename = candidate.split('/').pop() || 'thumbnail.png';
        console.error(`[CourseGenerator] Found thumbnail file at: ${candidate}`);
        break;
      }
    }
  }

  console.error(`[CourseGenerator] Image stats: ${imageStats.found} found, ${imageStats.placeholders} placeholders, ${imageStats.missing} missing`);

  const base64Json = Buffer.from(JSON.stringify(data)).toString('base64');
  const rubyScript = generateRubyScript(base64Json);
  return enqueueGenerator(() => execGeneratorScript(rubyScript, data.title));
}
