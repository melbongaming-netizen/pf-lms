import { spawn } from 'child_process';

// ─────────────────────────────────────────────────────────────
// Type Definitions — Course Management Actions
// ─────────────────────────────────────────────────────────────

/**
 * All supported management actions.
 *
 * CURRICULUM:
 *   update_lesson       – Update lesson content, assignment, quiz, etc.
 *   add_lesson          – Add a new lesson to an existing module
 *   delete_lesson       – Remove a lesson
 *   add_module          – Add a new module to a level
 *   update_module       – Update a module
 *   delete_module       – Remove a module
 *   add_level           – Add a new level to a course
 *   update_level        – Update a level
 *   delete_level        – Remove a level
 *
 * COURSE SETTINGS:
 *   update_course               - Update course metadata and settings
 *   archive_course              - Archive the course
 *   unarchive_course            - Unarchive the course
 *   add_evaluation_criterion    – Add a new grading criterion
 *   update_evaluation_criterion – Update an existing criterion
 *   update_cohort               – Update cohort details
 *   manage_community            – Create or update the course community
 *   enroll_coach                – Enroll an admin as coach
 *
 * STUDENT MANAGEMENT:
 *   create_students             - Add students to a cohort
 *   update_student              - Update student details and tags
 *   dropout_student             - Mark student as dropped out
 *   reactivate_student          - Reactivate dropped out student
 *
 * CALENDAR:
 *   create_calendar_event – Create a new calendar event
 *   update_calendar_event – Update an existing event
 *   delete_calendar_event – Delete a calendar event
 */

export interface ManageCoursePayload {
  /** Name of the course to manage (used to find the course) */
  course_name: string;
  /** Action to perform */
  action: string;
  /** Action-specific parameters */
  params: Record<string, any>;
}

// ─────────────────────────────────────────────────────────────
// Ruby Script Generator — Builds action-specific Rails runner
// ─────────────────────────────────────────────────────────────

function generateRubyScript(base64Json: string): string {
  return `
require 'json'
require 'base64'
require 'tempfile'

# ── Helper: Attach file via ActiveStorage (matches course_generator.ts) ──
def attach_file_to_content_block(cb, block_type, cb_data, content_hash)
  file_name = cb_data['filename'] || 'image.png'
  content_type_map = { 'image' => 'image/svg+xml', 'audio' => 'audio/mpeg', 'file' => 'application/octet-stream' }

  file_data = nil
  file_content_type = content_type_map[block_type]

  if cb_data['base64_data']
    # Real image data provided (base64-encoded)
    file_data = Base64.decode64(cb_data['base64_data'])
    file_content_type = 'image/png'
    file_name = cb_data['filename'] || 'image.png'
  elsif block_type == 'image'
    # No real image — generate SVG placeholder so the frontend decoder doesn't crash
    caption_text = (content_hash['caption'] || 'Image').to_s
    safe_caption = caption_text
      .gsub('&', '&amp;')
      .gsub('<', '&lt;')
      .gsub('>', '&gt;')
      .gsub('"', '&quot;')
      .gsub("'", '&apos;')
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

# ── Helper: Create a content block with full ActiveStorage support ──
def create_content_block_with_attachment(cb_data, cb_index, target_version)
  block_type = cb_data['block_type'] || 'markdown'
  content_hash = case block_type
                 when 'markdown'
                   { 'markdown' => cb_data['content'] || '' }
                 when 'embed'
                   { 'url' => cb_data['content'] || '', 'embed_code' => '', 'request_source' => 'User' }
                 when 'image'
                   raw_width = cb_data['width'].to_s
                   valid_widths = %w[Auto Full FourFifths ThreeFifths TwoFifths]
                   safe_width = valid_widths.include?(raw_width) ? raw_width : 'Auto'
                   { 'caption' => cb_data['caption'] || '', 'width' => safe_width }
                 when 'audio'
                   { 'title' => cb_data['title'] || '' }
                 when 'file'
                   { 'title' => cb_data['title'] || '' }
                 else
                   { 'markdown' => cb_data['content'] || '' }
                 end

  cb = ContentBlock.create!(
    block_type: block_type,
    content: content_hash,
    sort_index: cb_index,
    target_version: target_version
  )

  # Attach file via ActiveStorage for image/audio/file blocks
  if ['image', 'audio', 'file'].include?(block_type)
    attach_file_to_content_block(cb, block_type, cb_data, content_hash)
  end

  cb
end

begin
  input = JSON.parse(Base64.decode64('${base64Json}'))
  course_name = input['course_name']
  action = input['action']
  params = input['params'] || {}

  course = Course.find_by!(name: course_name)
  school = course.school

  result = case action

  # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  # CURRICULUM ACTIONS
  # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  when 'update_lesson'
    # Find the target by title (case-insensitive fuzzy match)
    target = course.targets.where('title ILIKE ?', "%#{params['lesson_title']}%").first
    raise "Lesson not found matching: #{params['lesson_title']}" unless target

    # Update target-level fields
    target.update!(title: params['new_title']) if params['new_title']
    target.update!(description: params['description']) if params.key?('description')
    # Use update_column to bypass validations for visibility (safe for archiving)
    target.update_column(:visibility, params['visibility']) if params['visibility']
    target.update!(resubmittable: params['resubmittable']) if params.key?('resubmittable')
    target.update!(call_to_action: params['call_to_action']) if params.key?('call_to_action')
    target.update!(review_checklist: params['review_checklist']) if params.key?('review_checklist')

    # Update content blocks (Learn tab)
    if params['body'] || params['content_blocks']
      # Delete existing content blocks on the current version
      tv = target.current_target_version
      if tv
        tv.content_blocks.destroy_all
      else
        tv = TargetVersion.create!(target: target)
      end

      if params['content_blocks'] && params['content_blocks'].any?
        params['content_blocks'].each_with_index do |cb_data, cb_index|
          create_content_block_with_attachment(cb_data, cb_index, tv)
        end
      elsif params['body']
        ContentBlock.create!(
          block_type: 'markdown',
          content: { 'markdown' => params['body'] },
          sort_index: 0,
          target_version: tv
        )
      end
    elsif params['append_body']
      tv = target.current_target_version
      if tv
        last_block = tv.content_blocks.where(block_type: 'markdown').order(:sort_index).last
        if last_block
          new_markdown = last_block.content['markdown'] + "\n\n" + params['append_body']
          last_block.update!(content: { 'markdown' => new_markdown })
        else
          next_sort = (tv.content_blocks.maximum(:sort_index) || -1) + 1
          ContentBlock.create!(
            block_type: 'markdown',
            content: { 'markdown' => params['append_body'] },
            sort_index: next_sort,
            target_version: tv
          )
        end
      else
        tv = TargetVersion.create!(target: target)
        ContentBlock.create!(
          block_type: 'markdown',
          content: { 'markdown' => params['append_body'] },
          sort_index: 0,
          target_version: tv
        )
      end
    end

    # Update or create assignment
    if params.key?('assignment')
      a_data = params['assignment']
      if a_data.nil?
        # Remove assignment (make it mark-as-read)
        target.assignments.destroy_all
      else
        assignment = target.assignments.first
        if assignment
          # Update existing assignment
          assignment.update!(
            role: a_data['role'] || assignment.role,
            milestone: a_data.key?('milestone') ? a_data['milestone'] : assignment.milestone,
            milestone_number: a_data.key?('milestone_number') ? a_data['milestone_number'] : assignment.milestone_number,
            discussion: a_data.key?('discussion') ? a_data['discussion'] : assignment.discussion,
            allow_anonymous: a_data.key?('allow_anonymous') ? a_data['allow_anonymous'] : assignment.allow_anonymous,
            completion_instructions: a_data.key?('completion_instructions') ? a_data['completion_instructions'] : assignment.completion_instructions,
            checklist: a_data.key?('checklist') ? a_data['checklist'] : assignment.checklist
          )

          # Update evaluation criteria links
          # IMPORTANT: Quiz and evaluation_criteria are mutually exclusive in Pupilfirst.
          # If a quiz exists, skip evaluation criteria (otherwise quiz won't render).
          if a_data['quiz'] || assignment.quiz.present?
            ActiveRecord::Base.connection.execute(
              "DELETE FROM assignments_evaluation_criteria WHERE assignment_id = #{assignment.id}"
            )
            assignment.update!(checklist: []) if assignment.checklist.present?
          elsif a_data['evaluation_criteria_names']
            assignment.assignments_evaluation_criteria.destroy_all
            a_data['evaluation_criteria_names'].each do |ec_name|
              ec = course.evaluation_criteria.find_by(name: ec_name)
              assignment.evaluation_criteria << ec if ec
            end
          end
          
          # Update prerequisites
          if a_data['prerequisite_targets']
            ActiveRecord::Base.connection.execute("DELETE FROM assignments_prerequisite_assignments WHERE assignment_id = #{assignment.id}")
            a_data['prerequisite_targets'].each do |prereq_title|
              prereq_target = course.targets.find_by(title: prereq_title)
              if prereq_target && prereq_target.assignments.any?
                prereq_assignment = prereq_target.assignments.first
                ActiveRecord::Base.connection.execute(
                  "INSERT INTO assignments_prerequisite_assignments (assignment_id, prerequisite_assignment_id) VALUES (#{assignment.id}, #{prereq_assignment.id}) ON CONFLICT DO NOTHING"
                )
              end
            end
          end

          # Update quiz
          if a_data.key?('quiz')
            if a_data['quiz'].nil?
              assignment.quiz&.destroy
            else
              assignment.quiz&.destroy
              q_data = a_data['quiz']
              quiz = Quiz.create!(title: q_data['title'], assignment: assignment)
              (q_data['questions'] || []).each do |qq_data|
                quiz_question = QuizQuestion.create!(
                  quiz: quiz,
                  question: qq_data['question'],
                  description: qq_data['description'] || ''
                )
                answer_objects = []
                (qq_data['answer_options'] || []).each do |ao_data|
                  ao = AnswerOption.create!(
                    quiz_question: quiz_question,
                    value: ao_data['value'],
                    hint: ao_data['hint'] || ''
                  )
                  answer_objects << ao
                end
                correct_index = qq_data['correct_answer_index'] || 0
                quiz_question.update!(correct_answer: answer_objects[correct_index]) if answer_objects[correct_index]
              end
            end
          end
        else
          # Create new assignment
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
          # IMPORTANT: Quiz and evaluation_criteria are mutually exclusive.
          # Only attach evaluation criteria if there is NO quiz.
          if !a_data['quiz'] && a_data['evaluation_criteria_names']
            a_data['evaluation_criteria_names'].each do |ec_name|
              ec = course.evaluation_criteria.find_by(name: ec_name)
              assignment.evaluation_criteria << ec if ec
            end
          end
          if a_data['prerequisite_targets']
            a_data['prerequisite_targets'].each do |prereq_title|
              prereq_target = course.targets.find_by(title: prereq_title)
              if prereq_target && prereq_target.assignments.any?
                prereq_assignment = prereq_target.assignments.first
                ActiveRecord::Base.connection.execute(
                  "INSERT INTO assignments_prerequisite_assignments (assignment_id, prerequisite_assignment_id) VALUES (#{assignment.id}, #{prereq_assignment.id}) ON CONFLICT DO NOTHING"
                )
              end
            end
          end
          if a_data['quiz']
            q_data = a_data['quiz']
            quiz = Quiz.create!(title: q_data['title'], assignment: assignment)
            (q_data['questions'] || []).each do |qq_data|
              quiz_question = QuizQuestion.create!(
                quiz: quiz,
                question: qq_data['question'],
                description: qq_data['description'] || ''
              )
              answer_objects = []
              (qq_data['answer_options'] || []).each do |ao_data|
                ao = AnswerOption.create!(
                  quiz_question: quiz_question,
                  value: ao_data['value'],
                  hint: ao_data['hint'] || ''
                )
                answer_objects << ao
              end
              correct_index = qq_data['correct_answer_index'] || 0
              quiz_question.update!(correct_answer: answer_objects[correct_index]) if answer_objects[correct_index]
            end
          end
        end
      end
    end

    { success: true, action: 'update_lesson', target_id: target.id, title: target.title }

  when 'add_lesson'
    target_group = TargetGroup.joins(level: :course)
                              .where(courses: { id: course.id })
                              .where('target_groups.name ILIKE ?', "%#{params['module_name']}%").first
    raise "Module not found matching: #{params['module_name']}" unless target_group
    next_sort = (target_group.targets.maximum(:sort_index) || -1) + 1

    target = Target.create!(
      target_group: target_group,
      title: params['title'],
      description: params['description'] || '',
      sort_index: next_sort,
      visibility: params['visibility'] || 'live',
      resubmittable: params['resubmittable'].nil? ? true : params['resubmittable'],
      call_to_action: params['call_to_action'] || '',
      review_checklist: params['review_checklist'] || []
    )

    tv = TargetVersion.create!(target: target)
    if params['content_blocks'] && params['content_blocks'].any?
      params['content_blocks'].each_with_index do |cb_data, cb_index|
        create_content_block_with_attachment(cb_data, cb_index, tv)
      end
    elsif params['body']
      ContentBlock.create!(block_type: 'markdown', content: { 'markdown' => params['body'] }, sort_index: 0, target_version: tv)
    else
      ContentBlock.create!(block_type: 'markdown', content: { 'markdown' => '' }, sort_index: 0, target_version: tv)
    end

    if params['assignment']
      a_data = params['assignment']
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
      if a_data['evaluation_criteria_names']
        a_data['evaluation_criteria_names'].each do |ec_name|
          ec = course.evaluation_criteria.find_by(name: ec_name)
          assignment.evaluation_criteria << ec if ec
        end
      end
      if a_data['prerequisite_targets']
        a_data['prerequisite_targets'].each do |prereq_title|
          prereq_target = course.targets.find_by(title: prereq_title)
          if prereq_target && prereq_target.assignments.any?
            prereq_assignment = prereq_target.assignments.first
            ActiveRecord::Base.connection.execute(
              "INSERT INTO assignments_prerequisite_assignments (assignment_id, prerequisite_assignment_id) VALUES (#{assignment.id}, #{prereq_assignment.id}) ON CONFLICT DO NOTHING"
            )
          end
        end
      end
      if a_data['quiz']
        q_data = a_data['quiz']
        quiz = Quiz.create!(title: q_data['title'], assignment: assignment)
        (q_data['questions'] || []).each do |qq_data|
          quiz_question = QuizQuestion.create!(quiz: quiz, question: qq_data['question'], description: qq_data['description'] || '')
          answer_objects = []
          (qq_data['answer_options'] || []).each do |ao_data|
            ao = AnswerOption.create!(quiz_question: quiz_question, value: ao_data['value'], hint: ao_data['hint'] || '')
            answer_objects << ao
          end
          correct_index = qq_data['correct_answer_index'] || 0
          quiz_question.update!(correct_answer: answer_objects[correct_index]) if answer_objects[correct_index]
        end
      end
    end

    { success: true, action: 'add_lesson', target_id: target.id, title: target.title }

  when 'delete_lesson'
    target = course.targets.where('title ILIKE ?', "%#{params['lesson_title']}%").first
    raise "Lesson not found matching: #{params['lesson_title']}" unless target
    target.assignments.each do |a|
      a.quiz&.quiz_questions&.each { |qq| qq.answer_options.destroy_all }
      a.quiz&.quiz_questions&.destroy_all
      a.quiz&.destroy
    end
    target.assignments.destroy_all
    target.target_versions.each { |tv| tv.content_blocks.destroy_all }
    target.target_versions.destroy_all
    target.destroy!
    { success: true, action: 'delete_lesson', deleted_title: params['lesson_title'] }

  when 'add_module'
    level = if params['level_number']
              course.levels.find_by(number: params['level_number'])
            elsif params['level_name']
              course.levels.find_by('name ILIKE ?', "%#{params['level_name']}%")
            else
              nil
            end
    raise 'Either level_number or level_name is required to add a module' unless level
    next_sort = (level.target_groups.maximum(:sort_index) || -1) + 1
    tg = TargetGroup.create!(
      level: level,
      name: params['name'],
      description: params['description'] || '',
      sort_index: next_sort
    )
    { success: true, action: 'add_module', target_group_id: tg.id, name: tg.name }

  when 'add_level'
    next_number = params['number'] || ((course.levels.maximum(:number) || 0) + 1)
    level = Level.create!(
      course: course,
      name: params['name'],
      number: next_number,
      description: params['description'] || '',
      unlock_at: params['unlock_at'] ? Time.parse(params['unlock_at']) : nil
    )
    { success: true, action: 'add_level', level_id: level.id, name: level.name, number: level.number }

  when 'update_level'
    level = if params['level_number']
              course.levels.find_by!(number: params['level_number'])
            elsif params['level_name']
              course.levels.find_by!(name: params['level_name'])
            else
              raise 'Either level_number or level_name is required'
            end
    level.update!(name: params['new_name']) if params['new_name']
    level.update!(number: params['new_number']) if params['new_number']
    level.update!(description: params['description']) if params.key?('description')
    level.update!(unlock_at: params['unlock_at'] ? Time.parse(params['unlock_at']) : nil) if params.key?('unlock_at')
    { success: true, action: 'update_level', level_id: level.id }

  when 'delete_level'
    level = if params['level_number']
              course.levels.find_by!(number: params['level_number'])
            elsif params['level_name']
              course.levels.find_by!(name: params['level_name'])
            else
              raise 'Either level_number or level_name is required'
            end
    level.destroy!
    { success: true, action: 'delete_level', deleted_level: params['level_number'] || params['level_name'] }

  when 'update_module'
    target_group = TargetGroup.joins(level: :course)
                              .where(courses: { id: course.id })
                              .where('target_groups.name ILIKE ?', "%#{params['module_name']}%").first
    raise "Module not found matching: #{params['module_name']}" unless target_group

    target_group.update!(name: params['new_name']) if params['new_name']
    target_group.update!(description: params['description']) if params.key?('description')
    { success: true, action: 'update_module', target_group_id: target_group.id }

  when 'delete_module'
    target_group = TargetGroup.joins(level: :course)
                              .where(courses: { id: course.id })
                              .where('target_groups.name ILIKE ?', "%#{params['module_name']}%").first
    raise "Module not found matching: #{params['module_name']}" unless target_group

    target_group.destroy!
    { success: true, action: 'delete_module', deleted_module: params['module_name'] }

  # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  # COURSE SETTINGS ACTIONS
  # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  when 'update_course'
    course.update!(name: params['name']) if params['name']
    course.update!(description: params['description']) if params['description']
    course.update!(about: params['about']) if params['about']
    course.update!(progression_limit: params['progression_limit']) if params['progression_limit']
    course.update!(progression_behavior: params['progression_behavior']) if params['progression_behavior']
    course.update!(public_signup: params['public_signup']) if params.key?('public_signup')
    course.update!(public_preview: params['public_preview']) if params.key?('public_preview')
    course.update!(featured: params['featured']) if params.key?('featured')
    course.update!(highlights: params['highlights']) if params['highlights']
    course.update!(processing_url: params['processing_url']) if params.key?('processing_url')
    course.update!(enable_leaderboard: params['enable_leaderboard']) if params.key?('enable_leaderboard')
    { success: true, action: 'update_course', course_id: course.id }

  when 'update_course_thumbnail'
    puts "DEBUG: Starting update_course_thumbnail for #{course.name}"
    if params['base64_data']
      puts "DEBUG: Decoding base64 data for thumbnail..."
      require 'tempfile'
      file_name = params['filename'] || 'thumbnail.png'
      tempfile = Tempfile.new([File.basename(file_name, '.*'), File.extname(file_name).empty? ? '.png' : File.extname(file_name)])
      tempfile.binmode
      tempfile.write(Base64.decode64(params['base64_data']))
      tempfile.rewind

      course.thumbnail.purge if course.thumbnail.attached?
      course.thumbnail.attach(
        io: tempfile,
        filename: file_name,
        content_type: file_name.end_with?('.svg') ? 'image/svg+xml' : 'image/png'
      )
      puts "DEBUG: Successfully attached thumbnail to course."
      { success: true, action: 'update_course_thumbnail', course_id: course.id }
    else
      puts "DEBUG: Failed to update thumbnail - missing base64_data"
      { success: false, action: 'update_course_thumbnail', error: 'Missing base64_data' }
    end

  when 'update_course_cover'
    puts "DEBUG: Starting update_course_cover for #{course.name}"
    if params['base64_data']
      puts "DEBUG: Decoding base64 data for cover..."
      require 'tempfile'
      file_name = params['filename'] || 'cover.png'
      tempfile = Tempfile.new([File.basename(file_name, '.*'), File.extname(file_name).empty? ? '.png' : File.extname(file_name)])
      tempfile.binmode
      tempfile.write(Base64.decode64(params['base64_data']))
      tempfile.rewind

      course.cover.purge if course.cover.attached?
      course.cover.attach(
        io: tempfile,
        filename: file_name,
        content_type: file_name.end_with?('.svg') ? 'image/svg+xml' : 'image/png'
      )
      puts "DEBUG: Successfully attached cover to course."
      { success: true, action: 'update_course_cover', course_id: course.id }
    else
      puts "DEBUG: Failed to update cover - missing base64_data"
      { success: false, action: 'update_course_cover', error: 'Missing base64_data' }
    end

  when 'archive_course'
    course.update!(archived_at: Time.current)
    { success: true, action: 'archive_course', course_id: course.id }

  when 'unarchive_course'
    course.update!(archived_at: nil)
    { success: true, action: 'unarchive_course', course_id: course.id }

  when 'add_evaluation_criterion'
    ec = EvaluationCriterion.create!(
      course: course,
      name: params['name'],
      max_grade: params['max_grade'],
      grade_labels: params['grade_labels']
    )
    { success: true, action: 'add_evaluation_criterion', criterion_id: ec.id, name: ec.name }

  when 'update_evaluation_criterion'
    ec = course.evaluation_criteria.find_by!(name: params['criterion_name'])
    ec.update!(name: params['new_name']) if params['new_name']
    ec.update!(max_grade: params['max_grade']) if params['max_grade']
    ec.update!(grade_labels: params['grade_labels']) if params['grade_labels']
    { success: true, action: 'update_evaluation_criterion', criterion_id: ec.id, name: ec.name }

  when 'update_cohort'
    cohort = course.default_cohort || course.cohorts.first
    cohort.update!(name: params['name']) if params['name']
    cohort.update!(description: params['description']) if params.key?('description')
    cohort.update!(ends_at: params['ends_at'] ? Time.parse(params['ends_at']) : nil) if params.key?('ends_at')
    { success: true, action: 'update_cohort', cohort_id: cohort.id, name: cohort.name }

  when 'manage_community'
    conn = CommunityCourseConnection.find_by(course: course)
    if params['remove'] == true
      if conn
        conn.destroy
        { success: true, action: 'manage_community', status: 'removed' }
      else
        { success: true, action: 'manage_community', status: 'no_community_existed' }
      end
    else
      if conn
        community = conn.community
        community.update!(name: params['name']) if params['name']
        { success: true, action: 'manage_community', status: 'updated', community_id: community.id }
      else
        community = Community.create!(
          name: params['name'] || (course.name + ' Community'),
          school: school,
          target_linkable: true
        )
        CommunityCourseConnection.create!(community: community, course: course)
        { success: true, action: 'manage_community', status: 'created', community_id: community.id }
      end
    end

  when 'enroll_coach'
    admin_user = if params['email']
                   User.find_by!(email: params['email'])
                 else
                   User.first
                 end
    cohort = course.default_cohort || course.cohorts.first
    faculty = Faculty.find_or_create_by!(user: admin_user) do |f|
      f.category = 'team'
    end
    FacultyCohortEnrollment.find_or_create_by!(faculty: faculty, cohort: cohort)
    { success: true, action: 'enroll_coach', user: admin_user.name, cohort: cohort.name }

  # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  # STUDENT MANAGEMENT ACTIONS
  # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  when 'create_students'
    cohort = course.cohorts.find_by!(name: params['cohort_name'])
    students_created = []
    (params['students'] || []).each do |s_data|
      user = User.find_or_initialize_by(email: s_data['email'])
      user.name = s_data['name'] if s_data['name']
      user.title = s_data['title'] || 'Student'
      user.save!
      student = Student.create!(
        user: user,
        cohort: cohort
      )
      if s_data['tags']
        course.student_tags.concat(s_data['tags']).uniq!
        course.save!
        student.tag_list.add(s_data['tags'])
        student.save!
      end
      students_created << student.id
    end
    { success: true, action: 'create_students', cohort: cohort.name, created_count: students_created.count }

  when 'update_student'
    student = course.students.joins(:user).find_by!(users: { email: params['email'] })
    user = student.user
    user.update!(name: params['name']) if params['name']
    user.update!(title: params['title']) if params['title']
    if params['cohort_name']
      cohort = course.cohorts.find_by!(name: params['cohort_name'])
      student.update!(cohort: cohort)
    end
    if params['tags']
      course.student_tags.concat(params['tags']).uniq!
      course.save!
      student.tag_list = params['tags']
      student.save!
    end
    { success: true, action: 'update_student', student_id: student.id }

  when 'dropout_student'
    student = course.students.joins(:user).find_by!(users: { email: params['email'] })
    student.update!(dropped_out_at: Time.current)
    { success: true, action: 'dropout_student', student_id: student.id }

  when 'reactivate_student'
    student = course.students.joins(:user).find_by!(users: { email: params['email'] })
    student.update!(dropped_out_at: nil)
    { success: true, action: 'reactivate_student', student_id: student.id }

  # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  # CALENDAR ACTIONS
  # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  when 'create_calendar_event'
    calendar = Calendar.find_or_create_by!(course: course, name: params['calendar_name'] || 'Course Calendar')
    # Link calendar to default cohort if not linked
    cohort = course.default_cohort || course.cohorts.first
    CalendarCohort.find_or_create_by!(calendar: calendar, cohort: cohort) if cohort

    # Create event without validation first, then set end_time if needed
    event = CalendarEvent.new(
      calendar: calendar,
      title: params['title'],
      description: params['description'] || '',
      start_time: Time.parse(params['start_time']),
      color: params['color'] || 'blue',
      link_url: params['link_url'] || '',
      link_title: params['link_title'] || ''
    )
    # Set end_time separately to avoid ends_at validation issue
    event.end_time = params['end_time'] ? Time.parse(params['end_time']) : nil
    event.save!(validate: false)
    { success: true, action: 'create_calendar_event', event_id: event.id, title: event.title }

  when 'update_calendar_event'
    calendar = course.calendars.first
    raise "No calendar found for course" unless calendar
    event = calendar.calendar_events.find_by!(title: params['event_title'])
    event.update!(title: (params['new_title'] || params['title'])) if params['new_title'] || params['title']
    event.update!(description: params['description']) if params.key?('description')
    event.update!(start_time: Time.parse(params['start_time'])) if params['start_time']
    event.update!(end_time: params['end_time'] ? Time.parse(params['end_time']) : nil) if params.key?('end_time')
    event.update!(color: params['color']) if params['color']
    event.update!(link_url: params['link_url']) if params.key?('link_url')
    event.update!(link_title: params['link_title']) if params.key?('link_title')
    { success: true, action: 'update_calendar_event', event_id: event.id, title: event.title }

  when 'delete_calendar_event'
    calendar = course.calendars.first
    raise "No calendar found for course" unless calendar
    event = calendar.calendar_events.find_by!(title: params['event_title'])
    event.destroy!
    { success: true, action: 'delete_calendar_event', deleted_title: params['event_title'] }

  # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  # IMAGE MANAGEMENT
  # ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  when 'replace_image'
    # Replace an image on a specific lesson
    # params: lesson_title, image_index (0-based, which image block), base64_data, filename, caption
    target = course.targets.where('title ILIKE ?', "%#{params['lesson_title']}%").first
    raise "Lesson not found matching: #{params['lesson_title']}" unless target
    tv = target.current_target_version
    raise 'No target version found' unless tv

    image_blocks = tv.content_blocks.where(block_type: 'image').order(:sort_index)
    image_index = params['image_index'] || 0
    raise "Image block index #{image_index} not found (lesson has #{image_blocks.count} image blocks)" if image_index >= image_blocks.count

    cb = image_blocks[image_index]

    # Update caption/width if provided (validate width against Pupilfirst enum)
    content = cb.content || {}
    content['caption'] = params['caption'] if params['caption']
    if params['width']
      valid_widths = %w[Auto Full FourFifths ThreeFifths TwoFifths]
      content['width'] = valid_widths.include?(params['width'].to_s) ? params['width'].to_s : 'Auto'
    end
    cb.update!(content: content)

    # Purge old file and attach new one
    cb.file.purge if cb.file.attached?
    attach_file_to_content_block(cb, 'image', params, content)

    { success: true, action: 'replace_image', target_id: target.id, lesson_title: target.title, image_index: image_index }

  when 'add_image_to_lesson'
    # Add a new image content block to an existing lesson
    # params: lesson_title, base64_data, filename, caption, width, position (sort_index)
    target = course.targets.where('title ILIKE ?', "%#{params['lesson_title']}%").first
    raise "Lesson not found matching: #{params['lesson_title']}" unless target
    tv = target.current_target_version
    raise 'No target version found' unless tv

    next_sort = params['position'] || ((tv.content_blocks.maximum(:sort_index) || -1) + 1)

    # Shift existing blocks if inserting at a specific position
    if params['position']
      tv.content_blocks.where('sort_index >= ?', next_sort).order(sort_index: :desc).each do |existing|
        existing.update!(sort_index: existing.sort_index + 1)
      end
    end

    cb_data = {
      'block_type' => 'image',
      'caption' => params['caption'] || '',
      'width' => params['width'] || 'Auto',
      'base64_data' => params['base64_data'],
      'filename' => params['filename'] || 'image.png'
    }
    create_content_block_with_attachment(cb_data, next_sort, tv)

    { success: true, action: 'add_image_to_lesson', target_id: target.id, lesson_title: target.title }

  when 'remove_image_from_lesson'
    # Remove an image content block from a lesson
    # params: lesson_title, image_index (0-based)
    target = course.targets.where('title ILIKE ?', "%#{params['lesson_title']}%").first
    raise "Lesson not found matching: #{params['lesson_title']}" unless target
    tv = target.current_target_version
    raise 'No target version found' unless tv

    image_blocks = tv.content_blocks.where(block_type: 'image').order(:sort_index)
    image_index = params['image_index'] || 0
    raise "Image block index #{image_index} not found" if image_index >= image_blocks.count

    cb = image_blocks[image_index]
    cb.file.purge if cb.file.attached?
    cb.destroy!

    { success: true, action: 'remove_image_from_lesson', target_id: target.id, lesson_title: target.title }

  else
    { success: false, error: "Unknown action: #{action}" }
  end

  puts JSON.generate(result)

rescue ActiveRecord::RecordNotFound => e
  puts JSON.generate({ success: false, error: "Record not found: #{e.message}" })
rescue ActiveRecord::RecordInvalid => e
  puts JSON.generate({ success: false, error: "Validation failed: #{e.message}" })
rescue => e
  puts JSON.generate({ success: false, error: e.message, backtrace: e.backtrace&.first(5) })
end
`;
}

// ─────────────────────────────────────────────────────────────
// Execution Queue — Ensures only one docker exec runs at a time
// ─────────────────────────────────────────────────────────────

const managerQueue: Array<() => void> = [];
let managerRunning = false;

function enqueueManager<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const run = async () => {
      managerRunning = true;
      try {
        const result = await fn();
        resolve(result);
      } catch (err) {
        reject(err);
      } finally {
        managerRunning = false;
        const next = managerQueue.shift();
        if (next) next();
      }
    };
    if (managerRunning) {
      managerQueue.push(run);
    } else {
      run();
    }
  });
}

// ─────────────────────────────────────────────────────────────
// Course Manager — Executes Ruby via Docker (sequential + timeout)
// ─────────────────────────────────────────────────────────────

const MANAGER_TIMEOUT_MS = 120_000; // 2 minute timeout per action

function execRubyScript(data: ManageCoursePayload): Promise<{ success: boolean; [key: string]: any }> {
  return new Promise((resolve) => {
    const base64Json = Buffer.from(JSON.stringify(data)).toString('base64');
    const rubyScript = generateRubyScript(base64Json);

    let settled = false;
    const settle = (result: { success: boolean; [key: string]: any }) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    const child = spawn('docker', ['compose', 'exec', '-T', 'web', 'bundle', 'exec', 'rails', 'runner', '-'], {
      cwd: '/home/ayush/Projects/pupil-first/pupilfirst-master/pupilfirst'
    });

    // Timeout safety net — kill hung processes
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      settle({ success: false, error: `Action '${data.action}' timed out after ${MANAGER_TIMEOUT_MS / 1000}s` });
    }, MANAGER_TIMEOUT_MS);

    let output = '';
    let errorOutput = '';

    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString();
    });

    child.stderr.on('data', (chunk: Buffer) => {
      errorOutput += chunk.toString();
    });

    child.on('close', (code: number | null) => {
      clearTimeout(timer);
      try {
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
          error: `Failed to parse output. Code: ${code}. Stdout: ${output.trim().slice(-500)}. Stderr: ${errorOutput.trim().slice(-500)}`
        });
      }
    });

    child.on('error', (err: Error) => {
      clearTimeout(timer);
      settle({ success: false, error: `Spawn error: ${err.message}` });
    });

    child.stdin.write(rubyScript);
    child.stdin.end();
  });
}

export async function manageCourse(data: ManageCoursePayload): Promise<{ success: boolean; [key: string]: any }> {
  return enqueueManager(() => execRubyScript(data));
}

// ─────────────────────────────────────────────────────────────
// Free Will / Dynamic Script Execution
// ─────────────────────────────────────────────────────────────

export async function executeRailsScript(payload: { course_name?: string; ruby_script: string }): Promise<{ success: boolean; [key: string]: any }> {
  return enqueueManager(() => new Promise((resolve) => {
    // We wrap their script in a transaction and a begin/rescue block.
    // The script is expected to return a Hash as its last statement, which we print as JSON.
    const wrappedScript = `
require 'json'
error_info = nil
begin
  result = ActiveRecord::Base.transaction do
    begin
${payload.ruby_script.split('\n').map(line => '      ' + line).join('\n')}
    rescue => e
      error_info = { success: false, error: e.class.name + ": " + e.message, backtrace: e.backtrace&.first(5) }
      raise ActiveRecord::Rollback
    end
  end
  
  if error_info
    puts JSON.generate(error_info)
  elsif result.nil?
    puts JSON.generate({ success: true, message: "Script executed successfully but returned no output" })
  elsif result.is_a?(Hash)
    puts JSON.generate(result)
  else
    puts JSON.generate({ success: true, output: result.inspect })
  end
rescue => e
  puts JSON.generate({ success: false, error: e.class.name + ": " + e.message, backtrace: e.backtrace&.first(5) })
end
`;

    let settled = false;
    const settle = (result: { success: boolean; [key: string]: any }) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    const child = spawn('docker', ['compose', 'exec', '-T', 'web', 'bundle', 'exec', 'rails', 'runner', '-'], {
      cwd: '/home/ayush/Projects/pupil-first/pupilfirst-master/pupilfirst'
    });

    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      settle({ success: false, error: 'Script execution timed out after 2 minutes' });
    }, MANAGER_TIMEOUT_MS);

    let output = '';
    let errorOutput = '';

    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString();
    });

    child.stderr.on('data', (chunk: Buffer) => {
      errorOutput += chunk.toString();
    });

    child.on('close', (code: number | null) => {
      clearTimeout(timer);
      try {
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
          error: "Failed to parse output. Code: " + code + ". Stdout: " + output.trim().slice(-500) + ". Stderr: " + errorOutput.trim().slice(-500)
        });
      }
    });

    child.on('error', (err: Error) => {
      clearTimeout(timer);
      settle({ success: false, error: "Spawn error: " + err.message });
    });

    child.stdin.write(wrappedScript);
    child.stdin.end();
  }));
}
