const fs = require('fs');
const payload = JSON.parse(fs.readFileSync('payload.json'));
const base64Json = Buffer.from(JSON.stringify(payload)).toString('base64');

const rubyScript = `
require 'json'
require 'base64'

begin
  input = JSON.parse(Base64.decode64('${base64Json}'))
  validation_errors = []

  input['levels'].each_with_index do |level, level_idx|
    level_path = "Level #{level_idx + 1}"
    level['modules'].each_with_index do |mod, mod_idx|
      mod_path = "#{level_path}, Module #{mod_idx + 1}"
      module_has_quiz = false
      module_has_assignment = false
      module_has_milestone = false
      module_word_count = 0
      
      mod['lessons'].each_with_index do |lesson, lesson_idx|
        lesson_path = "#{mod_path}, Lesson #{lesson_idx + 1}"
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

  puts JSON.generate({ validation_errors: validation_errors })
rescue => e
  puts JSON.generate({ error: e.message })
end
`
fs.writeFileSync('test_ruby.rb', rubyScript);
