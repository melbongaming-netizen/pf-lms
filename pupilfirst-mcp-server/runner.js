const fs = require('fs');

const payload = JSON.parse(fs.readFileSync('payload.json'));
const base64Json = Buffer.from(JSON.stringify(payload)).toString('base64');

const rubyScript = `
require 'json'
require 'base64'

begin
  input = JSON.parse(Base64.decode64('${base64Json}'))

  # ── Ruby-Level Validation (Defense in Depth) ──────────────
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
            
            if module_word_count < 500
              validation_errors << "#{mod_path}: must contain at least 500 words of markdown content (found #{module_word_count})"
            end
            if !module_has_assignment
              validation_errors << "#{mod_path}: must contain at least one assignment"
            end
            if !module_has_quiz
              validation_errors << "#{mod_path}: must contain at least one quiz"
            end
            if !module_has_milestone
              validation_errors << "#{mod_path}: must contain at least one milestone"
            end
          end
        end
      end
    end
  end

  puts JSON.generate({
    validation_errors: validation_errors
  })

rescue => e
  puts JSON.generate({ error: e.message })
end
`;

fs.writeFileSync('test_ruby.rb', rubyScript);
